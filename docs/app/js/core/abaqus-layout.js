import { bounds, pointInPolygon, piecesOf } from './geometry.js';
import { geometricTolerance, onSegment, polygonsOverlap, vertices } from './region-geometry.js';
import { layersOf, modelInLayer } from './layers.js';
import { jointsFromBlocks } from './joints.js?v=20261112-joints';

/** Original source indices identify each springing, independently of the LoT. */
export function layerAbutments(model) {
  return layersOf(model).flatMap(({ key, indices }) => {
    const section = modelInLayer(model, key);
    const joints = section.joints ?? jointsFromBlocks(section.blocks).joints;
    if (!joints?.length) throw new Error(`Cannot identify both terminal joints of layer ${key} for unilateral supports.`);
    const ids = section.sources?.map(([source]) => source) ?? indices;
    return [{ block: ids[0], joint: joints[0] }, { block: ids.at(-1), joint: joints.at(-1) }];
  });
}

export function positionedLayout(sections, thickness, depthStarts) {
  if (!sections?.length || depthStarts.length !== sections.length || thickness.length !== sections.length) {
    throw new Error('A positioned export needs a section, width and Z start for every block.');
  }
  const pieces = sections.map((b) => piecesOf(b));
  const tol = geometricTolerance(pieces.flat());
  const ranges = sections.map((_, i) => {
    const start = depthStarts[i];
    const width = thickness[i];
    if (!Number.isFinite(start) || !Number.isFinite(width) || width <= tol || !(start + width > start)) {
      throw new Error(`Block ${i + 1}: nonfinite Z start or invalid width.`);
    }
    return [start, start + width];
  });
  const groups = new Map();
  ranges.forEach(([lo], i) => {
    if (!groups.has(lo)) groups.set(lo, []);
    groups.get(lo).push(i);
  });
  const boxes = pieces.map(bounds);
  for (let i = 0; i < ranges.length; i++) {
    const a = boxes[i];
    for (let j = 0; j < i; j++) {
      const b = boxes[j];
      const overlap = Math.min(ranges[i][1], ranges[j][1]) - Math.max(ranges[i][0], ranges[j][0]);
      if (overlap <= tol || Math.min(a.xmax, b.xmax) - Math.max(a.xmin, b.xmin) <= tol
          || Math.min(a.ymax, b.ymax) - Math.max(a.ymin, b.ymin) <= tol) continue;
      if (pieces[i].some((p) => pieces[j].some((q) => polygonsOverlap(p, q, tol)))) {
        throw new Error(`Blocks ${j + 1} and ${i + 1} overlap in 3D. Check their profiles, widths and Z starts.`);
      }
    }
  }
  return { ranges, groups, tol, pieces };
}

/** Explicit owner first. Otherwise use the layer and a geometric containment
 * test. A force on a joint shared by two blocks splits equally between the
 * recipients, with every share retaining the original line of action. */
export function positionedForceTargets(forces, i, layout) {
  const point = forces.points[i];
  const { ranges, groups, tol, pieces } = layout;
  const owner = forces.ownerSources?.[i];
  const start = forces.z?.[i] == null ? null : Number(forces.z[i]);
  if (!Number.isInteger(owner) && start == null && groups.size > 1) {
    throw new Error(`Force ${i + 1}: choose its Z layer before exporting a multilayer model.`);
  }
  const candidates = Number.isInteger(owner) ? [owner] : (groups.get(start ?? groups.keys().next().value) ?? []);
  const blocks = candidates.filter((block) => (start == null || ranges[block]?.[0] === start)
    && pieces[block]?.some((p) => {
      if (pointInPolygon(point, p)) return true;
      const edge = vertices(p);
      return edge.some((a, k) => onSegment(point, a, edge[(k + 1) % edge.length], tol));
    }));
  if (!blocks.length) throw new Error(`Force ${i + 1}: no receiving block at this point in its assigned Z layer.`);
  return blocks.map((block) => {
    const [lo, hi] = ranges[block];
    const depth = forces.depth?.[i] ?? (lo + hi) / 2;
    if (!Number.isFinite(depth) || depth < lo - tol || depth > hi + tol) {
      throw new Error(`Force ${i + 1}: transverse application point is outside receiving block ${block + 1}.`);
    }
    return { block, depth: Math.max(lo, Math.min(hi, depth)), share: 1 / blocks.length };
  });
}
