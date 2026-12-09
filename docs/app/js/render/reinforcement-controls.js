import { reinforcementForce, reinforcementIssues, reinforcementLayout, jointReinforcements } from '../core/reinforcement.js?v=20261209-project-units';
import { modelInLayer, layersOf } from '../core/layers.js?v=20261112-joints';
import { blockRole } from '../core/region-roles.js';
import { figureFont } from './fonts.js';
import { reinforcementUnits, reinforcementToProject, reinforcementFromProject, reinforcementFormat } from '../core/reinforcement-units.js?v=20261209-project-units';

/** A static equilibrium sketch replaces the unreinforced opening animation.
 * T is the normal component supplied by the fibres, not a computed strain. */
export function drawReinforcedSection(axes, section, unit) {
  const b = axes.box, w = Math.min(290, b.w - 24), h = 183;
  if (w < 210 || b.h < 340) return;
  const c = axes.ctx, x = b.x + b.w - w - 10, y = b.y + b.h - h - 10;
  c.save(); c.fillStyle = '#fffffff5'; c.fillRect(x, y, w, h);
  c.strokeStyle = '#bacfdc'; c.lineWidth = 1; c.strokeRect(x, y, w, h);
  c.textAlign = 'left'; c.textBaseline = 'top'; c.font = figureFont('bold 13px Helvetica, Arial, sans-serif');
  c.fillStyle = section.admissible ? '#006dba' : '#A2142F';
  c.fillText(`Reinforced: ${section.admissible ? 'admissible' : 'NOT admissible'}`, x + 10, y + 9);
  const sx = x + w / 2, top = y + 43, bot = y + 105;
  c.fillStyle = '#d7b892'; c.fillRect(sx - 30, top, 60, bot - top);
  c.strokeStyle = '#4d4840'; c.strokeRect(sx - 30, top, 60, bot - top);
  c.beginPath(); c.moveTo(sx, top); c.lineTo(sx, bot); c.stroke();
  c.font = figureFont('11px Helvetica, Arial, sans-serif'); c.fillStyle = '#384f5c';
  c.fillText('intrados', x + 10, top - 4); c.fillText('extrados', x + 10, bot - 8);
  for (const [face, yy, colour] of [['intrados', top, '#006dba'], ['extrados', bot, '#ae3b94']]) {
    if (!section.fibres.some((f) => f.face === face)) continue;
    c.beginPath(); c.strokeStyle = colour; c.lineWidth = 3; c.moveTo(sx - 36, yy); c.lineTo(sx + 36, yy); c.stroke();
  }
  const T = section.requiredTension, C = Math.max(0, -section.N) + T;
  const yy = section.tensionFace === 'intrados' ? top : bot;
  if (T > 0) {
    c.strokeStyle = '#006dba'; c.lineWidth = 1.8;
    for (const sign of [-1, 1]) {
      const end = sx + sign * 67;
      c.beginPath(); c.moveTo(sx + sign * 33, yy); c.lineTo(end, yy);
      c.lineTo(end - sign * 6, yy - 4); c.moveTo(end, yy); c.lineTo(end - sign * 6, yy + 4); c.stroke();
    }
  }
  c.fillStyle = '#384f5c'; c.font = figureFont('12px Helvetica, Arial, sans-serif');
  c.fillText(`Required T normal = ${T.toPrecision(4)} ${unit}`, x + 10, y + 121);
  c.fillText(`Masonry compression = ${C.toPrecision(4)} ${unit}`, x + 10, y + 140);
  c.font = figureFont('11px Helvetica, Arial, sans-serif');
  c.fillText('Ideal bond · tension-only fibres', x + 10, y + 161);
  c.restore();
}

/** Editing writes only committed strips to the model. A draft can be cancelled
 * without changing the saved project or its analysis. */
export function reinforcementControls(ui, state, hooks) {
  let products = [], selected = null, draft = null, mode = null, manualStress = false;
  let displaySystem = state.system;
  const field = (name) => ui[`rf${name}`];
  const number = (name) => Number(field(name).value);
  const product = () => products.find((p) => p.id === field('Product').value);
  const strips = () => state.model?.reinforcements ?? [];
  const say = (text) => { field('Status').textContent = text; };
  const quantities = { Width: 'length', Gap: 'length', Edge: 'length', Stress: 'stress', Cap: 'force' };
  const inputValue = (value) => String(Number(value.toPrecision(15)));
  const display = (value, quantity) => inputValue(reinforcementToProject(value, quantity, state.system));
  const canonical = (name) => reinforcementFromProject(number(name), quantities[name], state.system);
  const fmt = (value, quantity, precision) => reinforcementFormat(value, quantity, state.system, precision);
  function syncUnits() {
    if (displaySystem !== state.system) {
      for (const [name, quantity] of Object.entries(quantities)) {
        if (field(name).value.trim() === '') continue;
        const source = reinforcementFromProject(number(name), quantity, displaySystem);
        field(name).value = display(source, quantity);
      }
      displaySystem = state.system;
    }
    const u = reinforcementUnits(state.system);
    for (const [name, text] of [['Width', 'Width of one strip'], ['Gap', 'Clear gap between strips'],
      ['Edge', 'Minimum clearance at each edge'], ['Stress', 'Selected stress'], ['Cap', 'Optional total force cap']]) {
      field(`${name}Label`).textContent = `${text} (${u[quantities[name]].label})`;
    }
  }
  function options(select, values, desired = select.value) {
    select.replaceChildren(...values.map(([value, label]) => new Option(label, value)));
    if (values.some(([v]) => v === desired)) select.value = desired;
  }
  function cascade(from = 'Fibre', desired = {}) {
    syncUnits();
    const unique = (rows, key) => [...new Set(rows.map((p) => p[key]))].map((s) => [s, s]);
    if (from === 'Fibre') options(field('Fibre'), unique(products, 'fibre'), desired.fibre);
    const fibres = products.filter((p) => p.fibre === field('Fibre').value);
    if (['Fibre', 'Manufacturer'].includes(from)) options(field('Manufacturer'), unique(fibres, 'manufacturer'), desired.manufacturer);
    const matching = fibres.filter((p) => p.manufacturer === field('Manufacturer').value);
    if (from !== 'Direction') options(field('Product'), matching.map((p) => [p.id, p.system]), desired.id);
    const p = product();
    if (!p) return;
    options(field('Direction'), Object.keys(p.equivalentThickness).map((s) => [s, s]), desired.direction ?? p.defaultDirection);
    field('Width').value = display(p.defaultWidth, 'length');
    field('Plies').value = 1;
    field('Plies').max = p.maxPlies ?? '';
    field('Count').value = 1;
    field('Gap').value = 0; field('Edge').value = 0;
    field('Stress').value = p.defaultStress == null ? '' : display(p.defaultStress, 'stress');
    field('Cap').value = '';
    manualStress = false;
    describe();
  }
  function value(points = draft ?? [[0, 0], [1, 0]]) {
    syncUnits();
    return { id: selected ?? `rf-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      product: structuredClone(product()), direction: field('Direction').value,
      layerKey: field('Layer').value, face: field('Face').value, points,
      widthMm: canonical('Width'), count: number('Count'), plies: number('Plies'),
      gapMm: canonical('Gap'), edgeMm: canonical('Edge'),
      stressMPa: canonical('Stress'), customStress: manualStress,
      capKN: field('Cap').value.trim() ? canonical('Cap') : null, enabled: true };
  }
  function describe() {
    syncUnits();
    const p = product();
    field('ProductInfo').replaceChildren();
    if (!p) return;
    const a = document.createElement('a'); a.href = p.source; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = 'Manufacturer sheet';
    field('ProductInfo').append(document.createTextNode(`t eq = ${fmt(p.equivalentThickness[field('Direction').value], 'length')} · reference σ = ${p.referenceStress == null ? 'unavailable' : fmt(p.referenceStress, 'stress')}. `), a);
    const f = reinforcementForce(value());
    field('Capacity').textContent = f ? `A eff = ${fmt(f.area, 'area')} · Tmax = ${fmt(f.capacityKN, 'force')}`
      : 'Enter valid dimensions and stress. An undocumented direction requires an explicitly entered stress.';
    const layout = reinforcementLayout(state.model, value(), state.system);
    field('Layout').className = `meta${layout && !layout.fits ? ' bad' : ''}`;
    field('Layout').textContent = layout
      ? `Depth available ${fmt(layout.availableMm, 'length')} · required ${fmt(layout.requiredMm, 'length')}. `
        + (layout.fits ? `Fits centred: ${fmt(layout.actualEdgeMm, 'length')} clear at each edge.` : 'Does not fit: reduce strips, gaps or margins, or increase the layer depth.')
      : 'Select a calibrated structural Z layer to check available depth.';
  }
  function report() {
    syncUnits();
    const ls = layersOf(state.model).filter((l) => l.indices.some((i) => blockRole(state.model, i) === 'structure'));
    options(field('Layer'), ls.map((l) => [l.key, hooks.layerLabel(l.key)]));
    field('List').replaceChildren();
    for (const r of strips()) {
      const li = document.createElement('li'); li.classList.toggle('selected', selected === r.id);
      const check = document.createElement('input'); check.type = 'checkbox'; check.checked = r.enabled !== false; check.setAttribute('aria-label', `Enable ${r.product.system}`);
      check.addEventListener('change', () => { r.enabled = check.checked; hooks.changed(); report(); });
      const select = document.createElement('button'); select.textContent = `${r.face} · ${hooks.layerLabel(r.layerKey)} · ${r.product.system}`;
      select.addEventListener('click', () => edit(r));
      const remove = document.createElement('button'); remove.textContent = 'Delete';
      remove.addEventListener('click', () => { state.model.reinforcements = strips().filter((s) => s.id !== r.id); if (selected === r.id) selected = null; hooks.changed(); report(); });
      const f = reinforcementForce(r), issues = reinforcementIssues(state.model, r, state.system);
      const coverage = jointReinforcements(modelInLayer(state.model, r.layerKey), state.model, r.layerKey, state.system)
        .filter((fs) => fs.some((f) => f.id === r.id)).length;
      const detail = document.createElement('div'); detail.className = 'meta';
      detail.textContent = `${r.count} × ${fmt(r.widthMm, 'length')} · ${r.plies} plies · ${f ? fmt(f.capacityKN, 'force', 4) : '?'} · ${coverage} joints`;
      detail.textContent += ` · gap ${fmt(r.gapMm ?? 0, 'length')} · min. edge ${fmt(r.edgeMm ?? 0, 'length')}`;
      if (issues.length) detail.textContent += ` · inactive: ${issues.join(' ')}`;
      else if (!coverage && r.enabled !== false) detail.textContent += ' · no joint crossed on this face';
      li.append(check, select, detail, remove); field('List').append(li);
    }
    describe();
  }
  function edit(r) {
    selected = r.id;
    cascade('Fibre', { ...r.product, direction: r.direction });
    field('Layer').value = r.layerKey; field('Face').value = r.face;
    for (const [k, v] of [['Width', r.widthMm], ['Count', r.count], ['Plies', r.plies], ['Gap', r.gapMm ?? 0], ['Edge', r.edgeMm ?? 0], ['Stress', r.stressMPa], ['Cap', r.capKN ?? '']]) {
      field(k).value = quantities[k] && v !== '' ? display(v, quantities[k]) : v;
    }
    manualStress = !!r.customStress;
    report(); say('Selected. Change properties and Apply, or choose another layer and Copy.'); hooks.draw();
  }
  function cancel() { mode = null; draft = null; field('Trace').classList.remove('armed'); field('Follow').classList.remove('armed'); }
  function begin(which) {
    if (!state.model || !product()) { say('Load or create an arch first.'); return; }
    const issues = reinforcementIssues(state.model, value(), state.system);
    if (issues.length) { say(issues.join(' ')); return; }
    hooks.disarm(); cancel(); selected = null; draft = []; mode = which;
    field(which === 'follow' ? 'Follow' : 'Trace').classList.add('armed');
    say(which === 'follow' ? 'Pick the start and end on the selected face.' : 'Click the polyline points; Finish or Enter commits it. Escape cancels.'); hooks.draw();
  }
  function facePath() {
    const m = state.model && modelInLayer(state.model, field('Layer').value);
    return (m?.joints ?? []).map((j) => j[field('Face').value === 'intrados' ? 'a' : 'b']);
  }
  function snap(point, axes) {
    const path = facePath(), px = axes.toPx(point);
    let best = null;
    for (let i = 1; i < path.length; i++) {
      const a = axes.toPx(path[i - 1]), b = axes.toPx(path[i]);
      const v = [b[0] - a[0], b[1] - a[1]], len = v[0] ** 2 + v[1] ** 2;
      if (!len) continue;
      let t = Math.max(0, Math.min(1, ((px[0] - a[0]) * v[0] + (px[1] - a[1]) * v[1]) / len));
      if (Math.hypot(px[0] - a[0], px[1] - a[1]) < 9) t = 0;
      else if (Math.hypot(px[0] - b[0], px[1] - b[1]) < 9) t = 1;
      const d = Math.hypot(px[0] - a[0] - t * v[0], px[1] - a[1] - t * v[1]);
      if (!best || d < best.d) best = { d, station: i - 1 + t,
        point: path[i - 1].map((v, k) => v + t * (path[i][k] - v)) };
    }
    return best?.d <= 14 ? best : null;
  }
  let startStation = null;
  function pick(point, axes) {
    if (!mode) return false;
    const hit = snap(point, axes);
    if (!hit && mode === 'follow') { say('Pick closer to the selected face.'); return true; }
    const p = hit?.point ?? point;
    if (mode === 'follow' && !draft.length) { startStation = hit.station; draft.push(p); }
    else if (mode === 'follow') {
      const path = facePath(), from = Math.min(startStation, hit.station), to = Math.max(startStation, hit.station);
      const middle = path.filter((_, i) => i > from + 1e-8 && i < to - 1e-8);
      draft = startStation <= hit.station ? [draft[0], ...middle, p] : [draft[0], ...middle.reverse(), p];
      finish();
    } else if (!draft.length || Math.hypot(...p.map((v, i) => v - draft.at(-1)[i])) > 1e-10) draft.push(p);
    hooks.draw(); return true;
  }
  function finish() {
    if (!mode) return;
    if (draft.length < 2) { say('At least two distinct points are required.'); return; }
    const r = value(draft.map((p) => [...p]));
    const issues = reinforcementIssues(state.model, r, state.system);
    if (issues.length) { say(issues.join(' ')); return; }
    state.model.reinforcements = [...strips(), r]; selected = r.id;
    cancel(); hooks.log(`Added ${r.product.system} reinforcement on ${r.face}, layer ${r.layerKey}`);
    hooks.changed(); report(); say('Strip saved. Enable Include reinforcement in the Heyman view to use it.');
  }
  function draw(axes) {
    axes.clipped((c) => {
      for (const r of [...strips(), ...(draft?.length ? [{ points: draft, face: field('Face').value, id: 'draft' }] : [])]) {
        if (r.enabled === false) continue;
        c.strokeStyle = r.face === 'intrados' ? '#006dba' : '#ae3b94'; c.lineWidth = r.id === selected ? 5 : 3;
        c.setLineDash(r.id === 'draft' ? [5, 4] : []); c.beginPath();
        r.points.forEach((p, i) => { const xy = axes.toPx(p); if (i) c.lineTo(...xy); else c.moveTo(...xy); }); c.stroke();
        for (const p of [r.points[0], r.points.at(-1)]) { c.beginPath(); c.arc(...axes.toPx(p), 3, 0, 2 * Math.PI); c.fillStyle = c.strokeStyle; c.fill(); }
      }
      c.setLineDash([]);
    });
  }
  for (const [name, next] of [['Fibre', 'Manufacturer'], ['Manufacturer', 'Product'], ['Product', 'Product']]) field(name).addEventListener('change', () => cascade(next));
  field('Direction').addEventListener('change', () => {
    manualStress = false; const p = product();
    field('Stress').value = p?.stressDirections.includes(field('Direction').value) && p.defaultStress != null ? display(p.defaultStress, 'stress') : '';
    describe();
  });
  for (const name of ['Width', 'Count', 'Plies', 'Gap', 'Edge', 'Stress', 'Cap']) field(name).addEventListener('input', () => { if (name === 'Stress') manualStress = true; describe(); });
  field('Layer').addEventListener('change', describe);
  field('Trace').addEventListener('click', () => begin('trace'));
  field('Follow').addEventListener('click', () => begin('follow'));
  field('Finish').addEventListener('click', finish);
  field('Cancel').addEventListener('click', () => { cancel(); say('Drawing cancelled.'); hooks.draw(); });
  for (const name of ['Update', 'Copy']) field(name).addEventListener('click', () => {
    const old = strips().find((r) => r.id === selected);
    if (!old) { say('Select a saved strip first.'); return; }
    const r = { ...value(old.points.map((p) => [...p])), enabled: old.enabled };
    const issues = reinforcementIssues(state.model, r, state.system);
    if (issues.length) { say(issues.join(' ')); return; }
    if (name === 'Copy') {
      if (r.layerKey === old.layerKey) { say('Choose a different target layer first.'); return; }
      r.id = `rf-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; state.model.reinforcements.push(r); selected = r.id;
    } else Object.assign(old, r);
    hooks.changed(); report(); say(name === 'Copy' ? 'Copied; check coverage in the target layer.' : 'Properties updated.');
  });
  return { report, draw, pick, finish, cancel, get picking() { return !!mode; },
    reset() { selected = null; cancel(); say(''); field('SearchStatus').textContent = ''; report(); },
    async init() {
      try { const response = await fetch('data/materials/frcm.json?v=20261208'); if (!response.ok) throw new Error(response.statusText); products = (await response.json()).products; cascade(); report(); }
      catch (e) { say(`Could not load the FRCM catalogue: ${e.message}`); }
    },
  };
}
