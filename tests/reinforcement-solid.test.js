import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { compositeColour, compositeSurfaces, splitStripFaces } from '../docs/app/js/render/reinforcement-solid.js';
import { frame, visibleFaces, recenteredSolids } from '../docs/app/js/render/solid.js';
import { solids } from '../docs/app/js/core/dome.js';
import { convertModel } from '../docs/app/js/core/units.js';

const product = JSON.parse(fs.readFileSync(new URL('../docs/app/data/materials/frcm.json', import.meta.url))).products.find((p) => p.id === 'frcm-9');
function specimen() {
  return { frame: { coordinates: 'physical' }, groups: [{ id: 1, z: 2, thickness: 1 }], blockGroups: [1],
    blocks: [{ x: [-1, 1, 1, -1], y: [0, 0, 2, 2] }], centroids: [[0, 1]], thickness: [1],
    areas: [4], weights: [80], joints: null,
    reinforcements: [{ id: 'r1', layerKey: '2', product, direction: 'Ordito', widthMm: 250,
      count: 2, gapMm: 100, edgeMm: 50, plies: 3, stressMPa: 1182, face: 'intrados', points: [[-1, 0], [1, 0]] }] };
}
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);

test('ribbon surfaces occupy the actual centred Z intervals, without changing masonry geometry or weight', () => {
  const m = specimen(), before = JSON.stringify(m), scene = compositeSurfaces(m);
  assert.equal(scene.solids.length, 2); assert.equal(scene.issues.length, 0);
  for (const [i, expected] of [[0, [2.2, 2.45]], [1, [2.55, 2.8]]]) {
    const z = scene.solids[i].flat().map((p) => p[1]);
    close(Math.min(...z), expected[0]); close(Math.max(...z), expected[1]);
  }
  assert.equal(JSON.stringify(m), before);
  assert.equal(scene.legend[0].label, 'Basalt');
});

test('material colours distinguish basalt, carbon / FRP, glass and steel', () => {
  assert.deepEqual(compositeColour({ format: 'FRP' }).rgb, [53, 56, 61]);
  assert.deepEqual(compositeColour({ fibre: 'Carbonio' }).rgb, [53, 56, 61]);
  assert.deepEqual(compositeColour({ fibre: 'Basalto' }).rgb, [87, 52, 31]);
  assert.equal(compositeColour({ fibre: 'Vetro AR' }).key, 'glass');
  assert.equal(compositeColour({ fibre: 'Acciaio galvanizzato' }).key, 'steel');
  assert.equal(compositeColour({ fibre: 'Basalto + acciaio inox AISI 304' }).key, 'hybrid');
});

test('ribbon width, gaps and offsets convert to project units, keeping source millimetres unchanged', () => {
  const m = convertModel(specimen(), 'SI', 'Nmm'), scene = compositeSurfaces(m, 'Nmm');
  close(scene.solids[0][0][0][1], 2200); close(scene.solids[0][0][2][1], 2450);
  assert.equal(m.reinforcements[0].gapMm, 100); assert.equal(m.reinforcements[0].edgeMm, 50);
});

test('disabled and over-wide strip sets are omitted; plies share one footprint', () => {
  const m = specimen(); m.reinforcements[0].enabled = false;
  assert.equal(compositeSurfaces(m).solids.length, 0);
  m.reinforcements[0].enabled = true; m.groups[0].thickness = 0.6; m.thickness[0] = 0.6;
  assert.equal(compositeSurfaces(m).solids.length, 0);
  assert.equal(compositeSurfaces(m).issues.length, 1);
  m.groups[0].thickness = 1; m.thickness[0] = 1; m.reinforcements[0].plies = 1;
  assert.equal(compositeSurfaces(m).solids.length, 2);
});

test('matching surface cells keep ribbons in front only on the camera-facing surface', () => {
  const m = specimen(), scene = compositeSurfaces(m);
  const masonry = solids(m.blocks, { thickness: [1], z: [2] });
  const split = splitStripFaces(masonry, scene);
  assert.ok(split[0].length > masonry[0].length);
  assert.ok(split[0].some((face) => face.rim?.includes(false)));
  assert.ok(recenteredSolids(split, [1, 2, 3])[0].some((face) => face.rim?.includes(false)),
    'display translation must preserve which outlines belong to the original face');
  const list = [...split, ...scene.solids];
  for (const [elevation, after] of [[-30, true], [30, false]]) {
    const ordered = visibleFaces(list, frame(-90, elevation), { split: 0 });
    const tile = ordered.findIndex((f) => f.block === 0 && f.face.every((p) => Math.abs(p[2]) < 1e-9)
      && Math.abs(Math.min(...f.face.map((p) => p[1])) - 2.2) < 1e-8 && Math.abs(Math.max(...f.face.map((p) => p[1])) - 2.45) < 1e-8);
    const ribbon = ordered.findIndex((f) => f.block === 1);
    assert.ok(tile >= 0 && ribbon >= 0);
    assert.equal(ribbon > tile, after);
  }
});
