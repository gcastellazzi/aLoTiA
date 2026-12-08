import { test } from 'node:test';
import assert from 'node:assert/strict';

import { abaqusInput, layerAbutments } from '../docs/app/js/core/abaqus.js';
import { circularRing } from '../docs/app/js/core/blocks.js';
import { solids } from '../docs/app/js/core/dome.js';
import { area, centroid } from '../docs/app/js/core/geometry.js';
import { blockZ } from '../docs/app/js/core/layers.js';

function bridge() {
  const { blocks: strip } = circularRing({ innerRadius: 5, outerRadius: 6.5, count: 7 });
  // Reverse one strip and interleave the source arrays to expose any reliance
  // on consecutive source indices for contact or springing positions.
  const blocks = strip.flatMap((b, i) => [b, strip.at(-1 - i), b]);
  const groups = [{ id: 1, z: 0 }, { id: 2, z: 1 }, { id: 3, z: 6 }];
  const blockGroups = blocks.map((_, i) => i % 3 + 1);
  const thickness = blocks.map((_, i) => i % 3 === 1 ? 5 : 1);
  const weights = blocks.map((b, i) => area(b) * thickness[i] * 20);
  const model = { blocks, groups, blockGroups, weights, thickness, centroids: blocks.map(centroid) };
  const depthStarts = blocks.map((_, i) => blockZ(model, i));
  const opt = {
    sections: blocks, thickness, depthStarts, solids: solids(blocks, { z: depthStarts, thickness }),
    supportMode: 'unilateral-abutments', abutments: layerAbutments(model), refine: { through: 2 },
  };
  return { model, opt };
}

function partNodes(inp, name) {
  const part = inp.split(`*Part, name=${name}\n*Node\n`)[1]?.split('*Element')[0];
  assert.ok(part, `part ${name} exists`);
  return new Map(part.trim().split('\n').map((r) => {
    const [id, ...point] = r.split(',').map(Number);
    return [id, point];
  }));
}

const close = (a, b, tol = 1e-7) => assert.ok(Math.abs(a - b) < tol, `${a} differs from ${b}`);

test('the 1:5:1 deck places every original block and isolates contact by layer', () => {
  const { model, opt } = bridge();
  const inp = abaqusInput(model, { ...opt, interlayerContact: 'none' });
  for (let i = 0; i < model.blocks.length; i++) {
    const depth = [...partNodes(inp, `BLOCK_${i + 1}`).values()].map((p) => p[1]);
    close(Math.min(...depth), opt.depthStarts[i]);
    close(Math.max(...depth), opt.depthStarts[i] + opt.thickness[i]);
  }
  const rows = inp.split('*Contact Inclusions\n')[1].split('*')[0].trim().split('\n');
  assert.deepEqual(rows, [1, 2, 3].map((i) => `ALOTIA_LAYER_${i}, ALOTIA_LAYER_${i}`));
  for (let i = 1; i <= 3; i++) {
    const surface = inp.split(`*Surface, type=ELEMENT, name=ALOTIA_LAYER_${i}\n`)[1].split('*')[0];
    const ids = [...surface.matchAll(/BLOCK_(\d+)_I/g)].map((m) => Number(m[1]));
    assert.ok(ids.length > 0 && ids.every((n) => (n - 1) % 3 + 1 === i));
  }
  assert.doesNotMatch(inp, /small sliding/);
  const coupled = abaqusInput(model, { ...opt, interlayerContact: 'contact' });
  assert.match(coupled, /\*Contact Inclusions\nALOTIA_STONES, ALOTIA_STONES\n/);
  assert.doesNotMatch(coupled, /\*Tie\b/i);
});

test('unilateral abutment faces point into each arch and only their reference nodes are fixed', () => {
  const { model, opt } = bridge();
  const inp = abaqusInput(model, opt);
  assert.equal(opt.abutments.length, 6);
  assert.doesNotMatch(inp, /\*Nset, nset=SUPPORT_(?:A|B|C)/);
  opt.abutments.forEach(({ block }, i) => {
    const name = `ABUTMENT_${i + 1}`;
    const nodes = partNodes(inp, name);
    const p = nodes.get(1), q = nodes.get(2), r = nodes.get(3);
    const nx = (q[1] - p[1]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[1] - p[1]);
    const nz = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    const [x, y] = model.centroids[block];
    assert.ok(nx * (x - p[0]) + nz * (y - p[2]) > 0);
    assert.ok(inp.includes(`*Rigid Body, ref node=${name}_REF, elset=${name}_I.PLATE`));
    assert.ok(inp.includes(`*Boundary\n${name}_REF, 1, 6, 0.`));
    assert.ok(inp.includes(`${name}_STONE, ${name}_I.FACE`));
  });
});

test('an eccentric positioned force preserves resultant and both relevant moment components', () => {
  const { model, opt } = bridge();
  // Load the middle strip of the second interleaved block column.
  const owner = 4;
  const point = model.centroids[owner];
  const depth = 5.23;
  const inp = abaqusInput(model, { ...opt, forces: { points: [point], magnitudes: [14], x: [3], z: [1], depth: [depth] } });
  const nodes = partNodes(inp, `BLOCK_${owner + 1}`);
  const rows = [...inp.matchAll(/^BLOCK_(\d+)_I\.(\d+), (1|3), ([^\n]+)$/gm)];
  assert.ok(rows.length > 0);
  const F = [0, 0, 0], M = [0, 0, 0];
  for (const [, block, node, dof, value] of rows) {
    assert.equal(Number(block) - 1, owner);
    const [x, y, z] = nodes.get(Number(node));
    const f = Number(value);
    F[Number(dof) - 1] += f;
    if (dof === '1') { M[1] += z * f; M[2] -= y * f; }
    else { M[0] += y * f; M[1] -= x * f; }
  }
  [3, 0, -14].forEach((want, j) => close(F[j], want));
  [-14 * depth, 3 * point[1] + 14 * point[0], -3 * depth].forEach((want, j) => close(M[j], want));
});

test('bad Z layouts and unresolved load ownership fail before a deck is emitted', () => {
  const { model, opt } = bridge();
  const depthStarts = opt.depthStarts.slice();
  depthStarts[2] = 0.5;
  assert.throws(() => abaqusInput(model, { ...opt, depthStarts }), /overlap in 3D/);
  assert.throws(() => abaqusInput(model, {
    ...opt, forces: { points: [model.centroids[0]], magnitudes: [10] },
  }), /choose its Z layer/);
  assert.throws(() => abaqusInput(model, {
    ...opt, forces: { points: [model.centroids[0]], magnitudes: [10], z: [1], ownerSources: [0] },
  }), /no receiving block/);
});
