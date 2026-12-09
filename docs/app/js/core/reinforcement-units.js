import { SYSTEMS } from './units.js';

/** The catalogue and saved reinforcement records retain their explicit mm,
 * mm², MPa and kN fields. Every editable/readable quantity uses project units.
 * Conversion is confined to this boundary, so changing units never reinterprets
 * a saved material or changes its physical tensile capacity. */
export function reinforcementUnits(system = 'SI') {
  const s = SYSTEMS[system];
  const length = 1e-3 / s.length.toBase;
  return {
    length: { label: s.length.label, factor: length },
    area: { label: `${s.length.label}²`, factor: length * length },
    force: { label: s.force.label, factor: 1000 / s.force.toBase },
    stress: { label: s.stress.label, factor: 1e6 * s.length.toBase ** 2 / s.force.toBase },
  };
}
export const reinforcementToProject = (value, quantity, system) => value * reinforcementUnits(system)[quantity].factor;
export const reinforcementFromProject = (value, quantity, system) => value / reinforcementUnits(system)[quantity].factor;
export function reinforcementFormat(value, quantity, system, precision = 5) {
  return `${reinforcementToProject(value, quantity, system).toPrecision(precision)} ${reinforcementUnits(system)[quantity].label}`;
}
