/** Ideal static section model: no-tension, unlimited-compression masonry and
 * bonded, tension-only fibres. This is a comparison model, not a bond check.
 * Product dimensions are always mm, stress MPa, force caps kN. Geometry uses
 * the project's length unit. Reinforcement never changes weights or mechanisms.
 */
import { SYSTEMS } from './units.js';
import { reinforcementFormat } from './reinforcement-units.js?v=20261209-project-units';
import { layersOf } from './layers.js?v=20261112-joints';
import { blockRole } from './region-roles.js';
import { bestLineForThrust, collapseRange } from './mechanism.js?v=20261208-frcm';

const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const positive = (v) => Number.isFinite(v) && v > 0;

export function reinforcementForce(r) {
  const p = r.product;
  const teq = p?.equivalentThickness?.[r.direction];
  if (!positive(teq) || !positive(r.widthMm) || !positive(r.stressMPa)
    || !Number.isInteger(r.count) || r.count < 1
    || !Number.isInteger(r.plies) || r.plies < 1
    || (p.maxPlies && r.plies > p.maxPlies)) return null;
  // A stress from the catalogue may only be used in a documented direction.
  // A different direction requires an explicitly supplied stress.
  if (!p.stressDirections?.includes(r.direction) && !r.customStress) return null;
  if (r.capKN != null && !positive(r.capKN)) return null;
  const area = teq * r.widthMm * r.count * r.plies;
  const nominalKN = area * r.stressMPa / 1000;
  return { area, nominalKN, capacityKN: Math.min(nominalKN, r.capKN ?? Infinity) };
}

export function validateReinforcement(r) {
  return !!r && typeof r.id === 'string' && typeof r.layerKey === 'string'
    && ['intrados', 'extrados'].includes(r.face)
    && Array.isArray(r.points) && r.points.length >= 2
    && r.points.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))
    && r.points.slice(1).every((p, i) => Math.hypot(...sub(p, r.points[i])) > 0)
    && [r.gapMm ?? 0, r.edgeMm ?? 0].every((v) => Number.isFinite(v) && v >= 0)
    && reinforcementForce(r) !== null;
}

/** A centred strip set, with a clear gap and a minimum margin at EACH edge.
 * Product dimensions stay in mm; intervals are returned in project Z units.
 * The minimum structural depth is the common usable space of the layer. */
export function reinforcementLayout(model, r, system = 'SI') {
  if (!validateReinforcement(r) || model?.frame?.coordinates !== 'physical'
    || model.layerMode === 'poleni') return null;
  const layer = layersOf(model).find((l) => l.key === r.layerKey);
  const indices = layer?.indices.filter((i) => blockRole(model, i) === 'structure') ?? [];
  if (!indices.length) return null;
  const mmPerUnit = SYSTEMS[system].length.toBase * 1000;
  const availableMm = Math.min(...indices.map((i) => {
    const group = model.groups?.find((g) => g.id === model.blockGroups?.[i]);
    return Number.isFinite(model.thickness?.[i]) ? model.thickness[i] : Number(group?.thickness) || 0;
  })) * mmPerUnit;
  const gapMm = r.gapMm ?? 0, edgeMm = r.edgeMm ?? 0;
  const occupiedMm = r.count * r.widthMm + (r.count - 1) * gapMm;
  const requiredMm = occupiedMm + 2 * edgeMm;
  const actualEdgeMm = (availableMm - occupiedMm) / 2;
  const fits = availableMm > 0 && requiredMm <= availableMm + 1e-7;
  const intervals = fits ? Array.from({ length: r.count }, (_, i) => {
    const from = (layer.z ?? 0) + (actualEdgeMm + i * (r.widthMm + gapMm)) / mmPerUnit;
    return [from, from + r.widthMm / mmPerUnit];
  }) : [];
  return { availableMm, occupiedMm, requiredMm, actualEdgeMm, gapMm, edgeMm, fits, intervals };
}

export function reinforcementIssues(model, r, system = 'SI') {
  if (!validateReinforcement(r)) return ['Invalid reinforcement properties or polyline.'];
  if (model?.frame?.coordinates !== 'physical') return ['Calibrate the geometry before using reinforcement.'];
  if (model.layerMode === 'poleni') return ['Angular / Poleni reinforcement is outside this prototype.'];
  const layer = layersOf(model).find((l) => l.key === r.layerKey);
  if (!layer) return ['The reinforcement layer no longer exists.'];
  const layout = reinforcementLayout(model, r, system);
  if (!layout || !(layout.availableMm > 0)) return ['This layer has no structural depth.'];
  if (!layout.fits) return [`Required depth ${reinforcementFormat(layout.requiredMm, 'length', system)} exceeds available depth ${reinforcementFormat(layout.availableMm, 'length', system)} (including gaps and both edge margins).`];
  return [];
}

/** Recover N normal to the joint, rather than the magnitude of the ray.
 * The positive-H compressive funicular family is used, as in jointForces.
 * Reversing stored a/b endpoints cannot change compression into tension. */
export function sectionPoint(joint, crossing, fp) {
  if (!joint || !crossing || !fp?.rays?.[crossing.segment]) return null;
  const u = sub(joint.b, joint.a), t = Math.hypot(...u);
  if (!(t > 0)) return null;
  const normal = [-u[1] / t, u[0] / t];
  const N = -Math.abs(dot(fp.rays[crossing.segment], normal));
  const ecc = (crossing.s - 0.5) * t;
  return { N, M: N * ecc, ecc, thickness: t, inside: crossing.inside !== false };
}

/** Intersect an open fibre polyline with the infinite joint line. Adjacent
 * segments at one vertex are one crossing, never two strips. End sections
 * count under the explicitly assumed effective anchorage. */
export function fibreAtJoint(joint, r) {
  const u = sub(joint.b, joint.a), t = Math.hypot(...u), hits = [];
  if (!(t > 0)) return [];
  for (let i = 1; i < r.points.length; i++) {
    const p = r.points[i - 1], v = sub(r.points[i], p), den = cross(v, u);
    if (Math.abs(den) <= 1e-12 * t * Math.hypot(...v)) continue;
    const w = sub(joint.a, p), along = cross(w, u) / den;
    if (along < -1e-8 || along > 1 + 1e-8) continue;
    const point = [p[0] + along * v[0], p[1] + along * v[1]];
    const s = dot(sub(point, joint.a), u) / (t * t);
    // A trace must actually follow the selected masonry face. A remote
    // intersection of an infinite joint with another arch branch is excluded.
    const target = r.face === 'intrados' ? 0 : 1;
    if (Math.abs(s - target) > 0.05) continue;
    const normalFactor = Math.abs(cross(v, u)) / (Math.hypot(...v) * t);
    const old = hits.find((h) => Math.hypot(...sub(h.point, point)) <= t * 1e-7);
    if (old) old.normalFactor = Math.min(old.normalFactor, normalFactor);
    else hits.push({ point, s: target, normalFactor });
  }
  return hits;
}

export function jointReinforcements(model, sourceModel = model, layerKey = 'all', system = 'SI') {
  const valid = (sourceModel?.reinforcements ?? []).filter((r) => r.enabled !== false
    && (layerKey === 'all' || r.layerKey === layerKey)
    && reinforcementIssues(sourceModel, r, system).length === 0);
  return (model?.joints ?? []).map((j) => valid.flatMap((r) => fibreAtJoint(j, r).map((hit) => ({
    id: r.id, face: r.face, y: (hit.s - 0.5) * Math.hypot(...sub(j.b, j.a)),
    capacity: reinforcementForce(r).capacityKN * 1000 / SYSTEMS[system].force.toBase * hit.normalFactor,
  }))));
}

/** Compression is negative. Equilibrium is N=-C+sum(T), M=-C*y_m+sum(T*y_f),
 * C>=0, -h<=y_m<=h, 0<=T<=Tmax. The resulting domain is a translated cone.
 * Fibres on the compression edge add no flexural capacity to that branch. */
export function reinforcedBounds(thickness, N, fibres = []) {
  const h = Math.abs(thickness) / 2;
  const total = fibres.reduce((s, f) => s + f.capacity, 0);
  const firstMoment = fibres.reduce((s, f) => s + f.capacity * f.y, 0);
  return { min: N * h - total * h + firstMoment,
    max: -N * h + total * h + firstMoment, maxN: total };
}

export function reinforcedDomain(thickness, nMax, fibres = []) {
  const N = -Math.abs(nMax), b = reinforcedBounds(thickness, N, fibres);
  const apex = fibres.reduce((s, f) => s + f.capacity * f.y, 0);
  return [{ N: b.maxN, M: apex }, { N, M: b.max }, { N, M: b.min }];
}

export function reinforcedAssessment(model, fp, crossings, capacities) {
  const points = (model?.joints ?? []).map((j, i) => {
    const p = sectionPoint(j, crossings?.[i], fp);
    if (!p) return null;
    const fibres = capacities[i] ?? [], b = reinforcedBounds(p.thickness, p.N, fibres);
    const scale = Math.max(Math.abs(p.N), b.maxN, 1e-12);
    const margin = Math.min((p.M - b.min) / p.thickness,
      (b.max - p.M) / p.thickness, b.maxN - p.N) / scale;
    const requiredMoment = Math.max(0, Math.abs(p.M) - Math.max(0, -p.N) * p.thickness / 2);
    const side = p.M >= 0 ? 1 : -1;
    const useful = fibres.filter((f) => p.thickness / 2 + side * f.y > 1e-10 * p.thickness);
    const reserve = useful.reduce((s, f) => s + f.capacity * (p.thickness / 2 + side * f.y), 0);
    const utilisation = requiredMoment > 0 ? (reserve > 0 ? requiredMoment / reserve : Infinity) : 0;
    return { ...p, joint: i, fibres, bounds: b, margin, admissible: margin >= -1e-8,
      requiredTension: requiredMoment / p.thickness,
      utilisation, tensionFace: requiredMoment > 0 ? (p.M >= 0 ? 'extrados' : 'intrados') : null };
  });
  return { points, admissible: points.length > 0 && points.every((p) => p?.admissible),
    clearance: points.length && points.every(Boolean) ? Math.min(...points.map((p) => p.margin)) : -Infinity };
}

export function reinforcementSearchOptions(model, capacities) {
  return {
    clearance: ({ fp, crossings }) => reinforcedAssessment(model, fp, crossings, capacities).clearance,
    startRange: (fp, joint) => {
      const i = model.joints.indexOf(joint);
      const p = sectionPoint(joint, { segment: 0, s: 0.5 }, fp);
      if (!p || p.N >= -1e-10) return [0, 1];
      const b = reinforcedBounds(p.thickness, p.N, capacities[i]);
      const ends = [0.5 + b.min / (p.N * p.thickness), 0.5 + b.max / (p.N * p.thickness)];
      return [Math.min(...ends), Math.max(...ends)];
    },
  };
}

export function findReinforcedLine(model, seq, thrust, capacities) {
  return bestLineForThrust(seq, model.joints, thrust, reinforcementSearchOptions(model, capacities));
}
export function reinforcedRange(model, seq, capacities, options = {}) {
  return collapseRange(seq, model.joints, { ...options, search: reinforcementSearchOptions(model, capacities) });
}
