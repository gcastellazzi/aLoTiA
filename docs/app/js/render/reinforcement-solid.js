import { reinforcementLayout, reinforcementIssues } from '../core/reinforcement.js?v=20261209-project-units';
import { layersOf } from '../core/layers.js?v=20261112-joints';
import { blockRole } from '../core/region-roles.js';

/** Display palette only: FRP is a system family, not a synonym for basalt or
 * carbon. The existing FRCM catalogue retains its actual fibre descriptions. */
export function compositeColour(product = {}) {
  const fibre = String(product.fibre ?? '').toLowerCase();
  if (/basalt/.test(fibre) && /acciaio|steel|inox/.test(fibre)) return { key: 'hybrid', label: 'Basalt / steel', rgb: [100, 76, 51] };
  if (/basalt/.test(fibre)) return { key: 'basalt', label: 'Basalt', rgb: [87, 52, 31] };
  if (/frp/i.test(`${product.family ?? ''} ${product.format ?? ''}`)) return { key: 'frp', label: 'FRP', rgb: [53, 56, 61] };
  if (/carbon/.test(fibre)) return { key: 'carbon', label: 'Carbon', rgb: [53, 56, 61] };
  if (/vetro|glass/.test(fibre)) return { key: 'glass', label: 'Glass AR', rgb: [54, 111, 121] };
  if (/acciaio|steel|inox/.test(fibre)) return { key: 'steel', label: 'Steel', rgb: [96, 110, 125] };
  return { key: 'composite', label: 'Composite', rgb: [70, 70, 75] };
}

/** Thin surface ribbons in the renderer's [X, Z-depth, Y-height] convention.
 * All plies share one footprint: equivalent fibre thickness is not a physical
 * mortar build-up. A tiny outward drawing offset prevents coincident faces.
 */
export function compositeSurfaces(model, system = 'SI') {
  const result = { solids: [], colours: [], legend: [], issues: [], zCuts: [], xyCuts: [] };
  if (!model || model.layerMode === 'poleni') return result;
  const layers = layersOf(model), legend = new Map();
  const centres = model.centroids ?? [], xs = centres.map((p) => p[0]), ys = centres.map((p) => p[1]);
  const extent = Math.max(1e-9, ...(model.joints ?? []).map((j) => Math.hypot(j.b[0] - j.a[0], j.b[1] - j.a[1])),
    xs.length ? Math.max(...xs) - Math.min(...xs) : 0, ys.length ? Math.max(...ys) - Math.min(...ys) : 0);
  const offset = extent * 1e-5;
  for (const r of model.reinforcements ?? []) {
    if (r.enabled === false) continue;
    const issues = reinforcementIssues(model, r, system);
    if (issues.length) { result.issues.push({ id: r.id, reason: issues.join(' ') }); continue; }
    const layout = reinforcementLayout(model, r, system), colour = compositeColour(r.product);
    const indices = layers.find((l) => l.key === r.layerKey).indices.filter((i) => blockRole(model, i) === 'structure');
    result.xyCuts.push(...r.points);
    for (const [lo, hi] of layout.intervals) {
      const faces = [];
      result.zCuts.push(lo, hi);
      for (let i = 1; i < r.points.length; i++) {
        const a = r.points[i - 1], b = r.points[i], dx = b[0] - a[0], dy = b[1] - a[1];
        const length = Math.hypot(dx, dy), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (!(length > 0)) continue;
        let closest = null, distance = Infinity;
        for (const k of indices) {
          const c = model.centroids?.[k];
          if (!c) continue;
          const d = Math.hypot(c[0] - mid[0], c[1] - mid[1]);
          if (d < distance) { distance = d; closest = c; }
        }
        let nx = -dy / length, ny = dx / length;
        if (closest && nx * (closest[0] - mid[0]) + ny * (closest[1] - mid[1]) > 0) { nx = -nx; ny = -ny; }
        const p = (v, z) => [v[0] + offset * nx, z, v[1] + offset * ny];
        faces.push([p(a, lo), p(b, lo), p(b, hi), p(a, hi)]);
      }
      result.solids.push(faces); result.colours.push(colour.rgb);
    }
    legend.set(colour.key, colour);
  }
  result.legend = [...legend.values()];
  return result;
}

/** Give coplanar masonry and ribbons matching surface cells before depth
 * sorting. Otherwise a centred ribbon and a full-depth masonry face have
 * different centroids and may be painted in the wrong order. No mesh lines
 * are introduced: rim flags retain only the original boundary edges. */
export function splitStripFaces(solidList, scene) {
  if (!scene.solids.length) return solidList;
  return solidList.map((solid) => solid.flatMap((face) => {
    if (face.length !== 4) return [face];
    const [a, b, c, d] = face, span = c[1] - a[1];
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]), tol = Math.max(Math.abs(span), len, 1e-9) * 1e-8;
    if (Math.abs(span) <= tol || !(len > tol) || Math.abs(a[1] - b[1]) > tol || Math.abs(c[1] - d[1]) > tol
      || Math.hypot(a[0] - d[0], a[2] - d[2]) > tol || Math.hypot(b[0] - c[0], b[2] - c[2]) > tol) return [face];
    const unique = (values) => [...new Set(values.map((v) => Number(v.toPrecision(12))))].sort((a, b) => a - b);
    const vs = unique([0, ...scene.zCuts.map((z) => (z - a[1]) / span).filter((t) => t > 1e-8 && t < 1 - 1e-8), 1]);
    const us = unique([0, ...scene.xyCuts.map((p) => {
      const u = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[2]) * (b[2] - a[2])) / (len * len);
      return Math.hypot(p[0] - a[0] - u * (b[0] - a[0]), p[1] - a[2] - u * (b[2] - a[2])) < tol ? u : -1;
    }).filter((t) => t > 1e-8 && t < 1 - 1e-8), 1]);
    const at = (u, v) => [a[0] + u * (b[0] - a[0]), a[1] + v * span, a[2] + u * (b[2] - a[2])];
    const parts = [];
    for (let i = 1; i < us.length; i++) for (let j = 1; j < vs.length; j++) {
      const cell = [at(us[i - 1], vs[j - 1]), at(us[i], vs[j - 1]), at(us[i], vs[j]), at(us[i - 1], vs[j])];
      cell.rim = [j === 1, i === us.length - 1, j === vs.length - 1, i === 1]; parts.push(cell);
    }
    return parts;
  }));
}
