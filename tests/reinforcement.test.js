import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { circularRing } from '../docs/app/js/core/blocks.js';
import { centroidsOf, weighBlocks } from '../docs/app/js/core/trace.js';
import { blockArea } from '../docs/app/js/core/profile.js';
import { blocksLike } from '../docs/app/js/core/blocks.js';
import { modelInLayer, solveLayer } from '../docs/app/js/core/layers.js';
import { convertModel, scaleModel } from '../docs/app/js/core/units.js';
import { serialise, deserialise } from '../docs/app/js/core/persist.js';
import { bestLineForThrust } from '../docs/app/js/core/mechanism.js';
import { reinforcementForce, validateReinforcement, reinforcementIssues,
  sectionPoint, fibreAtJoint, jointReinforcements, reinforcedBounds, reinforcementLayout,
  reinforcedDomain, reinforcedAssessment, findReinforcedLine } from '../docs/app/js/core/reinforcement.js';

const catalogue = JSON.parse(fs.readFileSync(new URL('../docs/app/data/materials/frcm.json', import.meta.url))).products;
const close = (a, b) => assert.ok(Math.abs(a - b) <= 1e-8 * Math.max(1, Math.abs(b)), `${a} != ${b}`);
function strip(extra = {}) {
  const product = catalogue.find((p) => p.id === 'frcm-9');
  return { id: 'r1', product, direction: 'Ordito', widthMm: 250, count: 1, plies: 1,
    stressMPa: 1182, capKN: null, customStress: false, layerKey: '0', face: 'intrados',
    points: [[-1, 0], [1, 0]], ...extra };
}
function arch() {
  const ring = circularRing({ centre: [0, 0], innerRadius: 4, outerRadius: 4.32,
    startAngle: 0, endAngle: 180, count: 16 });
  return { ...ring, centroids: centroidsOf(ring.blocks), areas: ring.blocks.map(blockArea),
    weights: weighBlocks(ring.blocks, { specificWeight: 20, thickness: 1 }),
    thickness: ring.blocks.map(() => 1), frame: { coordinates: 'physical', units_per_pixel: 1 },
    groups: [{ id: 1, z: 0 }], blockGroups: ring.blocks.map(() => 1) };
}

test('catalogue force reproduces the supplied abacus and keeps mm² × MPa = N', () => {
  assert.equal(catalogue.length, 11);
  close(reinforcementForce(strip()).capacityKN, 10.3425);
  close(reinforcementForce(strip({ count: 2, plies: 3 })).capacityKN, 10.3425 * 6);
  close(reinforcementForce(strip({ capKN: 4 })).capacityKN, 4);
  assert.equal(reinforcementForce(strip({ count: 1.5 })), null);
  assert.equal(reinforcementForce(strip({ capKN: -1 })), null);
});

test('missing stresses, directional evidence and documented ply restrictions are enforced', () => {
  const olympus = catalogue.find((p) => p.manufacturer === 'Olympus');
  assert.equal(reinforcementForce(strip({ product: olympus, plies: 2 })), null);
  const sika = catalogue.find((p) => p.manufacturer === 'Sika');
  assert.equal(reinforcementForce(strip({ product: sika, direction: 'Trama' })), null);
  assert.ok(reinforcementForce(strip({ product: sika, direction: 'Trama', customStress: true })));
  const unknown = catalogue.find((p) => p.id === 'frcm-8');
  assert.equal(reinforcementForce(strip({ product: unknown, stressMPa: unknown.defaultStress })), null);
});

test('hand equilibrium: reinforcement expands only its tensile moment branch', () => {
  assert.deepEqual(reinforcedBounds(2, -100, []), { min: -100, max: 100, maxN: 0 });
  assert.deepEqual(reinforcedBounds(2, -100, [{ y: 1, capacity: 10 }]), { min: -100, max: 120, maxN: 10 });
  assert.deepEqual(reinforcedBounds(2, -100, [{ y: -1, capacity: 10 }]), { min: -120, max: 100, maxN: 10 });
  assert.deepEqual(reinforcedBounds(2, -100, [{ y: -1, capacity: 10 }, { y: 1, capacity: 20 }]), { min: -120, max: 140, maxN: 30 });
  const d = reinforcedDomain(2, 100, [{ y: 1, capacity: 10 }]);
  assert.deepEqual(d[0], { N: 10, M: 10 });
});

test('section N is the normal force, not the inclined resultant magnitude', () => {
  const p = sectionPoint({ a: [0, -1], b: [0, 1] }, { segment: 0, s: 0.75 }, { rays: [[-100, 75]] });
  close(p.N, -100); close(p.M, -50);
});

test('a polyline vertex counts once; wrong faces and uncovered joints give no capacity', () => {
  const j = { a: [0, 0], b: [0, 1] };
  const r = strip({ points: [[-1, 0], [0, 0], [1, 0]] });
  assert.equal(fibreAtJoint(j, r).length, 1);
  assert.equal(fibreAtJoint(j, { ...r, face: 'extrados' }).length, 0);
  assert.equal(fibreAtJoint({ a: [3, 0], b: [3, 1] }, r).length, 0);
});

test('tension is required only on the correct face, and saturates at the cap', () => {
  const m = { joints: [{ a: [0, -1], b: [0, 1] }] }, fp = { rays: [[-100, 0]] };
  const capacities = [[{ face: 'extrados', y: 1, capacity: 10 }]];
  const a = reinforcedAssessment(m, fp, [{ segment: 0, s: -0.05 }], capacities);
  assert.ok(a.admissible); close(a.points[0].utilisation, 0.5);
  assert.equal(a.points[0].tensionFace, 'extrados');
  assert.equal(reinforcedAssessment(m, fp, [{ segment: 0, s: -0.11 }], capacities).admissible, false);
  assert.equal(reinforcedAssessment(m, fp, [{ segment: 0, s: 1.05 }], capacities).admissible, false);
  assert.equal(reinforcedAssessment(m, fp, [null], capacities).admissible, false);
});

test('layer width, unscaled geometry and missing layers cannot silently provide strength', () => {
  const m = arch();
  assert.deepEqual(reinforcementIssues(m, strip()), []);
  assert.ok(reinforcementIssues(m, strip({ widthMm: 1100 })).length);
  assert.ok(reinforcementIssues(m, strip({ layerKey: '2' })).length);
  assert.ok(reinforcementIssues({ ...m, frame: { coordinates: 'pixels' } }, strip()).length);
});

test('capacities belong to one Z layer; combined sections add each strip once', () => {
  const m = arch();
  const a = strip({ points: m.joints.map((j) => j.a) });
  const b = { ...a, id: 'r2', layerKey: '1' };
  m.reinforcements = [a, b];
  const n = m.blocks.length;
  m.blocks.push(...structuredClone(m.blocks)); m.centroids.push(...structuredClone(m.centroids));
  for (const k of ['weights', 'areas', 'thickness']) m[k].push(...m[k]);
  m.groups.push({ id: 2, z: 1 }); m.blockGroups.push(...Array(n).fill(2)); m.joints = null;
  const one = jointReinforcements(modelInLayer(m, '0'), m, '0');
  const all = jointReinforcements(modelInLayer(m, 'all'), m, 'all');
  assert.ok(one.every((f) => f.length === 1));
  assert.ok(all.every((f) => f.length === 2));
  all.forEach((f, i) => close(f.reduce((s, f) => s + f.capacity, 0), 2 * one[i][0].capacity));
});

test('reinforcement and enable flag round trip; malformed data are refused', () => {
  const m = arch(); m.reinforcements = [strip()];
  const saved = serialise({ model: m, reinforcementEnabled: true });
  const got = deserialise(JSON.stringify(saved));
  assert.deepEqual(got.model.reinforcements, m.reinforcements); assert.equal(got.reinforcementEnabled, true);
  const bad = structuredClone(saved); bad.model.reinforcements[0].points[0][0] = 'bad';
  assert.throws(() => deserialise(bad), /reinforcement/);
  assert.equal(validateReinforcement(strip({ points: [[0, 0], [0, 0]] })), false);
});

test('unit conversion and calibration move polylines and layer Z, preserving product units', () => {
  const m = arch(); m.groups[0].z = 1; m.reinforcements = [strip({ layerKey: '1' })];
  const scaled = scaleModel(m, 2, { thicknessInPixels: false });
  assert.deepEqual(scaled.reinforcements[0].points, [[-2, 0], [2, 0]]);
  assert.equal(scaled.reinforcements[0].layerKey, '1');
  assert.equal(scaled.groups[0].z, 1);
  assert.deepEqual(reinforcementIssues(scaled, scaled.reinforcements[0]), []);
  const mm = convertModel(m, 'SI', 'Nmm');
  assert.deepEqual(mm.reinforcements[0].points, [[-1000, 0], [1000, 0]]);
  assert.equal(mm.reinforcements[0].layerKey, '1000');
  assert.equal(mm.reinforcements[0].widthMm, 250);
  close(reinforcementForce(mm.reinforcements[0]).capacityKN, 10.3425);
});

test('search finds a reinforced line for a thin ring rejected by the original domain', () => {
  const m = arch(), seq = blocksLike(m), f = 0.18;
  const base = bestLineForThrust(seq, m.joints, f);
  assert.ok(base.clearance < 0);
  const capacities = m.joints.map(() => [{ y: -0.16, capacity: 100 }, { y: 0.16, capacity: 100 }]);
  const reinforced = findReinforcedLine(m, seq, f, capacities);
  assert.ok(reinforced.clearance > 0);
  assert.ok(reinforcedAssessment(m, reinforced.fp, reinforced.crossings, capacities).admissible);
  assert.ok(reinforced.crossings.some((c) => !c.inside));
  const empty = findReinforcedLine(m, seq, f, m.joints.map(() => []));
  close(empty.s, base.s); close(empty.split, base.split);
});

test('the shipped reinforced example is admissible only with the adopted fibre capacity', () => {
  const data = deserialise(fs.readFileSync(new URL('../docs/app/data/examples/FRCM_reinforced_circular_arch.json', import.meta.url), 'utf8'));
  const m = data.model, H = data.basePole[0] * Math.pow(data.controls.thrustRangeMax, (data.controls.thrust - 50) / 50);
  const solution = solveLayer(m, data.forces, data.controls, H);
  const fibres = jointReinforcements(m, m, 'all', data.system);
  assert.ok(reinforcedAssessment(m, solution.fp, solution.crossings, fibres).admissible);
  assert.equal(reinforcedAssessment(m, solution.fp, solution.crossings, m.joints.map(() => [])).admissible, false);
});

test('one strip is centred, while two strips include a clear gap and both minimum edge margins', () => {
  const m = arch();
  const one = reinforcementLayout(m, strip());
  assert.deepEqual(one.intervals, [[0.375, 0.625]]); close(one.actualEdgeMm, 375);
  const r = strip({ count: 2, gapMm: 100, edgeMm: 50 });
  const two = reinforcementLayout(m, r);
  close(two.occupiedMm, 600); close(two.requiredMm, 700); close(two.actualEdgeMm, 200);
  assert.deepEqual(two.intervals, [[0.2, 0.45], [0.55, 0.8]]);
  close(reinforcementForce(r).capacityKN, 2 * reinforcementForce(strip()).capacityKN);
  // Neither clear gap nor edge clearance is counted as fibre area.
  close(reinforcementForce(r).capacityKN, reinforcementForce({ ...r, gapMm: 0, edgeMm: 0 }).capacityKN);
});

test('an exact fit is accepted; insufficient depth after an edit deactivates the strip', () => {
  const m = arch(), r = strip({ count: 2, gapMm: 100, edgeMm: 50, points: arch().joints.map((j) => j.a) });
  m.reinforcements = [r]; m.thickness.fill(0.7);
  assert.ok(reinforcementLayout(m, r).fits); close(reinforcementLayout(m, r).actualEdgeMm, 50);
  assert.ok(jointReinforcements(m).every((fs) => fs.length === 1));
  m.thickness.fill(0.699);
  assert.equal(reinforcementLayout(m, r).fits, false);
  assert.match(reinforcementIssues(m, r)[0], /including gaps and both edge margins/);
  assert.ok(jointReinforcements(m).every((fs) => fs.length === 0));
});

test('gap, edge clearance and the 3D flag round trip, with zero defaults for older strips', () => {
  const m = arch(); m.reinforcements = [strip({ count: 2, gapMm: 100, edgeMm: 50 })];
  const back = deserialise(JSON.stringify(serialise({ model: m, showCompositeStrips: false })));
  assert.equal(back.model.reinforcements[0].gapMm, 100); assert.equal(back.model.reinforcements[0].edgeMm, 50);
  assert.equal(back.showCompositeStrips, false);
  assert.ok(reinforcementLayout(m, strip()).fits);
  assert.equal(validateReinforcement(strip({ gapMm: -1 })), false);
  assert.equal(validateReinforcement(strip({ edgeMm: Infinity })), false);
});
