import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { reinforcementUnits, reinforcementToProject as to, reinforcementFromProject as from,
  reinforcementFormat } from '../docs/app/js/core/reinforcement-units.js';
import { reinforcementForce, reinforcementIssues } from '../docs/app/js/core/reinforcement.js';
const close = (a, b) => assert.ok(Math.abs(a - b) <= 1e-10 * Math.max(1, Math.abs(b)), `${a} != ${b}`);

test('all reinforcement quantities use the project system, including derived areas and stresses', () => {
  close(to(250, 'length', 'SI'), 0.25); close(to(250, 'length', 'kgcm'), 25); close(to(250, 'length', 'Nmm'), 250);
  close(to(96, 'area', 'SI'), 0.000096); close(to(96, 'area', 'kgcm'), 0.96);
  close(to(945, 'stress', 'SI'), 945000); close(to(945, 'stress', 'Nmm'), 945);
  close(to(945, 'stress', 'kgcm'), 945e6 / 98066.5);
  close(to(90.72, 'force', 'Nmm'), 90720); close(to(90.72, 'force', 'kgcm'), 90720 / 9.80665);
  assert.equal(reinforcementUnits('kgcm').stress.label, 'kgf/cm²');
});

test('displayed area times displayed stress gives the displayed tensile force in every system', () => {
  for (const system of ['SI', 'Nmm', 'kgcm']) {
    close(to(96, 'area', system) * to(945, 'stress', system), to(90.72, 'force', system));
    for (const [quantity, value] of [['length', 250], ['area', 96], ['stress', 945], ['force', 90.72]]) {
      close(from(to(value, quantity, system), quantity, system), value);
    }
  }
});

test('editing converted values preserves catalogue capacity and accepts a cap in the project force unit', () => {
  const product = JSON.parse(fs.readFileSync(new URL('../docs/app/data/materials/frcm.json', import.meta.url))).products.find((p) => p.id === 'frcm-10');
  const base = { product, direction: 'Ordito', widthMm: 250, count: 4, plies: 3, stressMPa: 945 };
  const expected = reinforcementForce(base).capacityKN;
  for (const system of ['SI', 'Nmm', 'kgcm']) {
    const r = { ...base, widthMm: from(to(base.widthMm, 'length', system), 'length', system),
      stressMPa: from(to(base.stressMPa, 'stress', system), 'stress', system) };
    close(reinforcementForce(r).capacityKN, expected);
  }
  close(reinforcementForce({ ...base, capKN: from(1000, 'force', 'kgcm') }).capacityKN, 9.80665);
});

test('the reported 6.1 cm example compares 180 cm required with 6.1 cm available', () => {
  const product = JSON.parse(fs.readFileSync(new URL('../docs/app/data/materials/frcm.json', import.meta.url))).products.find((p) => p.id === 'frcm-10');
  const m = { frame: { coordinates: 'physical' }, blocks: [{}], thickness: [6.1], groups: [{ id: 1, z: 0 }], blockGroups: [1] };
  const r = { id: 'check', layerKey: '0', face: 'extrados', points: [[0, 0], [1, 0]], product,
    direction: 'Ordito', widthMm: 250, count: 4, plies: 3, gapMm: 100, edgeMm: 250, stressMPa: 945 };
  const message = reinforcementIssues(m, r, 'kgcm')[0];
  assert.match(message, /180\.00 cm/); assert.match(message, /6\.1000 cm/); assert.doesNotMatch(message, /\bmm\b/);
  assert.equal(reinforcementFormat(250, 'length', 'kgcm'), '25.000 cm');
});
