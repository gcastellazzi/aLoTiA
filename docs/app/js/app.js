import { installContextHelp } from './render/context-help.js';
import { reinforcementControls, drawReinforcedSection } from './render/reinforcement-controls.js?v=20261209-project-units';
import { compositeSurfaces, splitStripFaces } from './render/reinforcement-solid.js?v=20261209-project-units';
import { jointReinforcements, sectionPoint, reinforcedAssessment, reinforcedDomain,
  findReinforcedLine } from './core/reinforcement.js?v=20261209-project-units';
import { settlementMotion, settlementTransforms } from './core/settlement.js';
import { figureFont, setFigureFont } from './render/fonts.js';
/**
 * aLOTofImaginArches, in the browser.
 *
 * Wiring only: the mechanics lives in js/core, the drawing in js/render. This
 * file loads an example, keeps one piece of state, and redraws.
 */

import { Axes } from './render/axes.js';
import { drawScaleBar } from './render/scalebar.js';
import { warpToQuad } from './render/warp.js';
import {
  drawBlocks, drawThrustLine, drawCable, drawWeights, drawSupports,
  drawForcePolygon, drawArrow, drawReactionLabel, drawThrustLabels, labelStride,
  drawHinges, drawMacroBlocks, drawMechanism, drawCentres,
  drawEnds, drawPreliminary, drawNotice, wrapText,
  drawJointCell, drawBlockEquilibrium, APPLIED_FORCE_COLOUR,
} from './render/draw.js?v=20261111-regions';
import {
  bounds, area as signedAreaOf, piecesOf, pointInPolygon,
} from './core/geometry.js?v=20261111-regions';
import {
  forcePolygon, funicular, poleFromForcePolygon, hangingCable, jointCrossings,
  jointForces,
  freeThrustLine, poleForEnds, thrustRangeFactor,
} from './core/statics.js';
import { blockRole, REGION_ROLES, REGION_ROLE_LABELS } from './core/region-roles.js';
import { regionBodyAssignments, regionMotionGeometry } from './core/region-motion.js';
import { regionLoads, subdivideLoadRegion } from './core/region-loads.js?v=20261111-load-follow';
import { boundaryConstraints, boundaryCollision } from './core/region-boundaries.js?v=20261112-settlement';
import { EQUIVALENT_LAYER, equivalentLayer } from './core/equivalent-layer.js?v=20261111-regions';
import { blockZ, blockLayerKey, zKey, layersOf, modelInLayer, forcesInLayer, layerReferenceWidth, solveLayer } from './core/layers.js?v=20261112-joints';
import { referenceChord, angleForChord, normalAngle, angularLayerForBlock, angularBlockProperties, radialExtent, angularPeriod } from './core/poleni-layers.js';
import { fromExample, poleOf, consistency } from './core/model.js';
import {
  blocksBetween, checkTrace, weighBlocks, centroidsOf, springings,
  normalCutsPreview,
} from './core/trace.js';
import { jointsFromBlocks, contactJoint } from './core/joints.js?v=20261112-joints';
import {
  blocksLike, circularRing, circularRingThroughPoints, betweenEnds,
} from './core/blocks.js';
import {
  SYSTEMS, unitsPerPixel, scaleModel, format, archDimensions,
  convertModel, conversionFactors,
} from './core/units.js?v=20261209-project-units';

import {
  serialise, deserialise, suggestedName, FORMAT,
} from './core/persist.js?v=20261209-project-units';
import { abaqusInput, layerAbutments } from './core/abaqus.js?v=20261126-z-export';
import {
  multiplierInput, mechanismMultiplier, minimumMultiplier, rotationCentres,
} from './core/multiplier.js?v=20261111-regions';
import {
  parseNotes, toggleWrap, setBlockStyle, insertLink,
} from './core/notes.js';
import {
  bestLineForThrust, constrainedLine, collapseRange, analyse, imposedBand,
  displacedConfiguration, displaced, freezeBranch, lineWithFrozenBranch, hingeAt, bodies, bodyOfBlock,
} from './core/mechanism.js?v=20261208-frcm';
import {
  ringStudySamples, ringBands, thicknesses, heymanPoint, heymanDomain, thirdMiddleBand,
  heymanGeometricalSafety,
} from './core/study.js';
import {
  defaultAxis, luneWeights, solids, widthRange, endParallels, wholeDome,
} from './core/dome.js?v=20261111-regions';
import { cutRadially, blockCentroid, blockArea } from './core/profile.js';
import {
  frame, projectedBounds, solidCentre, recenteredSolids,
  drawSolids, drawAxis, drawReferenceFrame, parallels, drawParallels,
} from './render/solid.js?v=20261209-project-units';

const DATA = 'data/examples/';

const el = (id) => document.getElementById(id);
const ui = {
  tabReinforcement: el('tabReinforcement'), paneReinforcement: el('paneReinforcement'),
  includeReinforcement: el('includeReinforcement'), heymanControls: el('heymanControls'),
  rfFibre: el('rfFibre'), rfManufacturer: el('rfManufacturer'), rfProduct: el('rfProduct'),
  rfDirection: el('rfDirection'), rfProductInfo: el('rfProductInfo'), rfWidth: el('rfWidth'),
  rfCount: el('rfCount'), rfPlies: el('rfPlies'), rfStress: el('rfStress'), rfCap: el('rfCap'),
  rfGap: el('rfGap'), rfEdge: el('rfEdge'), rfLayout: el('rfLayout'),
  rfWidthLabel: el('rfWidthLabel'), rfGapLabel: el('rfGapLabel'), rfEdgeLabel: el('rfEdgeLabel'),
  rfStressLabel: el('rfStressLabel'), rfCapLabel: el('rfCapLabel'),
  showCompositeStrips: el('showCompositeStrips'), solidCompositeLegend: el('solidCompositeLegend'),
  solidCompositeStatus: el('solidCompositeStatus'),
  rfCapacity: el('rfCapacity'), rfLayer: el('rfLayer'), rfFace: el('rfFace'), rfTrace: el('rfTrace'),
  rfFollow: el('rfFollow'), rfFinish: el('rfFinish'), rfCancel: el('rfCancel'), rfStatus: el('rfStatus'),
  rfList: el('rfList'), rfUpdate: el('rfUpdate'), rfCopy: el('rfCopy'), rfFind: el('rfFind'),
  rfRange: el('rfRange'), rfSearchStatus: el('rfSearchStatus'),
  poleniLayerControls: el('poleniLayerControls'), poleniLayerSelect: el('poleniLayerSelect'),
  poleniStart: el('poleniStart'), poleniWidthMode: el('poleniWidthMode'),
  poleniRadius: el('poleniRadius'), poleniChord: el('poleniChord'),
  poleniRadiusLabel: el('poleniRadiusLabel'), poleniChordLabel: el('poleniChordLabel'),
  applyAngularLayer: el('applyAngularLayer'), activatePoleniLayers: el('activatePoleniLayers'),
  repeatAngularLayer: el('repeatAngularLayer'), repeatAngularCount: el('repeatAngularCount'),
  forceLayerLabel: el('forceLayerLabel'), angularStatus: el('angularStatus'), layerHeading: el('layerHeading'), blockLayerHeader: el('blockLayerHeader'), blockWidthHeader: el('blockWidthHeader'),
  profileSnap: el('profileSnap'),
  regionRole: el('regionRole'), regionStatus: el('regionStatus'),
  regionMotionStatus: el('regionMotionStatus'), cutLoadRegion: el('cutLoadRegion'),
  blockZ: el('blockZ'), zValues: el('zValues'), blockZLabel: el('blockZLabel'),
  lotLayer: el('lotLayer'), overlayLayer: el('overlayLayer'), overlayLayerRow: el('overlayLayerRow'),
  normalizedThrust: el('normalizedThrust'), normalizedThrustRow: el('normalizedThrustRow'),
  normalizedThrustLabel: el('normalizedThrustLabel'), layerStatus: el('layerStatus'),
  layerResults: el('layerResults'), forceLayer: el('forceLayer'),
  example: el('example'), meta: el('meta'), warn: el('warn'),
  newWork: el('newWork'),
  snapshotMain: el('snapshotMain'), snapshotAll: el('snapshotAll'),
  figureFonts: el('figureFonts'),
  scaleSource: el('scaleSource'),
  thrust: el('thrust'), thrustValue: el('thrustValue'), reset: el('reset'),
  doubleThrustRange: el('doubleThrustRange'),
  startPos: el('startPos'), startValue: el('startValue'),
  split: el('split'), splitValue: el('splitValue'),
  saveState: el('saveState'), loadState: el('loadState'),
  stateFile: el('stateFile'), saveStatus: el('saveStatus'),
  showImage: el('showImage'), showBlocks: el('showBlocks'),
  showWeights: el('showWeights'), showThrust: el('showThrust'),
  showCable: el('showCable'), showLabels: el('showLabels'),
  showRays: el('showRays'), showReactions: el('showReactions'),
  showConstruction: el('showConstruction'),
  showMech: el('showMech'),
  showScale: el('showScale'),
  showTraceGuides: el('showTraceGuides'),
  showBlockConstruction: el('showBlockConstruction'),
  showCalibration: el('showCalibration'),
  showGroups: el('showGroups'),
  mechOn: el('mechOn'), mechVerdict: el('mechVerdict'),
  mechCount: el('mechCount'), mechBand: el('mechBand'),
  mechAmpLabel: el('mechAmpLabel'),
  settlementSupport: el('settlementSupport'), settlementDx: el('settlementDx'), settlementDy: el('settlementDy'),
  settlementApply: el('settlementApply'), settlementReset: el('settlementReset'), settlementUnits: el('settlementUnits'),
  settlementOn: el('settlementOn'), settlementPick: el('settlementPick'), settlementUse: el('settlementUse'),
  settlementClear: el('settlementClear'), settlementStatus: el('settlementStatus'), settlementAssigned: el('settlementAssigned'),
  mechAmp: el('mechAmp'), goHmin: el('goHmin'), goHmax: el('goHmax'),
  full3D: el('full3D'),
  abaqusLateral: el('abaqusLateral'),
  equivalentSelect: el('equivalentSelect'), equivalentStatus: el('equivalentStatus'),
  alphaFind: el('alphaFind'), alphaPick: el('alphaPick'), alphaClear: el('alphaClear'),
  alphaShow: el('alphaShow'), alphaResult: el('alphaResult'), alphaDetail: el('alphaDetail'),
  poleni: el('poleni'), domeAngle: el('domeAngle'), domeAxis: el('domeAxis'),
  pickAxis: el('pickAxis'), domeStatus: el('domeStatus'),
  tabForce: el('tabForce'), tabSolid: el('tabSolid'),
  tabHeyman: el('tabHeyman'), tabRadius: el('tabRadius'),
  tabNotes: el('tabNotes'), tabLog: el('tabLog'),
  noteBold: el('noteBold'), noteEmph: el('noteEmph'), noteUnder: el('noteUnder'),
  noteLink: el('noteLink'), noteStyle: el('noteStyle'),
  noteEdit: el('noteEdit'), noteEditTools: el('noteEditTools'),
  notesRead: el('notesRead'),
  tabBlockTable: el('tabBlockTable'), blockTablePane: el('blockTablePane'),
  groupList: el('groupList'), addGroup: el('addGroup'),
  tableFilter: el('tableFilter'), blockTable: el('blockTable'),
  tableStatus: el('tableStatus'),
  notesPane: el('notesPane'), logPane: el('logPane'),
  projectNotes: el('projectNotes'), projectLog: el('projectLog'),
  radiusMetric: el('radiusMetric'),
  radiusStudyMethod: el('radiusStudyMethod'),
  radiusSampleControls: el('radiusSampleControls'),
  radiusByWeight: el('radiusByWeight'), radiusByThrust: el('radiusByThrust'),
  radiusByThrustRatio: el('radiusByThrustRatio'),
  radiusASteps: el('radiusASteps'), radiusBSteps: el('radiusBSteps'),
  radiusNSteps: el('radiusNSteps'), radiusTriStep: el('radiusTriStep'),
  radiusBand: el('radiusBand'), radiusBandFrom: el('radiusBandFrom'),
  radiusBandTo: el('radiusBandTo'), radiusBandSteps: el('radiusBandSteps'),
  plotStatus: el('plotStatus'),
  sideCaption: el('sideCaption'),
  tabGeom: el('tabGeom'), tabLot: el('tabLot'), tabMech: el('tabMech'),
  paneGeom: el('paneGeom'), paneLot: el('paneLot'), paneMech: el('paneMech'),
  thrustM: el('thrustM'), thrustValueM: el('thrustValueM'),
  thrustP: el('thrustP'), thrustValueP: el('thrustValueP'),
  forceConstruction: el('forceConstruction'),
  forceConstructionStep: el('forceConstructionStep'),
  forceConstructionStatus: el('forceConstructionStatus'),
  showEquilibrium: el('showEquilibrium'),
  showCable2: el('showCable2'), cableWeights: el('cableWeights'),
  thrustWidth: el('thrustWidth'),
  imposeEnds: el('imposeEnds'), pickA: el('pickA'), pickB: el('pickB'),
  endsStatus: el('endsStatus'),
  imposeEnds2: el('imposeEnds2'), pickA2: el('pickA2'), pickB2: el('pickB2'),
  traceProfile: el('traceProfile'), clearProfiles: el('clearProfiles'),
  pickCutCentre: el('pickCutCentre'), nCuts: el('nCuts'),
  cutProfile: el('cutProfile'), profileStatus: el('profileStatus'),
  nSides: el('nSides'), addBlock: el('addBlock'),
  showJoints: el('showJoints'), admissible: el('admissible'),
  flipY: el('flipY'),
  imageFile: el('imageFile'), traceInner: el('traceInner'),
  imageRealWidth: el('imageRealWidth'), imageRealHeight: el('imageRealHeight'),
  imageAspectLocked: el('imageAspectLocked'), imageLockIcon: el('imageLockIcon'),
  applyImageSize: el('applyImageSize'), pickImageRef: el('pickImageRef'),
  imageRefLength: el('imageRefLength'), applyImageRefScale: el('applyImageRefScale'),
  imagePerspectiveV: el('imagePerspectiveV'), imagePerspectiveH: el('imagePerspectiveH'),
  resetImagePerspective: el('resetImagePerspective'),
  traceOuter: el('traceOuter'), traceHint: el('traceHint'),
  nBlocks: el('nBlocks'), traceCountLabel: el('traceCountLabel'),
  traceStagger: el('traceStagger'), traceStaggerPercent: el('traceStaggerPercent'),
  traceStaggerRow: el('traceStaggerRow'),
  traceThicknessBlocks: el('traceThicknessBlocks'),
  traceThicknessRow: el('traceThicknessRow'), traceThicknessHint: el('traceThicknessHint'),
  traceCutMode: el('traceCutMode'), subnormalWidth: el('subnormalWidth'),
  subnormalWidthRow: el('subnormalWidthRow'),
  subnormalWidthLabel: el('subnormalWidthLabel'),
  gamma: el('gamma'), thick: el('thick'),
  ringRi: el('ringRi'), ringTri: el('ringTri'), ringN: el('ringN'),
  makeRing: el('makeRing'), ringStatus: el('ringStatus'),
  pickInnerArc: el('pickInnerArc'), pickOuterArc: el('pickOuterArc'),
  threePointN: el('threePointN'),
  makeThreePointRing: el('makeThreePointRing'),
  clearThreePointRing: el('clearThreePointRing'),
  threePointRingStatus: el('threePointRingStatus'),
  thickLabel: el('thickLabel'),
  makeBlocks: el('makeBlocks'), clearTrace: el('clearTrace'),
  traceStatus: el('traceStatus'), gammaLabel: el('gammaLabel'),
  gammaTarget: el('gammaTarget'), thickTarget: el('thickTarget'),
  clearTarget: el('clearTarget'), clearBlocks: el('clearBlocks'),
  groupStatus: el('groupStatus'),
  forceMag: el('forceMag'), forceMagX: el('forceMagX'),
  forceLabel: el('forceLabel'), forceLabelX: el('forceLabelX'),
  addForce: el('addForce'), clearForces: el('clearForces'),
  forceList: el('forceList'),
  exportAbaqus: el('exportAbaqus'),
  abaqusRefine: el('abaqusRefine'), abaqusSupports: el('abaqusSupports'),
  abaqusLayerContact: el('abaqusLayerContact'), abaqusDepthMesh: el('abaqusDepthMesh'),
  abaqusAlphaMax: el('abaqusAlphaMax'), abaqusAlphaDirection: el('abaqusAlphaDirection'),
  abaqusStatus: el('abaqusStatus'),
  system: el('system'), pickRef: el('pickRef'), refLength: el('refLength'),
  applyScale: el('applyScale'), scaleStatus: el('scaleStatus'),
  measureDistance: el('measureDistance'),
  clearMeasurements: el('clearMeasurements'), measureStatus: el('measureStatus'),
};

const mainAx = new Axes(el('main'), { equal: true, yUp: true });
const forceAx = new Axes(el('force'), { equal: true, yUp: true });
const plotAx = new Axes(el('plot'), { equal: false, yUp: true, fontScale: 1.3 });
// The block view lives on its own canvas, sharing the pane with the force
// polygon. Its "data" coordinates are the screen plane of the projection, so
// equal scales there mean the solid is drawn without distortion.
const solidAx = new Axes(el('solid'), { equal: true, yUp: true, margin: [8, 8, 8, 8] });
mainAx.xlabel = 'x';
mainAx.ylabel = 'y';
forceAx.title = 'Force polygon';
forceAx.xlabel = 'Horizontal component';
forceAx.ylabel = 'Vertical component';
plotAx.title = 'Plots';

/** Everything the drawing depends on. */
const state = {
  reinforcementEnabled: false,
  showCompositeStrips: true,
  model: null,
  layers: { selection: 'all', overlayLayer: null, settings: {}, normalizedBase: null, overlayThrust: 50 },
  layerContext: null, layerSolutions: [],
  image: null,
  imageData: null,
  fitAfterImageLoad: false,
  imagePerspective: { vertical: 0, horizontal: 0 },
  basePole: null,   // the pole as saved: thrust slider is relative to it
  thrustRangeMax: 5,
  mech: null,       // the hinge analysis, when the mechanism tab is driving
  // The activation multiplier: the minimum in each direction, the hinges
  // picked by hand and their result, which of them is shown, and the model
  // they were computed for.
  alpha: null,
  band: null,       // the two collapse thrusts, once computed
  camera: { az: -45, el: 30 },   // the 3-D viewpoint, in degrees
  ends: { A: null, B: null, picking: null, construction: null },
  // Whole-profile tracing: closed outlines, the centre the cuts radiate from,
  // and the free-hand block being drawn.
  profiles: { list: [], current: null, centre: null, picking: false },
  newBlock: null,
  solidBounds: null,             // its projected extent, for the fit buttons
  bandKey: null,    // what the band was computed for
  beyondBand: 0,    // +1 held at H max, -1 at H min, 0 inside the band
  spanKept: null,   // which blocks the imposed ends leave carrying the line
  fpKinds: null,    // the same load kinds as the force polygon now being drawn
  imposedRange: null,  // the thrust band of the imposed-ends family
  imposedKey: null,
  constructionStep: 0,
  constructionKey: null,
  selectedJoint: null,
  selectedEquilibriumBlock: null,
  thicknessStudy: null,
  ringStudySource: null,
  // The two admissible bands against thickness -- the published figure, run by
  // the tool. Held apart from `thicknessStudy`, which is the scatter of states
  // the student has actually visited: one is computed, the other is a record.
  thicknessBands: null,
  ringAuto: false,
  visibleStudyTris: [],
  radiusStudyMethod: 'couplet',
  radiusMetric: 'weight',
  showSolidAxes: false,
  solidAlign: 'center',
  frozenBranch: null,
  notes: '',
  log: [],
  snap: null,       // the corner a click would land on, while a block is drawn
  selectedBlock: null,   // the row of the block table the drawing is showing
  notesEditing: false,   // the notes open on the reading of them, not the markers
  tableFilter: 'all',
  pole: null,
  fp: null,
  lot: null,
  consistent: null,
  // Tracing: the two curves the user is drawing, and which one is armed.
  trace: { inner: [], outer: [], armed: null, cursor: null },
  threePointRing: { inner: [null, null, null], outer: [null, null, null], picking: null },
  // Scale: the two picked reference points, and the system in force.
  ref: { points: [], picking: false },
  // Dimensions added after calibration. The picked endpoints stay in model
  // coordinates, so their displayed value follows zoom and unit conversion.
  measurements: { items: [], draft: [], picking: false },
  system: 'SI',
  // Applied point loads: where they act, how big, and whether we are placing.
  forces: { points: [], magnitudes: [], x: [], bases: [], placing: false },
};

const GROUP_COLOURS = [
  '#8ecae6', '#ffb703', '#90be6d', '#f28482', '#b8a1e3', '#80cbc4',
  '#f6bd60', '#a3b18a', '#cdb4db', '#adb5bd',
];

const reinforcementEditor = reinforcementControls(ui, state, {
  layerLabel, draw, log: appendLog,
  changed() { state.plotFitKey = null; recompute(); fitForceView(); draw(); },
  disarm() {
    if (state.trace) state.trace.armed = null;
    state.profiles.current = null; state.profiles.picking = false;
    state.newBlock = null; state.forces.placing = false; state.ends.picking = null;
    state.ref.picking = false; state.measurements.picking = false; state.threePointRing.picking = null;
    state.pickingAxis = false;
  },
});

function reinforcementActive() {
  return state.reinforcementEnabled && !ui.poleni.checked && !angularMode()
    && state.layers.selection !== EQUIVALENT_LAYER && !ui.mechOn.checked && !ui.showMech.checked;
}
function reinforcementCapacities(m = analysisModel(), key = editingLayer()) {
  return jointReinforcements(m, state.model, key, state.system);
}
function currentReinforcedAssessment(m = analysisModel(), fp = state.fp, crossings = state.crossings, key = editingLayer()) {
  return reinforcedAssessment(m, fp, crossings, reinforcementCapacities(m, key));
}
function reinforcementMode(enabled) {
  state.reinforcementEnabled = !!enabled;
  ui.includeReinforcement.checked = !!enabled;
  ui.startPos.min = enabled ? '-100' : '0'; ui.startPos.max = enabled ? '200' : '100';
  ui.startPos.step = enabled ? 'any' : '1'; ui.split.step = enabled ? 'any' : '1';
  ui.split.min = enabled ? '0' : '5'; ui.split.max = enabled ? '100' : '95';
  for (const slider of [ui.thrust, ui.thrustM, ui.thrustP]) slider.step = enabled ? 'any' : '0.01';
  if (enabled) {
    ui.mechOn.checked = false; ui.showMech.checked = false; state.mech = null; state.alpha = null;
    ui.settlementOn.checked = false; state.frozenBranch = null;
  }
  state.plotFitKey = null;
}
function reinforcedStart(s) {
  ui.startPos.min = String(Math.min(0, Math.floor(s * 100)));
  ui.startPos.max = String(Math.max(100, Math.ceil(s * 100)));
  ui.startPos.value = String(s * 100);
}

/** Search only the static family; no hinge or kinematic state is inferred from
 * a reinforced domain boundary. Overlay searches keep exactly one common H/b. */
async function searchReinforcement(range = false) {
  if (!state.model?.blocks?.length || state.model.frame?.coordinates !== 'physical') {
    ui.rfSearchStatus.textContent = 'Create and calibrate the arch first.'; return;
  }
  if (angularMode() || ui.poleni.checked || state.layers.selection === EQUIVALENT_LAYER) {
    ui.rfSearchStatus.textContent = 'Select one Z layer, combined layers or superimposed Z curves. Poleni and equivalent mechanism layers are outside this prototype.'; return;
  }
  reinforcementMode(true); recompute();
  const signature = () => JSON.stringify([state.model, state.forces, state.system, state.layers.selection,
    state.layers.overlayLayer, state.ends.A, state.ends.B, ui.thrust.value, ui.startPos.value, ui.split.value, ui.imposeEnds.checked]);
  const originalSignature = signature();
  const overlay = state.layers.selection === 'overlay';
  const contexts = overlay ? state.layerSolutions.map((r) => ({ model: r.model, key: r.key,
    forces: forcesInLayer(state.regionAnalysis.forces, r.key, state.model), width: r.t,
    settings: { ...state.layers.settings[r.key] } })) : [{ model: analysisModel(), key: editingLayer(),
    forces: analysisForces(), width: 1, settings: { A: state.ends.A, B: state.ends.B,
      imposed: ui.imposeEnds.checked, startPos: Number(ui.startPos.value), split: Number(ui.split.value) } }];
  if (!contexts.length || contexts.some((c) => c.model.analysisIssue || !c.model.joints?.length)) {
    ui.rfSearchStatus.textContent = 'A structural joint chain is required in every selected layer.'; return;
  }
  for (const c of contexts) { c.seq = blocksLike(c.model, c.forces); c.capacities = reinforcementCapacities(c.model, c.key); }
  const base = overlay ? state.layers.normalizedBase : analysisBasePole()?.[0];
  const current = overlay ? base * thrustRangeFactor(ui.thrust.value, state.thrustRangeMax) : Math.abs(state.pole?.[0]);
  if (!(base > 0) || !(current > 0)) { ui.rfSearchStatus.textContent = 'No equilibrium family available.'; return; }
  const solve = (value) => contexts.map((c) => {
    const H = value * c.width;
    if (c.settings.imposed && c.settings.A && c.settings.B) {
      const got = solveLayer(c.model, c.forces, c.settings, H);
      return got.lot ? { ...got, ...reinforcedAssessment(c.model, got.fp, got.crossings, c.capacities) } : null;
    }
    const total = c.seq.weights.reduce((s, v) => s + forceY(v), 0);
    return findReinforcedLine(c.model, c.seq, H / total, c.capacities);
  });
  const fits = (rows) => rows.length > 0 && rows.every((r) => r && r.clearance >= -1e-8);
  ui.rfFind.disabled = true; ui.rfRange.disabled = true;
  ui.rfSearchStatus.textContent = 'Searching reinforced equilibrium…';
  await new Promise((resolve) => setTimeout(resolve, 20));
  try {
    let chosen = current, rows = solve(current), band = null;
    if (range) {
      const lo = base / state.thrustRangeMax, hi = base * state.thrustRangeMax;
      let seed = fits(rows) ? current : null;
      for (let i = 0; i <= 40 && seed === null; i++) {
        const value = lo + (hi - lo) * i / 40;
        if (fits(solve(value))) seed = value;
        if (i % 4 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
      }
      if (seed === null) { ui.rfSearchStatus.textContent = 'No admissible state found by the numerical scan within the current H slider limits. This is not a proof of non-existence.'; return; }
      const edge = async (good, bad) => {
        if (fits(solve(bad))) return bad;
        for (let i = 0; i < 17; i++) {
          const middle = (good + bad) / 2;
          if (fits(solve(middle))) good = middle; else bad = middle;
          if (i % 4 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
        }
        return good;
      };
      band = { min: await edge(seed, lo), max: await edge(seed, hi), lo, hi };
      chosen = (band.min + band.max) / 2; rows = solve(chosen);
      if (!fits(rows)) { chosen = seed; rows = solve(chosen); }
    }
    if (!fits(rows)) {
      ui.rfSearchStatus.textContent = contexts.some((c) => c.settings.imposed)
        ? 'The imposed A–B family is not admissible at this H. Use the H-range search.'
        : 'No admissible line found at this H. Try the H-range search or revise coverage/capacity.';
      return;
    }
    if (signature() !== originalSignature || !state.reinforcementEnabled) {
      ui.rfSearchStatus.textContent = 'The model or controls changed during the search. Run the search again.'; return;
    }
    setThrustSlider(50 + 50 * Math.log(chosen / base) / Math.log(state.thrustRangeMax));
    if (overlay) state.layers.overlayThrust = Number(ui.thrust.value);
    contexts.forEach((c, i) => {
      if (rows[i].s == null) return;
      if (overlay) state.layers.settings[c.key] = { ...c.settings, mechOn: false, startPos: rows[i].s * 100, split: rows[i].split * 100 };
      else { reinforcedStart(rows[i].s); ui.split.value = String(rows[i].split * 100); }
    });
    if (overlay) restoreLayer();
    recompute(); fitForceView(); state.plotFitKey = null;
    if (state.selectedJoint === null) state.selectedJoint = 0;
    showSide('heyman'); draw();
    const unit = overlay ? `${SYSTEMS[state.system].force.label}/${SYSTEMS[state.system].length.label}` : SYSTEMS[state.system].force.label;
    ui.rfSearchStatus.textContent = band
      ? `${overlay ? 'Common H/b' : 'H'} interval ≈ ${band.min.toPrecision(5)}–${band.max.toPrecision(5)} ${unit}; showing ${chosen.toPrecision(5)}. Scan limits: ${band.lo.toPrecision(4)}–${band.hi.toPrecision(4)}; an edge at a scan limit is truncated. Ideal bond; static admissibility only.`
      : `Admissible equilibrium found at ${overlay ? 'common H/b' : 'H'} = ${chosen.toPrecision(5)} ${unit}. Ideal bond.`;
  } catch (e) { ui.rfSearchStatus.textContent = `Search unavailable: ${e.message}`; }
  finally { ui.rfFind.disabled = false; ui.rfRange.disabled = false; }
}

ui.rfFind.addEventListener('click', () => searchReinforcement(false));
ui.rfRange.addEventListener('click', () => searchReinforcement(true));
ui.includeReinforcement.addEventListener('change', () => {
  if (ui.includeReinforcement.checked && (state.model?.frame?.coordinates !== 'physical'
    || ui.poleni.checked || angularMode() || state.layers.selection === EQUIVALENT_LAYER)) {
    ui.includeReinforcement.checked = false;
    ui.rfStatus.textContent = 'Reinforcement requires calibrated Z-layer geometry. Select a Z layer or combined / superimposed Z curves.';
    showPanel('reinforcement'); return;
  }
  reinforcementMode(ui.includeReinforcement.checked); recompute(); draw();
});

function clearPlotState({ keepStudy = false } = {}) {
  state.selectedJoint = null;
  // The row the table had picked out belonged to the arch that was on screen.
  state.selectedBlock = null;
  state.selectedEquilibriumBlock = null;
  state.frozenBranch = null;
  if (!keepStudy) {
    state.thicknessStudy = null;
    state.ringStudySource = null;
    stopBandStudy();
    state.ringAuto = false;
    state.visibleStudyTris = [];
  }
}

/**
 * Turn the notes into elements.
 *
 * NOTHING HERE PARSES HTML, and that is the whole of the safety argument. The
 * text arrives from a session file, which is something one student hands
 * another; `parseNotes` returns a description and every piece of it is put on
 * the page with `textContent`, so a note containing a tag renders as a note
 * containing a tag. The one attribute that is written from the text is a link's
 * address, and `safeHref` has already decided that it is one of three schemes.
 */
function renderNotes() {
  const host = ui.notesRead;
  host.innerHTML = '';
  const blocks = parseNotes(state.notes ?? '');
  let list = null;

  const paint = (el, spans) => {
    for (const s of spans) {
      let node = document.createTextNode(s.text);
      const wrap = (tag) => {
        const e = document.createElement(tag);
        e.append(node);
        node = e;
      };
      if (s.underline) wrap('u');
      if (s.emph) wrap('em');
      if (s.bold) wrap('strong');
      if (s.href) {
        const a = document.createElement('a');
        a.href = s.href;
        a.target = '_blank';
        // Without this the page opened can reach back through `window.opener`.
        a.rel = 'noopener noreferrer';
        a.append(node);
        node = a;
      }
      el.append(node);
    }
  };

  for (const b of blocks) {
    if (b.kind === 'bullet') {
      if (!list) { list = document.createElement('ul'); host.append(list); }
      const li = document.createElement('li');
      paint(li, b.spans);
      list.append(li);
      continue;
    }
    list = null;
    if (b.kind === 'blank') {
      const p = document.createElement('p');
      p.className = 'blank';
      host.append(p);
      continue;
    }
    const tag = b.kind === 'title' ? 'h1' : b.kind === 'heading' ? 'h2' : 'p';
    const el2 = document.createElement(tag);
    paint(el2, b.spans);
    host.append(el2);
  }

  if (!blocks.some((b) => b.spans.length)) {
    const p = document.createElement('p');
    p.className = 'blank';
    p.textContent = 'nothing written yet — press Edit, or double-click here';
    p.style.color = 'var(--muted)';
    p.style.fontStyle = 'italic';
    host.append(p);
  }
}

/**
 * Reading or writing.
 *
 * READING IS THE DEFAULT, because that is what notes are for most of the time:
 * they are written once and read on every reopening, by whoever the file was
 * handed to. Opening on the markers would show a reader the machinery instead
 * of the note. The tools appear only while writing, so the strip is quiet the
 * rest of the time.
 */
function showNotesEditing(on) {
  state.notesEditing = on;
  ui.projectNotes.hidden = !on;
  ui.notesRead.hidden = on;
  ui.noteEditTools.hidden = !on;
  ui.noteEdit.textContent = on ? 'Done' : 'Edit';
  ui.noteEdit.classList.toggle('on', on);
  ui.noteEdit.title = on
    ? 'stop writing and read it as it will be read'
    : 'write, with the markers and the tools for them';
  if (on) ui.projectNotes.focus();
  else renderNotes();
}

/**
 * Put a marker in, and give the textarea back its selection.
 *
 * The selection matters more than it looks: a button that leaves the cursor at
 * the end of the document turns writing into a hunt for where you were.
 */
function editNotes(fn) {
  const t = ui.projectNotes;
  const got = fn(t.value, t.selectionStart, t.selectionEnd);
  t.value = got.text;
  state.notes = got.text;
  t.focus();
  t.setSelectionRange(got.start, got.end);
}

function syncProjectText() {
  ui.projectNotes.value = state.notes ?? '';
  if (!state.notesEditing) renderNotes();
  ui.projectLog.value = (state.log ?? []).join('\n');
  ui.projectLog.scrollTop = ui.projectLog.scrollHeight;
}

function appendLog(message) {
  const text = String(message ?? '').trim();
  if (!text) return;
  const stamp = new Date().toISOString().slice(0, 19).replace('T', ' ');
  state.log = [...(state.log ?? []), `${stamp}  ${text}`];
  syncProjectText();
}

function groupColour(index) {
  return GROUP_COLOURS[index % GROUP_COLOURS.length];
}

function rgbFromHex(hex, fallback = [196, 156, 110]) {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(String(hex ?? '').trim());
  if (!m) return fallback;
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
}

function groupName(method, index) {
  const names = {
    draw: 'Drawn blocks',
    trace: 'Trace intrados/extrados',
    three: '3-point circular arch',
    ring: 'Parametric circular arch',
    profile: 'Traced profile',
    imported: 'Imported/example blocks',
  };
  return `${names[method] ?? 'Group'} ${index + 1}`;
}

/** The full model remains editable; mechanics sees only the selected XY section. */
function analysisModel() {
  return state.layerContext?.source === state.model ? state.layerContext.model : state.model;
}
function analysisForces() {
  return state.layerContext?.source === state.model ? state.layerContext.forces : state.forces;
}
function editingLayer() {
  return state.layers.selection === 'overlay' ? state.layers.overlayLayer : state.layers.selection;
}
function layerLabel(z) {
  const l = state.model?.poleniLayers?.find((l) => l.id === z);
  if (l) return `${Number(l.startAngle.toPrecision(4))}° → ${Number((l.startAngle + l.angleDeg).toPrecision(4))}° · ${l.mode === 'rib' ? 'rib' : 'tapered'}`;
  return `Z = ${Number(z).toPrecision(4)} ${SYSTEMS[state.system].length.label}`;
}
function rememberLayer() {
  const key = editingLayer();
  if (key == null) return;
  const old = state.layers.settings[key] ?? {};
  state.layers.settings[key] = {
    ...old, A: state.ends.A ? [...state.ends.A] : null,
    B: state.ends.B ? [...state.ends.B] : null, imposed: ui.imposeEnds.checked,
    startPos: Number(ui.startPos.value), split: Number(ui.split.value),
    thrust: state.layers.selection === 'overlay' ? (old.thrust ?? 50) : Number(ui.thrust.value),
    mechOn: ui.mechOn.checked,
  };
  if (state.layers.selection === 'overlay') state.layers.overlayThrust = Number(ui.thrust.value);
}
function restoreLayer() {
  const s = state.layers.settings[editingLayer()] ?? {};
  state.ends = { A: s.A ?? null, B: s.B ?? null, picking: null, construction: null };
  ui.imposeEnds.checked = !!s.imposed;
  ui.imposeEnds2.checked = !!s.imposed;
  if (state.reinforcementEnabled) reinforcedStart((s.startPos ?? 50) / 100);
  else ui.startPos.value = String(s.startPos ?? 50);
  ui.split.value = String(s.split ?? 50);
  ui.mechOn.checked = !state.reinforcementEnabled && !!s.mechOn;
  setThrustSlider(state.layers.selection === 'overlay'
    ? state.layers.overlayThrust ?? 50 : s.thrust ?? 50);
}
function resetLayers(saved = null) {
  state.layers = saved ?? { selection: 'all', overlayLayer: null, settings: {}, normalizedBase: null, overlayThrust: 50 };
  state.layerContext = null;
  state.layerSolutions = [];
}
function angularMode() { return state.model?.layerMode === 'poleni'; }
function angularForm() {
  const spec = { startAngle: normalAngle(Number(ui.poleniStart.value)),
    angleDeg: Number(ui.domeAngle.value), mode: ui.poleniWidthMode.value };
  if (!Number.isFinite(Number(ui.poleniStart.value))) throw new Error('Enter a finite start angle.');
  referenceChord(Number(ui.poleniRadius.value), spec.angleDeg);
  return spec;
}
function ensureAngularMode() {
  const m = state.model;
  if (!m) return;
  m.poleniLayers ??= [];
  const inputR = Number(ui.poleniRadius.value);
  if (ui.poleniRadius.value.trim() !== '' && (!Number.isFinite(inputR) || !(inputR > 0))) throw new Error('Reference R must be positive.');
  const extent = radialExtent(m.blocks ?? [], Number(ui.domeAxis.value) || 0);
  const automatic = m.poleniAutoRadius || (ui.poleniRadius.value.trim() === '' && !m.poleniRadius);
  const radius = automatic && extent > 0 ? extent : inputR > 0 ? inputR : m.poleniRadius > 0 ? m.poleniRadius : extent || 1;
  referenceChord(radius, Number(ui.domeAngle.value));
  m.poleniRadius = radius; m.poleniAutoRadius = automatic && !(extent > 0);
  ui.poleniRadius.value = String(m.poleniRadius);
  const byZ = new Map();
  for (const g of m.groups ?? []) {
    const assigned = m.poleniLayers.find((l) => l.id === g.poleniLayer);
    if (assigned) { byZ.set(zKey(g.z), assigned.id); continue; }
    let id = byZ.get(zKey(g.z));
    if (!id) {
      const spec = angularForm(); spec.startAngle = normalAngle(spec.startAngle + byZ.size * spec.angleDeg);
      const same = m.poleniLayers.find((l) => sameAngularDefinition(l, spec));
      id = same?.id ?? `p:${Math.max(0, ...m.poleniLayers.map((l) => Number(l.id.split(':')[1]))) + 1}`;
      if (!same) m.poleniLayers.push({ ...spec, id });
      byZ.set(zKey(g.z), id);
    }
    g.poleniLayer = id;
  }
  state.forces.layer = (state.forces.points ?? []).map((_, i) => state.forces.layer?.[i]
    ?? byZ.get(zKey(state.forces.z?.[i])) ?? m.poleniLayers[0]?.id ?? null);
  m.layerMode = 'poleni';
}
function sameAngularDefinition(a, b) {
  return Math.abs(normalAngle(a.startAngle) - normalAngle(b.startAngle)) < 1e-9
    && Math.abs(a.angleDeg - b.angleDeg) < 1e-9 && a.mode === b.mode;
}
function creationAngularLayer(create = true) {
  const m = state.model;
  if (!m) return null;
  const selected = m.poleniLayers?.find((l) => l.id === ui.poleniLayerSelect.value);
  if (selected) return selected;
  const spec = angularForm();
  const same = m.poleniLayers?.find((l) => sameAngularDefinition(l, spec));
  if (same || !create) return same ?? null;
  const id = `p:${Math.max(0, ...(m.poleniLayers ?? []).map((l) => Number(l.id.split(':')[1]))) + 1}`;
  const layer = { ...spec, id }; (m.poleniLayers ??= []).push(layer);
  return layer;
}
function creationMatchesGroup(g, model = state.model) {
  if (!ui.poleni.checked) return zKey(g.z) === zKey(ui.blockZ.value);
  const layer = model?.poleniLayers?.find((l) => l.id === g.poleniLayer);
  const selected = model?.poleniLayers?.find((l) => l.id === ui.poleniLayerSelect.value);
  if (selected) return layer?.id === selected.id;
  return !!layer && sameAngularDefinition(layer, angularForm());
}
function reportAngularControls() {
  const on = ui.poleni.checked;
  ui.poleniLayerControls.hidden = !on;
  ui.blockZ.closest('label').hidden = on;
  ui.thick.closest('label').hidden = angularMode();
  ui.thickTarget.closest('label').hidden = angularMode();
  ui.blockWidthHeader.textContent = angularMode() ? 'local chord / width' : 'Z depth b';
  const old = ui.poleniLayerSelect.value || 'new';
  ui.poleniLayerSelect.replaceChildren();
  for (const [id, text] of [['new', 'New angular layer'], ...(state.model?.poleniLayers ?? []).map((l) => [l.id, layerLabel(l.id)])]) {
    const o = document.createElement('option'); o.value = id; o.textContent = text; ui.poleniLayerSelect.append(o);
  }
  ui.poleniLayerSelect.value = [...ui.poleniLayerSelect.options].some((o) => o.value === old) ? old : 'new';
  ui.activatePoleniLayers.hidden = !on || angularMode();
  ui.repeatAngularLayer.disabled = !angularMode() || !layersOf(state.model).length;
  ui.full3D.disabled = angularMode();
  const multipleZ = !on && layersOf(state.model).length > 1;
  ui.abaqusLayerContact.closest('label').hidden = !multipleZ;
  const unilateral = ui.abaqusSupports.querySelector('option[value="unilateral-abutments"]');
  unilateral.disabled = on;
  if (on && ui.abaqusSupports.value === unilateral.value) ui.abaqusSupports.value = 'hinges';
  if (multipleZ) ui.abaqusSupports.value = unilateral.value;
  ui.abaqusSupports.disabled = multipleZ;
  const specialRegions = state.model?.blocks.some((_, i) => blockRole(state.model, i) !== 'structure');
  ui.exportAbaqus.disabled = angularMode() || !!specialRegions;
  ui.exportAbaqus.title = angularMode() ? 'Abaqus export does not yet support explicit angular layers. Save work preserves their geometry.'
    : specialRegions ? 'Abaqus export for load/fixed region roles is not implemented; save the JSON session.' : 'Export an Abaqus .inp model';
  for (const id of ['solidAlignCenter', 'solidAlignLeft', 'solidAlignRight']) el(id).disabled = angularMode();
  if (angularMode() && sideView() === 'solid') ui.sideCaption.textContent = 'Blocks — explicit angular layers';
  if (angularMode()) ui.full3D.checked = false;
  ui.blockLayerHeader.textContent = angularMode() ? 'angular layer' : 'Z start';
  if (on && Number(ui.poleniRadius.value) > 0) {
    try { ui.poleniChord.value = String(Number(referenceChord(Number(ui.poleniRadius.value), Number(ui.domeAngle.value)).toPrecision(10))); } catch { /* incomplete input */ }
  }
  ui.poleniRadiusLabel.textContent = `Reference R ${SYSTEMS[state.system].length.label}`;
  ui.poleniChordLabel.textContent = `Reference chord ${SYSTEMS[state.system].length.label}`;
}
function applyAngularLayer() {
  try {
    if (!state.model) ensureTraceModel();
    ensureGroups(); rememberLayer();
    const wasAngular = angularMode();
    ensureAngularMode();
    const spec = angularForm();
    let layer = state.model.poleniLayers.find((l) => l.id === ui.poleniLayerSelect.value);
    if (layer) Object.assign(layer, spec); else layer = creationAngularLayer();
    reportAngularControls(); ui.poleniLayerSelect.value = layer.id;
    if (!wasAngular) { state.layers.selection = 'all'; state.layers.normalizedBase = null; restoreLayer(); }
    state.layerContext = null; state.band = null; state.bandKey = null; state.imposedKey = null; state.frozenBranch = null;
    state.solidFit = null; state.ringStudySource = null; state.ringAuto = false;
    reweigh(); reportLayers(); listForces(); recompute(); fitForceView(); draw();
    ui.angularStatus.textContent = 'Layer saved. New blocks use this angular layer; assign existing groups in the block table.';
  } catch (e) { ui.angularStatus.textContent = e.message; }
}
function repeatAngularLayers() {
  const m = state.model;
  const layer = m?.poleniLayers?.find((l) => l.id === (ui.poleniLayerSelect.value !== 'new'
    ? ui.poleniLayerSelect.value : editingLayer()));
  if (!layer) { ui.angularStatus.textContent = 'Select an existing angular layer to repeat.'; return; }
  const count = Number(ui.repeatAngularCount.value);
  if (!Number.isInteger(count) || count < 2 || count > 72) { ui.angularStatus.textContent = 'Use an integer repeat count between 2 and 72, including the original.'; return; }
  const selectedGroups = m.groups.filter((g) => g.poleniLayer === layer.id);
  const ids = new Set(selectedGroups.map((g) => g.id));
  const indices = m.blocks.map((_, i) => i).filter((i) => ids.has(m.blockGroups[i]));
  if (!indices.length) { ui.angularStatus.textContent = 'This layer has no blocks to repeat.'; return; }
  const period = angularPeriod(indices.map((i) => m.blocks[i]), Number(ui.domeAxis.value) || 0);
  const step = period / count;
  if (layer.angleDeg > step + 1e-9) { ui.angularStatus.textContent = `The repeats would overlap at R. Use an opening ≤ ${step.toPrecision(4)}° or fewer repeats.`; return; }
  const specs = Array.from({ length: count - 1 }, (_, i) => ({ ...layer, startAngle: normalAngle(layer.startAngle + (i + 1) * step) }));
  if (specs.some((s) => m.poleniLayers.some((l) => Math.abs(normalAngle(l.startAngle) - s.startAngle) < 1e-9))) {
    ui.angularStatus.textContent = 'A target start angle already exists. No copies were added.'; return;
  }
  rememberLayer(); ensureForceBases();
  const forceIndices = state.forces.points.map((_, i) => i).filter((i) => state.forces.layer[i] === layer.id);
  for (const spec of specs) {
    const id = `p:${Math.max(0, ...m.poleniLayers.map((l) => Number(l.id.split(':')[1]))) + 1}`;
    m.poleniLayers.push({ ...spec, id });
    const groups = new Map();
    for (const g of selectedGroups) {
      const gid = Math.max(0, ...m.groups.map((g) => g.id)) + 1;
      m.groups.push({ ...g, id: gid, poleniLayer: id, name: `${g.name} @ ${spec.startAngle.toPrecision(4)}°` }); groups.set(g.id, gid);
    }
    for (const i of indices) {
      m.blocks.push(structuredClone(m.blocks[i])); m.centroids.push([...m.centroids[i]]);
      m.areas.push(m.areas[i]); m.weights.push(m.weights[i]); m.thickness.push(m.thickness[i]);
      m.blockGroups.push(groups.get(m.blockGroups[i]));
    }
    for (const i of forceIndices) for (const field of ['points', 'magnitudes', 'x', 'bases', 'z', 'layer']) {
      state.forces[field].push(field === 'layer' ? id : structuredClone(state.forces[field][i]));
    }
    if (state.layers.settings[layer.id]) state.layers.settings[id] = structuredClone(state.layers.settings[layer.id]);
  }
  m.joints = null; m.forcePolygon = null; m.thrustLine = null;
  state.solidFit = null; state.layerContext = null; state.band = null; state.bandKey = null;
  reweigh(); listForces(); recompute(); fitForceView(); draw();
  ui.angularStatus.textContent = `Added ${count - 1} copies through ${period}°${period === 180 ? ' of the paired section (360° dome)' : ''}. Assigned loads were copied once per layer.`;
}

function reportLayers() {
  const ls = layersOf(state.model);
  state.regionAnalysis = regionLoads(state.model, state.forces, { poleni: ui.poleni.checked });
  state.equivalentLayer = equivalentLayer(state.model, state.regionAnalysis.forces, { poleni: ui.poleni.checked });
  reportRegions();
  ui.equivalentSelect.disabled = !state.equivalentLayer.ok;
  ui.equivalentStatus.textContent = state.equivalentLayer.reason;
  const options = ls.map((l) => [l.key, layerLabel(angularMode() ? l.key : l.z)]);
  const norm = angularMode() ? 'H/c' : 'H/b';
  ui.layerHeading.textContent = angularMode() ? 'Angular layers — Poleni' : 'Z layers';
  ui.forceLayerLabel.textContent = angularMode() ? 'Angular layer' : 'Layer Z';
  const fill = (sel, choices, current) => {
    sel.replaceChildren();
    choices.forEach(([value, label]) => {
      const o = document.createElement('option'); o.value = value; o.textContent = label; sel.append(o);
    });
    sel.value = choices.some(([k]) => k === current) ? current : choices[0]?.[0] ?? '';
  };
  if (state.layers.selection !== 'all' && state.layers.selection !== 'overlay' && state.layers.selection !== EQUIVALENT_LAYER
      && !ls.some((l) => l.key === state.layers.selection)) {
    state.layers.selection = 'all'; restoreLayer();
  }
  const overlayOptions = options.filter(([key]) => ls.find((l) => l.key === key)?.indices.some((i) => blockRole(state.model, i) === 'structure'));
  if (!overlayOptions.some(([key]) => key === state.layers.overlayLayer)) state.layers.overlayLayer = overlayOptions[0]?.[0] ?? null;
  fill(ui.lotLayer, [['all', 'All — combined curve'], ['overlay', `All — superimposed ${norm}`], ...(!angularMode() && (ls.length > 1 || state.layers.selection === EQUIVALENT_LAYER) ? [[EQUIVALENT_LAYER, 'Solidary equivalent — α₀']] : []), ...options], state.layers.selection);
  fill(ui.overlayLayer, overlayOptions, state.layers.overlayLayer);
  const forceOptions = [...options];
  if (!angularMode()) (state.forces.z ?? []).forEach((z) => {
    if (!forceOptions.some(([k]) => k === zKey(z))) forceOptions.push([zKey(z), `${layerLabel(z)} (no blocks)`]);
  });
  if (angularMode()) (state.forces.layer ?? []).filter(Boolean).forEach((id) => {
    if (!forceOptions.some(([key]) => key === id)) forceOptions.push([id, `${layerLabel(id)} (no blocks)`]);
  });
  if (!forceOptions.length) forceOptions.push([angularMode() ? '' : '0', angularMode() ? 'Create an angular layer' : layerLabel(0)]);
  fill(ui.forceLayer, forceOptions, ui.forceLayer.value || editingLayer());
  ui.zValues.replaceChildren();
  options.forEach(([key]) => {
    if (!angularMode()) { const o = document.createElement('option'); o.value = key; ui.zValues.append(o); }
  });
  const overlay = state.layers.selection === 'overlay';
  ui.overlayLayerRow.hidden = !overlay;
  ui.normalizedThrustRow.hidden = !overlay;
  ui.normalizedThrustLabel.textContent = `Reference ${norm} ${SYSTEMS[state.system].force.label}/${SYSTEMS[state.system].length.label}`;
  ui.blockZLabel.textContent = `Z start ${SYSTEMS[state.system].length.label}`;
  ui.layerResults.replaceChildren();
  ui.layerStatus.textContent = !ls.length ? (angularMode() ? 'Create blocks to populate angular layers.' : 'Create blocks to define Z layers.')
    : state.layers.selection === EQUIVALENT_LAYER ? state.equivalentLayer.reason
    : overlay ? `One curve per layer; common ${norm}. Ends and reactions are saved per layer. The force polygon and other readings refer to the layer selected below.`
      : state.layers.selection === 'all' ? `${ls.length} layer(s) — combined XY weights; each applied force counted once.`
        : `${layerLabel(angularMode() ? state.layers.selection : Number(state.layers.selection))} — other layers shown faintly.`;
  reportAngularControls();
  reportSettlementControls();
  reinforcementEditor.report();
}
function changeLayer(selection, overlayLayer = state.layers.overlayLayer) {
  rememberLayer();
  state.layers.selection = selection;
  state.layers.overlayLayer = overlayLayer;
  state.layerContext = null;
  state.band = null; state.bandKey = null; state.imposedKey = null;
  state.frozenBranch = null; state.alpha = null; state.mech = null;
  state.selectedJoint = null; state.selectedEquilibriumBlock = null;
  restoreLayer();
  if (!['all', 'overlay', EQUIVALENT_LAYER].includes(selection)) ui.forceLayer.value = selection;
  recompute(); fitForceView(); draw();
}
function prepareLayerAnalysis() {
  reportLayers();
  const key = editingLayer() ?? 'all';
  if (key === EQUIVALENT_LAYER) {
    const eq = state.equivalentLayer;
    state.layerContext = { source: state.model, model: eq.model ?? { ...state.model,
      blocks: [], weights: [], centroids: [], areas: [], thickness: [], joints: null, pointA: null, pointB: null,
      equivalent: { invalid: true }, jointRecovery: { ok: false, reason: eq.reason } }, forces: eq.forces ?? { points: [], magnitudes: [] } };
    if (!eq.ok) { state.mech = null; state.alpha = null; }
  } else {
    state.layerContext = { source: state.model, model: modelInLayer(state.model, key),
      forces: forcesInLayer(state.regionAnalysis.forces, key, state.model) };
  }
  if (state.layerContext.model) state.layerContext.model = regionSection(state.layerContext.model, key);
  state.layerSolutions = [];
}
function reportRegions() {
  const m = state.model, data = state.regionAnalysis;
  const counts = { structure: 0, load: 0, fixed: 0 };
  (m?.blocks ?? []).forEach((_, i) => { counts[blockRole(m, i)]++; });
  ui.regionStatus.textContent = `${counts.structure} structural · ${counts.load} load-only · ${counts.fixed} fixed blocks`;
  if (data?.resultants.length) ui.regionStatus.textContent += ` · ${data.resultants.length} automatic dead loads (not amplified by α)`;
  const fused = data?.transfers.filter((t) => t.mergedInto !== t.source).length ?? 0;
  if (fused) ui.regionStatus.textContent += ` · ${fused} load blocks fused with adjacent supported loads`;
  if (data?.issues.length) ui.regionStatus.textContent += ` · ${data.issues.map((q) => q.reason).join(' ')}`;
}
function regionSection(section, key) {
  const boundary = boundaryConstraints(state.model, section);
  const issues = [...(state.regionAnalysis?.issues ?? []), ...boundary.issues]
    .filter((q) => ['all', 'overlay', EQUIVALENT_LAYER].includes(key) || q.layer === 'all' || q.layer === key);
  if (issues.length) {
    ui.layerStatus.textContent = issues.map((q) => q.reason).join(' ');
    ui.regionStatus.textContent += ` · ${boundary.issues.map((q) => q.reason).join(' ')}`;
  }
  const boundaryKey = JSON.stringify((state.model?.blocks ?? []).map((b, i) => blockRole(state.model, i) === 'fixed' ? [piecesOf(b).map((p) => [p.x, p.y]), blockLayerKey(state.model, i)] : null));
  return { ...section, boundaries: boundary.constraints, boundaryKey, analysisIssue: issues.map((q) => q.reason).join(' ') || null };
}
function regionMechanismTransforms(amp) {
  const m = state.mech, section = analysisModel();
  if (m?.settlement) {
    const fraction = amp / 0.25;
    return [...settlementTransforms(m.motion.motions, fraction), ...m.settlement.supports.map((i) => ({
      cos: 1, sin: 0, tx: m.settlement.shifts[i][0] * fraction, ty: m.settlement.shifts[i][1] * fraction,
    }))];
  }
  const cache = state.regionMotion;
  if (cache?.mechanism === m && cache.source === state.model && cache.amp === amp) return cache.transforms;
  let stopped = false;
  const fixed = state.model?.blocks.some((_, i) => blockRole(state.model, i) === 'fixed');
  const accept = fixed ? (T) => {
    // Test each source shape in its own Z layer, including after equivalent
    // fusion; a piece from another layer must not collide with this layer's wall.
    const ids = (section.sources ?? section.blocks.map((_, i) => [i])).flat();
    const originals = ids.map((i) => state.model.blocks[i]);
    const bodies = ids.map((i) => m.bodyOf[(section.sources ?? section.blocks.map((_, k) => [k])).findIndex((row) => row.includes(i))]);
    const blocked = boundaryCollision(state.model, { blocks: originals, sources: ids.map((i) => [i]) }, displaced(originals, bodies, T));
    if (blocked) stopped = true;
    return !blocked;
  } : null;
  const transforms = displacedConfiguration(m.hinges, m.bodies, m.kinematic === false ? 0 : amp, 120, accept);
  ui.regionMotionStatus.textContent = stopped ? 'Displacement stopped before penetration into a fixed region.' : '';
  state.regionMotion = { mechanism: m, source: state.model, amp, transforms };
  return transforms;
}


function mechanismSourceBodies() {
  const out = regionBodyAssignments(state.model, analysisModel(), state.mech.bodyOf, state.regionAnalysis?.transfers);
  state.mech.settlement?.supports.forEach((i, k) => { out[i] = state.mech.bodies.length + k; });
  return out;
}
function mechanismDisplayGeometry() {
  const m = state.mech;
  const out = regionMotionGeometry(state.model, analysisModel(), m.bodyOf, state.regionAnalysis?.transfers);
  const supports = m.settlement?.supports ?? [];
  return { ...out, supports, blocks: [...out.blocks, ...supports.map((i) => state.model.blocks[i])],
    bodyOf: [...out.bodyOf, ...supports.map((_, k) => m.bodies.length + k)] };
}
function reportSettlementControls() {
  const m = state.model, selected = ui.settlementSupport.value;
  ui.settlementSupport.replaceChildren();
  (m?.blocks ?? []).forEach((b, i) => {
    if (blockRole(m, i) !== 'fixed') return;
    const o = document.createElement('option'); o.value = i;
    o.textContent = `Block #${i + 1} · ${layerLabel(blockLayerKey(m, i))}`;
    ui.settlementSupport.append(o);
  });
  if ([...ui.settlementSupport.options].some((o) => o.value === selected)) ui.settlementSupport.value = selected;
  const available = !!ui.settlementSupport.options.length && !angularMode();
  ui.settlementApply.disabled = ui.settlementReset.disabled = !available;
  const d = m?.blocks[Number(ui.settlementSupport.value)]?.supportDisplacement ?? [0, 0];
  ui.settlementDx.value = d[0]; ui.settlementDy.value = d[1];
  ui.settlementUnits.textContent = `Translation ${SYSTEMS[state.system].length.label} (+y upward)`;
  ui.settlementAssigned.textContent = (m?.blocks ?? []).flatMap((b, i) => blockRole(m, i) === 'fixed' && b.supportDisplacement?.some((v) => v !== 0)
    ? [`#${i + 1}: (${b.supportDisplacement.join(', ')})`] : []).join(' · ') || 'No support translation assigned. Create a Fixed boundary group for the supports.';
}
function settlementStudy() {
  const m = analysisModel();
  const key = JSON.stringify([m?.joints, m?.sources]);
  if (state.settlementStudy?.key !== key) state.settlementStudy = { key, picks: [] };
  return state.settlementStudy;
}
function reportSettlement() {
  const section = analysisModel(), study = settlementStudy();
  ui.alphaFind.disabled = ui.alphaPick.disabled = ui.alphaShow.disabled = true;
  ui.alphaResult.className = 'verdict'; ui.alphaResult.textContent = 'α₀ is not calculated for moving supports.';
  ui.alphaDetail.textContent = '';
  state.mech = null;
  ui.mechAmp.disabled = true;
  ui.regionMotionStatus.textContent = '';
  ui.settlementPick.textContent = state.settlementPicking ? `Picking (${study.picks.length}/3–4)` : 'Pick 3–4 hinges';
  let result;
  if (state.layers.selection === 'overlay') result = { ok: false, reason: 'Select one layer or a compatible solidary equivalent section.' };
  else if (!section?.joints || section.analysisIssue) result = { ok: false, reason: section?.analysisIssue || 'A structural chain with joints is required.' };
  else if (study.picks.length < 3) result = { ok: false, reason: `Choose the two support contacts and one or two internal hinges (${study.picks.length} selected).` };
  else {
    const hinges = study.picks.map((p) => hingeAt(section.joints, p.joint, p.face, { ends: true }));
    const bodyList = bodies(hinges, section.blocks.length), bodyOf = bodyOfBlock(bodyList, section.blocks.length);
    result = settlementMotion(state.model, section, hinges, bodyList, bodyOf);
    if (result.ok) {
      state.mech = { hinges, bodies: bodyList, bodyOf, dof: 1, kinematic: true,
        motion: { motions: result.motions }, settlement: result };
      ui.mechAmp.disabled = false;
    }
  }
  ui.settlementStatus.className = `verdict ${result.ok ? 'ok' : ''}`;
  ui.settlementStatus.textContent = result.reason;
  ui.mechVerdict.className = `verdict ${result.ok ? 'ok' : ''}`;
  ui.mechVerdict.textContent = result.ok ? 'Support settlement — compatible first-order motion' : 'Support settlement — choose a compatible hinge pattern';
  ui.mechCount.textContent = study.picks.map((p) => `joint ${p.joint} ${p.face}`).join(' · ');
  ui.mechBand.textContent = result.ok ? `Maximum first-order rotation: ${result.maxRotation.toPrecision(3)} rad. Geometry and loads are not updated.` : '';
}
function pickSettlementHinge(px) {
  const m = analysisModel(), joint = pickJointAt(px);
  if (joint === null || !m?.joints) return false;
  const j = m.joints[joint];
  const d = (p) => Math.hypot(...mainAx.toPx(p).map((v, i) => v - px[i]));
  const face = d(j.a) <= d(j.b) ? 'intrados' : 'extrados';
  const study = settlementStudy(), at = study.picks.findIndex((p) => p.joint === joint);
  if (at >= 0 && study.picks[at].face === face) study.picks.splice(at, 1);
  else if (at >= 0) study.picks[at] = { joint, face };
  else if (study.picks.length < 4) study.picks.push({ joint, face });
  study.picks.sort((a, b) => a.joint - b.joint);
  reportMechanism(); draw(); return true;
}

function analysisBasePole() {
  if (state.layers.selection === 'all') return state.basePole;
  const total = totalLoad();
  return total > 0 ? [total / 4, -total / 2] : null;
}
function recomputeOverlay() {
  rememberLayer();
  const ls = layersOf(state.model).filter((l) => l.indices.some((i) => blockRole(state.model, i) === 'structure'));
  const invalid = ls.filter((l) => layerReferenceWidth(state.model, l.key) == null);
  const regionIssue = state.regionAnalysis?.issues.map((q) => q.reason).join(' ');
  if (regionIssue || invalid.length || !ls.length || (ui.poleni.checked && !angularMode())) {
    ui.layerStatus.textContent = regionIssue || (ui.poleni.checked && !angularMode()
      ? 'Activate angular layers in Geometry to compare Poleni curves.'
      : `Superimposed H/b requires a positive, uniform Z depth in each layer. Check: ${invalid.map((l) => layerLabel(l.z)).join('; ')}`);
    state.seq = null; state.pole = null; state.segForces = null; state.crossings = null; state.mech = null;
    setThrustEnabled(false); ui.admissible.textContent = 'No superimposed solution — see Z layers.';
    showThrust(); return;
  }
  if (!(state.layers.normalizedBase > 0)) {
    const ref = modelInLayer(state.model, ls[0].key);
    state.layers.normalizedBase = ref.weights.reduce((a, b) => a + b, 0) / (4 * layerReferenceWidth(state.model, ls[0].key));
  }
  ui.normalizedThrust.value = String(Number(state.layers.normalizedBase.toPrecision(10)));
  const h = state.layers.normalizedBase * thrustRangeFactor(ui.thrust.value, state.thrustRangeMax);
  for (const [index, l] of ls.entries()) {
    const model = regionSection(modelInLayer(state.model, l.key), l.key);
    const t = layerReferenceWidth(state.model, l.key);
    const settings = state.layers.settings[l.key] ?? {};
    const result = solveLayer(model, forcesInLayer(state.regionAnalysis.forces, l.key, state.model), settings, h * t);
    state.layerSolutions.push({ ...result, key: l.key, model, t, H: h * t,
      colour: ['#c62828', '#1565c0', '#2e7d32', '#7b1fa2', '#ef6c00', '#00838f'][index % 6] });
  }
  const ref = state.layerSolutions.find((r) => r.key === editingLayer()) ?? state.layerSolutions[0];
  state.fp = ref.fp ?? null; state.lot = ref.lot ?? null; state.seq = ref.seq;
  state.pole = ref.fp?.pole ?? null; state.fpKinds = ref.fpKinds ?? ref.seq.kind;
  state.segForces = ref.segForces; state.spanKept = ref.spanKept; state.mech = null;
  state.ends.construction = null; state.constructionKey = null;
  state.startFraction = Number(ui.startPos.value) / 100;
  state.endFraction = ref.lot?.endFraction ?? null;
  setThrustEnabled(true); assessAdmissibility();
  reportEnds(ref.construction ? null : endJoints());
  if (ref.construction) reportImposed(ref.construction);
  reportMechanism();
  const text = `${angularMode() ? 'H/c' : 'H/b'} = ${h.toPrecision(5)} ${SYSTEMS[state.system].force.label}/${SYSTEMS[state.system].length.label}`;
  for (const field of [ui.thrustValue, ui.thrustValueM, ui.thrustValueP]) field.textContent = text;
  state.layerSolutions.forEach((r) => {
    const li = document.createElement('li'); li.style.color = r.colour;
    const admissible = reinforcementActive()
      ? currentReinforcedAssessment(r.model, r.fp, r.crossings, r.key).admissible
      : r.crossings?.every((c) => c && c.inside);
    li.textContent = `${layerLabel(angularMode() ? r.key : Number(r.key))} · H = ${format(r.H, 'force', state.system)} · `
      + (!r.lot ? 'pick A and B for this layer' : !r.crossings ? 'no chain: admissibility unavailable'
        : admissible ? 'admissible' : 'not admissible');
    ui.layerResults.append(li);
  });
}

function importLegacyGroups(m, n, gamma, thickness) {
  const known = new Map();
  for (let i = 0; i < n; i++) {
    const t = Number.isFinite(m.thickness?.[i]) ? m.thickness[i] : thickness;
    const a = blockArea(m.blocks[i]);
    const density = t > 0 && a > 0 && Number.isFinite(m.weights?.[i])
      ? m.weights[i] / (a * t) : gamma;
    const key = `${t}:${density.toPrecision(10)}`;
    if (!known.has(key)) {
      const id = m.groups.length + 1;
      m.groups.push({ id, name: groupName('imported', id - 1), method: 'imported',
        gamma: density, thickness: t, z: 0, color: groupColour(id - 1) });
      known.set(key, id);
    }
    m.blockGroups[i] = known.get(key);
  }
}

function ensureGroups() {
  const m = state.model;
  if (!m) return;
  const n = m.blocks?.length ?? 0;
  m.groups = Array.isArray(m.groups) ? m.groups : [];
  m.blockGroups = Array.isArray(m.blockGroups) ? m.blockGroups.slice(0, n) : [];
  const gamma = Number(ui.gamma.value) || 20;
  const thickness = Math.max(0, Number(ui.thick.value) || 1);
  if (n && !m.groups.length) {
    importLegacyGroups(m, n, gamma, thickness);
  }
  for (let i = 0; i < n; i++) {
    if (!m.blockGroups[i]) m.blockGroups[i] = m.groups[0]?.id ?? 1;
  }
  m.groups.forEach((g, i) => {
    if (!g.id) g.id = i + 1;
    if (!g.name) g.name = groupName(g.method ?? 'imported', i);
    if (!Number.isFinite(Number(g.gamma))) g.gamma = gamma;
    if (!Number.isFinite(Number(g.thickness))) g.thickness = thickness;
    if (!Number.isFinite(g.z)) g.z = 0;
    if (!REGION_ROLES.includes(g.role)) g.role = 'structure';
    if (!g.color) g.color = groupColour(i);
  });
}

function newGroup(method, count) {
  const m = state.model;
  if (!m) return null;
  const n = m.blocks?.length ?? 0;
  const gamma = Number(ui.gamma.value) || 20;
  const thickness = Math.max(0, Number(ui.thick.value) || 1);
  m.groups = Array.isArray(m.groups) ? m.groups : [];
  m.blockGroups = Array.isArray(m.blockGroups) ? m.blockGroups.slice(0, n) : [];
  const firstNew = Math.max(0, n - Math.max(0, count));

  if (!m.groups.length && firstNew > 0) {
    importLegacyGroups(m, firstNew, gamma, thickness);
  }
  m.groups.forEach((old, i) => {
    if (!old.id) old.id = i + 1;
    if (!old.name) old.name = groupName(old.method ?? 'imported', i);
    if (!Number.isFinite(Number(old.gamma))) old.gamma = gamma;
    if (!Number.isFinite(Number(old.thickness))) old.thickness = thickness;
    if (!old.color) old.color = groupColour(i);
  });
  for (let i = 0; i < firstNew; i++) {
    if (!m.blockGroups[i]) m.blockGroups[i] = m.groups[0]?.id ?? 1;
  }

  if (ui.poleni.checked) ensureAngularMode();
  const id = Math.max(0, ...(m.groups ?? []).map((g) => Number(g.id) || 0)) + 1;
  const g = {
    id,
    name: groupName(method, m.groups.length),
    method,
    role: ui.regionRole.value,
    z: Number(ui.blockZ.value) || 0,
    ...(ui.poleni.checked ? { poleniLayer: creationAngularLayer().id } : {}),
    gamma,
    thickness,
    color: groupColour(m.groups.length),
  };
  m.groups = [...(m.groups ?? []), g];
  for (let i = firstNew; i < n; i++) m.blockGroups[i] = id;
  reportGroups();
  return g;
}

function selectedGroupId(select) {
  return ['all', 'new'].includes(select.value) ? select.value : Number(select.value);
}

function groupForBlock(i, fallback = {}) {
  const m = state.model;
  if (!m) return fallback;
  ensureGroups();
  return m.groups.find((g) => g.id === m.blockGroups[i]) ?? fallback;
}

function assignedThicknesses() {
  const m = state.model;
  if (!m?.blocks?.length) return [];
  const fallback = { thickness: Math.max(0, Number(ui.thick.value) || 1) };
  return m.blocks.map((_, i) => Math.max(0, Number(groupForBlock(i, fallback).thickness) || 0));
}

function structuralSolidCentre(polys) {
  if (!polys?.length) return [0, 0, 0];
  const b = bounds(polys);
  if (!Number.isFinite(b.xmin)) return [0, 0, 0];
  return [(b.xmin + b.xmax) / 2, 0, (b.ymin + b.ymax) / 2];
}

/**
 * The parallels of the model, ready to draw: the springing's and the crown's.
 *
 * `endParallels` works out which circles those are and why; this puts them in
 * the recentred frame the solids are drawn in, which is why `centre` is taken.
 * The drawing subtracts it from every vertex, and a reference that did not
 * follow would sit somewhere else entirely.
 */
function domeParallels(polys, axisX, centre) {
  return endParallels(polys, axisX).flatMap(({ z, radii }) => parallels(
    axisX - centre[0], radii, [z - centre[2]], { depth: -centre[1] },
  ));
}

function visibleGroups() {
  const m = state.model;
  if (!m?.blocks?.length) return [];
  ensureGroups();
  return m.groups
    .map((g) => ({
      ...g,
      count: m.blockGroups.filter((id) => id === g.id).length,
    }))
    .filter((g) => g.count > 0);
}

function reportGroups() {
  const m = state.model;
  if (m) ensureGroups();
  const groups = m?.groups ?? [];
  for (const sel of [ui.gammaTarget, ui.thickTarget, ui.clearTarget]) {
    const old = sel.value || (sel === ui.clearTarget ? 'all' : 'new');
    sel.innerHTML = '';
    if (sel !== ui.clearTarget) {
      const fresh = document.createElement('option'); fresh.value = 'new'; fresh.textContent = 'New blocks only'; sel.append(fresh);
    }
    const all = document.createElement('option');
    all.value = 'all';
    all.textContent = 'All';
    sel.append(all);
    groups.forEach((g, i) => {
      const o = document.createElement('option');
      o.value = String(g.id);
      o.textContent = `${i + 1}. ${g.name}`;
      sel.append(o);
    });
    sel.value = [...sel.options].some((o) => o.value === old) ? old : 'all';
  }
  ui.clearBlocks.disabled = !(m?.blocks?.length);
  // ONE PLACE THAT KEEPS THE TABLE IN STEP. Every path that changes the blocks,
  // their groups or their weights already ends here, so hanging the table off
  // it is what stops a row saying what a block used to weigh.
  renderBlockTable();
  reportLayers();
  if (!groups.length) {
    ui.groupStatus.textContent = 'no groups yet';
    return;
  }
  const n = m.blockGroups ?? [];
  ui.groupStatus.textContent = groups.map((g, i) => {
    const count = n.filter((id) => id === g.id).length;
    return `${i + 1}: ${count} blocks`;
  }).join(' · ');
}

function applyGroupProperty(kind, value) {
  const m = state.model;
  if (!m?.blocks?.length) return;
  ensureGroups();
  const target = selectedGroupId(kind === 'gamma' ? ui.gammaTarget : ui.thickTarget);
  if (target === 'new') return;
  for (const g of m.groups) {
    if (target === 'all' || g.id === target) g[kind] = value;
  }
  reweigh();
  refreshRingStudy();
  state.band = null; state.bandKey = null;
  state.frozenBranch = null;
  recompute();
  fitForceView();
  reportGroups();
  draw();
}

/**
 * Delete the blocks of one group, or all of them.
 *
 * A GROUP IS THE UNIT OF EDITING. Blocks arrive one generator at a time, so a
 * generator's worth of them is what a student wants to take back: trace a ring,
 * add a fill, decide the fill was wrong, drop it and add another. That is why
 * this control is not inside a method's pane -- what was added by tracing may
 * well be removed while the parametric tool is on screen -- and why it deletes
 * a group rather than a block.
 *
 * THE JOINTS ARE RE-RECOVERED, not sliced out of the old array. That array is a
 * concatenation: one run of n+1 joints per generator, and none at all for
 * hand-drawn blocks, so once two methods have been mixed there is no index to
 * cut at. `joints.js` already recovers the cuts of a chain from the polygons
 * themselves, and where what is left is not a chain it says so and the panels
 * explain themselves exactly as they do for a stored example.
 */
/**
 * Keep only these blocks, and put the model back together around them.
 *
 * ONE PLACE FOR EVERY DELETION. A group cleared from the panel and a single
 * block struck out of the table are the same operation on different indices,
 * and the half-dozen things that have to follow -- the joints re-recovered, the
 * springings relocated, the weights redone, the band and the mechanism thrown
 * away because they belonged to an arch that no longer exists -- are the part
 * that is easy to get half right twice.
 *
 * @param {number[]} keep   block indices to keep, in their existing order
 * @param {string} label    what to write in the log
 */
function keepOnlyBlocks(keep, label) {
  const m = state.model;
  const had = m?.blocks?.length ?? 0;
  const pick = (a) => (Array.isArray(a) ? keep.map((i) => a[i]) : a);

  if (!keep.length) {
    state.model = {
      ...m,
      blocks: [], centroids: [], weights: [], areas: [], thickness: [],
      joints: null, jointRecovery: null,
      groups: [], blockGroups: [],
      pointA: null, pointB: null,
      forcePolygon: null, thrustLine: null,
    };
    state.fp = null; state.lot = null; state.basePole = null;
  } else {
    state.model = {
      ...m,
      blocks: keep.map((i) => m.blocks[i]),
      centroids: pick(m.centroids),
      areas: pick(m.areas),
      weights: pick(m.weights),
      thickness: pick(m.thickness),
      blockGroups: keep.map((i) => m.blockGroups[i]),
      // A group nothing is left in is not a group -- it would sit in three menus
      // offering a colour that names nothing -- UNLESS it was made empty on
      // purpose, from the table, to move blocks into.
      groups: m.groups.filter((g) => g.method === 'hand'
        || keep.some((i) => m.blockGroups[i] === g.id)),
      // Cleared first, so that recoverJoints cannot mistake the old list for
      // one that still describes what is left.
      joints: null, jointRecovery: null,
      pointA: null, pointB: null,
      forcePolygon: null, thrustLine: null,
    };
    recoverJoints();
  }

  clearPlotState();
  state.consistent = { ok: true, reason: null, extraRows: 0 };
  state.band = null; state.bandKey = null;
  state.mech = null; state.crossings = null;
  state.frozenBranch = null;
  state.ringStudySource = null;
  stopBandStudy();
  state.ringAuto = false;
  state.ends = { A: null, B: null, picking: null, construction: null };
  if (state.model.blocks.length) reweigh();
  setThrustSlider(50);

  reportGroups();
  describe();
  reportBlocks();
  reportScale();
  reportTrace();
  renderBlockTable();
  recompute();
  fitViews();
  const gone2 = had - keep.length;
  appendLog(`Cleared ${gone2} block${gone2 === 1 ? '' : 's'} — ${label}`);
  draw();
}

/** Delete every block of one group, or all of them. */
function clearBlocks(target) {
  const m = state.model;
  const had = m?.blocks?.length ?? 0;
  if (!had) return;
  ensureGroups();
  const keep = target === 'all'
    ? []
    : m.blocks.map((_, i) => i).filter((i) => m.blockGroups[i] !== target);
  if (keep.length === had) return;              // that group holds nothing
  const gone = m.groups.find((g) => g.id === target);
  keepOnlyBlocks(keep, target === 'all' ? 'all blocks'
    : (gone?.name ?? `group ${target}`));
}

/** Delete one block, from the table. */
function deleteBlock(i) {
  const m = state.model;
  if (!m?.blocks?.length || i < 0 || i >= m.blocks.length) return;
  ensureGroups();
  if (state.selectedBlock === i) state.selectedBlock = null;
  else if (state.selectedBlock > i) state.selectedBlock -= 1;
  keepOnlyBlocks(m.blocks.map((_, k) => k).filter((k) => k !== i),
    `block ${i + 1}`);
}

/* ------------------------------------------------------------ block table -- */

/**
 * The blocks as a list of numbers rather than as a drawing.
 *
 * WHY A TABLE EARNS ITS PLACE. Everything else here is a picture, and a picture
 * is the right answer to almost every question this application is asked. It is
 * the wrong answer to four: which block is the heavy one, where exactly its
 * centre of gravity is, which group a stone ended up in, and how to take one
 * stone out. Those are questions about a list, and the MATLAB application
 * answered them with a list.
 *
 * The colour of a row is its group's, well diluted. It is the same colour the
 * drawing uses under "Group colours", so the eye can carry a group from one to
 * the other, and pale enough that the numbers on top of it still read.
 */
function renderBlockTable() {
  if (!ui.blockTable) return;
  const m = state.model;
  const body = ui.blockTable.tBodies[0];
  body.innerHTML = '';
  ui.groupList.innerHTML = '';

  if (!m?.blocks?.length) {
    ui.tableStatus.textContent = 'no blocks yet';
    ui.tableFilter.innerHTML = '<option value="all">All</option>';
    ui.addGroup.disabled = true;
    return;
  }
  ensureGroups();
  ui.addGroup.disabled = false;

  const scaled = m.frame?.coordinates === 'physical';
  const len = (v) => (scaled ? format(v, 'length', state.system) : `${v.toPrecision(4)} px`);
  const force = (v) => (scaled ? format(v, 'force', state.system) : v.toPrecision(4));
  const groupOf = (i) => m.groups.find((g) => g.id === m.blockGroups[i]);

  // ---- the groups, with their names to hand ------------------------------
  m.groups.forEach((g, gi) => {
    const li = document.createElement('li');
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.style.background = g.color;
    const name = document.createElement('input');
    name.type = 'text';
    name.value = g.name;
    name.title = 'the name this group is known by, everywhere';
    name.addEventListener('change', () => {
      const said = name.value.trim();
      g.name = said || groupName(g.method ?? 'imported', gi);
      name.value = g.name;
      reportGroups();
      renderBlockTable();
      appendLog(`Renamed group ${gi + 1} to "${g.name}"`);
    });
    const count = document.createElement('span');
    count.className = 'count';
    const n = m.blockGroups.filter((id) => id === g.id).length;
    count.textContent = `${n} block${n === 1 ? '' : 's'}`;
    const zSelect = document.createElement('select');
    zSelect.setAttribute('aria-label', `${angularMode() ? 'Angular layer' : 'Layer Z'} for ${g.name}`);
    const values = [...new Set([...(m.groups ?? []).map((gg) => zKey(gg.z)), zKey(g.z)])].sort((a, b) => Number(a) - Number(b));
    const choices = angularMode() ? (m.poleniLayers ?? []).map((l) => [l.id, layerLabel(l.id)]) : values.map((z) => [z, layerLabel(Number(z))]);
    choices.forEach(([value, label]) => { const o = document.createElement('option'); o.value = value; o.textContent = label; zSelect.append(o); });
    const add = document.createElement('option'); add.value = 'new'; add.textContent = angularMode() ? 'Use current angular settings…' : 'New Z…'; zSelect.append(add);
    zSelect.value = angularMode() ? g.poleniLayer : zKey(g.z);
    zSelect.addEventListener('change', () => {
      if (angularMode()) {
        try {
          rememberLayer(); g.poleniLayer = zSelect.value === 'new' ? creationAngularLayer().id : zSelect.value;
          state.layerContext = null; state.band = null; state.bandKey = null; state.solidFit = null;
          reweigh(); recompute(); fitForceView(); draw();
        } catch (e) { ui.angularStatus.textContent = e.message; }
        return;
      }
      let value = zSelect.value;
      if (value === 'new') value = window.prompt('Z start for this group', String(g.z ?? 0));
      if (value == null || value.trim() === '' || !Number.isFinite(Number(value))) { zSelect.value = angularMode() ? g.poleniLayer : zKey(g.z); return; }
      rememberLayer(); g.z = Number(value); state.layerContext = null;
      state.band = null; state.bandKey = null; state.imposedKey = null; state.alpha = null;
      state.solidFit = null; reportGroups(); recompute(); fitForceView(); draw();
      appendLog(`Set Z = ${g.z} for group ${g.name}`);
    });
    const role = document.createElement('select');
    role.setAttribute('aria-label', `Role for ${g.name}`);
    REGION_ROLES.forEach((value) => { const o = document.createElement('option'); o.value = value; o.textContent = REGION_ROLE_LABELS[value]; role.append(o); });
    role.value = g.role ?? 'structure';
    role.addEventListener('change', () => {
      g.role = role.value; m.joints = null; m.pointA = null; m.pointB = null;
      state.alpha = null; state.mech = null; state.band = null; state.bandKey = null; state.frozenBranch = null;
      state.ringAuto = false; state.ringStudySource = null; state.layerContext = null;
      recoverJoints(); reweigh(); recompute(); reportGroups(); fitForceView(); draw();
      appendLog(`Set role ${REGION_ROLE_LABELS[g.role]} for ${g.name}`);
    });
    li.append(swatch, name, count, zSelect, role);
    ui.groupList.append(li);
  });

  // ---- what the table is showing -----------------------------------------
  const before = ui.tableFilter.value || state.tableFilter || 'all';
  ui.tableFilter.innerHTML = '';
  const all = document.createElement('option');
  all.value = 'all';
  all.textContent = `All (${m.blocks.length})`;
  ui.tableFilter.append(all);
  m.groups.forEach((g, gi) => {
    const o = document.createElement('option');
    o.value = String(g.id);
    o.textContent = `${gi + 1}. ${g.name}`;
    ui.tableFilter.append(o);
  });
  ui.tableFilter.value = [...ui.tableFilter.options].some((o) => o.value === before)
    ? before : 'all';
  state.tableFilter = ui.tableFilter.value;

  // ---- the rows ----------------------------------------------------------
  const shown = m.blocks
    .map((_, i) => i)
    .filter((i) => state.tableFilter === 'all'
      || m.blockGroups[i] === Number(state.tableFilter));

  let total = 0;
  for (const i of shown) {
    const g = groupOf(i);
    const tr = document.createElement('tr');
    if (g) tr.style.background = `${g.color}44`;      // the group's colour, diluted
    if (state.selectedBlock === i) tr.className = 'picked';

    const sides = piecesOf(m.blocks[i])
      .reduce((a, p) => a + ((p?.x ?? []).length), 0);
    const c = m.centroids?.[i] ?? [NaN, NaN];
    const w = Number(m.weights?.[i]) || 0;
    total += w;

    const cells = [
      ['num', String(i + 1)],
      ['num', String(sides)],
      ['', `(${len(c[0])}, ${len(c[1])})`],
      ['num', force(w)],
      ['num', angularMode() ? layerLabel(blockLayerKey(m, i)) : len(blockZ(m, i))],
      ['num', len(Number(m.thickness?.[i]) || 0)],
    ];
    for (const [cls, text] of cells) {
      const td = document.createElement('td');
      td.className = cls;
      td.textContent = text;
      tr.append(td);
    }

    // The group, as a choice: moving a stone from one material to another is
    // the whole reason a group exists, and it should not take a detour.
    const tdG = document.createElement('td');
    const sel = document.createElement('select');
    m.groups.forEach((gg, gi) => {
      const o = document.createElement('option');
      o.value = String(gg.id);
      o.textContent = `${gi + 1}. ${gg.name}`;
      sel.append(o);
    });
    sel.value = String(m.blockGroups[i]);
    sel.addEventListener('click', (e) => e.stopPropagation());
    sel.addEventListener('change', () => moveBlockToGroup(i, Number(sel.value)));
    tdG.append(sel);
    tr.append(tdG);

    const tdX = document.createElement('td');
    const drop = document.createElement('button');
    drop.type = 'button';
    drop.className = 'drop';
    drop.textContent = '\u00d7';
    drop.title = `delete block ${i + 1}`;
    drop.addEventListener('click', (e) => { e.stopPropagation(); deleteBlock(i); });
    tdX.append(drop);
    tr.append(tdX);

    // Clicking a row shows which stone it is. The drawing already knows how to
    // pick one out -- `drawBlocks` takes a `highlight` -- so nothing new is
    // drawn for it.
    tr.addEventListener('click', () => {
      state.selectedBlock = state.selectedBlock === i ? null : i;
      renderBlockTable();
      draw();
    });
    body.append(tr);
  }

  ui.tableStatus.textContent = `${shown.length} of ${m.blocks.length} blocks · `
    + `${shown.length === m.blocks.length ? 'total weight' : 'weight of those shown'} `
    + `${force(total)}`
    + (state.selectedBlock !== null ? ` · block ${state.selectedBlock + 1} picked out` : '');
}

/** Put one block into another group, and re-weigh it as that group's material. */
function moveBlockToGroup(i, id) {
  const m = state.model;
  if (!m?.blockGroups || !m.groups.some((g) => g.id === id)) return;
  if (m.blockGroups[i] === id) return;
  const from = m.groups.find((g) => g.id === m.blockGroups[i]);
  const to = m.groups.find((g) => g.id === id);
  m.blockGroups = m.blockGroups.map((v, k) => (k === i ? id : v));
  // The weight follows the material and the thickness of the group it is in
  // now, which is the point of moving it.
  reweigh();
  state.band = null; state.bandKey = null;
  state.frozenBranch = null;
  reportGroups();
  renderBlockTable();
  recompute();
  fitForceView();
  appendLog(`Moved block ${i + 1} from "${from?.name ?? '?'}" to "${to?.name ?? '?'}"`);
  draw();
}

/**
 * An empty group, to move blocks into.
 *
 * Every other group is made by a generator and holds what that generator built.
 * This one is made by hand and holds nothing yet, which is what it is for: a
 * second material inside one traced ring has no generator to come from.
 */
function addEmptyGroup() {
  const m = state.model;
  if (!m?.blocks?.length) return;
  ensureGroups();
  if (ui.poleni.checked) ensureAngularMode();
  const id = Math.max(0, ...m.groups.map((g) => Number(g.id) || 0)) + 1;
  m.groups = [...m.groups, {
    id,
    name: `Group ${m.groups.length + 1}`,
    method: 'hand',
    ...(ui.poleni.checked ? { poleniLayer: creationAngularLayer().id } : {}),
    role: ui.regionRole.value,
    z: Number(ui.blockZ.value) || 0,
    gamma: Number(ui.gamma.value) || 20,
    thickness: Math.max(0, Number(ui.thick.value) || 1),
    color: groupColour(m.groups.length),
  }];
  reportGroups();
  renderBlockTable();
  appendLog(`Added an empty group, "Group ${m.groups.length}"`);
}

function clearThreePointRing() {
  state.threePointRing = { inner: [null, null, null], outer: [null, null, null], picking: null };
  reportThreePointRing();
}

function traceArmed() {
  return !!state.trace?.armed;
}

function currentRingStudySource(base = {}) {
  const dome = domeOptions();
  const steps = (elm, fallback, min = 2) => Math.max(min, Math.round(Number(elm.value) || fallback));
  return {
    ...base,
    gamma: Number(ui.gamma.value) || 20,
    thickness: Math.max(0, Number(ui.thick.value) || 1),
    poleni: dome.poleni,
    axisX: dome.axisX,
    angleDeg: dome.angleDeg,
    leftSteps: steps(ui.radiusASteps, 5, 3),
    rightSteps: steps(ui.radiusBSteps, 5, 3),
    thrustSteps: steps(ui.radiusNSteps, 7),
  };
}

function radiusTriStepValue() {
  const step = Math.max(0.0001, Number(ui.radiusTriStep.value) || 0.01);
  return Number(step.toPrecision(8));
}

function applyRadiusTriStep({ commit = false } = {}) {
  const step = radiusTriStepValue();
  if (commit) ui.radiusTriStep.value = String(step);
  ui.ringTri.step = String(step);
}

function nudgeRingTri(direction) {
  applyRadiusTriStep();
  const step = radiusTriStepValue();
  const min = Number(ui.ringTri.min) || 0;
  const value = Number(ui.ringTri.value) || 0;
  const next = Math.max(min, value + direction * step);
  ui.ringTri.value = String(Number(next.toPrecision(10)));
  ui.ringTri.dispatchEvent(new Event('input', { bubbles: true }));
}

function isCoupletStudy() {
  return state.radiusStudyMethod === 'couplet';
}

function refreshRingStudy() {
  if (angularMode() || state.model?.blocks.some((_, i) => blockRole(state.model, i) !== 'structure') || layersOf(state.model).length > 1) { state.ringAuto = false; state.ringStudySource = null; return; }
  if (!state.ringStudySource) return;
  state.ringStudySource = currentRingStudySource(state.ringStudySource);
  if (isCoupletStudy()) {
    const seen = new Set();
    const tris = [
      ...(state.thicknessBands?.rows ?? []).map((p) => p.tri),
      Number(ui.ringTri.value) || state.ringStudySource.tri,
    ].filter((tri) => {
      const key = tri.toPrecision(12);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    state.thicknessBands = {
      rows: tris.map((tri) => ringBands({ ...state.ringStudySource, tri }))
        .filter((row) => row.free || row.pinned)
        .sort((a, b) => a.tri - b.tri),
      done: tris.length,
      total: tris.length,
      running: false,
      token: bandRun,
      key: bandKey(state.ringStudySource),
    };
    state.thicknessStudy = { ok: true, points: [] };
    state.visibleStudyTris = tris.slice(-3);
    state.plotFitKey = null;
    return;
  }
  const seen = new Set();
  const tris = (state.thicknessStudy?.points ?? [])
    .map((p) => p.tri)
    .filter((tri) => {
      const key = tri.toPrecision(12);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  state.thicknessStudy = {
    ...state.thicknessStudy,
    points: tris.map((tri) => ringStudySamples({
      ...state.ringStudySource,
      tri,
    }).points).flat(),
  };
  state.visibleStudyTris = state.visibleStudyTris.filter((tri) => (
    tris.some((t) => Math.abs(t - tri) < 1e-9)
  ));
  state.plotFitKey = null;
}

/**
 * What the admissible band depends on, so a stale one can be recognised.
 *
 * NOT the thickness: the band is a curve AGAINST thickness, and moving along
 * it is the whole point. The ring's radius, its number of blocks, its material
 * and whether it is read as a lune are another matter — change any of those and
 * the curve is a curve for a different ring.
 */
function bandKey(src) {
  if (!src) return null;
  return [src.ri, src.n, src.gamma, src.thickness, src.poleni,
    src.axisX, src.angleDeg].join(':');
}

let bandRun = 0;

/**
 * Abandon a band study in progress.
 *
 * Bumping the token is enough: the tick that is queued sees a number that is no
 * longer its own and simply does not queue another. Called wherever the ring
 * the band belongs to goes away, so that a study of a ring nobody is looking at
 * stops burning the tab's time.
 */
function stopBandStudy() {
  bandRun += 1;
  state.thicknessBands = null;
}

/**
 * Run the admissible band study, one thickness per tick.
 *
 * A FULL `collapseRange` PER THICKNESS, some two hundred milliseconds of it, so
 * twenty-seven of them is six seconds. Done in one go the tab would be frozen
 * for all of it with nothing on screen to say why; done a thickness at a time,
 * the curve draws itself from left to right and the page stays alive. The token
 * is what lets a second run, or a new ring, abandon the first one mid-way
 * rather than have two of them writing into the same array.
 */
function runBandStudy() {
  const src = state.ringStudySource;
  if (!src) return;
  const from = Math.max(0.005, Number(ui.radiusBandFrom.value) || 0.08);
  const to = Math.max(from, Number(ui.radiusBandTo.value) || 0.6);
  const steps = Math.min(60, Math.max(2, Math.round(Number(ui.radiusBandSteps.value) || 27)));
  const list = thicknesses({ from, to, steps });

  bandRun += 1;
  const token = bandRun;
  state.thicknessBands = {
    rows: [], done: 0, total: list.length, running: true, token, key: bandKey(src),
  };
  state.plotFitKey = null;

  const tick = () => {
    const study = state.thicknessBands;
    if (!study || study.token !== token) return;
    const row = ringBands({ ...src, tri: list[study.done] });
    if (row.free || row.pinned) study.rows.push(row);
    study.done += 1;
    state.plotFitKey = null;
    if (study.done < list.length) {
      if (sideView() === 'radius') drawRadiusView();
      setTimeout(tick, 0);
      return;
    }
    study.running = false;
    if (sideView() === 'radius') drawRadiusView();
    appendLog(`Admissible band: ${study.rows.length} thicknesses from `
      + `${from.toPrecision(3)} to ${to.toPrecision(3)}`);
  };
  setTimeout(tick, 0);
}

/** The band rows, if they still belong to the ring on the screen. */
function currentBands() {
  const study = state.thicknessBands;
  if (!study || !study.rows.length) return null;
  return study.key === bandKey(state.ringStudySource) ? study : null;
}

function recordRingState(opt) {
  if (isCoupletStudy()) {
    const row = ringBands(opt);
    const current = state.thicknessBands?.rows ?? [];
    const same = (p) => Math.abs(p.tri - opt.tri) < 1e-9;
    state.thicknessBands = {
      rows: [...current.filter((p) => !same(p)), row]
        .filter((p) => p.free || p.pinned)
        .sort((a, b) => a.tri - b.tri),
      done: 1,
      total: 1,
      running: false,
      token: bandRun,
      key: bandKey(opt),
    };
    state.thicknessStudy = { ok: true, points: [] };
    state.visibleStudyTris = [...state.visibleStudyTris.filter((tri) => (
      Math.abs(tri - opt.tri) >= 1e-9
    )), opt.tri].slice(-3);
    state.plotFitKey = null;
    return { ok: !!(row.free || row.pinned), row };
  }
  const got = ringStudySamples(opt);
  const current = state.thicknessStudy?.points ?? [];
  const same = (p) => Math.abs(p.tri - opt.tri) < 1e-9;
  state.thicknessStudy = {
    ok: true,
    points: [...current.filter((p) => !same(p)), ...got.points]
      .sort((a, b) => (a.plotTri ?? a.tri) - (b.plotTri ?? b.tri)),
  };
  state.visibleStudyTris = [...state.visibleStudyTris.filter((tri) => (
    Math.abs(tri - opt.tri) >= 1e-9
  )), opt.tri].slice(-3);
  state.plotFitKey = null;
  return got;
}

async function loadCatalogue() {
  const res = await fetch(`${DATA}index.json`);
  const cat = await res.json();
  ui.example.innerHTML = '';
  for (const e of cat.examples) {
    const o = document.createElement('option');
    o.value = e.file;
    o.textContent = `${String(e.name).replace(/_/g, ' ')}  (${e.blocks ?? '?'} blocks)`;
    // What the example is FOR, where a menu can carry it: the set is chosen to
    // show the different ways of building and reading an arch, and a title
    // alone does not say which is which.
    if (e.about) o.title = e.about;
    ui.example.append(o);
  }
  // AN EMPTY DESK TO BEGIN WITH. Opening straight into an example put an arch
  // on screen that nobody had asked for, and a student tracing their own had
  // to clear it first. The menu now starts on a blank entry: choosing one
  // loads it, and "Start a new arch" comes back here.
  const blank = document.createElement('option');
  blank.value = '';
  blank.textContent = '— choose an example, or trace your own —';
  ui.example.prepend(blank);
  ui.example.value = '';
  newWork();
}

/**
 * Clear the desk.
 *
 * Everything the session holds goes: the arch, the trace, the outlines, the
 * loads, the imposed ends, the image. Not the unit system or the typed
 * densities, which are settings rather than work.
 */
function newWork() {
  ui.solidCompositeLegend.replaceChildren(); ui.solidCompositeLegend.hidden = true;
  ui.solidCompositeStatus.hidden = true;
  reinforcementMode(false);
  resetLayers();
  ui.regionRole.value = 'structure';
  state.regionMotion = null;
  ui.poleniLayerSelect.value = 'new'; ui.poleniRadius.value = ''; ui.poleniStart.value = '0'; ui.poleniWidthMode.value = 'tapered';
  state.model = null;
  reinforcementEditor.reset();
  state.image = null;
  state.imageData = null;
  setImagePerspective(0, 0);
  state.exampleName = null;
  state.trace = { inner: [], outer: [], armed: null, cursor: null };
  clearThreePointRing();
  state.profiles = { list: [], current: null, centre: null, picking: false };
  state.forces = { points: [], magnitudes: [], x: [], bases: [], placing: false };
  state.ends = { A: null, B: null, picking: null, construction: null };
  state.ref = { points: [], picking: false };
  state.measurements = { items: [], draft: [], picking: false };
  state.newBlock = null;
  state.basePole = null;
  state.pole = null;
  state.fp = null;
  state.lot = null;
  state.mech = null;
  state.crossings = null;
  state.band = null;
  state.bandKey = null;
  state.imposedRange = null;
  state.imposedKey = null;
  state.spanKept = null;
  state.selectedJoint = null;
  state.thicknessStudy = null;
  state.ringStudySource = null;
  stopBandStudy();
  state.ringAuto = false;
  state.frozenBranch = null;
  state.notes = '';
  state.log = [];
  state.consistent = { ok: true, reason: null, extraRows: 0 };
  state.axisPicked = false;
  ui.example.value = '';
  ui.imposeEnds.checked = false;
  ui.imposeEnds2.checked = false;
  ui.meta.textContent = 'no arch yet — choose an example, or trace your own';
  ui.scaleSource.hidden = true;
  ui.warn.hidden = true;
  ui.imageRealWidth.value = '';
  ui.imageRealHeight.value = '';
  ui.imageRefLength.value = ui.refLength.value;
  ui.imageAspectLocked.checked = true;
  reportImageLock();
  reportScale();
  reportMeasurements();
  listForces();
  reportProfiles();
  reportMechanism();
  reportGroups();
  appendLog('New project');
  mainAx.begin(); mainAx.decorate();
  forceAx.begin(); forceAx.decorate();
  draw();
}

/**
 * An example that cannot be loaded must SAY SO and leave nothing behind.
 *
 * `FileName_Example` is the empty template and carries no blocks, so
 * `fromExample` throws. The rejection went nowhere: the previous arch stayed on
 * screen, with its joints, its thrust line and its verdict, under the name of
 * the example that had just failed to load. That is worse than an error
 * message, because everything on screen is a correct answer to a question
 * nobody asked.
 */
/**
 * Open one of the shipped examples.
 *
 * TWO FORMATS, ON PURPOSE. The examples that show what the application can do
 * are SESSIONS -- the very files a student saves, image and notes and all --
 * so that nothing is demonstrated that a student cannot themselves produce and
 * hand in. What is left of the MATLAB generation is read the old way, through
 * `fromExample`. The file says which it is, so neither has to be guessed at.
 */
async function loadExample(file) {
  let json;
  let model;
  try {
    const res = await fetch(DATA + file);
    if (!res.ok) throw new Error(`could not be read (HTTP ${res.status})`);
    const text = await res.text();
    json = JSON.parse(text);
    if (json.format === FORMAT) {
      openWork(text, { source: file });
      return;
    }
    model = fromExample(json);
  } catch (err) {
    ui.warn.hidden = false;
    ui.warn.textContent = `${file}: ${err.message}`;
    ui.meta.textContent = 'nothing loaded';
    state.model = { blocks: [], centroids: [], weights: [], joints: null,
      frame: { coordinates: 'pixels', units_per_pixel: 1 } };
    state.consistent = { ok: false, reason: err.message, extraRows: 0 };
    state.lot = null;
    state.fp = null;
    state.crossings = null;
    state.mech = null;
    state.band = null;
    state.bandKey = null;
    state.selectedJoint = null;
    state.thicknessStudy = null;
    state.ringStudySource = null;
    stopBandStudy();
    state.ringAuto = false;
    state.frozenBranch = null;
    state.notes = '';
    state.log = [];
    state.image = null;
    state.imageData = null;
    setImagePerspective(0, 0);
    state.trace = { inner: [], outer: [], armed: null, cursor: null };
    clearThreePointRing();
    state.forces = { points: [], magnitudes: [], x: [], bases: [], placing: false };
    state.measurements = { items: [], draft: [], picking: false };
    appendLog(`Failed to load example ${file}: ${err.message}`);
    assessAdmissibility();
    reportMechanism();
    reportMeasurements();
    draw();
    return;
  }
  resetLayers();
  state.model = model;
  reinforcementMode(false); reinforcementEditor.reset();
  state.consistent = consistency(model);
  clearPlotState();
  ensureGroups();

  // The pole the example was saved with; the slider moves around it.
  try {
    state.basePole = poleOf(model, poleFromForcePolygon).pole;
  } catch {
    // NO STORED SOLUTION IS NOT A REASON TO REFUSE THE ARCH. Six of the
    // examples were saved before a line of thrust was ever computed, and there
    // is nothing wrong with them: the blocks, the weights and now the joints
    // are all there, and the only thing missing is a pole -- which the
    // mechanism search computes for itself and the sliders can move freely.
    // Leaving basePole null made recompute() bail out, so the Nervi bridge and
    // the Pippard-Ashby arch could not be analysed at all, and the panel said
    // "not available for this example" about an arch it had everything for.
    // Start from a thrust of three tenths of the load, split evenly.
    const total = (model.weights ?? []).reduce((a, b) => a + b, 0);
    state.basePole = total > 0 ? [0.3 * total, -0.5 * total] : null;
  }
  setThrustSlider(50);

  // The saved examples were traced in MATLAB axes with y increasing UPWARD,
  // even when the coordinates are image pixels, because the user flips the
  // axis before tracing. So the default is the mathematical convention, and
  // the Flip Y button is there for the cases where it was not.
  ui.flipY.checked = false;
  mainAx.yUp = true;

  state.trace = { inner: [], outer: [], armed: null, cursor: null };
  clearThreePointRing();
  state.forces = { points: [], magnitudes: [], x: [], bases: [], placing: false };
  state.measurements = { items: [], draft: [], picking: false };
  // The collapse band belongs to the arch that was on screen, not to this one.
  // The signature guard recomputes it for another arch WITH joints, but an
  // arch without them never reaches that branch and inherited the last band
  // it saw.
  state.band = null;
  state.bandKey = null;
  state.selectedJoint = null;
  state.thicknessStudy = null;
  state.ringStudySource = null;
  stopBandStudy();
  state.ringAuto = false;
  state.frozenBranch = null;
  state.notes = '';
  state.log = [];
  state.mech = null;
  state.crossings = null;
  state.image = null;
  state.imageData = null;
  setImagePerspective(0, 0);
  if (model.image) {
    const img = new Image();
    img.onload = () => { state.image = img; draw(); };
    img.src = DATA + model.image;
  }

  describe();
  resetAxis();
  reportDome();
  recompute();
  fitViews();
  reportGroups();
  // Said here as well as on the session path: without it the previous
  // example's span, and the previous example's file name, stayed on screen
  // under an arch that had nothing to do with either.
  reportScale();
  reportBlocks();
  syncProjectText();
  ui.saveStatus.textContent = `example — ${file}`;
  appendLog(`Loaded example ${file}`);
  draw();
}

function describe() {
  const m = state.model;
  const parts = [
    `${m.weights?.length ?? m.blocks.length} blocks`,
    m.units ? `units: ${m.units}` : null,
    `coordinates: ${m.frame.coordinates}`,
  ].filter(Boolean);
  ui.meta.textContent = parts.join(' · ');

  // WHERE THE SIZE CAME FROM, on screen and not only in the file. An example
  // scaled from a published span and one scaled to a round number for the sake
  // of the drawing look identical once drawn, and a reader comparing a span
  // against the literature has to be able to tell them apart. The scale bar
  // says how big; this says how much to believe it.
  ui.scaleSource.hidden = !m.scaleSource;
  ui.scaleSource.textContent = m.scaleSource
    ? `scale: ${m.scaleSource}` : '';

  if (state.consistent && !state.consistent.ok) {
    ui.warn.hidden = false;
    ui.warn.textContent =
      `Stored solution not recomputable: ${state.consistent.reason}. ` +
      'The thrust line shown is the one saved with the example.';
  } else {
    ui.warn.hidden = true;
  }
}

/**
 * Why this arch has no joints, in a sentence the student can act on.
 *
 * A stored example carries voussoirs but never carried its cuts; `joints.js`
 * recovers them where the blocks are a chain of abutting quadrilaterals and
 * refuses where they are not -- the Poleni domes flattened their two-piece
 * blocks and interleaved the two shells, the cathedral sections carry piers
 * and detached members. Saying only "needs a traced arch" left the student
 * with no idea which examples would work or why.
 */
function noJointsReason(m) {
  if (m?.equivalent?.invalid) return m.jointRecovery.reason;
  const r = m && m.jointRecovery;
  if (r && r.reason) {
    return `no joints for this example — ${r.reason}.`
      + (r.advised ? '' : ' Trace the outline, or the two faces, to cut it '
        + 'yourself.');
  }
  return 'available for a traced arch, which has joints';
}

/**
 * The two joints the thrust line runs between, or null.
 *
 * `start` is the right-hand springing, because the weights are ordered by
 * descending x and the walk goes with them. Only a traced arch has joints; a
 * stored example carries just its two springing POINTS, and its ends stay
 * where the file put them.
 */
function endJoints() {
  const j = analysisModel()?.joints;
  if (!j || j.length < 2) return null;
  const midX = (k) => (k.a[0] + k.b[0]) / 2;
  const first = j[0];
  const last = j[j.length - 1];
  return midX(last) >= midX(first)
    ? { start: last, end: first }
    : { start: first, end: last };
}

/** The total load, blocks and applied forces together. */
function totalLoad() {
  const w = (analysisModel()?.weights ?? []).reduce((s, v) => s + v, 0);
  const f = (analysisForces()?.magnitudes ?? []).reduce((s, v) => s + forceY(v), 0);
  return w + f;
}

function forceX(forceOrIndex, maybeIndex = null) {
  if (Array.isArray(forceOrIndex)) return Number(forceOrIndex[0]) || 0;
  if (maybeIndex !== null) return Number(forceOrIndex?.x?.[maybeIndex] ?? 0) || 0;
  return 0;
}

function forceY(forceOrValue) {
  return Array.isArray(forceOrValue)
    ? Number(forceOrValue[1]) || 0
    : Number(forceOrValue) || 0;
}

function forceMag2(fx, fy) {
  return Math.hypot(Number(fx) || 0, Number(fy) || 0);
}

function forceComponents(f, i) {
  const raw = f?.magnitudes?.[i] ?? 0;
  return {
    x: Array.isArray(raw) ? forceX(raw) : forceX(f, i),
    y: forceY(raw),
  };
}

/** Say where the line leaves one springing and where it arrives at the other. */
function reportEnds(ends) {
  const on = !!ends;
  ui.startPos.disabled = !on;
  ui.split.disabled = !on;
  if (!on) {
    ui.startValue.textContent = 'needs a traced arch';
    ui.splitValue.textContent = 'fixed by the stored force polygon';
    return;
  }
  const place = (s) => (s < 0 ? `${(-100 * s).toFixed(0)}% below the intrados`
    : s > 1 ? `${(100 * (s - 1)).toFixed(0)}% beyond the extrados`
      : `${(100 * s).toFixed(0)}% of the way to the extrados`);
  ui.startValue.textContent = `leaves the springing ${place(state.startFraction)}`;
  ui.splitValue.textContent = Number.isFinite(state.endFraction)
    ? `${ui.split.value}% of the weight here; the line arrives `
      + `${place(state.endFraction)}`
    : `${ui.split.value}% of the weight here; the line does not reach the joint`;
}

/**
 * How often to letter the rays, shared by both drawings.
 *
 * Segment j of the thrust line is parallel to ray j and carries the same
 * letter, so the two drawings MUST be lettered with the same stride or the
 * correspondence -- the entire point of the notation -- silently breaks.
 */
function raysStride() {
  return labelStride(state.fp ? state.fp.stations.length : 0);
}

/**
 * Hinges, macro-blocks and the degree of freedom, from the line just computed.
 *
 * The count is the classical one: the two springings are hinges throughout, so
 * h hinges carry h-1 bodies and the arch has 3(h-1) - 2h = h - 3 degrees of
 * freedom. Two hinges is once hyperstatic and undetermined, three is the
 * three-pin arch, four is a mechanism.
 */
/* ---------------------------------------------- the activation multiplier -- */

/**
 * What the multiplier was computed for. Keyed on the arch rather than cleared
 * by hand from each place that can change it, as the band is: a stale alpha
 * next to a different arch would be worse than none.
 */
function alphaSignature() {
  const m = analysisModel();
  if (!m?.joints) return null;
  const r = (v) => Number(v).toPrecision(8);
  const f = analysisForces() ?? {};
  return [
    m.blocks.length,
    m.joints.map((j) => [...j.a, ...j.b].map(r).join(',')).join(';'),
    (m.weights ?? []).map(r).join(','),
    JSON.stringify([m.boundaries, m.analysisIssue, m.boundaryKey]),
    JSON.stringify(m.centroids),
    JSON.stringify([f.points ?? [], f.magnitudes ?? [], f.x ?? [], f.blocks ?? [], f.ownerSources ?? []]),
    ui.imposeEnds.checked && state.ends.A && state.ends.B
      ? `${state.ends.A.map(r)}|${state.ends.B.map(r)}` : '',
  ].join('#');
}

/** The alpha state for the arch on screen, dropping one left from another arch. */
function currentAlpha() {
  if (state.alpha && state.alpha.key !== alphaSignature()) state.alpha = null;
  return state.alpha;
}

function alphaState() {
  return currentAlpha() ?? (state.alpha = {
    key: alphaSignature(), plus: null, minus: null, stands: null, evaluated: 0,
    picks: [], manual: null, picking: false, show: 'none',
  });
}

/** With both ends imposed, the mechanism lives between the joints nearest A and B. */
function alphaRange() {
  const m = analysisModel();
  if (!(ui.imposeEnds.checked && state.ends.A && state.ends.B && m?.joints)) return null;
  const nearest = (p) => m.joints.reduce((best, j, i) => {
    const d = Math.hypot((j.a[0] + j.b[0]) / 2 - p[0], (j.a[1] + j.b[1]) / 2 - p[1]);
    return !best || d < best.d ? { i, d } : best;
  }, null).i;
  const a = nearest(state.ends.A);
  const b = nearest(state.ends.B);
  return [Math.min(a, b), Math.max(a, b)];
}

/** The mechanism object to put on the drawing, or null. */
function shownAlphaMechanism() {
  const s = currentAlpha();
  if (!s) return null;
  const got = s.show === 'plus' ? s.plus : s.show === 'minus' ? s.minus
    : s.show === 'manual' ? s.manual : null;
  return got && !got.reason ? got : null;
}

function describeAlphaHinges(r) {
  return r.hinges.map((h, i) => `${String.fromCharCode(65 + i)} joint ${h.joint} ${h.face}`).join(', ');
}

function reportAlpha() {
  const s = currentAlpha();
  const m = analysisModel();
  ui.alphaFind.disabled = !m?.joints || !!m?.analysisIssue;
  ui.alphaPick.disabled = !m?.joints || !!m?.analysisIssue;
  ui.alphaPick.classList.toggle('armed', !!s?.picking);
  ui.alphaPick.textContent = s?.picking ? `Picking (${s.picks.length}/4)` : 'Pick hinges';
  if (!m?.joints || m.analysisIssue) {
    ui.alphaResult.className = 'verdict';
    ui.alphaResult.textContent = m?.analysisIssue ?? (state.layers.selection === EQUIVALENT_LAYER && !state.equivalentLayer?.ok
      ? state.equivalentLayer.reason : m ? noJointsReason(m) : '—');
    ui.alphaDetail.textContent = '';
    return;
  }
  if (!s || (!s.plus && !s.minus && !s.manual && !s.picks.length)) {
    ui.alphaResult.className = 'verdict';
    ui.alphaResult.textContent = s?.evaluated ? 'No compatible four-hinge mechanism found in this search.' : '—';
    ui.alphaDetail.textContent = '';
    ui.alphaShow.value = 'none';
    return;
  }
  ui.alphaShow.value = s.show;
  const lines = [];
  const fmt = (r) => `α0 = ${r.alpha.toFixed(4)}`;
  if (s.plus || s.minus) {
    lines.push(`+x: ${s.plus ? fmt(s.plus) : 'no mechanism activated'}`
      + ` · −x: ${s.minus ? fmt(s.minus) : 'no mechanism activated'}`);
  }
  if (s.manual) {
    lines.push(s.manual.reason
      ? `picked hinges: ${s.manual.reason}`
      : `picked hinges: ${fmt(s.manual)} for loads in ${s.manual.direction > 0 ? '+x' : '−x'}`);
  } else if (s.picking) {
    lines.push(`picked ${s.picks.length} of 4 hinges: click near the intrados or extrados end of a joint`);
  }
  const low = [s.plus, s.minus].filter(Boolean).map((r) => r.alpha);
  const governing = low.length ? Math.min(...low) : null;
  ui.alphaResult.className = `verdict ${s.stands === false || governing === 0 ? 'bad' : governing !== null ? 'ok' : ''}`;
  ui.alphaResult.textContent = s.stands === false
    ? 'the arch does not stand under its vertical loads: α0 = 0'
    : governing !== null
      ? `activation multiplier α0 = ${governing.toFixed(4)} (horizontal action ${governing.toFixed(4)} g)`
      : lines.shift() ?? '—';
  const shown = shownAlphaMechanism();
  ui.alphaDetail.textContent = [
    ...lines,
    shown ? `shown: ${describeAlphaHinges(shown)}` : '',
    s.evaluated ? `${s.evaluated.toLocaleString()} mechanisms examined` : '',
  ].filter(Boolean).join('  ·  ');
}

function findAlpha() {
  const m = analysisModel();
  if (!m?.joints || m.analysisIssue) { reportAlpha(); return; }
  const s = alphaState();
  try {
    const input = multiplierInput(m, analysisForces());
    const t0 = performance.now();
    const got = minimumMultiplier(input, { range: alphaRange() ?? undefined });
    s.plus = got.plus;
    s.minus = got.minus;
    s.stands = got.standsUnderGravity;
    s.evaluated = got.evaluated;
    const low = [got.plus, got.minus].filter(Boolean).sort((a, b) => a.alpha - b.alpha)[0];
    s.show = low ? (low === got.plus ? 'plus' : 'minus') : 'none';
    appendLog(`Activation multiplier: +x ${got.plus ? got.plus.alpha.toFixed(4) : '—'}, `
      + `−x ${got.minus ? got.minus.alpha.toFixed(4) : '—'} `
      + `(${got.evaluated} mechanisms, ${(performance.now() - t0).toFixed(0)} ms)`);
  } catch (e) {
    ui.alphaResult.className = 'verdict';
    ui.alphaResult.textContent = e.message;
    return;
  }
  showAlpha();
}

/** Put the selected alpha mechanism on the drawing, or take it off. */
function showAlpha() {
  if (shownAlphaMechanism() && !ui.showMech.checked) ui.showMech.checked = true;
  reportMechanism();
  draw();
}

/** A click on the drawing while picking: add or remove the hinge at that joint end. */
function pickAlphaHinge(px) {
  if (ui.settlementOn.checked) return state.settlementPicking ? pickSettlementHinge(px) : false;
  const s = currentAlpha();
  const m = analysisModel();
  if (!s?.picking || !m?.joints) return false;
  const joint = pickJointAt(px);
  // Off every joint the click is left to pan the drawing.
  if (joint === null) return false;
  const j = m.joints[joint];
  const da = Math.hypot(...mainAx.toPx(j.a).map((v, i) => v - px[i]));
  const db = Math.hypot(...mainAx.toPx(j.b).map((v, i) => v - px[i]));
  const face = da <= db ? 'intrados' : 'extrados';
  const at = s.picks.findIndex((p) => p.joint === joint);
  if (at >= 0 && s.picks[at].face === face) s.picks.splice(at, 1);
  else if (at >= 0) s.picks[at] = { joint, face };
  else if (s.picks.length < 4) s.picks.push({ joint, face });
  s.picks.sort((p, q) => p.joint - q.joint);
  s.manual = s.picks.length === 4
    ? mechanismMultiplier(multiplierInput(m, analysisForces()), s.picks)
    : null;
  s.show = s.manual && !s.manual.reason ? 'manual' : s.show === 'manual' ? 'none' : s.show;
  showAlpha();
  return true;
}

/** The hinges being picked, before they make a mechanism. */
function drawAlphaPicks() {
  if (ui.settlementOn.checked && state.settlementStudy?.picks.length && analysisModel()?.joints) {
    drawHinges(mainAx, state.settlementStudy.picks.map((p) => hingeAt(analysisModel().joints, p.joint, p.face)));
    return;
  }
  const s = currentAlpha();
  const m = analysisModel();
  if (!s?.picking || !s.picks.length || !m?.joints) return;
  drawHinges(mainAx, s.picks.map((p) => ({
    point: p.face === 'extrados' ? m.joints[p.joint].b : m.joints[p.joint].a,
    support: false,
  })), { colour: '#D95319' });
}

function reportMechanism(thrustFraction) {
  const m = analysisModel();
  if (reinforcementActive()) {
    state.mech = null; ui.mechAmp.disabled = true;
    ui.alphaFind.disabled = true; ui.alphaPick.disabled = true;
    ui.mechVerdict.textContent = 'Reinforced mechanisms are outside this prototype. Open Mechanism to return to the unreinforced model.';
    ui.mechCount.textContent = ''; ui.mechBand.textContent = ''; return;
  }
  ui.alphaShow.disabled = ui.settlementOn.checked;
  ui.mechAmpLabel.textContent = ui.settlementOn.checked ? 'Settlement progress (0–100%)' : 'Displacement';
  if (ui.settlementOn.checked) { reportSettlement(); return; }
  if (state.layers.selection === 'overlay') {
    state.mech = null; ui.mechAmp.disabled = true;
    ui.alphaFind.disabled = true; ui.alphaPick.disabled = true;
    ui.alphaResult.textContent = 'Select one layer to study its mechanism.'; ui.alphaDetail.textContent = '';
    ui.mechVerdict.textContent = 'Select one layer to study its mechanism.';
    ui.mechCount.textContent = ''; ui.mechBand.textContent = ''; return;
  }
  ui.alphaFind.disabled = false; ui.alphaPick.disabled = false;
  // The activation-multiplier mechanism, when one is selected, takes the place
  // of the one read off the line of thrust: the drawing, the displacement
  // slider and the 3-D view all work from state.mech.
  reportAlpha();
  ui.regionMotionStatus.textContent = '';
  const alphaMech = m?.joints ? shownAlphaMechanism() : null;
  if (alphaMech) {
    state.mech = alphaMech;
    ui.mechVerdict.className = `verdict ${alphaMech.alpha > 0 ? 'ok' : 'bad'}`;
    ui.mechVerdict.textContent = `activation mechanism: ${alphaMech.verdict}`;
    ui.mechCount.textContent = `4 hinges (${describeAlphaHinges(alphaMech)}) · 3 bodies · 3×3 − 8 = 1`;
    ui.mechBand.textContent = '';
    ui.mechAmp.disabled = false;
    return;
  }
  // An empty desk is a legitimate state: the app opens on one.
  if (!m) {
    state.mech = null;
    ui.mechVerdict.className = 'verdict';
    ui.mechVerdict.textContent = '—';
    ui.mechCount.textContent = '';
    ui.mechBand.textContent = '';
    ui.mechAmp.disabled = true;
    return;
  }
  if (!m.joints || !state.crossings || m.analysisIssue) {
    state.mech = null;
    ui.mechVerdict.className = 'verdict';
    ui.mechVerdict.textContent = m.analysisIssue ?? (m.joints ? '—' : noJointsReason(m));
    ui.mechCount.textContent = '';
    ui.mechBand.textContent = '';
    ui.mechAmp.disabled = true;
    return;
  }

  // With both ends imposed, A and B ARE the supports: the arch is held where
  // the user put them, not at the end joints, and the chain must be closed
  // there or the kinematics has nothing to turn about.
  const imposedSupports = (ui.imposeEnds.checked && state.ends.A && state.ends.B)
    ? (state.ends.A[0] >= state.ends.B[0]
      ? { B: state.ends.A, A: state.ends.B }
      : { B: state.ends.B, A: state.ends.A })
    : null;
  const a = analyse(state.crossings, m.joints, m.blocks.length,
    undefined, imposedSupports, m.boundaries);
  state.mech = a;

  ui.mechVerdict.className = `verdict ${a.dof > 0 ? 'bad' : a.dof === 0 ? 'ok' : ''}`;
  // "no support hinges located" states the symptom. When the ends have been
  // imposed inside the arch the line never reaches the springing joints, and
  // saying which of the two is unreachable is the difference between a message
  // that puzzles and one that can be acted on.
  const cr = state.crossings;
  // Out of reach is not only "never crossed": a line that stops short still
  // meets the joint's INFINITE line, and jointCrossings hands that back with
  // `inside` false and an s far outside [0,1]. Counting it as a support would
  // put a hinge at s = -2.3.
  const reached = (c) => !!c && c.inside !== false;
  const lost = cr
    ? (reached(cr[0]) ? 0 : 1) + (reached(cr[cr.length - 1]) ? 0 : 1) : 0;
  ui.mechVerdict.textContent = (a.hingeCount < 2 && lost)
    ? `the line of thrust does not reach ${lost === 2 ? 'either springing' : 'one springing'}`
      + ' — imposed ends inside the arch leave nothing to hinge about'
    : a.verdict;

  const faces = a.hinges
    .map((h, i) => `${String.fromCharCode(65 + i)} ${h.support ? 'support' : h.face}`)
    .join(', ');
  ui.mechCount.textContent =
    `${a.hingeCount} hinges (${faces}) · ${a.bodyCount} `
    + `${a.bodyCount === 1 ? 'body' : 'bodies'} · constraint multiplicity `
    + `${a.constraints} · 3×${a.bodyCount} − ${a.constraints} = ${a.dof}`;

  // A positive degree of freedom is not by itself a collapse. If no sense of
  // the motion opens every joint, the pattern would need the masonry to pass
  // through itself, and there is nothing to animate.
  const runnable = a.dof > 0 && a.kinematic;
  ui.mechAmp.disabled = !runnable;
  if (!runnable) ui.mechAmp.value = 0;
  if (a.dof > 0 && !a.kinematic) {
    ui.mechVerdict.className = 'verdict';
    ui.mechCount.textContent += `  ·  joint openings `
      + `${a.openings.map((v) => v.toPrecision(2)).join(', ')}`;
  }

  ui.mechBand.textContent = '';
  if (state.band && thrustFraction !== undefined) {
    const scaled = m.frame && m.frame.coordinates === 'physical';
    const show = (f) => (scaled
      ? format(f * totalLoad(), 'force', state.system)
      : `${(f * totalLoad()).toPrecision(4)} (unscaled)`);
    const beyond = state.beyondBand;
    ui.mechBand.textContent =
      `stands between H = ${show(state.band.min)} and ${show(state.band.max)}`
      + (beyond
        ? `  ·  held at H ${beyond > 0 ? 'max' : 'min'}: past it no line fits `
          + 'inside the ring, and the arch is moving'
        : `  ·  now ${(thrustFraction / state.band.max).toFixed(2)} of H max`);
  }
}

/** Say where the ends are and how well the construction closed. */
function reportImposed(got) {
  const m = state.model;
  const scaled = m.frame && m.frame.coordinates === 'physical';
  const at = (p) => `(${p[0].toPrecision(4)}, ${p[1].toPrecision(4)})`;
  const err = got
    ? (got.closureError < 1e-9
      ? 'closes to machine precision'
      : `closes to ${got.closureError.toPrecision(2)}`)
    : '';
  ui.endsStatus.textContent = state.ends.A && state.ends.B
    ? `A ${at(state.ends.A)} · B ${at(state.ends.B)}`
      + (ui.imposeEnds.checked ? ` · ${err}` : ' · not imposed')
    : 'not set — the ends follow the joints';
  if (scaled) { /* the coordinates already carry the physical frame */ }
}

/** Arm a click on the arch to place one of the two ends. */
function armEnd(which) {
  if (state.measurements?.picking) stopMeasuring();
  state.ends.picking = state.ends.picking === which ? null : which;
  if (state.ends.picking) {
    if (traceArmed()) finishTrace();
    if (state.ref.picking) disarmReference();
    if (state.pickingAxis) ui.pickAxis.click();
  }
  for (const [w, ...btns] of [['A', ui.pickA, ui.pickA2], ['B', ui.pickB, ui.pickB2]]) {
    for (const b of btns) {
      b.classList.toggle('armed', state.ends.picking === w);
      b.textContent = state.ends.picking === w ? 'Click on the arch…' : `Pick ${w}`;
    }
  }
  draw();
}

/** Where the thrust slider must sit to ask for a given thrust fraction. */
/**
 * The horizontal thrust, written to all three copies of the reading.
 *
 * There are three sliders and three readings -- panel, under the plot, LoT
 * pane -- and they must never disagree. `suffix` says how the thrust was
 * arrived at, which is different in each of the three modes: free, held
 * inside the collapse band, or carried between two imposed ends.
 */
function showThrust(suffix = '') {
  const m = analysisModel();
  const scaled = !!(m && m.frame && m.frame.coordinates === 'physical');
  const H = state.fp ? state.fp.thrust : NaN;
  const value = Number.isFinite(H)
    ? (scaled ? format(H, 'force', state.system) : `${H.toPrecision(4)} (unscaled)`)
    : '—';
  const text = `H = ${value}${suffix ? `  ·  ${suffix}` : ''}`;
  ui.thrustValue.textContent = text;
  ui.thrustValueM.textContent = text;
  ui.thrustValueP.textContent = text;
}

/** Move the thrust slider and both of its copies together. */
function setThrustSlider(value) {
  for (const el of [ui.thrust, ui.thrustM, ui.thrustP]) {
    if (el) el.value = String(value);
  }
}

function sliderForThrust(f) {
  const band = state.band;
  if (!band) return 50;
  // The same mapping the slider is read through, or the buttons land elsewhere
  // than where they say: the travel spans the band and nothing more, so H min
  // is 0 and H max is 100.
  const lo = band.min;
  const hi = band.max;
  // NOT ROUNDED TO A WHOLE PER CENT. H min and H max name a collapse state,
  // and rounding the slider to the nearest integer step lands beside it: on
  // Example_3_Heyman_arch the button asked for 4.24 % of the travel, got 4 %,
  // and the least clearance came out at 0.026 -- above the 0.02 that counts as
  // touching, so the panel answered "once hyperstatic" to a press of "H min".
  // The slider's step is 0.01, so the position it is given survives.
  return Math.max(0, Math.min(100, (100 * (f - lo)) / (hi - lo)));
}

/** Rebuild the force polygon and the thrust line for the current pole. */
function recompute() {
  if (!ui.rfFind.disabled) ui.rfSearchStatus.textContent = '';
  if (state.reinforcementEnabled && (ui.poleni.checked || angularMode()
    || state.layers.selection === EQUIVALENT_LAYER || state.model?.frame?.coordinates !== 'physical')) {
    reinforcementMode(false);
    ui.rfStatus.textContent = 'Reinforcement was switched off: select calibrated Z-layer geometry to use the prototype.';
  }
  prepareLayerAnalysis();
  const m = analysisModel();
  const referencePole = analysisBasePole();
  state.fp = null;
  state.lot = null;
  state.fpKinds = null;
  if (state.layers.selection === 'overlay') { recomputeOverlay(); return; }
  if (!m || !m.blocks || !m.blocks.length || !referencePole || m.analysisIssue) {
    state.seq = null;
    state.pole = null;
    state.segForces = null;
    state.crossings = null;
    setThrustEnabled(false);
    ui.thrustValue.textContent = m?.analysisIssue ?? (state.layers.selection === EQUIVALENT_LAYER
      ? 'Equivalent layer unavailable — see compatibility.' : 'trace the arch first');
    ui.thrustValueM.textContent = ui.thrustValue.textContent;
    ui.thrustValueP.textContent = ui.thrustValue.textContent;
    ui.admissible.className = m?.analysisIssue ? 'verdict bad' : 'verdict';
    ui.admissible.textContent = m?.analysisIssue ?? 'No structural solution.';
    reportEnds(null);
    reportMechanism();
    return;
  }

  // ONLY WHEN THERE IS A STORED SOLUTION TO FALL BACK ON. `consistency` fails
  // for two quite different reasons: a stored solution that does not match its
  // geometry, which must be shown as saved and not redrawn, and NO stored
  // solution at all, which is not a defect and leaves the arch free to be
  // solved from scratch.
  if (!state.consistent.ok && (m.forcePolygon || !referencePole)) {
    // Cannot recompute; show what was stored, and say so.
    state.lot = m.thrustLine
      ? { points: m.thrustLine, closed: true, closureError: 0 }
      : null;
    setThrustEnabled(false);
    ui.thrustValue.textContent = 'not available for this example';
    reportEnds(null);
    assessAdmissibility();
    reportMechanism();
    return;
  }
  setThrustEnabled(true);

  // The slider scales the pole's distance from the load line logarithmically,
  // with the saved state at mid-travel. The button beside the main copy can
  // extend the upper limit from 5x to 10x (and the reciprocal lower limit).
  const factor = thrustRangeFactor(ui.thrust.value, state.thrustRangeMax);
  // The pole's ORDINATE is left exactly where it was. For a stored example it
  // is the one recovered from the saved force polygon, and moving it would
  // stop the app reproducing that example at the middle of the slider.
  // Adding a load lengthens the load line, which is the view's problem, not
  // the pole's.
  // The pole's ORDINATE divides the load line, and so divides the total weight
  // between the two vertical reactions: at half the load the arch is
  // symmetric. For a stored example it is left exactly where the saved force
  // polygon put it -- moving it would stop the app reproducing that example at
  // the middle of the slider -- and the slider is disabled. A traced arch has
  // joints, so its ends can slide and the ordinate becomes a free parameter.
  const ends = endJoints();
  let ordinate = referencePole[1];
  if (ends) {
    const share = Number(ui.split.value) / 100;      // of the total weight
    ordinate = -totalLoad() * share;
  }
  const pole = [referencePole[0] * factor, ordinate];
  state.pole = pole;

  // Blocks and applied forces go into ONE sequence, ordered by x. From the
  // funicular's point of view a point load at a station is a load at a
  // station, and the whole construction is indifferent to which it is.
  const seq = blocksLike(
    { centroids: m.centroids, weights: m.weights,
      areas: m.areas ?? m.centroids.map(() => 0),
      thickness: m.thickness ?? m.centroids.map(() => 0) },
    analysisForces(),
  );
  state.seq = seq;

  // MECHANISM MODE. The thrust slider alone commands the line: the other two
  // parameters are chosen to hold it as far from both faces as it will go, so
  // that hinges appear only when the thrust really forces them to. The travel
  // runs a little past both collapse thrusts, so the far end of the slider
  // shows the arch turned into a mechanism rather than simply stopping.
  if (ends && ui.mechOn.checked) {
    // Keyed on a signature rather than invalidated by hand from each of the
    // half-dozen places that can change the arch: tracing, scaling, adding a
    // load, reopening a file. A missed one would leave a stale band on screen.
    const key = `${m.blocks.length}:${m.joints.length}:${totalLoad().toPrecision(12)}`;
    if (state.bandKey !== key) {
      state.band = collapseRange(seq, m.joints);
      state.bandKey = key;
    }
    const band = state.band;
    if (band) {
      // THE SLIDER SPANS THE BAND AND NOTHING MORE. It used to run 15 per cent
      // past both edges, so that the far end would show the arch as a
      // mechanism; but with the line now held inside the masonry, that
      // overshoot is travel that does nothing -- the state at 80 per cent and
      // at 100 per cent are the same held limit state. Mapping the travel onto
      // the band exactly makes every position of the slider a distinct
      // equilibrium, and puts the two collapse states at the two ends, where
      // the hinges appear and the verdict turns.
      const u = Number(ui.thrust.value) / 100;
      const asked = band.min + (band.max - band.min) * u;
      // THE LINE OF THRUST CANNOT LEAVE THE MASONRY. Outside the band no line
      // fits, and the free funicular drawn there was not a solution of
      // anything: at 1.25 H max it left the ring by four fifths of a joint on
      // one face and by four fifths again on the other. Asking for a thrust
      // beyond the band therefore holds the line at the limit state, which is
      // a real admissible line, tangent to the faces at the hinges; the panel
      // says that this is what it is and that beyond it the arch is moving.
      const best = constrainedLine(seq, m.joints, band, asked);
      const f = best ? best.thrust : asked;
      state.beyondBand = best ? best.beyond : 0;
      if (best) {
        if (!state.frozenBranch) {
          state.frozenBranch = freezeBranch(best.lot, best.crossings,
            m.joints, m.blocks.length);
        }
        const frozen = state.frozenBranch
          ? lineWithFrozenBranch(seq, m.joints, state.frozenBranch, asked)
          : null;
        if (frozen && frozen.crossings.every((c) => c && c.inside !== false)) {
          best.lot = frozen.lot;
          best.fp = frozen.fp;
          best.crossings = frozen.crossings;
          best.clearance = frozen.clearance;
        }
        state.pole = best.fp.pole;
        state.fp = best.fp;
        state.fpKinds = seq.kind;
        state.lot = best.lot;
        state.startFraction = best.s;
        state.endFraction = best.lot.endFraction;
        state.segForces = state.fp.magnitudes.length === best.lot.points.length - 1
          ? state.fp.magnitudes.map((r) => r[2])
          : Array.from({ length: best.lot.points.length - 1 },
            () => state.fp.thrust);
        // The sliders are shown following the search rather than commanding
        // it, so what is on screen always describes the line being drawn.
        ui.startPos.value = Math.round(best.s * 100);
        ui.split.value = Math.round(best.split * 100);
        assessAdmissibility();
        reportEnds(ends);
        reportMechanism(f);
        // THE READING BELONGS TO THIS BRANCH TOO. Returning here without
        // writing it left the free-mode value on screen: pressing "H min"
        // moved the slider, moved the line and turned the verdict, while all
        // three readings went on saying "x1.00 of the reference pole".
        showThrust(state.beyondBand
          ? `held at H ${state.beyondBand > 0 ? 'max' : 'min'}`
          : `${(f / band.max).toFixed(2)} of H max`);
        return;
      }
    }
  }
  state.mech = null;
  state.beyondBand = 0;
  if (!ui.mechOn.checked) state.frozenBranch = null;

  // BOTH ENDS IMPOSED. The thrust stays the student's; the pole's ordinate is
  // whatever carries the line from A to B, found by one trial and one exact
  // correction. The other two sliders become readouts, as in mechanism mode.
  if (state.ends.A && state.ends.B && ui.imposeEnds.checked) {
    const [P, Q] = state.ends.A[0] >= state.ends.B[0]
      ? [state.ends.A, state.ends.B] : [state.ends.B, state.ends.A];
    // WHICH VOUSSOIRS THE LINE IS CARRYING follows from where the ends were
    // put. A block whose centroid falls outside A and B is not between the two
    // points the line runs between, and its weight belongs to the abutment.
    const span = betweenEnds(seq, P, Q);
    state.spanKept = span.kept;
    // The TRIAL is the pole the sliders are currently asking for. That makes
    // the construction responsive: moving the reaction slider moves O' and
    // stretches the correction, while O stays exactly where it was -- which is
    // the property worth seeing, and the one the tests assert.
    // With the mechanism on, the line must stay inside the masonry here too.
    // Only the thrust is free once the ends are fixed, so the family has a
    // band of its own -- narrower than the free one, two of the three degrees
    // of freedom having been spent on the two points -- and the demanded
    // thrust is held inside it.
    const solveAt = (f) => {
      const total = span.weights.reduce((a, b) => a + forceY(b), 0);
      const g = poleForEnds(span.weights, span.centroids, P, Q,
        total * f, pole[1], span.actionDirs);
      if (!g) return null;
      const fpTry = forcePolygon(span.weights, g.pole);
      const lotTry = funicular(fpTry, span.centroids, P, Q, span.actionDirs);
      return { g, fp: fpTry, lot: lotTry,
        // An arch with both ends imposed need not have joints at all: a pier
        // and a course drawn beside a ring are not a chain. The construction
        // still runs -- A and B are the student's, not the springings' -- and
        // it is only the admissibility that has nothing to be asked of.
        crossings: jointCrossings(lotTry.points, m.joints ?? []) };
    };
    const first = span.weights.length
      ? poleForEnds(span.weights, span.centroids, P, Q, pole[0], pole[1], span.actionDirs)
      : null;
    let solved = null;
    if (first) {
      const fpTry = forcePolygon(span.weights, first.pole);
      const lotTry = funicular(fpTry, span.centroids, P, Q, span.actionDirs);
      solved = {
        g: first,
        fp: fpTry,
        lot: lotTry,
        crossings: jointCrossings(lotTry.points, m.joints ?? []),
      };
    }
    // WHENEVER THE MECHANISM IS ACTIVE, not only when the thrust is driving it.
    // Showing the mechanism is activating it: the hinges are being read off the
    // line, so the line has to be one the masonry could carry. Gated on
    // `mechOn` alone, a user who imposed the ends and simply switched the
    // mechanism on saw the line stay fixed at A and B -- and leave the ring at
    // the interior hinge, which is the case that was reported.
    const mechActive = ui.mechOn.checked || ui.showMech.checked;
    if (solved && mechActive && span.weights.length) {
      const total = span.weights.reduce((a, b) => a + forceY(b), 0);
      const key = `imposed:${span.kept.length}:${total.toPrecision(12)}:`
        + `${P.map((v) => v.toFixed(4))}:${Q.map((v) => v.toFixed(4))}`;
      if (state.imposedKey !== key) {
        state.imposedRange = imposedBand(solveAt);
        state.imposedKey = key;
      }
      const range = state.imposedRange;
      if (range) {
        const asked = Math.abs(solved.g.pole[0]) / total;
        const held = Math.min(Math.max(asked, range.min), range.max);
        state.beyondBand = asked > range.max ? 1 : asked < range.min ? -1 : 0;
        if (state.beyondBand) {
          const redone = solveAt(held);
          if (redone) solved = redone;
        }
      }
    }
    if (solved) {
      state.pole = solved.g.pole;
      state.fp = solved.fp;
      state.fpKinds = span.kind ?? null;
      state.lot = solved.lot;
      state.ends.construction = solved.g;
      const constructionKey = `imposed:${span.kept.join(',')}:`
        + `${P.map((v) => v.toPrecision(12))}:${Q.map((v) => v.toPrecision(12))}`;
      if (state.constructionKey !== constructionKey) {
        state.constructionKey = constructionKey;
        state.constructionStep = 2 * state.fp.stations.length + 1;
      }
      state.startFraction = null;
      state.endFraction = null;
      state.segForces = state.fp.magnitudes.map((r) => r[2]);
      assessAdmissibility();
      reportEnds(null);
      reportImposed(solved.g);
      reportMechanism();
      showThrust('carried from A to B');
      return;
    }
  }
  state.ends.construction = null;
  state.constructionKey = null;

  state.fp = forcePolygon(seq.weights, pole);
  state.fpKinds = seq.kind;
  if (ends) {
    // BOTH ENDS FREE. The line starts at a chosen fraction of one springing
    // joint and its last segment is carried on until it meets the other. The
    // old construction pinned both at the joint mid-points, which threw away
    // two of the three degrees of freedom and made this tool reject rings that
    // Heyman's criterion accepts: a semicircular ring needed t/ri of about
    // 0.20 against his 0.108. With the ends free the same ring manages 0.115,
    // and the limit line comes out running through the extrados at both
    // springings, exactly as the theory says it should.
    state.startFraction = Number(ui.startPos.value) / 100;
    state.lot = freeThrustLine(state.fp, seq.centroids,
      ends.start, ends.end, state.startFraction, seq.actionDirs);
    state.endFraction = state.lot.endFraction;
  } else if (m.pointA && m.pointB) {
    state.startFraction = null;
    state.endFraction = null;
    state.lot = funicular(state.fp, seq.centroids, m.pointB, m.pointA, seq.actionDirs);
  } else {
    // Neither joints for the ends to slide along nor stored springings to pin
    // them to. The force polygon is still right and is drawn; the line needs
    // two points, and the student has a picker for exactly that.
    state.startFraction = null;
    state.endFraction = null;
    state.lot = null;
    state.segForces = state.fp.magnitudes.map((r) => r[2]);
    assessAdmissibility();
    reportEnds(null);
    reportMechanism();
    ui.endsStatus.textContent =
      'this example carries no joints and no springings — pick both ends, '
      + 'or trace the arch, to place the line';
    showThrust();
    return;
  }
  state.segForces = state.fp.magnitudes.map((r) => r[2]);
  assessAdmissibility();
  reportEnds(ends);
  // ALWAYS, not only in mechanism mode. Reporting the hinges only on the
  // branch that drives from the thrust left the previous arch's verdict on
  // screen: choosing a Poleni dome after a Heyman arch went on saying
  // "isostatic -- three hinges" about an arch the panel had no joints for.
  reportMechanism();

  showThrust(`×${factor.toFixed(2)} of the reference pole`);
}

/**
 * Heyman's condition: does the thrust line stay inside the ring?
 *
 * Reported joint by joint. `s` runs from 0 at the intrados to 1 at the
 * extrados, so anything outside [0, 1] is a joint where the line has left the
 * masonry and no equilibrium is possible in that configuration.
 */
function assessAdmissibility() {
  const m = analysisModel();
  state.crossings = null;
  if (!m.joints || !state.lot) {
    ui.admissible.className = 'verdict';
    ui.admissible.textContent = m.joints ? '—' : noJointsReason(m);
    return;
  }

  const cr = jointCrossings(state.lot.points, m.joints);
  state.crossings = cr;
  if (reinforcementActive()) {
    const result = currentReinforcedAssessment(m, state.fp, cr);
    const failed = result.points.filter((p) => !p?.admissible);
    ui.admissible.className = `verdict ${result.admissible ? 'ok' : 'bad'}`;
    ui.admissible.textContent = result.admissible
      ? `Admissible in the reinforced N–M domain at all ${cr.length} joints. Effective bond and anchorage assumed; no sliding check included.`
      : `NOT admissible in the reinforced N–M domain at ${failed.length} joint(s). Check coverage, capacity and equilibrium.`;
    return;
  }
  const missing = cr.filter((c) => c === null).length;
  const out = cr.filter((c) => c && !c.inside);
  const inside = cr.filter((c) => c && c.inside);

  if (missing) {
    ui.admissible.className = 'verdict bad';
    ui.admissible.textContent =
      `${missing} joint(s) are not crossed at all: the line does not span ` +
      'the arch.';
    return;
  }
  if (out.length) {
    // How far out, and where: the worst joint is the one to look at.
    let worst = out[0];
    for (const c of out) {
      const miss = (x) => (x.s < 0 ? -x.s : x.s - 1);
      if (miss(c) > miss(worst)) worst = c;
    }
    const side = worst.s < 0 ? 'below the intrados' : 'beyond the extrados';
    ui.admissible.className = 'verdict bad';
    ui.admissible.textContent =
      `NOT admissible — the line leaves the ring at ${out.length} of ` +
      `${cr.length} joints, worst ${side} by ` +
      `${(100 * Math.abs(worst.s < 0 ? worst.s : worst.s - 1)).toFixed(0)}% ` +
      'of the joint.';
    return;
  }
  // Inside everywhere: report how much room is left, which is the closest the
  // line comes to either face.
  const margin = Math.min(...inside.map((c) => Math.min(c.s, 1 - c.s)));
  ui.admissible.className = 'verdict ok';
  ui.admissible.textContent =
    `Admissible — the line stays inside all ${cr.length} joints, closest ` +
    `approach ${(100 * margin).toFixed(0)}% of the joint from a face. ` +
    'By the safe theorem, the arch stands.' + frictionNote(cr);
}

/**
 * What the joints ask of friction, appended to the verdict.
 *
 * The safe theorem says nothing about sliding: Heyman's third assumption
 * grants it. The number is therefore reported beside the verdict rather than
 * folded into it, and the comparison with the friction the masonry actually
 * has is left to the reader.
 */
function frictionNote(crossings) {
  const m = analysisModel();
  if (!state.fp || !m?.joints) return '';
  const got = jointForces(state.fp, crossings, m.joints);
  if (!(got.muReq > 0)) return '';
  if (!Number.isFinite(got.muReq)) {
    return ` Joint ${got.worst + 1} carries no compression: no coefficient of `
      + 'friction holds it.';
  }
  return ` Friction demanded: ${got.muReq.toFixed(2)} at joint ${got.worst + 1}`
    + ' (sliding is not part of the safe theorem).';
}

function imageBounds(m) {
  if (!m) return null;
  if (m.imageDrawSize) {
    return { xmin: 0, xmax: m.imageDrawSize[0], ymin: 0, ymax: m.imageDrawSize[1] };
  }
  if (m.imageSize) {
    const upp = m.frame?.coordinates === 'physical'
      ? m.frame.units_per_pixel : 1;
    return { xmin: 0, xmax: m.imageSize[0] * upp, ymin: 0, ymax: m.imageSize[1] * upp };
  }
  return null;
}

function mergeBounds(a, b) {
  if (!a) return b;
  if (!b) return a;
  return {
    xmin: Math.min(a.xmin, b.xmin),
    xmax: Math.max(a.xmax, b.xmax),
    ymin: Math.min(a.ymin, b.ymin),
    ymax: Math.max(a.ymax, b.ymax),
  };
}

function fitViews() {
  const m = state.model;
  if (!m) return;
  mainAx.syncSize();
  forceAx.syncSize();
  plotAx.syncSize();

  const blockBounds = m.blocks && m.blocks.length ? bounds(m.blocks) : null;
  const b = mergeBounds(blockBounds, imageBounds(m))
    ?? { xmin: 0, xmax: 1, ymin: 0, ymax: 1 };
  mainAx.fit(b);

  fitForceView();
  plotAx.fit(plotContentBounds(), 0.12);
  state.plotFitKey = null;
}

function fitForceView() {
  if (!state.fp) return;
  forceAx.syncSize();
  const pts = forceStationPoints(state.fp);
  const xs = [state.fp.pole[0], ...pts.map((p) => p[0])];
  const ys = [state.fp.pole[1], ...pts.map((p) => p[1])];
  if (state.ends.construction?.trial) {
    xs.push(state.ends.construction.trial[0]);
    ys.push(state.ends.construction.trial[1]);
  }
  forceAx.fit({
    xmin: Math.min(...xs), xmax: Math.max(...xs),
    ymin: Math.min(...ys), ymax: Math.max(...ys),
  }, 0.12);
  panForcePolygonLeft();
}

function forceStationPoint(s) {
  return Array.isArray(s) ? s : [0, s];
}

function forceStationPoints(fp) {
  return (fp?.stations ?? []).map(forceStationPoint);
}

function panForcePolygonLeft() {
  forceAx.pan(-forceAx.box.w * 0.30, 0);
}

function constructionProgress() {
  const g = state.ends.construction;
  const n = state.fp?.stations?.length ?? 0;
  if (!g || !g.trial || !g.preliminary || !state.lot || n < 1) return null;
  const max = 2 * n + 1;
  const step = Math.max(0, Math.min(state.constructionStep, max));
  const correctionStep = n + 1;
  return {
    step,
    max,
    n,
    trialSegments: Math.min(step, n),
    correctionVisible: step >= correctionStep,
    finalSegments: Math.max(0, Math.min(n, step - correctionStep)),
  };
}

function constructionStatus(progress) {
  if (!progress) return 'impose A and B';
  const { step, max, n } = progress;
  if (step === 0) return "trial pole O'";
  if (step <= n) return `trial ray ${step}/${n}`;
  if (step === n + 1) return 'pole correction';
  return `corrected ray ${step - n - 1}/${n}`;
}

function constructionEquilibrium(progress) {
  const loads = state.fp?.magnitudes?.length ?? 0;
  if (!progress || loads < 1) return null;
  if (!ui.showConstruction.checked || !ui.showEquilibrium.checked) return null;
  if (!progress.correctionVisible) {
    if (progress.trialSegments < 2) return null;
    const block = Math.min(loads - 1, progress.trialSegments - 2);
    return {
      block,
      trial: true,
      title: loadTitle(block),
    };
  }
  if (progress.finalSegments < 2) return null;
  const block = Math.min(loads - 1, progress.finalSegments - 2);
  return {
    block,
    trial: false,
    title: loadTitle(block),
  };
}

function loadTitle(loadIndex) {
  const m = state.model;
  if (!m || loadIndex === null || loadIndex < 0) return null;
  const seqIndex = state.spanKept?.length ? state.spanKept[loadIndex] : loadIndex;
  const original = state.seq?.order?.[seqIndex];
  const active = analysisModel();
  if (active !== m && Number.isInteger(original)) {
    if (original < active.blocks.length) return `Block #${(active.sources?.[original]?.[0] ?? original) + 1}`;
    const force = analysisForces().sourceIndices?.[original - active.blocks.length] ?? 0;
    const region = state.regionAnalysis?.forces.regionSources?.[force];
    return region != null ? `Load region block #${region + 1}` : `Force #${force + 1}`;
  }
  if (!Number.isInteger(original)) return `Block #${loadIndex + 1}`;
  if (original < (m.blocks?.length ?? 0)) return `Block #${original + 1}`;
  return `Force #${original - (m.blocks?.length ?? 0) + 1}`;
}

function loadIndexForBlock(blockIndex) {
  const m = state.model;
  if (!m || !state.seq?.order || blockIndex < 0 || blockIndex >= m.blocks.length) return null;
  const active = analysisModel();
  const index = active !== m ? active.sources?.findIndex((ids) => ids.includes(blockIndex)) : blockIndex;
  if (index == null || index < 0) return null;
  const seqIndex = state.seq.order.indexOf(index);
  if (seqIndex < 0) return null;
  if (state.spanKept?.length) {
    const keptIndex = state.spanKept.indexOf(seqIndex);
    return keptIndex >= 0 ? keptIndex : null;
  }
  return seqIndex;
}

function selectedBlockEquilibrium() {
  const m = state.model;
  const block = state.selectedEquilibriumBlock;
  if (!ui.showEquilibrium.checked || block === null || !m?.blocks?.[block]
      || !m.centroids?.[block] || !state.fp || !state.lot?.points) return null;
  const loadIndex = loadIndexForBlock(block);
  if (loadIndex === null || loadIndex + 1 >= state.lot.points.length) return null;
  const active = analysisModel();
  const at = active === m ? block : active.sources?.findIndex((ids) => ids.includes(block));
  const pressure = [
    state.crossings?.[at]?.point ?? state.lot.points[loadIndex],
    state.crossings?.[at + 1]?.point ?? state.lot.points[loadIndex + 1],
  ];
  return {
    title: `Block #${block + 1}`,
    block: m.blocks[block],
    centroid: m.centroids[block],
    pressure,
    fp: state.fp,
    loadIndex,
    loadKind: state.fpKinds?.[loadIndex] ?? 0,
    forceUnit: barUnits().force,
  };
}

function syncConstructionSlider() {
  const progress = constructionProgress();
  const visible = sideView() === 'force';
  ui.forceConstruction.hidden = !visible;
  if (!visible) return;
  const enabled = Boolean(progress) && ui.showConstruction.checked;
  ui.forceConstructionStep.disabled = !enabled;
  ui.forceConstructionStep.max = progress ? String(progress.max) : '1';
  if (progress && state.constructionStep > progress.max) {
    state.constructionStep = progress.max;
  }
  ui.forceConstructionStep.value = progress ? String(progress.step) : '0';
  ui.forceConstructionStatus.textContent = ui.showConstruction.checked
    ? constructionStatus(progress)
    : 'construction hidden';
}

/**
 * What one data unit is called, in each of the two panes.
 *
 * The arch is drawn in the model's own frame, so it is metres only once the
 * arch has been scaled and pixels until then -- and a bar reading "200 px" is
 * the most visible warning on the drawing that the numbers are not yet
 * lengths. On the force polygon EVERY LENGTH IS A FORCE: the load line is the
 * weights end to end and the pole's abscissa is the horizontal thrust, so that
 * bar carries the force label of the same system, and "(unscaled)" where the
 * panels say the same.
 */
function barUnits() {
  const m = state.model;
  const scaled = m && m.frame && m.frame.coordinates === 'physical';
  const sys = SYSTEMS[state.system];
  return {
    length: scaled ? (sys?.length.label ?? '') : 'px',
    force: scaled ? (sys?.force.label ?? '') : '(unscaled)',
  };
}

function imagePerspectiveValues() {
  return {
    vertical: Number(state.imagePerspective?.vertical) || 0,
    horizontal: Number(state.imagePerspective?.horizontal) || 0,
  };
}

function setImagePerspective(vertical = 0, horizontal = 0) {
  const values = {
    vertical: Number(vertical) || 0,
    horizontal: Number(horizontal) || 0,
  };
  state.imagePerspective = values;
  ui.imagePerspectiveV.value = String(values.vertical);
  ui.imagePerspectiveH.value = String(values.horizontal);
}

function lerpPoint(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function imagePerspectiveCorners(x, y, w, h) {
  const { vertical, horizontal } = imagePerspectiveValues();
  const v = Math.max(-0.55, Math.min(0.55, Math.tan((vertical * Math.PI) / 180) * 0.48));
  const u = Math.max(-0.55, Math.min(0.55, Math.tan((horizontal * Math.PI) / 180) * 0.48));
  const svL = Math.max(0.45, 1 - v);
  const svR = Math.max(0.45, 1 + v);
  const shT = Math.max(0.45, 1 - u);
  const shB = Math.max(0.45, 1 + u);
  const sideNorm = Math.max(svL, svR, 1);
  const widthNorm = Math.max(shT, shB, 1);
  const leftH = h * svL / sideNorm;
  const rightH = h * svR / sideNorm;
  const topW = w * shT / widthNorm;
  const bottomW = w * shB / widthNorm;
  const cx = x + w / 2;
  const cy = y + h / 2;
  return {
    tl: [cx - topW / 2, cy - leftH / 2],
    tr: [cx + topW / 2, cy - rightH / 2],
    br: [cx + bottomW / 2, cy + rightH / 2],
    bl: [cx - bottomW / 2, cy + leftH / 2],
  };
}

/**
 * The photograph on its quadrilateral.
 *
 * The rectification is a true projective map computed in `render/warp.js` and
 * drawn as a single image, which is what keeps it free of the banding a
 * strip-by-strip approximation cannot avoid. Where the pixels cannot be read
 * back -- a photograph served from another origin taints the canvas -- there
 * is nothing to sample, and the image is drawn on its own rectangle instead:
 * unrectified, but visible and honest about it.
 */
function drawImageQuad(ctx, img, corners, alpha = 0.85) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!(iw > 0) || !(ih > 0)) return;

  const warped = warpToQuad(img, corners, { flipY: false });
  ctx.save();
  ctx.globalAlpha = alpha;
  if (warped) {
    ctx.drawImage(warped.canvas, warped.x, warped.y, warped.w, warped.h);
  } else {
    const xs = [corners.tl[0], corners.tr[0], corners.br[0], corners.bl[0]];
    const ys = [corners.tl[1], corners.tr[1], corners.br[1], corners.bl[1]];
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    ctx.drawImage(img, x, y, Math.max(...xs) - x, Math.max(...ys) - y);
  }
  ctx.restore();
}

function draw() {
  const m = state.model;
  if (!m) return;
  if (sideView() !== 'solid') { ui.solidCompositeLegend.hidden = true; ui.solidCompositeStatus.hidden = true; }
  syncConstructionSlider();
  const progress = ui.showConstruction.checked ? constructionProgress() : null;
  const constructing = progress && progress.step < progress.max;

  mainAx.begin();
  mainAx.reequalize();
  if (ui.showImage.checked && state.image && m.imageSize) {
    mainAx.clipped((c) => {
      // The stored file may be downscaled; the coordinates always refer to the
      // ORIGINAL pixel size, so the image is stretched onto that frame.
      const upp = m.frame.coordinates === 'physical'
        ? m.frame.units_per_pixel : 1;
      const W = m.imageDrawSize ? m.imageDrawSize[0] : m.imageSize[0] * upp;
      const H = m.imageDrawSize ? m.imageDrawSize[1] : m.imageSize[1] * upp;
      const [xa, ya] = mainAx.toPx([0, 0]);
      const [xb, yb] = mainAx.toPx([W, H]);
      const x = Math.min(xa, xb);
      const y = Math.min(ya, yb);
      const w = Math.abs(xb - xa);
      const h = Math.abs(yb - ya);
      const q = imagePerspectiveCorners(x, y, w, h);
      // Same vertical reflection as the old rectangular drawImage path: the
      // source top row lands on the lower edge of the model frame.
      drawImageQuad(c, state.image, {
        tl: q.bl, tr: q.br, br: q.tr, bl: q.tl,
      });
    });
  }
  if (ui.showBlocks.checked) {
    if (ui.showMech.checked && state.mech) {
      // While a mechanism is on show, what matters is which pieces move
      // together, not that adjacent stones are distinguishable.
      const moving = mechanismDisplayGeometry();
      const passive = m.blocks.map((_, i) => i).filter((i) => blockRole(m, i) !== 'structure' && !moving.loads.includes(i) && !moving.supports?.includes(i));
      drawBlocks(mainAx, passive.map((i) => m.blocks[i]), { colours: passive.map((i) => blockRole(m, i) === 'fixed' ? '#89939d' : '#e5cb83') });
      drawMacroBlocks(mainAx, moving.blocks, moving.bodyOf);
    } else {
      ensureGroups();
      const colours = ui.showGroups.checked
        ? m.blockGroups.map((id) => m.groups.find((g) => g.id === id)?.color)
        : null;
      const singleLayer = !['all', 'overlay', EQUIVALENT_LAYER].includes(state.layers.selection);
      const active = m.blocks.map((_, i) => !singleLayer || blockLayerKey(m, i) === state.layers.selection);
      const drawOrder = m.blocks.map((_, i) => i).sort((a, b) => Number(active[a]) - Number(active[b]));
      drawBlocks(mainAx, drawOrder.map((i) => m.blocks[i]), {
        labels: ui.showLabels.checked,
        colours: drawOrder.map((i) => blockRole(m, i) === 'fixed' ? '#89939d' : blockRole(m, i) === 'load' ? '#e5cb83' : colours?.[i]),
        opacities: drawOrder.map((i) => active[i] ? 1 : 0.14),
        numbers: drawOrder.map((i) => i + 1),
        // The row the block table has picked. `drawBlocks` already knows how
        // to single a voussoir out; nothing new is drawn for it.
        highlight: drawOrder.indexOf(state.selectedBlock ?? -1),
      });
      if (ui.showGroups.checked) drawGroupLabels();
    }
  }
  if (ui.showWeights.checked && m.centroids && m.weights) {
    drawWeights(mainAx, analysisModel().centroids, analysisModel().weights);
  }
  if (sideView() === 'radius' && state.ringAuto) drawRingStudyCurves();
  if (ui.showThrust.checked && state.lot && !constructing && state.layers.selection !== 'overlay') {
    // The band's width is the force in each segment; the slider says how wide
    // the largest is drawn. At nothing it is a bare line, which is what a
    // student wants when the band would cover the joints it is read against.
    drawThrustLine(mainAx, state.lot.points, state.segForces, {
      widthFactor: (Number(ui.thrustWidth.value) / 100) * 40,
    });
    if (ui.showConstruction.checked && ui.showRays.checked) {
      drawThrustLabels(mainAx, state.lot.points, {
        stride: raysStride(),
        poleName: 'O',
        overbar: true,
      });
    }
  }
  if (ui.showThrust.checked && state.layers.selection === 'overlay') {
    for (const r of state.layerSolutions) {
      if (r.lot) drawThrustLine(mainAx, r.lot.points, r.segForces, {
        colour: r.colour, centreColour: r.colour, widthFactor: (Number(ui.thrustWidth.value) / 100) * 40,
      });
      const settings = state.layers.settings[r.key];
      if (settings?.A || settings?.B) drawEnds(mainAx, settings.A, settings.B);
    }
  }
  if (ui.showReactions.checked && state.lot && state.fp) {
    drawSupportReactions();
  }
  if (ui.showCable.checked && state.lot) {
    // Reflected about the CHORD through the two ends, so the cable is hung
    // from A and B themselves. Reflecting about a horizontal line, as this
    // used to, left the cable floating clear of the springings on any arch
    // that was not symmetric -- which is exactly when the analogy is worth
    // looking at.
    drawCable(mainAx, hangingCable(state.lot.points), {
      weights: state.seq ? state.seq.weights : null,
      weightScale: (Number(ui.cableWeights.value) / 100) * 40,
      // The tag blocksLike already carries: 0 a voussoir, 1 a load applied by
      // hand. The construction treats the two alike; the drawing need not.
      kinds: state.seq ? state.seq.kind : null,
      // The cable is the line of thrust reflected, so segment i of one is
      // segment i of the other and carries the same force. Passing the same
      // list is what lets the two drawings be compared at a glance.
      forces: state.segForces,
      widthFactor: (Number(ui.thrustWidth.value) / 100) * 40,
    });
  }
  if (ui.showMech.checked && state.mech) {
    const a = state.mech;
    const amp = (Number(ui.mechAmp.value) / 100) * 0.25;   // radians, capped
    if (a.dof > 0 && amp > 0) {
      const T = regionMechanismTransforms(amp);
      const moving = mechanismDisplayGeometry();
      drawMechanism(mainAx, displaced(moving.blocks, moving.bodyOf, T));
      drawCentres(mainAx, a.motion);
    }
    drawHinges(mainAx, a.hinges);
  }
  drawAlphaPicks();
  if (ui.showConstruction.checked && state.ends.construction) {
    const preliminary = state.ends.construction.preliminary.points;
    if (progress && constructing) {
      drawPreliminary(mainAx, preliminary, {
        segments: progress.trialSegments,
      });
      if (ui.showRays.checked) {
        drawThrustLabels(mainAx, preliminary, {
          stride: raysStride(),
          poleName: "O'",
          overbar: true,
          segments: progress.trialSegments,
          colour: '#666',
        });
      }
      if (progress.finalSegments > 0 && state.lot) {
        drawThrustLine(mainAx, state.lot.points.slice(0, progress.finalSegments + 1),
          state.segForces?.slice(0, progress.finalSegments), {
            widthFactor: (Number(ui.thrustWidth.value) / 100) * 40,
          });
        if (ui.showRays.checked) {
          drawThrustLabels(mainAx, state.lot.points, {
            stride: raysStride(),
            poleName: 'O',
            overbar: true,
            segments: progress.finalSegments,
          });
        }
      }
    } else {
      drawPreliminary(mainAx, preliminary);
      if (ui.showRays.checked) {
        drawThrustLabels(mainAx, preliminary, {
          stride: raysStride(),
          poleName: "O'",
          overbar: true,
          colour: '#666',
        });
      }
    }
    if (!progress || progress.trialSegments > 0) {
      drawThrustConstructionNote(preliminary);
    }
  }
  if (state.ends.A || state.ends.B) drawEnds(mainAx, state.ends.A, state.ends.B);
  drawSupports(mainAx, analysisModel().pointA, analysisModel().pointB);
  if (ui.showJoints.checked || state.selectedJoint !== null) drawJoints();
  if (!ui.showMech.checked) reinforcementEditor.draw(mainAx);
  drawTrace();
  drawThreePointRingPicks();
  drawProfiles();
  drawForces();
  if (ui.showCalibration.checked || state.ref.picking) drawReference();
  if (ui.showCalibration.checked || state.measurements?.picking) drawMeasurements();
  mainAx.decorate();
  drawLayerLegend();
  const blockEq = selectedBlockEquilibrium();
  if (blockEq) drawBlockEquilibrium(mainAx, blockEq.block, blockEq);
  if (ui.showScale.checked) drawScaleBar(mainAx, { unit: barUnits().length });

  if (sideView() === 'solid') {
    drawSolidView();
    return;
  }
  if (sideView() === 'heyman') {
    drawHeymanView();
    return;
  }
  if (sideView() === 'radius') {
    drawRadiusView();
    return;
  }
  // Notes, Log and the block table put a pane over the canvas; there is no
  // drawing on show to make.
  const side = sideView();
  if (side === 'notes' || side === 'log' || side === 'blocktable') return;
  forceAx.begin();
  forceAx.reequalize();
  if (state.fp) {
    const equilibrium = constructionEquilibrium(progress);
    drawForcePolygon(forceAx, state.fp, {
      rayLabels: ui.showRays.checked,
      stride: raysStride(),
      reactions: ui.showReactions.checked,
      reactionLabels: reactionLabels(),
      construction: state.ends.construction,
      constructionLines: ui.showConstruction.checked,
      constructionStep: progress,
      loadKinds: state.fpKinds,
      equilibrium,
    });
  }
  forceAx.decorate();
  if (ui.showScale.checked) drawScaleBar(forceAx, { unit: barUnits().force });
}

function drawLayerLegend() {
  if (state.layers.selection !== 'overlay' || !state.layerSolutions.length) return;
  const c = mainAx.ctx, b = mainAx.box;
  c.save(); c.font = figureFont('11px Helvetica, Arial, sans-serif');
  const rows = state.layerSolutions.map((r) => ({ colour: r.colour,
    text: `${layerLabel(angularMode() ? r.key : Number(r.key))} · H = ${format(r.H, 'force', state.system)}` }));
  const w = Math.max(...rows.map((r) => c.measureText(r.text).width)) + 34;
  c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(b.x + 8, b.y + 8, w, rows.length * 18 + 10);
  c.textAlign = 'left'; c.textBaseline = 'middle';
  rows.forEach((r, i) => {
    const y = b.y + 20 + i * 18;
    c.strokeStyle = r.colour; c.lineWidth = 3; c.setLineDash([]);
    c.beginPath(); c.moveTo(b.x + 14, y); c.lineTo(b.x + 28, y); c.stroke();
    c.fillStyle = r.colour; c.fillText(r.text, b.x + 34, y);
  });
  c.restore();
}

function refreshDraw() {
  draw();
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(draw);
  setTimeout(draw, 0);
  setTimeout(draw, 40);
}

function drawSelectedBlockEquilibriumOverlay() {
  const blockEq = selectedBlockEquilibrium();
  if (blockEq) drawBlockEquilibrium(mainAx, blockEq.block, blockEq);
}

function refreshBlockSelection() {
  draw();
  drawSelectedBlockEquilibriumOverlay();
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => {
      draw();
      drawSelectedBlockEquilibriumOverlay();
    });
  }
  setTimeout(() => {
    draw();
    drawSelectedBlockEquilibriumOverlay();
  }, 0);
  setTimeout(() => {
    draw();
    drawSelectedBlockEquilibriumOverlay();
  }, 40);
}

function segmentForceAt(segment) {
  if (!state.segForces || !state.segForces.length) return NaN;
  return state.segForces[Math.min(segment, state.segForces.length - 1)];
}

function selectedHeymanPoint() {
  const i = state.selectedJoint;
  const m = analysisModel();
  if (i === null || !m?.joints || !state.crossings) return null;
  const crossing = state.crossings[i];
  if (!crossing) return null;
  return sectionPoint(m.joints[i], crossing, state.fp)
    ?? heymanPoint(m.joints[i], crossing, segmentForceAt(crossing.segment ?? i));
}

function allHeymanPoints() {
  const m = analysisModel();
  if (!m?.joints || !state.crossings) return [];
  return state.crossings
    .map((c, i) => {
      if (!c) return null;
      const p = sectionPoint(m.joints[i], c, state.fp)
        ?? heymanPoint(m.joints[i], c, segmentForceAt(c.segment ?? i));
      return p ? { ...p, joint: i } : null;
    })
    .filter(Boolean);
}

function heymanSafetyPoints(points) {
  const last = (analysisModel()?.joints?.length ?? 0) - 1;
  const imposed = ui.imposeEnds.checked && state.ends.A && state.ends.B;
  if (!imposed || last < 1) return points;
  return points.filter((p) => p.joint !== 0 && p.joint !== last);
}

function heymanSafetyLabel(safety) {
  if (!safety) return 'GSF = n/a';
  if (!Number.isFinite(safety.factor)) return 'GSF = inf';
  return `GSF = ${safety.factor.toPrecision(3)}`;
}

function heymanFrame() {
  const pts = allHeymanPoints();
  const joints = analysisModel()?.joints ?? [];
  const nMax = 1.1 * Math.max(1, ...pts.map((p) => Math.abs(p.N)));
  const tMax = Math.max(1, ...joints.map((j) => Math.hypot(
    j.b[0] - j.a[0], j.b[1] - j.a[1],
  )));
  return { nMax, tMax };
}

function radiusYValue(p) {
  if (state.radiusMetric === 'thrust') return p.horizontalThrust ?? p.weight * p.thrust;
  if (state.radiusMetric === 'ratio') {
    const H = p.horizontalThrust ?? p.weight * p.thrust;
    return p.weight ? H / p.weight : p.thrust;
  }
  return p.weight;
}

function radiusYLabel() {
  if (state.radiusMetric === 'thrust') return 'horizontal thrust';
  if (state.radiusMetric === 'ratio') return 'H/W';
  return 'total weight';
}

function formatRadiusY(value, scaled) {
  if (state.radiusMetric === 'ratio') return value.toPrecision(4);
  return scaled ? format(value, 'force', state.system) : value.toPrecision(4);
}

function reactionForces() {
  const fp = state.fp;
  if (!fp || !fp.stations || !fp.stations.length) return null;
  const top = forceStationPoint(fp.stations[0]);
  const bottom = forceStationPoint(fp.stations[fp.stations.length - 1]);
  return {
    RB: Math.hypot(top[0] - fp.pole[0], top[1] - fp.pole[1]),
    RA: Math.hypot(bottom[0] - fp.pole[0], bottom[1] - fp.pole[1]),
    H: fp.thrust,
  };
}

function drawSupportReactions() {
  const pts = state.lot?.points;
  const r = reactionForces();
  if (!pts || pts.length < 2 || !r) return;
  const scaled = state.model?.frame?.coordinates === 'physical';
  const label = (value) => (scaled
    ? format(value, 'force', state.system)
    : value.toPrecision(4));
  const span = Math.hypot(
    mainAx.view.xmax - mainAx.view.xmin,
    mainAx.view.ymax - mainAx.view.ymin,
  );
  const arrowLen = span * 0.07;
  const drawOne = (at, toward, name, value, side) => {
    const dx = toward[0] - at[0];
    const dy = toward[1] - at[1];
    const len = Math.hypot(dx, dy) || 1;
    const start = [at[0] - (dx / len) * arrowLen, at[1] - (dy / len) * arrowLen];
    drawArrow(mainAx, start, at, '#0072BD', 12, 2.6);
    mainAx.clipped((c) => {
      const [X, Y] = mainAx.toPx(start);
      drawReactionLabel(c, X + 10, Y + 5, name, label(value), {
        align: 'left',
        colour: '#000',
        baseline: 'middle',
      });
    });
  };
  drawOne(pts[0], pts[1], 'R_B', r.RB, 'left');
  drawOne(pts[pts.length - 1], pts[pts.length - 2], 'R_A', r.RA, 'right');
}

function drawThrustConstructionNote(points, text = 'trial line of thrust') {
  const pts = points;
  if (!pts || pts.length < 2) return;
  const i = Math.max(0, Math.floor((pts.length - 1) / 2));
  const a = pts[i];
  const b = pts[Math.min(i + 1, pts.length - 1)];
  mainAx.clipped((c) => {
    const [x0, y0] = mainAx.toPx(a);
    const [x1, y1] = mainAx.toPx(b);
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    let angle = Math.atan2(dy, dx);
    if (angle > Math.PI / 2) angle -= Math.PI;
    if (angle < -Math.PI / 2) angle += Math.PI;
    c.save();
    c.translate((x0 + x1) / 2 - (dy / len) * 10, (y0 + y1) / 2 + (dx / len) * 10);
    c.rotate(angle);
    c.font = figureFont('11px Helvetica, Arial, sans-serif');
    c.textAlign = 'center';
    c.textBaseline = 'bottom';
    c.fillStyle = '#666';
    c.fillText(text, 0, 0);
    c.restore();
  });
}

function reactionLabels() {
  const r = reactionForces();
  if (!r) return null;
  const scaled = state.model?.frame?.coordinates === 'physical';
  const f = (v) => (scaled ? format(v, 'force', state.system) : v.toPrecision(4));
  return {
    RA: f(r.RA),
    RB: f(r.RB),
    H: `H = ${f(r.H)}`,
  };
}

function drawGroupLabels() {
  const m = state.model;
  if (!m?.groups?.length || !m.centroids?.length) return;
  ensureGroups();
  mainAx.clipped((c) => {
    c.font = figureFont('bold 10px Helvetica, Arial, sans-serif');
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    m.groups.forEach((g, i) => {
      const pts = m.centroids.filter((_, k) => m.blockGroups[k] === g.id);
      if (!pts.length) return;
      const x = pts.reduce((s, p) => s + p[0], 0) / pts.length;
      const y = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      const [X, Y] = mainAx.toPx([x, y]);
      c.fillStyle = 'rgba(255,255,255,0.78)';
      c.strokeStyle = 'rgba(40,40,40,0.45)';
      c.lineWidth = 0.8;
      c.beginPath();
      if (typeof c.roundRect === 'function') c.roundRect(X - 13, Y - 9, 26, 18, 4);
      else c.rect(X - 13, Y - 9, 26, 18);
      c.fill();
      c.stroke();
      c.fillStyle = '#222';
      c.fillText(`G${i + 1}`, X, Y + 0.5);
    });
  });
}

function plotContentBounds() {
  if (sideView() === 'heyman') {
    const { nMax, tMax } = heymanFrame();
    const domain = heymanDomain(tMax, nMax);
    if (reinforcementActive()) {
      const m = analysisModel(), fs = reinforcementCapacities(m);
      (m.joints ?? []).forEach((j, i) => domain.push(...reinforcedDomain(Math.hypot(j.b[0] - j.a[0], j.b[1] - j.a[1]), nMax, fs[i])));
    }
    const pts = allHeymanPoints();
    const xs = domain.map((q) => q.N).concat(pts.map((q) => q.N), 0);
    const ys = domain.map((q) => q.M).concat(pts.map((q) => q.M), 0);
    return {
      xmin: Math.min(...xs), xmax: Math.max(...xs),
      ymin: Math.min(...ys), ymax: Math.max(...ys),
    };
  }
  const pts = state.thicknessStudy?.points ?? [];
  const bands = currentBands();
  const xs = pts.map((q) => q.plotTri ?? q.tri);
  const ys = pts.map((q) => radiusYValue(q));
  if (bands && state.radiusMetric !== 'weight') {
    for (const row of bands.rows) {
      for (const which of ['free', 'pinned']) {
        for (const side of ['min', 'max']) {
          const y = bandY(row, { band: which, side });
          if (y === null) continue;
          xs.push(row.tri);
          ys.push(y);
        }
      }
    }
  }
  if (!xs.length) return { xmin: 0, xmax: 1, ymin: 0, ymax: 1 };
  return {
    xmin: Math.min(...xs),
    xmax: Math.max(...xs),
    ymin: 0,
    ymax: Math.max(...ys),
  };
}

function ensurePlotFit() {
  const frame = heymanFrame();
  const mode = sideView() === 'heyman'
    ? `nm:${state.model?.joints?.length ?? 0}:${state.segForces?.join(',') ?? ''}:`
      + `${frame.nMax}:${frame.tMax}`
    : `study:${state.thicknessStudy?.points?.length ?? 0}:`
      + `${state.thicknessStudy?.minTri ?? ''}:${state.thicknessStudy?.maxTri ?? ''}:`
      + `${state.thicknessBands?.rows?.length ?? 0}:${state.thicknessBands?.token ?? ''}:`
      + `${state.radiusMetric}:${state.radiusStudyMethod}`;
  if (state.plotFitKey === mode) return;
  plotAx.syncSize();
  plotAx.fit(plotContentBounds(), 0.12);
  state.plotFitKey = mode;
}

function drawPolyline(ax, pts, colour = '#0072BD', width = 2) {
  if (!pts.length) return;
  ax.clipped((c) => {
    c.beginPath();
    pts.forEach((p, i) => {
      const [X, Y] = ax.toPx(p);
      if (i === 0) c.moveTo(X, Y); else c.lineTo(X, Y);
    });
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.stroke();
  });
}

function drawMarker(ax, p, colour = '#A2142F', radius = 4, stroke = null) {
  ax.clipped((c) => {
    const [X, Y] = ax.toPx(p);
    c.beginPath();
    c.arc(X, Y, radius, 0, 2 * Math.PI);
    c.fillStyle = colour;
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 1.4;
      c.stroke();
    }
  });
}

// THE CONVEX HULL OF THE SAMPLED STATES USED TO BE DRAWN HERE, and is gone.
// It hulled the admissible states and, worse, the inadmissible ones, which is
// not a region of anything: a state that does not stand says nothing about its
// neighbours, and the pink polygon it produced claimed a shape the mechanics
// never asserted. The band the figure wants is the least and the greatest
// thrust that admit SOME line, which `collapseRange` and `pinnedRange` return
// exactly -- see `drawThrustBand`. The scatter is still drawn, as the record of
// where the student has been.

/**
 * The y value a band edge plots at, in whichever metric is on show.
 *
 * The rows carry the thrust as a FRACTION of the ring's weight, because that is
 * what the mechanics returns and what the published figure plots. An absolute
 * thrust is that fraction times the weight of the ring AT THAT THICKNESS, which
 * the row also carries -- and against total weight there is no band at all,
 * since the weight of a ring does not depend on how hard it is pushed.
 */
function bandY(row, edge) {
  const f = row?.[edge.band]?.[edge.side];
  if (!Number.isFinite(f)) return null;
  if (state.radiusMetric === 'ratio') return f;
  if (state.radiusMetric === 'thrust') return f * row.weight;
  return null;
}

/**
 * One admissible band: the region between its least and its greatest thrust.
 *
 * Drawn as a single closed path, out along the minimum and back along the
 * maximum, so the two edges cannot come apart. Rows where this band does not
 * exist -- a ring too thin to stand at all, under that family -- break the
 * path rather than being bridged across, because a band drawn across a gap
 * claims the ring stands where it does not.
 */
function drawThrustBand(bands, which, style) {
  if (!bands || state.radiusMetric === 'weight') return;
  const runs = [];
  let run = [];
  for (const row of bands.rows) {
    const lo = bandY(row, { band: which, side: 'min' });
    const hi = bandY(row, { band: which, side: 'max' });
    if (lo === null || hi === null) {
      if (run.length) runs.push(run);
      run = [];
      continue;
    }
    run.push({ tri: row.tri, lo, hi });
  }
  if (run.length) runs.push(run);

  plotAx.clipped((c) => {
    for (const seg of runs) {
      if (seg.length < 2) continue;
      c.beginPath();
      seg.forEach((q, i) => {
        const [X, Y] = plotAx.toPx([q.tri, q.lo]);
        if (i === 0) c.moveTo(X, Y); else c.lineTo(X, Y);
      });
      for (let i = seg.length - 1; i >= 0; i--) {
        const [X, Y] = plotAx.toPx([seg[i].tri, seg[i].hi]);
        c.lineTo(X, Y);
      }
      c.closePath();
      c.fillStyle = style.fill;
      c.fill();
      c.strokeStyle = style.stroke;
      c.lineWidth = 1.4;
      c.stroke();
    }
  });
}

/** Which band is which, in the corner. */
function drawBandLegend(bands) {
  if (state.radiusMetric === 'weight') return;
  const rows = [
    ['free', 'rgba(46,125,50,0.9)', 'rgba(46,125,50,0.16)', 'Couplet: Hmin-Hmax'],
    ['pinned', 'rgba(0,114,189,0.9)', 'rgba(0,114,189,0.16)', 'A and B at mid-depth'],
  ].filter(([key]) => bands.rows.some((r) => r[key]));
  if (!rows.length) return;
  plotAx.clipped((c) => {
    c.font = figureFont('11px Helvetica, Arial, sans-serif');
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    const x = plotAx.box.x + 14;
    let y = plotAx.box.y + 16;
    for (const [, stroke, fill, label] of rows) {
      c.fillStyle = fill;
      c.fillRect(x, y - 6, 22, 12);
      c.strokeStyle = stroke;
      c.lineWidth = 1.4;
      c.strokeRect(x, y - 6, 22, 12);
      c.fillStyle = '#333';
      c.fillText(label, x + 30, y);
      y += 18;
    }
  });
}

function drawBandEdgeMarkers(bands) {
  if (!bands || state.radiusMetric === 'weight') return;
  const styles = [
    { band: 'free', colour: '#2e7d32', label: 'Hmin/Hmax' },
    { band: 'pinned', colour: '#0072BD', label: 'mid A-B' },
  ];
  plotAx.clipped((c) => {
    c.font = figureFont('10px Helvetica, Arial, sans-serif');
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    for (const row of bands.rows) {
      for (const s of styles) {
        if (!row[s.band]) continue;
        for (const side of ['min', 'max']) {
          const y = bandY(row, { band: s.band, side });
          if (y === null) continue;
          const [X, Y] = plotAx.toPx([row.tri, y]);
          c.beginPath();
          c.arc(X, Y, s.band === 'pinned' ? 4 : 3.2, 0, 2 * Math.PI);
          c.fillStyle = s.colour;
          c.fill();
          if (s.band !== 'pinned') {
            c.strokeStyle = '#000';
            c.lineWidth = 0.6;
            c.stroke();
          }
        }
      }
    }
    const last = bands.rows[bands.rows.length - 1];
    if (last?.free) {
      const yMin = bandY(last, { band: 'free', side: 'min' });
      const yMax = bandY(last, { band: 'free', side: 'max' });
      c.fillStyle = '#2e7d32';
      if (yMin !== null) {
        const [X, Y] = plotAx.toPx([last.tri, yMin]);
        c.fillText('Hmin', X + 6, Y);
      }
      if (yMax !== null && Math.abs(yMax - yMin) > 1e-6) {
        const [X, Y] = plotAx.toPx([last.tri, yMax]);
        c.fillText('Hmax', X + 6, Y);
      }
    }
  });
}

function drawCoupletStudyCurves() {
  const bands = currentBands();
  if (!bands) return;
  const visible = new Set(state.visibleStudyTris.map((tri) => tri.toPrecision(12)));
  mainAx.clipped((c) => {
    for (const row of bands.rows) {
      if (!visible.has(row.tri.toPrecision(12))) continue;
      for (const [band, colour, width] of [
        [row.free, 'rgba(46,125,50,0.86)', 2.4],
        [row.pinned, 'rgba(0,114,189,0.92)', 2.1],
      ]) {
        if (!band) continue;
        for (const side of ['minLine', 'maxLine']) {
          const pts = band[side] ?? [];
          if (pts.length < 2) continue;
          c.beginPath();
          pts.forEach((q, i) => {
            const [X, Y] = mainAx.toPx(q);
            if (i === 0) c.moveTo(X, Y); else c.lineTo(X, Y);
          });
          c.strokeStyle = colour;
          c.lineWidth = width;
          c.stroke();
        }
      }
    }
  });
}

function drawRingStudyCurves() {
  if (isCoupletStudy()) {
    drawCoupletStudyCurves();
    return;
  }
  const pts = state.thicknessStudy?.points ?? [];
  const visible = new Set(state.visibleStudyTris.map((tri) => tri.toPrecision(12)));
  mainAx.clipped((c) => {
    for (const p of pts) {
      if (!visible.has(p.tri.toPrecision(12))) continue;
      if (!p.lot || p.lot.length < 2) continue;
      c.beginPath();
      p.lot.forEach((q, i) => {
        const [X, Y] = mainAx.toPx(q);
        if (i === 0) c.moveTo(X, Y); else c.lineTo(X, Y);
      });
      c.strokeStyle = p.admissible ? 'rgba(46,125,50,0.45)' : 'rgba(162,20,47,0.28)';
      c.lineWidth = p.admissible ? 1.8 : 0.8;
      c.stroke();
    }
  });
}

function drawAxisLetters(ax) {
  ax.clipped((c) => {
    const b = ax.box;
    const [x0, y0] = ax.toPx([0, 0]);
    c.save();
    c.strokeStyle = '#000';
    c.fillStyle = '#262626';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(b.x, y0); c.lineTo(b.x + b.w, y0);
    c.moveTo(x0, b.y); c.lineTo(x0, b.y + b.h);
    c.stroke();

    c.beginPath();
    c.moveTo(b.x + b.w, y0);
    c.lineTo(b.x + b.w - 8, y0 - 4);
    c.moveTo(b.x + b.w, y0);
    c.lineTo(b.x + b.w - 8, y0 + 4);
    c.moveTo(x0, b.y);
    c.lineTo(x0 - 4, b.y + 8);
    c.moveTo(x0, b.y);
    c.lineTo(x0 + 4, b.y + 8);
    c.stroke();

    c.font = figureFont('bold 17.2px Helvetica, Arial, sans-serif');
    c.textAlign = 'right';
    c.textBaseline = 'bottom';
    c.fillText('N', b.x + b.w - 10, y0 - 5);
    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.fillText('M', x0 + 6, b.y + 9);
    c.restore();
  });
}

/**
 * Why the N-M diagram has nothing to show, in the words that fit the case.
 *
 * There are four quite different reasons and they ask for four different things
 * of the student: build an arch, pick a joint, move the line so it reaches the
 * joints, or accept that this assembly is not a chain and the diagram is about
 * chains. Saying "no data" would answer none of them.
 */
/** A fragment written to follow a dash, made to stand on its own. */
function sentence(text) {
  const said = String(text ?? '').trim();
  if (!said) return said;
  return said[0].toUpperCase() + said.slice(1) + (/[.!?]$/.test(said) ? '' : '.');
}

function heymanUnavailable() {
  const m = analysisModel();
  if (!m?.blocks?.length) {
    return {
      head: 'Nothing to section yet',
      body: 'Trace an arch, or choose an example, and the diagram will follow.',
    };
  }
  if (!m.joints) {
    // The recovery already worked out what is wrong and what to do about it;
    // repeating any of it here would only make the notice longer to read.
    return {
      head: 'This structure is more than one branch',
      // The reason was written to follow "no joints for this example --", so
      // it starts in the middle of a sentence; here it begins one.
      body: sentence(m.jointRecovery?.reason
        ?? 'its blocks are not a chain of abutting voussoirs, and the N-M '
          + 'diagram is drawn at a joint'),
      status: 'The N-M diagram is drawn at a joint, and this structure has none.',
    };
  }
  if (!state.lot || !state.crossings) {
    return {
      head: 'No line of thrust yet',
      body: 'The diagram reads the force and the eccentricity off the line '
        + 'where it crosses a joint, so there has to be a line first.',
    };
  }
  if (state.selectedJoint !== null) {
    return {
      head: `Joint ${state.selectedJoint} is not crossed`,
      body: 'The line of thrust does not reach this joint, so there is no '
        + 'force on it to draw. Move the thrust, or pick another joint.',
    };
  }
  return {
    head: 'Click a joint on the arch',
    body: 'Every joint has a point in this plane; the diagram shows the one you '
      + 'pick, against the wedge the masonry allows it.',
    status: `Click a joint to show its Heyman N-M diagram. ${heymanSafetyLabel(safety0())}`,
  };
}

/** The safety label wants the same points the caller has; recomputed cheaply. */
function safety0() {
  return heymanGeometricalSafety(heymanSafetyPoints(allHeymanPoints()));
}

/** Why the thickness study has nothing to show. */
function radiusUnavailable() {
  const said = state.thicknessStudy?.reason;
  if (said) {
    return { head: 'The study could not be run', body: said, status: said };
  }
  return {
    head: 'This study is drawn on a parametric ring',
    body: 'It sweeps the thickness ratio t/ri of a circular ring built from its '
      + 'numbers — inner radius, ratio, voussoirs — and reports which of the '
      + 'states it passes through are admissible. Build one under Geometry → '
      + 'Parametric arch and the curve appears here.',
    status: 'Generate a circular ring to plot t/ri.',
  };
}

function drawHeymanView() {
  ensurePlotFit();
  plotAx.begin();
  plotAx.title = state.selectedJoint !== null
    ? `Heyman N-M, joint ${state.selectedJoint}` : 'Heyman N-M';
  plotAx.xlabel = 'N';
  plotAx.ylabel = 'M';
  const nm = selectedHeymanPoint();
  const allPts = allHeymanPoints();
  const safety = heymanGeometricalSafety(heymanSafetyPoints(allPts));
  if (!nm) {
    drawAxisLetters(plotAx);
    const why = heymanUnavailable();
    drawNotice(plotAx, [why.head, ...wrapText(plotAx.ctx, why.body, plotAx.box.w - 40)]);
    ui.plotStatus.textContent = why.status ?? `${why.head} ${why.body}`;
    plotAx.decorate();
    return;
  }

  const { nMax } = heymanFrame();
  const d = heymanDomain(nm.thickness, nMax);
  const third = thirdMiddleBand(nm.thickness, nMax);
  const strengthened = reinforcementActive() ? currentReinforcedAssessment().points[state.selectedJoint] : null;
  if (strengthened) {
    const domain = reinforcedDomain(nm.thickness, nMax, strengthened.fibres);
    plotAx.clipped((c) => {
      c.beginPath(); domain.forEach((p, i) => { const xy = plotAx.toPx([p.N, p.M]); if (i) c.lineTo(...xy); else c.moveTo(...xy); });
      c.closePath(); c.fillStyle = 'rgba(0,109,186,0.12)'; c.fill();
      c.strokeStyle = '#006dba'; c.lineWidth = 2; c.stroke();
    });
  }
  plotAx.clipped((c) => {
    c.beginPath();
    d.forEach((q, i) => {
      const [X, Y] = plotAx.toPx([q.N, q.M]);
      if (i === 0) c.moveTo(X, Y); else c.lineTo(X, Y);
    });
    c.closePath();
    c.fillStyle = 'rgba(46,125,50,0.16)';
    c.fill();
    c.strokeStyle = '#000';
    c.lineWidth = 1.4;
    for (const end of d.slice(1)) {
      c.beginPath();
      let [X, Y] = plotAx.toPx([0, 0]);
      c.moveTo(X, Y);
      [X, Y] = plotAx.toPx([end.N, end.M]);
      c.lineTo(X, Y);
      c.stroke();
    }

    c.setLineDash([6, 4]);
    c.strokeStyle = '#2e7d32';
    c.lineWidth = 1;
    for (const end of third.slice(1)) {
      c.beginPath();
      let [X, Y] = plotAx.toPx([0, 0]);
      c.moveTo(X, Y);
      [X, Y] = plotAx.toPx([end.N, end.M]);
      c.lineTo(X, Y);
      c.stroke();
    }
    c.setLineDash([]);

    // The labels on the diagram are set 30 per cent larger than the tick text:
    // they name the three lines a student is being asked to compare, and at the
    // size of an axis number they read as part of the furniture.
    c.font = figureFont('13px Helvetica, Arial, sans-serif');
    c.fillStyle = '#2e7d32';
    c.textAlign = 'left';
    let [lx, ly] = plotAx.toPx([d[1].N, d[1].M]);
    c.textBaseline = 'bottom';
    c.fillText('intrados limit', lx + 5, ly - 2);
    [lx, ly] = plotAx.toPx([d[2].N, d[2].M]);
    c.textBaseline = 'top';
    c.fillText('extrados limit', lx + 5, ly + 2);
    [lx, ly] = plotAx.toPx([third[1].N, third[1].M]);
    c.textBaseline = 'bottom';
    c.fillText('middle third', lx + 5, ly - 2);
  });
  drawAxisLetters(plotAx);
  for (const p of allPts) {
    drawMarker(plotAx, [p.N, p.M], 'rgba(110,110,110,0.45)', 2.8);
  }
  if (safety?.point) {
    drawMarker(plotAx, [safety.point.N, safety.point.M], '#fff', 6.2,
      safety.factor >= 1 ? '#2e7d32' : '#A2142F');
  }
  const pointAdmissible = strengthened ? strengthened.admissible : nm.inside;
  drawMarker(plotAx, [nm.N, nm.M], pointAdmissible ? '#2e7d32' : '#A2142F');
  // The same verdict as the point, said in masonry rather than in coordinates.
  if (strengthened) drawReinforcedSection(plotAx, strengthened, SYSTEMS[state.system].force.label);
  else drawJointCell(plotAx, nm);
  plotAx.clipped((c) => {
    const [X, Y] = plotAx.toPx([nm.N, nm.M]);
    c.font = figureFont('bold 13px Helvetica, Arial, sans-serif');
    c.fillStyle = pointAdmissible ? '#2e7d32' : '#A2142F';
    c.textAlign = 'left';
    c.textBaseline = 'bottom';
    c.fillText('current', X + 6, Y - 5);

    c.font = figureFont('bold 16px Helvetica, Arial, sans-serif');
    c.fillStyle = safety?.factor >= 1 ? '#2e7d32' : '#A2142F';
    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.fillText(heymanSafetyLabel(safety) + (strengthened ? ' (unreinforced)' : ''), plotAx.box.x + 10, plotAx.box.y + 10);
    if (safety?.point?.joint !== undefined) {
      c.font = figureFont('13px Helvetica, Arial, sans-serif');
      c.fillText(`critical joint ${safety.point.joint}`,
        plotAx.box.x + 10, plotAx.box.y + 32);
    }
  });
  const scaled = analysisModel()?.frame?.coordinates === 'physical';
  ui.plotStatus.textContent = `joint ${state.selectedJoint}: N = `
    + (scaled ? format(nm.N, 'force', state.system) : nm.N.toPrecision(4))
    + `, M = ${nm.M.toPrecision(4)}, ecc = ${nm.ecc.toPrecision(4)}, `
    + `${heymanSafetyLabel(safety)}`;
  if (strengthened) ui.plotStatus.textContent += ` (unreinforced GSF) · reinforced: ${strengthened.admissible ? 'admissible' : 'NOT admissible'} · ${strengthened.fibres.length} fibre crossing(s)`
    + (strengthened.tensionFace ? ` · tensile contribution required at ${strengthened.tensionFace}; flexural utilisation ${(100 * strengthened.utilisation).toFixed(1)}%` : ' · no tensile contribution required')
    + ' · blue: reinforced domain; black: original. Ideal bond.';
  plotAx.decorate();
}

function drawRadiusView() {
  ensurePlotFit();
  plotAx.begin();
  plotAx.title = isCoupletStudy()
    ? 'Couplet thickness study' : 'Circular ring thickness study';
  plotAx.xlabel = 't/ri';
  plotAx.ylabel = radiusYLabel();
  const pts = state.thicknessStudy?.points ?? [];
  const bands = currentBands();
  if (pts.length || bands) {
    // THE BANDS FIRST, and behind everything: they are the curve, the states
    // are where the student has been on it.
    drawThrustBand(bands, 'free', {
      fill: 'rgba(46,125,50,0.16)', stroke: 'rgba(46,125,50,0.9)',
    });
    drawThrustBand(bands, 'pinned', {
      fill: 'rgba(0,114,189,0.16)', stroke: 'rgba(0,114,189,0.9)',
    });
    if (isCoupletStudy()) {
      drawBandEdgeMarkers(bands);
    } else {
      for (const p of pts.filter((q) => !q.midBase)) {
        drawMarker(plotAx, [p.plotTri ?? p.tri, radiusYValue(p)],
          p.admissible ? '#2e7d32' : '#A2142F', p.admissible ? 4.2 : 2.6);
      }
    for (const p of pts.filter((q) => q.midBase)) {
      drawMarker(plotAx, [p.plotTri ?? p.tri, radiusYValue(p)],
        '#0072BD', p.admissible ? 5 : 3.4);
    }
    }
    if (bands) drawBandLegend(bands);
    const scaled = analysisModel()?.frame?.coordinates === 'physical';
    const current = pts.find((p) => Math.abs(p.tri - state.ringStudySource?.tri) < 1e-9)
      ?? pts[pts.length - 1];
    const mode = state.ringStudySource?.poleni ? 'Poleni dome lune' : 'constant Z depth';
    const band = bands
      ? `band ${bands.rows.length}/${bands.total} thicknesses`
        + `${bands.running ? ' (running)' : ''} · `
      : '';
    if (isCoupletStudy()) {
      const last = bands?.rows?.find((p) => Math.abs(p.tri - state.ringStudySource?.tri) < 1e-9)
        ?? bands?.rows?.[bands.rows.length - 1];
      const span = last?.free && Math.abs(last.free.max - last.free.min) < 1e-5
        ? 'unique LOT'
        : last?.free ? `H/W ${last.free.min.toPrecision(4)} - ${last.free.max.toPrecision(4)}`
          : 'no admissible LOT';
      ui.plotStatus.textContent = `${mode} · Couplet method · ${band}${span}`;
    } else {
      ui.plotStatus.textContent = `${mode} · ${band}`
        + `${pts.length} states · ${pts.filter((p) => p.admissible).length} admissible · `
        + (current
          ? `current t/ri = ${current.tri.toPrecision(4)}, ${radiusYLabel()} `
            + formatRadiusY(radiusYValue(current), scaled)
          : `t/ri step ${ui.ringTri.step}`);
    }
  } else {
    const why = radiusUnavailable();
    drawNotice(plotAx, [why.head, ...wrapText(plotAx.ctx, why.body, plotAx.box.w - 40)]);
    ui.plotStatus.textContent = why.status ?? `${why.head} ${why.body}`;
  }
  plotAx.decorate();
}

/* ---------------------------------------------------------------- tracing -- */

const TRACE_COLOUR = { inner: '#0072BD', outer: '#7E2F8E' };

function drawTrace() {
  const t = state.trace;
  if (!t) return;
  if (ui.showTraceGuides.checked) mainAx.clipped((c) => {
    for (const which of ['inner', 'outer']) {
      const pts = t[which];
      if (!pts.length) continue;
      const live = t.armed === which && t.cursor
        ? [...pts, t.cursor] : pts;
      c.strokeStyle = TRACE_COLOUR[which];
      c.lineWidth = 2;
      c.setLineDash(t.armed === which ? [5, 3] : []);
      c.beginPath();
      live.forEach((p, i) => {
        const [X, Y] = mainAx.toPx(p);
        if (i === 0) c.moveTo(X, Y); else c.lineTo(X, Y);
      });
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = TRACE_COLOUR[which];
      pts.forEach((p) => {
        const [X, Y] = mainAx.toPx(p);
        c.beginPath();
        c.arc(X, Y, 3, 0, 2 * Math.PI);
        c.fill();
      });
    }
  });
  if (ui.showBlockConstruction.checked) drawNormalPreview();
}

const NORMAL_COLOUR = { reference: '#D95319', failed: '#A2142F' };

/**
 * The curve the joint normals are taken from, the normal at every station
 * and the cuts they give, so that "normal to the mean line" and "normal to
 * the extrados" can be seen before, and after, the blocks are generated. A cut
 * that cannot be built is drawn in red at the station where it fails.
 */
function drawNormalPreview() {
  const t = state.trace;
  const mode = ui.traceCutMode?.value;
  if (!t || t.armed || (mode !== 'normal-outer' && mode !== 'normal-midline')) return;
  if (t.inner.length < 2 || t.outer.length < 2) return;
  const n = Math.max(1, Number(ui.nBlocks.value) || 1);
  let made;
  try {
    made = normalCutsPreview(t.inner, t.outer, n, mode);
  } catch {
    return;
  }
  let staggered = null;
  if (!made.error && traceStaggerPercent() > 0) {
    try {
      staggered = blocksBetween(t.inner, t.outer, n, { cutMode: mode,
        thicknessBlocks: Number(ui.traceThicknessBlocks.value),
        staggerPercent: traceStaggerPercent() }).blocks;
    } catch { /* Invalid settings are reported by reportTrace. */ }
  }
  const arrowPx = 28;
  mainAx.clipped((c) => {
    // The reference: a wide translucent band under the extrados, or the mean
    // line itself, dashed, between the two traced curves.
    c.beginPath();
    made.reference.forEach((p, i) => {
      const [X, Y] = mainAx.toPx(p);
      if (i === 0) c.moveTo(X, Y); else c.lineTo(X, Y);
    });
    c.strokeStyle = NORMAL_COLOUR.reference;
    if (mode === 'normal-outer') {
      c.globalAlpha = 0.35;
      c.lineWidth = 7;
    } else {
      c.lineWidth = 2;
      c.setLineDash([7, 4]);
    }
    c.stroke();
    c.globalAlpha = 1;
    c.setLineDash([]);

    // The cuts found so far.
    c.strokeStyle = NORMAL_COLOUR.reference;
    c.lineWidth = 1.2;
    c.setLineDash([4, 3]);
    if (staggered) {
      for (const block of staggered) {
        c.beginPath();
        block.x.forEach((x, k) => {
          const p = mainAx.toPx([x, block.y[k]]);
          if (k === 0) c.moveTo(...p);
          else c.lineTo(...p);
        });
        c.closePath();
        c.stroke();
      }
    } else made.joints.forEach((j) => {
      const [x0, y0] = mainAx.toPx(j.a);
      const [x1, y1] = mainAx.toPx(j.b);
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
    });
    c.setLineDash([]);

    const layers = Number(ui.traceThicknessBlocks.value);
    if (!staggered && Number.isInteger(layers) && layers > 1 && layers <= 200) {
      for (let layer = 1; layer < layers; layer++) {
        c.beginPath();
        made.joints.forEach((j, k) => {
          const [x, y] = mainAx.toPx([
            j.a[0] + (j.b[0] - j.a[0]) * layer / layers,
            j.a[1] + (j.b[1] - j.a[1]) * layer / layers,
          ]);
          if (k === 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        });
        c.stroke();
      }
    }

    // The oriented normal at every station, intrados towards extrados.
    made.frames.forEach((f, k) => {
      const failed = k === made.failed;
      const [X, Y] = mainAx.toPx(f.point);
      const [X1, Y1] = mainAx.toPx([f.point[0] + f.normal[0], f.point[1] + f.normal[1]]);
      const len = Math.hypot(X1 - X, Y1 - Y) || 1;
      const ux = (X1 - X) / len;
      const uy = (Y1 - Y) / len;
      const tip = [X + ux * arrowPx, Y + uy * arrowPx];
      c.strokeStyle = failed ? NORMAL_COLOUR.failed : NORMAL_COLOUR.reference;
      c.fillStyle = c.strokeStyle;
      c.lineWidth = failed ? 2.4 : 1.6;
      if (failed) {
        // The whole line along which no admissible crossing was found.
        c.setLineDash([2, 3]);
        c.beginPath();
        c.moveTo(X - ux * arrowPx * 4, Y - uy * arrowPx * 4);
        c.lineTo(X + ux * arrowPx * 4, Y + uy * arrowPx * 4);
        c.stroke();
        c.setLineDash([]);
      }
      c.beginPath();
      c.moveTo(X, Y);
      c.lineTo(tip[0], tip[1]);
      c.stroke();
      c.beginPath();
      c.moveTo(tip[0], tip[1]);
      c.lineTo(tip[0] - ux * 7 - uy * 4, tip[1] - uy * 7 + ux * 4);
      c.lineTo(tip[0] - ux * 7 + uy * 4, tip[1] - uy * 7 - ux * 4);
      c.closePath();
      c.fill();
      c.beginPath();
      c.arc(X, Y, failed ? 4 : 2.5, 0, 2 * Math.PI);
      c.fill();
    });
  });
}

function drawJoints() {
  const m = analysisModel();
  if (!m.joints) return;
  const cr = state.crossings;
  mainAx.clipped((c) => {
    m.joints.forEach((j, i) => {
      const hit = cr && cr[i];
      const bad = hit && !hit.inside;
      const selected = i === state.selectedJoint;
      const [x0, y0] = mainAx.toPx(j.a);
      const [x1, y1] = mainAx.toPx(j.b);
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.strokeStyle = selected ? '#D95319'
        : bad ? '#A2142F' : 'rgba(60,60,60,0.55)';
      c.lineWidth = selected ? 3 : bad ? 2.2 : 0.9;
      c.stroke();
      if (hit) {
        const [X, Y] = mainAx.toPx(hit.point);
        c.beginPath();
        c.arc(X, Y, bad ? 4 : 3, 0, 2 * Math.PI);
        c.fillStyle = bad ? '#A2142F' : '#2e7d32';
        c.fill();
      }
    });
  });
}

function distPointToSegmentPx(p, a, b) {
  const vx = b[0] - a[0];
  const vy = b[1] - a[1];
  const len2 = vx * vx + vy * vy;
  const t = len2 === 0 ? 0
    : Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / len2));
  const x = a[0] + t * vx;
  const y = a[1] + t * vy;
  return Math.hypot(p[0] - x, p[1] - y);
}

function pickJointAt(px) {
  const joints = analysisModel()?.joints;
  if (!joints || !joints.length) return null;
  let best = { i: null, d: Infinity };
  joints.forEach((j, i) => {
    const a = mainAx.toPx(j.a);
    const b = mainAx.toPx(j.b);
    const d = distPointToSegmentPx(px, a, b);
    if (d < best.d) best = { i, d };
  });
  return best.d <= 9 ? best.i : null;
}

function pickBlockAt(dataPoint) {
  const blocks = state.model?.blocks;
  if (!blocks || !blocks.length) return null;
  for (let i = blocks.length - 1; i >= 0; i--) {
    if (!['all', 'overlay', EQUIVALENT_LAYER].includes(state.layers.selection) && blockLayerKey(state.model, i) !== state.layers.selection) continue;
    if (piecesOf(blocks[i]).some((p) => pointInPolygon(dataPoint, p))) return i;
  }
  return null;
}

function selectEquilibriumBlockAt(ax, e) {
  if (ax !== mainAx || !ui.showEquilibrium.checked) return false;
  const block = pickBlockAt(mainAx.toData([e.offsetX, e.offsetY]));
  if (block === null) return false;
  state.selectedEquilibriumBlock = block;
  state.selectedBlock = block;
  e.preventDefault();
  e.stopPropagation();
  drawBlockTable();
  refreshBlockSelection();
  return true;
}

function drawForces() {
  const f = state.regionAnalysis?.forces ?? state.forces;
  if (!f.points.length) return;
  const max = Math.max(...f.magnitudes.map((_, i) => {
    const v = forceComponents(f, i);
    return forceMag2(v.x, v.y);
  }), 1);
  const span = (mainAx.view.ymax - mainAx.view.ymin) * 0.16;
  mainAx.clipped((c) => {
    f.points.forEach((p, i) => {
      if (!['all', 'overlay', EQUIVALENT_LAYER].includes(state.layers.selection)
          && (angularMode() ? f.layer?.[i] : zKey(f.z?.[i])) !== state.layers.selection) return;
      const v = forceComponents(f, i);
      const mag = forceMag2(v.x, v.y);
      if (!(mag > 0)) return;
      const l = (mag / max) * span;
      const dir = [v.x / mag, -v.y / mag];
      // Drawn arriving AT the point of application, which is where it acts.
      const start = [p[0] - dir[0] * l, p[1] - dir[1] * l];
      drawArrow(mainAx, start, p, APPLIED_FORCE_COLOUR, 10);
      const [X, Y] = mainAx.toPx(start);
      c.font = figureFont('bold 10px Helvetica, Arial, sans-serif');
      c.fillStyle = APPLIED_FORCE_COLOUR;
      c.textAlign = 'left';
      c.textBaseline = 'bottom';
      c.fillText(f.regionSources?.[i] != null ? `W${f.regionSources[i] + 1}` : `F${i + 1}`, X + 4, Y);
    });
  });
}

function armForce() {
  if (state.measurements?.picking) stopMeasuring();
  state.forces.placing = !state.forces.placing;
  if (state.forces.placing) {
    if (state.trace?.armed) finishTrace();
    if (state.ref.picking) disarmReference();
  }
  ui.addForce.classList.toggle('armed', state.forces.placing);
  ui.addForce.textContent = state.forces.placing
    ? 'Click where it acts…' : 'Add a force';
  draw();
}

function ensureForceBases() {
  const f = state.forces ?? { points: [], magnitudes: [], x: [], bases: [] };
  f.z = (f.points ?? []).map((_, i) => Number(f.z?.[i]) || 0);
  f.layer = (f.points ?? []).map((_, i) => f.layer?.[i] ?? (angularMode() ? layersOf(state.model)[0]?.key ?? null : null));
  f.x = Array.isArray(f.x) ? f.x : [];
  f.bases = Array.isArray(f.bases) ? f.bases : [];
  f.magnitudes.forEach((mag, i) => {
    const v = forceComponents(f, i);
    if (f.bases[i] === undefined) f.bases[i] = [v.x, v.y];
    if (!Array.isArray(f.bases[i])) f.bases[i] = [0, Number(f.bases[i]) || 0];
    f.x[i] = v.x;
    f.magnitudes[i] = v.y;
  });
  f.bases = f.bases.slice(0, f.magnitudes.length);
  f.x = f.x.slice(0, f.magnitudes.length);
  state.forces = { placing: false, ...f };
  return state.forces;
}

function listForces() {
  const f = ensureForceBases();
  const scaled = state.model?.frame?.coordinates === 'physical';
  ui.forceList.innerHTML = '';
  f.points.forEach((p, i) => {
    const li = document.createElement('li');
    const row = document.createElement('div');
    row.className = 'force-row';
    const text = document.createElement('span');
    const writeText = () => {
      const v = forceComponents(f, i);
      const fx = scaled ? format(v.x, 'force', state.system) : `${v.x.toPrecision(4)}`;
      const fy = scaled ? format(v.y, 'force', state.system) : `${v.y.toPrecision(4)}`;
      text.textContent = `F${i + 1}  X ${fx}  Y ${fy}  at x = ${p[0].toPrecision(4)}`;
    };
    writeText();
    const del = document.createElement('button');
    del.textContent = 'remove';
    del.addEventListener('click', () => {
      f.points.splice(i, 1);
      f.z.splice(i, 1);
      f.layer.splice(i, 1);
      f.magnitudes.splice(i, 1);
      f.x.splice(i, 1);
      f.bases.splice(i, 1);
      listForces();
      recompute();
      fitForceView();
      draw();
    });
    row.append(text, del);
    li.append(row);

    const componentRow = document.createElement('div');
    componentRow.className = 'force-components';
    const xInput = document.createElement('input');
    xInput.type = 'number';
    xInput.step = '1';
    xInput.value = String(forceComponents(f, i).x);
    const yInput = document.createElement('input');
    yInput.type = 'number';
    yInput.step = '1';
    yInput.value = String(forceComponents(f, i).y);
    const updateComponents = () => {
      f.x[i] = Number(xInput.value) || 0;
      f.magnitudes[i] = Number(yInput.value) || 0;
      f.bases[i] = [f.x[i], f.magnitudes[i]];
      writeText();
      listForces();
      recompute();
      fitForceView();
      draw();
    };
    xInput.addEventListener('change', updateComponents);
    yInput.addEventListener('change', updateComponents);
    const layer = document.createElement('select');
    const zs = [...new Set([...layersOf(state.model).map((l) => l.key), angularMode() ? f.layer[i] : zKey(f.z[i])])].filter((v) => v != null);
    zs.forEach((z) => { const o = document.createElement('option'); o.value = z; o.textContent = layerLabel(angularMode() ? z : Number(z)); layer.append(o); });
    layer.value = angularMode() ? f.layer[i] : zKey(f.z[i]); layer.setAttribute('aria-label', `Layer for force ${i + 1}`);
    layer.addEventListener('change', () => { if (angularMode()) f.layer[i] = layer.value; else f.z[i] = Number(layer.value); recompute(); fitForceView(); draw(); });
    componentRow.append('X ', xInput, ' Y ', yInput, ' Z ', layer);
    li.append(componentRow);

    const scaleRow = document.createElement('div');
    scaleRow.className = 'force-scale';
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0.1';
    slider.max = '2';
    slider.step = '0.01';
    const base = Array.isArray(f.bases[i]) ? f.bases[i] : [0, f.bases[i]];
    const baseMag = forceMag2(base[0], base[1]);
    const now = forceComponents(f, i);
    const factor = baseMag > 0 ? forceMag2(now.x, now.y) / baseMag : 1;
    slider.value = String(Math.max(0.1, Math.min(2, factor)));
    const out = document.createElement('output');
    const writeOut = () => { out.textContent = `${Number(slider.value).toFixed(2)}×`; };
    writeOut();
    slider.addEventListener('input', () => {
      const k = Number(slider.value);
      f.x[i] = (Number(base[0]) || 0) * k;
      f.magnitudes[i] = (Number(base[1]) || 0) * k;
      writeText();
      writeOut();
      recompute();
      fitForceView();
      draw();
    });
    scaleRow.append(slider, out);
    li.append(scaleRow);
    ui.forceList.append(li);
  });
  ui.forceLabel.textContent =
    `Y ${SYSTEMS[state.system].force.label}`;
  ui.forceLabelX.textContent =
    `X ${SYSTEMS[state.system].force.label}`;
}

function drawReference() {
  const pts = state.ref.points;
  if (!pts.length) return;
  mainAx.clipped((c) => {
    c.strokeStyle = '#C88A2E';
    c.fillStyle = '#C88A2E';
    c.lineWidth = 2;
    if (pts.length === 2) {
      const [x0, y0] = mainAx.toPx(pts[0]);
      const [x1, y1] = mainAx.toPx(pts[1]);
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
      c.font = figureFont('bold 11px Helvetica, Arial, sans-serif');
      c.textAlign = 'center';
      c.textBaseline = 'bottom';
      const label = `${ui.refLength.value} ${SYSTEMS[state.system].length.label}`;
      c.fillText(label, (x0 + x1) / 2, (y0 + y1) / 2 - 5);
    }
    for (const p of pts) {
      const [X, Y] = mainAx.toPx(p);
      c.beginPath();
      c.moveTo(X - 6, Y); c.lineTo(X + 6, Y);
      c.moveTo(X, Y - 6); c.lineTo(X, Y + 6);
      c.stroke();
    }
  });
}

/** Draw one measured distance in the visual language of a drafting dimension. */
function drawDimension(c, item) {
  const p0 = mainAx.toPx(item.a);
  const p1 = mainAx.toPx(item.b);
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const lengthPx = Math.hypot(dx, dy);
  if (!(lengthPx > 0)) return;

  const ux = dx / lengthPx;
  const uy = dy / lengthPx;
  // Keep the dimension clear of the two picked points. This offset is in CSS
  // pixels, so the annotation remains legible and does not grow with zoom.
  let nx = -uy;
  let ny = ux;
  if (ny > 0) { nx = -nx; ny = -ny; }
  const offset = 16;
  const overshoot = 4;
  const a = [p0[0] + nx * offset, p0[1] + ny * offset];
  const b = [p1[0] + nx * offset, p1[1] + ny * offset];
  const colour = '#7E2F8E';

  c.save();
  c.strokeStyle = colour;
  c.fillStyle = colour;
  c.lineWidth = 1.5;

  // Witness lines identify the exact picked points; the offset line carries
  // the arrows and value, as a conventional architectural dimension does.
  c.beginPath();
  c.moveTo(p0[0], p0[1]);
  c.lineTo(a[0] + nx * overshoot, a[1] + ny * overshoot);
  c.moveTo(p1[0], p1[1]);
  c.lineTo(b[0] + nx * overshoot, b[1] + ny * overshoot);
  c.moveTo(a[0], a[1]);
  c.lineTo(b[0], b[1]);
  c.stroke();

  const arrow = (tip, direction) => {
    const back = 8;
    const wing = 3.5;
    c.beginPath();
    c.moveTo(tip[0], tip[1]);
    c.lineTo(tip[0] + direction[0] * back + nx * wing,
      tip[1] + direction[1] * back + ny * wing);
    c.lineTo(tip[0] + direction[0] * back - nx * wing,
      tip[1] + direction[1] * back - ny * wing);
    c.closePath();
    c.fill();
  };
  arrow(a, [ux, uy]);
  arrow(b, [-ux, -uy]);

  const value = Math.hypot(item.b[0] - item.a[0], item.b[1] - item.a[1]);
  const label = format(value, 'length', state.system);
  let angle = Math.atan2(dy, dx);
  if (angle > Math.PI / 2 || angle < -Math.PI / 2) angle += Math.PI;
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  c.translate(mid[0], mid[1]);
  c.rotate(angle);
  c.font = figureFont('bold 11px Helvetica, Arial, sans-serif');
  c.textAlign = 'center';
  c.textBaseline = 'bottom';
  const textWidth = c.measureText(label).width;
  c.globalAlpha = 0.9;
  c.fillStyle = '#fff';
  c.fillRect(-textWidth / 2 - 3, -15, textWidth + 6, 15);
  c.globalAlpha = 1;
  c.fillStyle = colour;
  c.fillText(label, 0, -2);
  c.restore();
}

function drawMeasurements() {
  const measurements = state.measurements
    ?? { items: [], draft: [], picking: false };
  const items = [...measurements.items];
  if (measurements.draft.length === 2) {
    items.push({ a: measurements.draft[0], b: measurements.draft[1] });
  }
  if (!items.length && !measurements.draft.length) return;
  mainAx.clipped((c) => {
    for (const item of items) drawDimension(c, item);
    for (const point of measurements.draft) {
      const [x, y] = mainAx.toPx(point);
      c.strokeStyle = '#7E2F8E';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(x - 6, y); c.lineTo(x + 6, y);
      c.moveTo(x, y - 6); c.lineTo(x, y + 6);
      c.stroke();
    }
  });
}

function reportMeasurements() {
  const scaled = state.model?.frame?.coordinates === 'physical';
  const measurements = state.measurements
    ?? { items: [], draft: [], picking: false };
  state.measurements = measurements;
  ui.measureDistance.disabled = !scaled;
  ui.clearMeasurements.disabled = !measurements.items.length && !measurements.draft.length;
  ui.measureDistance.classList.toggle('armed', measurements.picking);
  ui.measureDistance.textContent = measurements.picking
    ? (measurements.draft.length ? 'Pick the second point…' : 'Pick the first point…')
    : 'Measure distance';
  ui.measureStatus.textContent = !scaled
    ? 'set the scale before measuring'
    : measurements.picking
      ? (measurements.draft.length ? 'click the other end of the distance' : 'click the first endpoint')
      : measurements.items.length
        ? `${measurements.items.length} measurement${measurements.items.length === 1 ? '' : 's'} on drawing`
        : 'no measurements';
}

function stopMeasuring({ discardDraft = true } = {}) {
  if (!state.measurements) return;
  state.measurements.picking = false;
  if (discardDraft) state.measurements.draft = [];
  reportMeasurements();
}

function armMeasurement() {
  if (state.model?.frame?.coordinates !== 'physical') return;
  const wasPicking = state.measurements?.picking;
  if (!state.measurements) state.measurements = { items: [], draft: [], picking: false };
  state.measurements.draft = [];
  if (!wasPicking) {
    if (state.ref.picking) disarmReference();
    if (traceArmed()) finishTrace();
    if (state.forces.placing) armForce();
    if (state.ends.picking) armEnd(state.ends.picking);
    if (state.pickingAxis) ui.pickAxis.click();
    if (state.threePointRing.picking) {
      state.threePointRing.picking = null;
      reportThreePointRing();
    }
    if (state.profiles.current) armProfile();
    if (state.profiles.picking) {
      state.profiles.picking = false;
      ui.pickCutCentre.classList.remove('armed');
      ui.pickCutCentre.textContent = 'Pick the centre of the cuts';
    }
    if (state.newBlock) armBlock();
  }
  state.measurements.picking = !wasPicking;
  reportMeasurements();
  draw();
}

function updateReferencePickerUi() {
  ui.pickRef.classList.toggle('armed', state.ref.picking);
  ui.pickImageRef.classList.toggle('armed', state.ref.picking);
  ui.pickRef.textContent = state.ref.picking
    ? 'Click the two ends…' : 'Pick a reference length';
  ui.pickImageRef.textContent = state.ref.picking
    ? 'Click the two ends…' : 'Pick known distance';
  reportScale();
  draw();
}

function disarmReference() {
  state.ref.picking = false;
  updateReferencePickerUi();
}

function armReference() {
  if (!state.trace) state.trace = { inner: [], outer: [], armed: null, cursor: null };
  state.ref.picking = !state.ref.picking;
  if (state.ref.picking) {
    state.ref.points = [];
    if (state.measurements?.picking) stopMeasuring();
    // Picking a reference and tracing a curve would fight over the clicks.
    if (state.trace?.armed) finishTrace();
  }
  updateReferencePickerUi();
}

function reportBlocks(n, flipped) {
  const m = state.model;
  if (!m) {
    ui.traceStatus.textContent = 'no blocks';
    return;
  }
  const total = (m.weights ?? []).reduce((s, v) => s + v, 0);
  const scaled = m.frame && m.frame.coordinates === 'physical';
  ui.traceStatus.textContent =
    `${n ?? (m.blocks ?? []).length} blocks · total weight ` +
    (scaled ? format(total, 'force', state.system) : total.toPrecision(4)) +
    (flipped ? ' · extrados direction corrected' : '');
}

function reportScale() {
  const m = state.model;
  const sys = SYSTEMS[state.system];
  reportMeasurements();
  const refCount = state.ref?.points?.length ?? 0;
  ui.applyScale.disabled = refCount !== 2;
  ui.applyImageRefScale.disabled = refCount !== 2;
  ui.applyImageSize.disabled = !(m && m.imageSize);
  ui.gammaLabel.textContent = `Unit weight ${sys.density.label}`;
  ui.thickLabel.textContent = `Depth along Z ${sys.length.label}`;
  const widthUnit = m?.frame?.coordinates === 'physical' ? sys.length.label : 'px';
  ui.subnormalWidthLabel.textContent = `Approx. block width ${widthUnit}`;

  if (m && m.frame && m.frame.coordinates === 'physical' && m.joints) {
    const d = archDimensions(m.joints);
    if (d) {
      ui.scaleStatus.textContent =
        `span ${format(d.span, 'length', state.system)} · ` +
        `rise ${format(d.rise, 'length', state.system)} · ` +
        `rise/span ${d.ratio.toFixed(3)}`;
      return;
    }
  }
  if (refCount === 2) {
    ui.scaleStatus.textContent = 'reference picked — set the length, then apply';
    return;
  }
  // AN IMAGE CAN BE SCALED BEFORE THERE IS AN ARCH. Saying "not scaled --
  // lengths are pixels" the moment after the student has told the app how wide
  // the photograph is contradicts the field they have just filled in; the span
  // and rise are simply not available yet, because there are no joints.
  if (m && m.frame && m.frame.coordinates === 'physical') {
    const box = imageBounds(m);
    ui.scaleStatus.textContent = box
      ? `image ${format(box.xmax, 'length', state.system)} × `
        + `${format(box.ymax, 'length', state.system)} — trace the arch for its span`
      : 'scaled — trace the arch for its span';
    return;
  }
  ui.scaleStatus.textContent = 'not scaled — lengths are pixels';
}

function reportImageLock() {
  ui.imageLockIcon.textContent = ui.imageAspectLocked.checked
    ? 'locked proportions' : 'unlocked stretch';
}

function syncImageSizeField(changed) {
  if (!ui.imageAspectLocked.checked) return;
  const m = state.model;
  if (!m?.imageSize) return;
  const [pixW, pixH] = m.imageSize;
  if (!(pixW > 0) || !(pixH > 0)) return;
  if (changed === 'width') {
    const w = Number(ui.imageRealWidth.value);
    if (w > 0) ui.imageRealHeight.value = (w * pixH / pixW).toPrecision(6);
  } else {
    const h = Number(ui.imageRealHeight.value);
    if (h > 0) ui.imageRealWidth.value = (h * pixW / pixH).toPrecision(6);
  }
}

function ensureTraceModel() {
  if (!state.trace) state.trace = { inner: [], outer: [], armed: null, cursor: null };
  if (state.model) return;
  state.model = {
    name: 'untitled trace',
    blocks: [], centroids: [], weights: [], areas: [], thickness: [],
    joints: null,
    pointA: null, pointB: null, forcePolygon: null, thrustLine: null,
    units: null, lengthScaling: 1, massToWeight: 1,
    image: null, imageSize: null,
    frame: { coordinates: 'pixels', units_per_pixel: 1, inferred: false },
  };
  state.consistent = { ok: true, reason: null, extraRows: 0 };
  mainAx.syncSize();
  mainAx.fit({ xmin: 0, xmax: 10, ymin: 0, ymax: 10 });
}

function scalePoints(pts, k) {
  return (pts ?? []).map(([x, y]) => [x * k, y * k]);
}

function scaleMaybePoint(p, k) {
  return p ? [p[0] * k, p[1] * k] : null;
}

function scalePixelWorkspace(k, source) {
  if (!state.model) return;
  const imageDrawSize = state.model.imageDrawSize
    ? state.model.imageDrawSize.map((v) => v * k) : null;
  state.model = scaleModel(state.model, k, { thicknessInPixels: false });
  if (state.model.stereotomy) {
    state.model.stereotomy = {
      ...state.model.stereotomy,
      courseHeight: Number(state.model.stereotomy.courseHeight ?? 0) * k,
      meanWidth: Number(state.model.stereotomy.meanWidth ?? 0) * k,
      requestedWidth: Number(state.model.stereotomy.requestedWidth ?? 0) * k,
    };
  }
  if (imageDrawSize) state.model.imageDrawSize = imageDrawSize;
  state.model.units = state.system;
  state.model.scaleSource = source;
  if (state.trace) {
    state.trace.inner = scalePoints(state.trace.inner, k);
    state.trace.outer = scalePoints(state.trace.outer, k);
  }
  state.ref = state.ref ?? { points: [], picking: false };
  state.ref.points = scalePoints(state.ref.points, k);
  state.measurements = state.measurements
    ?? { items: [], draft: [], picking: false };
  state.measurements.items = state.measurements.items.map((item) => ({
    a: scaleMaybePoint(item.a, k), b: scaleMaybePoint(item.b, k),
  }));
  state.measurements.draft = scalePoints(state.measurements.draft, k);
  state.forces = state.forces ?? { points: [], magnitudes: [], x: [], placing: false };
  state.forces.points = scalePoints(state.forces.points, k);
  state.ends = state.ends ?? { A: null, B: null, picking: null, construction: null };
  state.ends.A = scaleMaybePoint(state.ends.A, k);
  state.ends.B = scaleMaybePoint(state.ends.B, k);
  state.profiles = state.profiles ?? { list: [], current: null, centre: null, picking: false };
  state.profiles.list = (state.profiles.list ?? []).map((p) => scalePoints(p, k));
  state.profiles.current = state.profiles.current ? scalePoints(state.profiles.current, k) : null;
  state.profiles.centre = scaleMaybePoint(state.profiles.centre, k);
  state.threePointRing = state.threePointRing
    ?? { inner: [null, null, null], outer: [null, null, null], picking: null };
  state.threePointRing.inner = state.threePointRing.inner.map((p) => scaleMaybePoint(p, k));
  state.threePointRing.outer = state.threePointRing.outer.map((p) => scaleMaybePoint(p, k));
  ui.domeAxis.value = (Number(ui.domeAxis.value) * k).toPrecision(6);
  if (Number(ui.subnormalWidth.value) > 0) {
    ui.subnormalWidth.value = (Number(ui.subnormalWidth.value) * k).toPrecision(6);
  }
  reweigh();
  state.band = null; state.bandKey = null;
  state.solidFit = null;

  const total = (state.model.weights ?? []).reduce((s, v) => s + v, 0);
  state.basePole = [total / 4, -total / 2];
}

/** Turn pixels into physical units, once and for all. */
function applyScale() {
  if (!state.model) {
    ui.warn.hidden = false;
    ui.warn.textContent = 'draw or load an arch before applying a scale';
    return;
  }
  const [p1, p2] = state.ref.points;
  const real = Number(ui.refLength.value);
  let k;
  try {
    k = unitsPerPixel(p1, p2, real);
  } catch (err) {
    ui.warn.hidden = false;
    ui.warn.textContent = err.message;
    return;
  }

  // The out-of-plane thickness is a PHYSICAL quantity the user typed, not a
  // pixel count, so it does not scale with the picture and the weights go as
  // k^2. Treating it as pixels once gave an arch 25 mm thick and a thrust of
  // 1.8 kN, which is arithmetically right and physically absurd.
  scalePixelWorkspace(k, `reference length ${real} ${SYSTEMS[state.system].length.label}`);
  ui.refLength.value = String(real);
  ui.imageRefLength.value = String(real);
  setThrustSlider(50);

  disarmReference();
  reportScale();
  reportBlocks();
  listForces();
  describe();
  recompute();
  fitViews();
  appendLog(`Applied reference scale: ${real} ${SYSTEMS[state.system].length.label}`);
  reportMeasurements();
  draw();
  ui.warn.hidden = true;
}

function applyImageSize() {
  const m = state.model;
  if (!m?.imageSize) {
    ui.warn.hidden = false;
    ui.warn.textContent = 'load an image before applying its size';
    return;
  }
  const realW = Number(ui.imageRealWidth.value);
  const realH = Number(ui.imageRealHeight.value);
  if (!(realW > 0) && !(realH > 0)) {
    ui.warn.hidden = false;
    ui.warn.textContent = 'enter the real image width, height, or both';
    return;
  }
  const [pixW, pixH] = m.imageSize;
  const kW = realW > 0 ? realW / pixW : null;
  const kH = realH > 0 ? realH / pixH : null;
  const locked = ui.imageAspectLocked.checked;
  if (locked && m.frame?.coordinates === 'physical') {
    ui.warn.hidden = false;
    ui.warn.textContent = 'the structure is already scaled; unlock stretch to resize only the background image';
    return;
  }
  if (locked && kW && kH && Math.abs(kW - kH) / Math.max(kW, kH) > 0.01) {
    ui.warn.hidden = false;
    ui.warn.textContent = 'width and height do not match the image proportions';
    return;
  }
  if (!locked && (!(realW > 0) || !(realH > 0))) {
    ui.warn.hidden = false;
    ui.warn.textContent = 'unlocked stretch needs both width and height';
    return;
  }
  if (!locked) {
    if (m.frame?.coordinates !== 'physical' && m.blocks?.length) {
      ui.warn.hidden = false;
      ui.warn.textContent =
        'unlocked stretch is only for a new image or an already scaled structure';
      return;
    }
    state.model = {
      ...m,
      imageDrawSize: [realW, realH],
      frame: m.frame?.coordinates === 'physical'
        ? m.frame
        : { coordinates: 'physical', units_per_pixel: kW ?? 1, inferred: false },
      units: state.system,
      scaleSource: `image stretch ${realW.toPrecision(6)} × `
        + `${realH.toPrecision(6)} ${SYSTEMS[state.system].length.label}`,
    };
    setThrustSlider(50);
    reportScale();
    reportBlocks();
    reportTrace();
    listForces();
    describe();
    if (state.basePole) recompute();
    fitViews();
    appendLog(`Stretched background image to ${realW.toPrecision(6)} x `
      + `${realH.toPrecision(6)} ${SYSTEMS[state.system].length.label}`);
    draw();
    ui.warn.hidden = true;
    return;
  }
  const k = kW ?? kH;
  const sys = SYSTEMS[state.system];
  scalePixelWorkspace(k, `image size ${((pixW * k)).toPrecision(6)} × `
    + `${((pixH * k)).toPrecision(6)} ${sys.length.label}`);
  state.model.imageDrawSize = null;
  ui.imageRealWidth.value = (pixW * k).toPrecision(6);
  ui.imageRealHeight.value = (pixH * k).toPrecision(6);
  setThrustSlider(50);
  reportScale();
  reportBlocks();
  reportTrace();
  listForces();
  describe();
  recompute();
  fitViews();
  appendLog(`Scaled background image to ${(pixW * k).toPrecision(6)} x `
    + `${(pixH * k).toPrecision(6)} ${SYSTEMS[state.system].length.label}`);
  draw();
  ui.warn.hidden = true;
}

function replaceBackgroundImage(dataUrl, meta = {}, onload = null) {
  const img = new Image();
  img.onload = () => {
    state.image = img;
    const name = meta.name ?? state.imageData?.name ?? state.model?.image ?? 'background image';
    state.imageData = {
      name,
      type: meta.type ?? state.imageData?.type ?? 'image/png',
      width: img.naturalWidth,
      height: img.naturalHeight,
      dataUrl,
    };
    if (state.model) {
      state.model.image = name;
      state.model.imageSize = [img.naturalWidth, img.naturalHeight];
    }
    if (onload) onload(img);
    draw();
  };
  img.onerror = () => {
    ui.warn.hidden = false;
    ui.warn.textContent = 'could not decode the background image';
  };
  img.src = dataUrl;
}

function requestMissingBackgroundImage(name) {
  const label = name ? ` (${name})` : '';
  ui.warn.hidden = false;
  ui.warn.textContent = `background image${label} is not embedded; choose the image file to reload it`;
  ui.saveStatus.textContent = `opened — choose the missing background image${label}`;
  state.fitAfterImageLoad = true;
  showPanel('geom');
  const open = window.confirm(`The background image${label} is not embedded in this JSON. Choose it now?`);
  if (open) ui.imageFile.click();
}

/**
 * A vertically mirrored copy of a decoded image.
 *
 * WHY EVERY LOADED IMAGE GETS ONE. The drawing has y running UP, so pixel row
 * 0 -- the top of the photograph -- lands at the BOTTOM of the frame and the
 * picture is drawn upside down. The examples that ship with the app were
 * stored already mirrored so that the two inversions cancel; a photograph or a
 * scan the student loads is not, and came in with the arch hanging downwards
 * and the lettering reversed. Mirroring once, on the way in, is what makes the
 * file on disk and the picture on screen agree. The mirrored copy is what is
 * saved in the session, so reopening a file shows what was traced.
 */
function mirroredImage(img, type) {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  c.translate(0, h);
  c.scale(1, -1);
  c.drawImage(img, 0, 0, w, h);
  // Re-encoding a photograph as PNG would multiply the size of the saved
  // session, so the original format is kept where the canvas can write it.
  const keep = /^image\/(png|jpeg|webp)$/.test(type) ? type : 'image/png';
  return { canvas, dataUrl: canvas.toDataURL(keep), type: keep, w, h };
}

function flipBackgroundImage() {
  if (!state.image) {
    ui.flipY.checked = false;
    ui.warn.hidden = false;
    ui.warn.textContent = 'load an image before flipping it';
    return;
  }
  const w = state.image.naturalWidth || state.image.width;
  const h = state.image.naturalHeight || state.image.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  c.translate(0, h);
  c.scale(1, -1);
  c.drawImage(state.image, 0, 0, w, h);
  const dataUrl = canvas.toDataURL(state.imageData?.type || 'image/png');
  replaceBackgroundImage(dataUrl, {
    name: state.imageData?.name ?? state.model?.image,
    type: state.imageData?.type ?? 'image/png',
  });
  ui.flipY.checked = false;
  ui.warn.hidden = true;
}

function arm(which) {
  if (state.measurements?.picking) stopMeasuring();
  ensureTraceModel();
  const t = state.trace;
  t.armed = t.armed === which ? null : which;
  if (t.armed) t[t.armed] = [];
  t.cursor = null;
  ui.traceInner.classList.toggle('armed', t.armed === 'inner');
  ui.traceOuter.classList.toggle('armed', t.armed === 'outer');
  ui.traceHint.textContent = t.armed
    ? `Clicking along the ${t.armed === 'inner' ? 'intrados' : 'extrados'}. ` +
      'Double-click or press Enter to finish, Esc to cancel.'
    : 'Click along a curve; double-click, or press Enter, to finish. ' +
      'Esc cancels.';
  reportTrace();
  draw();
}

function finishTrace() {
  if (!traceArmed()) return;
  state.trace.armed = null;
  state.trace.cursor = null;
  ui.traceInner.classList.remove('armed');
  ui.traceOuter.classList.remove('armed');
  ui.traceHint.textContent =
    'Click along a curve; double-click, or press Enter, to finish. Esc cancels.';
  reportTrace();
  draw();
}

function traceStaggerPercent() {
  return ui.traceCutMode.value !== 'subnormal'
    && Number(ui.traceThicknessBlocks.value) > 1 && ui.traceStagger.checked
    ? Number(ui.traceStaggerPercent.value || NaN) : 0;
}

function reportTrace() {
  const t = state.trace;
  ui.traceHint.classList.toggle('help-live', !!t.armed);
  const n = Number(ui.nBlocks.value) || 1;
  const bits = [`intrados ${t.inner.length} pts`,
    `extrados ${t.outer.length} pts`];
  const cutMode = ui.traceCutMode?.value;
  if (cutMode === 'normal-outer') bits.push('normals from the extrados (highlighted)');
  if (cutMode === 'normal-midline') bits.push('normals from the mean line (dashed)');
  ui.traceCountLabel.textContent = ui.traceCutMode?.value === 'subnormal'
    ? 'Courses' : 'Blocks along arch';
  ui.traceThicknessRow.hidden = cutMode === 'subnormal';
  ui.traceThicknessHint.hidden = cutMode === 'subnormal';
  ui.traceStaggerRow.hidden = cutMode === 'subnormal' || Number(ui.traceThicknessBlocks.value) <= 1;
  ui.traceStaggerPercent.disabled = ui.traceStaggerRow.hidden || !ui.traceStagger.checked;
  ui.subnormalWidthRow.hidden = ui.traceCutMode?.value !== 'subnormal';
  let problems = [];
  if (t.inner.length >= 2 && t.outer.length >= 2) {
    try {
      problems = checkTrace(t.inner, t.outer, n, {
        cutMode: ui.traceCutMode?.value ?? 'stations',
        blockWidth: Number(ui.subnormalWidth.value) || 0,
        thicknessBlocks: cutMode === 'subnormal' ? 1 : Number(ui.traceThicknessBlocks.value),
        staggerPercent: traceStaggerPercent(),
      });
    } catch (e) {
      problems = [e.message];
    }
  }
  ui.traceStatus.textContent = bits.join(' · ');
  ui.makeBlocks.disabled = t.inner.length < 2 || t.outer.length < 2 || problems.length > 0;
  if (problems.length) {
    ui.warn.hidden = false;
    ui.warn.textContent = problems.join('; ') + '.';
  } else if (state.consistent && state.consistent.ok !== false) {
    ui.warn.hidden = true;
  }
}

function reportThreePointRing() {
  const p = state.threePointRing;
  const nIn = p.inner.filter(Boolean).length;
  const nOut = p.outer.filter(Boolean).length;
  const ready = nIn === 3 && nOut === 3;
  ui.makeThreePointRing.disabled = !ready;
  const active = p.picking;
  ui.threePointRingStatus.textContent = active
    ? `click ${active === 'inner' ? 'intrados' : 'extrados'} point `
      + `${(active === 'inner' ? nIn : nOut) + 1} of 3`
    : ready
      ? 'ready to generate'
      : `${nIn}/3 intrados · ${nOut}/3 extrados`;
  ui.pickInnerArc.classList.toggle('armed', active === 'inner');
  ui.pickOuterArc.classList.toggle('armed', active === 'outer');
  ui.pickInnerArc.textContent = active === 'inner'
    ? `Click intrados ${nIn + 1}/3` : 'Pick 3 intrados points';
  ui.pickOuterArc.textContent = active === 'outer'
    ? `Click extrados ${nOut + 1}/3` : 'Pick 3 extrados points';
}

function armThreePointRing(which) {
  if (state.measurements?.picking) stopMeasuring();
  state.threePointRing.picking = state.threePointRing.picking === which ? null : which;
  if (state.threePointRing.picking) {
    state.threePointRing[which] = [null, null, null];
    if (traceArmed()) finishTrace();
    if (state.ref.picking) disarmReference();
    if (state.pickingAxis) ui.pickAxis.click();
  }
  reportThreePointRing();
  draw();
}

function drawThreePointRingPicks() {
  const p = state.threePointRing;
  const items = [
    ...p.inner.map((q, i) => ({ p: q, label: `I${i + 1}`, colour: '#0072BD' })),
    ...p.outer.map((q, i) => ({ p: q, label: `E${i + 1}`, colour: '#7E2F8E' })),
  ].filter((q) => q.p);
  if (!items.length) return;
  mainAx.clipped((c) => {
    c.font = figureFont('bold 11px Helvetica, Arial, sans-serif');
    for (const item of items) {
      const [X, Y] = mainAx.toPx(item.p);
      c.beginPath();
      c.arc(X, Y, 4, 0, 2 * Math.PI);
      c.fillStyle = item.colour;
      c.fill();
      c.strokeStyle = '#fff';
      c.lineWidth = 1.4;
      c.stroke();
      c.fillStyle = item.colour;
      c.textAlign = 'left';
      c.textBaseline = 'bottom';
      c.fillText(item.label, X + 6, Y - 4);
    }
  });
}

// ------------------------------------------------- whole profiles --

function reportProfiles() {
  const p = state.profiles;
  const n = p.list.length + (p.current && p.current.length >= 3 ? 1 : 0);
  const ready = n > 0 && p.centre;
  ui.cutProfile.disabled = !ready;
  ui.cutLoadRegion.disabled = !n || ui.regionRole.value !== 'load' || ui.poleni.checked;
  ui.profileStatus.textContent = !n
    ? 'no outline traced'
    : `${n} outline${n === 1 ? '' : 's'}`
      + (p.centre
        ? ` · centre at (${p.centre[0].toPrecision(4)}, ${p.centre[1].toPrecision(4)})`
        : ui.regionRole.value === 'load' ? ' · ready for vertical subdivision from structure' : ' · pick the centre of the cuts');
}

/** Start, or finish, a closed outline. */
function armProfile() {
  state.snap = null;
  if (state.measurements?.picking) stopMeasuring();
  const p = state.profiles;
  if (p.current) {
    if (p.current.length >= 3) p.list.push(p.current);
    p.current = null;
  } else {
    if (traceArmed()) finishTrace();
    p.current = [];
  }
  ui.traceProfile.classList.toggle('armed', !!p.current);
  ui.traceProfile.textContent = p.current
    ? 'Close this outline' : 'Trace an outline';
  reportProfiles();
  draw();
}

function cutLoadProfiles() {
  if (ui.regionRole.value !== 'load') return;
  rememberLayer();
  const p = state.profiles;
  if (p.current?.length >= 3) armProfile();
  try {
    if (ui.poleni.checked) throw new Error('Automatic load regions currently require planar Z layers.');
    const previous = state.model;
    const result = subdivideLoadRegion(p.list, previous, zKey(ui.blockZ.value));
    const blocks = result.blocks;
    state.model = { ...previous, blocks, centroids: result.centroids, areas: result.areas,
      weights: blocks.map(() => 0), thickness: blocks.map(() => Number(ui.thick.value)),
      groups: [], blockGroups: [], joints: null, pointA: null, pointB: null,
      forcePolygon: null, thrustLine: null };
    clearPlotState();
    mergeGeneratedLayer(previous, 'profile');
    newGroup('profile', blocks.length);
    state.consistent = { ok: true, reason: null, extraRows: 0 };
    state.ringAuto = false; state.ringStudySource = null;
    reweigh(); recompute(); reportProfiles(); reportBlocks(); fitViews(); draw();
    ui.warn.hidden = true;
    appendLog(`Subdivided a load region into ${blocks.length} vertical strips from the structural upper faces`);
  } catch (e) { ui.warn.hidden = false; ui.warn.textContent = e.message; }
}

/** Turn the traced outlines into voussoirs by cutting them radially. */
function cutProfiles() {
  rememberLayer();
  const p = state.profiles;
  if (p.current && p.current.length >= 3) armProfile();      // close it first
  const n = Math.max(1, Number(ui.nCuts.value) || 16);
  const { blocks, joints, warnings } = cutRadially(p.list, p.centre, n);
  if (!blocks.length) {
    ui.warn.hidden = false;
    ui.warn.textContent = warnings.join('; ') || 'nothing to cut';
    return;
  }

  const centroids = blocks.map(blockCentroid);
  const ends = joints.length >= 2
    ? [joints[0], joints[joints.length - 1]].map((j) => [
      (j.a[0] + j.b[0]) / 2, (j.a[1] + j.b[1]) / 2,
    ])
    : [null, null];
  const [e0, e1] = ends;
  const previous = state.model ?? {};
  state.model = {
    ...previous,
    blocks, joints, centroids,
    areas: blocks.map((b) => blockArea(b)),
    groups: [],
    blockGroups: [],
    pointA: e0 && e1 ? (e0[0] <= e1[0] ? e0 : e1) : null,
    pointB: e0 && e1 ? (e0[0] <= e1[0] ? e1 : e0) : null,
    forcePolygon: null, thrustLine: null,
    units: previous.units ?? null,
    frame: previous.frame ?? { coordinates: 'pixels', units_per_pixel: 1, inferred: false },
  };
  clearPlotState();
  mergeGeneratedLayer(previous, 'profile');
  newGroup('profile', blocks.length);
  state.consistent = { ok: true, reason: null, extraRows: 0 };
  if (!state.axisPicked) resetAxis();
  reweigh();
  state.band = null; state.bandKey = null; state.solidFit = null;

  ui.warn.hidden = !warnings.length;
  if (warnings.length) ui.warn.textContent = warnings.join('; ') + '.';
  reportProfiles();
  describe();
  reportBlocks(blocks.length);
  reportScale();
  recompute();
  fitViews();
  appendLog(`Cut traced profile into ${blocks.length} blocks`);
  draw();
}

/** How near, in screen pixels, a click has to be to jump onto a corner. */
const SNAP_PX = 11;

/**
 * The corner of an existing block nearest the pointer, if one is near enough.
 *
 * WHY A DRAWN BLOCK NEEDS THIS. A block drawn beside another has to MEET it —
 * a pier under a springing, a second course on the back of the first — and by
 * eye the corners always miss. The gap is not cosmetic: `jointsFromBlocks`
 * recovers a joint from the face along which two voussoirs abut, so two blocks
 * a fraction of a pixel apart are read as a broken chain, and the arch loses
 * its joints, its admissibility verdict and its mechanism with them. Landing
 * the click exactly on a corner that is already there makes the contact exact
 * and costs the student nothing.
 *
 * MEASURED IN PIXELS, not in data units: the tolerance a hand has is a
 * tolerance on the screen, and it must not grow and shrink with the zoom.
 * Only committed blocks are offered — snapping to the corner just placed would
 * turn a slightly short click into an edge of no length.
 */
function cornerNear(px, include = () => true) {
  let best = null;
  let bestD = SNAP_PX;
  for (const [bi, block] of (state.model?.blocks ?? []).entries()) {
    if (!include(bi)) continue;
    for (const piece of piecesOf(block)) {
      const xs = piece?.x ?? [];
      const ys = piece?.y ?? [];
      for (let i = 0; i < xs.length; i++) {
        const [X, Y] = mainAx.toPx([xs[i], ys[i]]);
        const d = Math.hypot(X - px[0], Y - px[1]);
        if (d < bestD) { bestD = d; best = [xs[i], ys[i]]; }
      }
    }
  }
  return best;
}

/** Region outlines snap to committed nodes in the creation layer only.
 * Unlike block-edge snapping, this never modifies an existing polygon. */
function profileSnapAt(px) {
  if (!ui.profileSnap.checked) return null;
  const key = angularMode() ? ui.poleniLayerSelect.value : zKey(ui.blockZ.value);
  const point = cornerNear(px, (i) => blockLayerKey(state.model, i) === key);
  return point ? { kind: 'corner', point } : null;
}

/**
 * The point on the EDGE of an existing block nearest the pointer.
 *
 * A new block rarely meets an old one corner to corner: a pier lands in the
 * middle of a springing face, a second course starts halfway along the back of
 * the first. A point that merely lies on the edge is not enough — the two
 * polygons would touch along a face that only one of them has a vertex for,
 * and `contactJoint` looks for VERTICES of either block on the boundary of the
 * other. So the edge is split: the point becomes a vertex of the old block as
 * well as of the new one, the two now share it, and the joint is recoverable.
 * Splitting adds a vertex on a straight edge, so the polygon's area, centroid
 * and weight are unchanged; only its description gains a point.
 *
 * The foot of the perpendicular is found in PIXELS and the same fraction is
 * then applied in data units — the transform is affine, so the two agree — and
 * the ends of the segment are left to `cornerNear`, which is tried first.
 */
function edgeNear(px) {
  let best = null;
  let bestD = SNAP_PX;
  const blocks = state.model?.blocks ?? [];
  for (let bi = 0; bi < blocks.length; bi++) {
    const pieces = piecesOf(blocks[bi]);
    for (let pi = 0; pi < pieces.length; pi++) {
      const xs = pieces[pi]?.x ?? [];
      const ys = pieces[pi]?.y ?? [];
      const n = xs.length;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const A = mainAx.toPx([xs[i], ys[i]]);
        const B = mainAx.toPx([xs[j], ys[j]]);
        const vx = B[0] - A[0];
        const vy = B[1] - A[1];
        const len2 = vx * vx + vy * vy;
        if (!(len2 > 0)) continue;
        const t = ((px[0] - A[0]) * vx + (px[1] - A[1]) * vy) / len2;
        // Strictly inside: an end of the segment is a corner, and a corner is
        // snapped to as a corner, not by splitting a zero-length piece off it.
        if (!(t > 0 && t < 1)) continue;
        const d = Math.hypot(A[0] + t * vx - px[0], A[1] + t * vy - px[1]);
        if (d < bestD) {
          bestD = d;
          best = {
            block: bi,
            piece: pi,
            at: i + 1,                       // insert after vertex i
            point: [xs[i] + t * (xs[j] - xs[i]), ys[i] + t * (ys[j] - ys[i])],
          };
        }
      }
    }
  }
  return best;
}

/** Where the next click would land: a corner if there is one, else an edge. */
function snapAt(px) {
  const corner = cornerNear(px);
  if (corner) return { kind: 'corner', point: corner };
  const edge = edgeNear(px);
  if (edge) return { kind: 'edge', point: edge.point, split: edge };
  return null;
}

/** Put the snapped point into the old block's outline, between its neighbours. */
function splitEdgeAt(split) {
  const m = state.model;
  const block = m?.blocks?.[split.block];
  if (!block) return;
  const cut = (piece) => ({
    ...piece,
    x: [...piece.x.slice(0, split.at), split.point[0], ...piece.x.slice(split.at)],
    y: [...piece.y.slice(0, split.at), split.point[1], ...piece.y.slice(split.at)],
  });
  const next = block.pieces
    ? { ...block, pieces: block.pieces.map((p, i) => (i === split.piece ? cut(p) : p)) }
    : cut(block);
  m.blocks = m.blocks.map((b, i) => (i === split.block ? next : b));
}

/**
 * Why the blocks are not a chain, said in terms the student can act on.
 *
 * "6 of 30 consecutive pairs do not touch" is true and unhelpful: it describes
 * the ORDER that was tried, not the assembly. What decides the question is the
 * shape of the whole thing. A chain has exactly two ends, so a block touching
 * only one other is an end and a third of them is a branch — which is what a
 * pinnacle above a pier, or a course laid along an extrados, actually is. No
 * ordering of such an assembly is a chain, and no amount of redrawing will
 * make one; the blocks have to be told apart into the chain the line runs
 * along and the masonry that only loads it.
 *
 * The neighbours are counted with the same tolerances `jointsFromBlocks` uses.
 * The loose one can only ADD neighbours, so this under-reports ends rather
 * than inventing them.
 */
function chainDiagnosis() {
  const blocks = (state.model?.blocks ?? []).filter((b, i) => blockRole(state.model, i) === 'structure' && !b.pieces);
  if (blocks.length < 3) return null;
  const b = bounds(blocks);
  const diag = Math.hypot(b.xmax - b.xmin, b.ymax - b.ymin);
  if (!(diag > 0)) return null;
  const pts = (p) => (Array.isArray(p) ? p : p.x.map((x, i) => [x, p.y[i]]));
  const P = blocks.map(pts);
  const degree = blocks.map(() => 0);
  for (let i = 0; i < P.length; i++) {
    for (let j = i + 1; j < P.length; j++) {
      if (contactJoint(P[i], P[j], 1e-3 * diag)
        || contactJoint(P[i], P[j], 2e-2 * diag)) {
        degree[i] += 1;
        degree[j] += 1;
      }
    }
  }
  const name = (d) => degree
    .map((v, i) => (v === d ? i + 1 : 0))
    .filter(Boolean);
  const loose = name(0);
  const ends = name(1);
  if (loose.length) {
    return `block${loose.length > 1 ? 's' : ''} ${loose.join(', ')} `
      + `touch${loose.length > 1 ? '' : 'es'} nothing at all. Draw against a `
      + 'corner or an edge of a block already there, or clear that group and '
      + 'redraw it';
  }
  if (ends.length > 2) {
    return 'the assembly branches: a chain has two free ends and this one has '
      + `${ends.length}, at blocks ${ends.join(', ')}. Only what the line runs `
      + 'along can be a chain — a pinnacle or a spandrel course loads the arch '
      + 'rather than belonging to it, so clear that group and put its weight '
      + 'back as an applied load';
  }
  return null;
}

/**
 * Find the joints of the blocks as they now stand, if they form a chain.
 *
 * WHY IT IS NEEDED HERE. `blocksBetween` hands back the cuts it made, so a
 * traced arch arrives with exact joints; a block drawn by hand arrives with
 * none, and until now the model kept whatever joints it had from before — one
 * fewer than it should have, silently, so admissibility was read against the
 * wrong list. A hand-built arch could not be analysed at all.
 *
 * `joints.js` recovers the cuts of a chain from the polygons themselves, but it
 * needs consecutive entries to be neighbours. Four orders are tried, which
 * between them cover how blocks actually arrive: as drawn, the reverse of that,
 * and either way along the arch. Nothing more clever is attempted — where none
 * of the four is a chain, the blocks genuinely are not one, and saying so is
 * the answer, not a guess.
 *
 * @returns {boolean} whether a whole chain was recovered
 */
function recoverJoints() {
  const m = state.model;
  const n = m?.blocks?.length ?? 0;
  if (!n) return false;
  if (m.blocks.some((_, i) => blockRole(m, i) !== 'structure')) {
    m.joints = null; m.pointA = null; m.pointB = null;
    return !!modelInLayer(m, 'all')?.joints;
  }
  if (m.blocks.some((b) => b.pieces)) { m.joints = null; return false; }

  const identity = m.blocks.map((_, i) => i);
  const byX = [...identity].sort(
    (a, b) => blockCentroid(m.blocks[b])[0] - blockCentroid(m.blocks[a])[0],
  );
  const orders = [identity, [...identity].reverse(), byX, [...byX].reverse()];

  for (const order of orders) {
    const blocks = order.map((i) => m.blocks[i]);
    const got = jointsFromBlocks(blocks);
    if (!got.ok) continue;
    const pick = (a) => (Array.isArray(a) && a.length === n ? order.map((i) => a[i]) : a);
    const ends = springings(got.joints);
    state.model = {
      ...m,
      blocks,
      centroids: blocks.map(blockCentroid),
      areas: blocks.map(blockArea),
      weights: pick(m.weights),
      thickness: pick(m.thickness),
      blockGroups: pick(m.blockGroups),
      joints: got.joints,
      jointRecovery: { ok: true, reason: null, gaps: 0 },
      pointA: ends.pointA,
      pointB: ends.pointB,
    };
    return true;
  }

  // No chain. Keep joints that still describe the blocks; drop a list that no
  // longer counts right, because every panel downstream indexes into it.
  const failed = jointsFromBlocks(m.blocks);
  if ((m.joints?.length ?? 0) !== n + 1) {
    const why = chainDiagnosis();
    state.model = {
      ...m,
      joints: null,
      jointRecovery: {
        ok: false,
        reason: why ?? failed.warnings[0] ?? null,
        // The diagnosis carries its own advice; the generic "trace it yourself"
        // would contradict it.
        advised: !!why,
        gaps: failed.gaps.length,
      },
    };
  }
  return false;
}

/** Arm the free-hand block tool. */
function armBlock() {
  if (state.measurements?.picking) stopMeasuring();
  if (!state.newBlock && !state.model) ensureTraceModel();
  state.newBlock = state.newBlock ? null : [];
  state.snap = null;
  ui.addBlock.classList.toggle('armed', !!state.newBlock);
  ui.addBlock.textContent = state.newBlock ? 'Click the corners…' : 'Draw a block';
  draw();
}

/** Add the block just drawn to the model and re-weigh. */
function commitBlock() {
  const pts = state.newBlock;
  const m = state.model;
  const poly = { x: pts.map((p) => p[0]), y: pts.map((p) => p[1]) };
  if (signedAreaOf(poly) < 0) { poly.x.reverse(); poly.y.reverse(); }
  m.blocks = [...(m.blocks ?? []), poly];
  m.centroids = m.blocks.map(blockCentroid);
  m.areas = m.blocks.map((b) => blockArea(b));
  // A RUN OF DRAWN BLOCKS IS ONE GROUP. A pier drawn stone by stone was
  // becoming twenty groups, twenty rows in both "apply to" menus and twenty
  // colours; the material a student sets on it is one material. A new group
  // starts when the last one was made some other way -- a ring, a trace -- so
  // blocks drawn on top of a generated arch still keep their own properties.
  // NOT ensureGroups() first: on the very first drawn block that would invent
  // an empty "imported" group to hold the blocks that are already there --
  // there are none -- and leave it in both menus for ever. newGroup does the
  // same tidying, but only for blocks that really predate this one.
  const groups = Array.isArray(m.groups) ? m.groups : [];
  const last = groups[groups.length - 1];
  if (last && last.method === 'draw' && creationMatchesGroup(last)
      && Number(last.thickness) === Number(ui.thick.value) && Number(last.gamma) === Number(ui.gamma.value)) {
    m.blockGroups[m.blocks.length - 1] = last.id;
    reportGroups();
  } else {
    newGroup('draw', 1);
  }
  // armBlock is a TOGGLE: clearing the state first and then calling it would
  // arm the tool again instead of putting it away.
  armBlock();
  // THE JOINTS ARE FOUND, not left to the next generator. Without this a
  // hand-built arch had no cuts at all and no admissibility verdict, and a
  // block added to a traced one left the joint list one short of the blocks.
  const chained = recoverJoints();
  clearPlotState();
  reweigh();
  state.band = null; state.bandKey = null; state.solidFit = null;
  describe();
  reportBlocks(state.model.blocks.length);
  reportScale();
  reportGroups();
  recompute();
  fitForceView();
  if (!chained && state.model.blocks.length > 1) {
    ui.warn.hidden = false;
    ui.warn.textContent = 'the blocks are not one chain, so they have no joints: '
      + 'draw against a corner or an edge of a block already there — the green '
      + 'marker says where the click will land';
  }
  draw();
}

/** The outlines, the centre of the cuts, and the block being drawn. */
function drawProfiles() {
  const p = state.profiles;
  const live = p.current && p.current.length ? [p.current] : [];
  const all = [...p.list, ...live];
  if (!all.length && !p.centre && !state.newBlock && !(p.current && state.snap)) return;

  mainAx.clipped((c) => {
    c.lineWidth = 1.6;
    all.forEach((prof, i) => {
      if (prof.length < 2) return;
      c.beginPath();
      prof.forEach((q, k) => {
        const [X, Y] = mainAx.toPx(q);
        if (k === 0) c.moveTo(X, Y); else c.lineTo(X, Y);
      });
      // A closed outline is shown closed; the one being drawn is not.
      const closing = i < p.list.length;
      if (closing) c.closePath();
      c.strokeStyle = closing ? '#7d3c98' : '#c0392b';
      c.setLineDash(closing ? [] : [5, 3]);
      c.stroke();
      c.setLineDash([]);
    });

    if (state.newBlock && state.newBlock.length) {
      c.beginPath();
      state.newBlock.forEach((q, k) => {
        const [X, Y] = mainAx.toPx(q);
        if (k === 0) c.moveTo(X, Y); else c.lineTo(X, Y);
      });
      c.strokeStyle = '#c0392b';
      c.setLineDash([4, 3]);
      c.stroke();
      c.setLineDash([]);
      for (const q of state.newBlock) {
        const [X, Y] = mainAx.toPx(q);
        c.beginPath(); c.arc(X, Y, 3, 0, 2 * Math.PI);
        c.fillStyle = '#c0392b'; c.fill();
      }
    }

    // Where the next click would land, and on what: a square for a corner that
    // is already there, a diamond for a point on an edge, which the click will
    // split. The two are worth telling apart — one leaves the old block as it
    // was, the other gives it a vertex.
    if ((state.newBlock || p.current) && state.snap) {
      const [X, Y] = mainAx.toPx(state.snap.point);
      c.strokeStyle = '#2e7d32';
      c.lineWidth = 1.6;
      c.setLineDash([]);
      if (state.snap.kind === 'corner') {
        c.strokeRect(X - 5.5, Y - 5.5, 11, 11);
      } else {
        c.beginPath();
        c.moveTo(X, Y - 7); c.lineTo(X + 7, Y);
        c.lineTo(X, Y + 7); c.lineTo(X - 7, Y);
        c.closePath();
        c.stroke();
      }
    }

    if (p.centre) {
      const [X, Y] = mainAx.toPx(p.centre);
      c.strokeStyle = '#7d3c98';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(X - 7, Y); c.lineTo(X + 7, Y);
      c.moveTo(X, Y - 7); c.lineTo(X, Y + 7);
      c.stroke();
    }
  });
}

/** Which of the two views the right-hand pane is showing. */
let exportSide = null;

function sideView() {
  if (exportSide) return exportSide;
  if (ui.tabBlockTable.classList.contains('active')) return 'blocktable';
  if (ui.tabSolid.classList.contains('active')) return 'solid';
  if (ui.tabHeyman.classList.contains('active')) return 'heyman';
  if (ui.tabRadius.classList.contains('active')) return 'radius';
  if (ui.tabNotes.classList.contains('active')) return 'notes';
  if (ui.tabLog.classList.contains('active')) return 'log';
  return 'force';
}

/**
 * The block arch in three dimensions.
 *
 * The projection is orthonormal, so the picture is undistorted; the axes are
 * fitted to the PROJECTED bounds, which keeps the drawing inside the box
 * whatever the viewpoint. The viewpoint follows the MATLAB app: turned a
 * little further round as the slice angle opens, so a wide lune does not hide
 * behind itself.
 */
function drawSolidView() {
  const m = state.model;
  solidAx.begin();
  if (!m || !m.blocks || !m.blocks.length) {
    solidAx.decorate();
    return;
  }
  const dome = domeOptions();
  const f = frame(state.camera.az, state.camera.el);

  // THE MECHANISM IS SHOWN HERE TOO. The two views should not disagree about
  // where the arch is: while the amplitude slider is up, the solids are built
  // from the DISPLACED voussoirs, so the collapse can be watched in three
  // dimensions and, on a dome, seen to open along the lunes. The colouring by
  // macro-block below is kept either way.
  const sourceBodies = ui.showMech.checked && state.mech
    ? mechanismSourceBodies() : null;
  let shown = m.blocks;
  if (ui.showMech.checked && state.mech && state.mech.dof > 0) {
    const amp = (Number(ui.mechAmp.value) / 100) * 0.25;
    if (amp > 0) {
      const T = regionMechanismTransforms(amp);
      shown = displaced(m.blocks, sourceBodies, T);
    }
  }

  let rawList = solids(shown, {
    poleni: dome.poleni,
    axisX: dome.axisX,
    angleDeg: dome.angleDeg,
    thickness: dome.poleni ? assignedThicknesses() : m.thickness ?? assignedThicknesses(),
    z: m.blocks.map((_, i) => blockZ(m, i)),
    layerDefinitions: angularMode() ? m.blocks.map((_, i) => angularLayerForBlock(m, i)) : null,
    referenceRadius: m.poleniRadius,
    steps: dome.poleni ? Math.max(2, Math.round(dome.angleDeg / 4)) : 1,
    align: state.solidAlign,
    full: dome.poleni && !!ui.full3D?.checked,
  });
  const composites = state.showCompositeStrips && !dome.poleni && !(ui.showMech.checked && state.mech)
    ? compositeSurfaces(m, state.system) : { solids: [], colours: [], legend: [], issues: [] };
  rawList = splitStripFaces(rawList, composites);
  const centre3 = dome.poleni ? structuralSolidCentre(shown) : solidCentre(rawList);
  const list = recenteredSolids([...rawList, ...composites.solids], centre3);
  ui.solidCompositeLegend.replaceChildren();
  for (const entry of composites.legend) {
    const item = document.createElement('span'), swatch = document.createElement('i');
    swatch.style.backgroundColor = `rgb(${entry.rgb.join(',')})`; item.append(swatch, entry.label);
    ui.solidCompositeLegend.append(item);
  }
  ui.solidCompositeLegend.hidden = !composites.legend.length || sideView() !== 'solid';
  ui.solidCompositeStatus.textContent = !state.showCompositeStrips ? ''
    : composites.issues.length ? `${composites.issues.length} strip set(s) hidden / inactive: ${composites.issues.map((q) => q.reason).join(' ')}`
      : dome.poleni && m.reinforcements?.length ? 'Composite display is available for Z layers.'
        : ui.showMech.checked && state.mech && m.reinforcements?.length ? 'Composite strips are displayed in the undeformed view.' : '';
  ui.solidCompositeStatus.hidden = !ui.solidCompositeStatus.textContent || sideView() !== 'solid';

  // THE PARALLELS ARE PART OF THE SUBJECT, not an overlay on it. They reach
  // right round the axis while the lune is a slice, so they have to be in the
  // bounds the view is fitted to or they would be framed out of their own
  // picture.
  const rings = dome.poleni ? domeParallels(shown, dome.axisX, centre3) : [];

  // The projected extent moves with the camera, so it is recomputed every
  // frame and kept for the fit buttons; the view is only re-framed when the
  // SUBJECT changes, or turning the solid would fight the user's zoom.
  state.solidBounds = projectedBounds(rings.length ? [...list, rings] : list, f);
  if (state.solidFit !== sideKey() && state.solidBounds) {
    solidAx.fit(state.solidBounds);
    state.solidFit = sideKey();
  }
  solidAx.reequalize();

  // While the mechanism is on show, colour the solids by macro-block too, so
  // the two views agree about which pieces move together.
  const mechanismHighlight = ui.showMech.checked && state.mech
    ? m.blocks.map((_, k) => {
      const b = sourceBodies[k];
      const c = BODY_RGB[b % BODY_RGB.length];
      return b < 0 ? (blockRole(m, k) === 'load' ? [229, 203, 131] : [137, 147, 157]) : c;
    })
    : null;
  const groupHighlight = ui.showGroups.checked && !mechanismHighlight
    ? m.blockGroups.map((id, i) => {
      const g = groupForBlock(i, null) ?? m.groups.find((row) => row.id === id);
      return rgbFromHex(g?.color);
    })
    : null;
  const regionHighlight = m.blocks.some((_, i) => blockRole(m, i) !== 'structure')
    ? m.blocks.map((_, i) => blockRole(m, i) === 'load' ? [229, 203, 131] : blockRole(m, i) === 'fixed' ? [137, 147, 157] : [196, 156, 110]) : null;
  let highlight = mechanismHighlight ?? groupHighlight ?? regionHighlight;
  if (!['all', 'overlay', EQUIVALENT_LAYER].includes(state.layers.selection)) {
    highlight = m.blocks.map((_, i) => blockLayerKey(m, i) === state.layers.selection
      ? (highlight?.[i] ?? [224, 155, 71]) : [220, 220, 220]);
  }
  if (composites.solids.length) highlight = [
    ...m.blocks.map((_, i) => highlight?.[i] ?? [196, 156, 110]), ...composites.colours,
  ];

  // UNDER THE MASONRY, not over it. Drawn last, the far half of each circle
  // crossed the stones in front of it and the solid stopped reading as solid --
  // the whole isometric effect went with it. Drawn first, the masonry covers
  // what it stands in front of and the circles pass behind, which is what tells
  // the eye they are circles at all.
  drawParallels(solidAx, rings, f);
  drawSolids(solidAx, list, { f, highlight });
  if (dome.poleni) {
    const ys = m.blocks.flatMap((p) => p.y);
    drawAxis(solidAx, dome.axisX - centre3[0],
      [Math.min(...ys) - centre3[2], Math.max(...ys) - centre3[2]], f,
      { depth: -centre3[1] });
  }
  if (state.showSolidAxes) drawReferenceFrame(solidAx, state.solidBounds, f);
  if (groupHighlight) drawSolidGroupLegend(visibleGroups());
}

function drawSolidGroupLegend(groups) {
  if (!groups.length) return;
  const c = solidAx.ctx;
  const pad = 8;
  const swatch = 10;
  const rowH = 17;
  const maxRows = Math.min(groups.length, 8);
  const b = solidAx.box;
  const x = b.x + 10;
  const y = b.y + 10;
  c.save();
  c.font = figureFont('11px Helvetica, Arial, sans-serif');
  const rows = groups.slice(0, maxRows).map((g, i) => ({
    label: `${i + 1}. ${g.name} (${g.count})`,
    color: g.color,
  }));
  const more = groups.length > maxRows ? `+${groups.length - maxRows} groups` : null;
  const width = Math.min(260, Math.max(120,
    ...rows.map((r) => c.measureText(r.label).width + 34),
    more ? c.measureText(more).width + 18 : 0));
  const height = pad * 2 + rows.length * rowH + (more ? rowH : 0);
  c.fillStyle = 'rgba(255,255,255,0.84)';
  c.strokeStyle = 'rgba(40,40,40,0.35)';
  c.lineWidth = 1;
  c.fillRect(x, y, width, height);
  c.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  rows.forEach((r, i) => {
    const yy = y + pad + i * rowH;
    c.fillStyle = r.color;
    c.fillRect(x + pad, yy + 3, swatch, swatch);
    c.strokeStyle = 'rgba(40,40,40,0.55)';
    c.strokeRect(x + pad + 0.5, yy + 3.5, swatch - 1, swatch - 1);
    c.fillStyle = '#262626';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(r.label, x + pad + swatch + 7, yy + 8);
  });
  if (more) {
    c.fillStyle = '#666';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(more, x + pad, y + pad + rows.length * rowH + 8);
  }
  c.restore();
}

function pointOnSegmentFraction(p, a, b, tol) {
  const vx = b[0] - a[0];
  const vy = b[1] - a[1];
  const len2 = vx * vx + vy * vy;
  if (!(len2 > 0)) return null;
  const t = ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / len2;
  if (t < -tol || t > 1 + tol) return null;
  const q = [a[0] + t * vx, a[1] + t * vy];
  const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
  return d <= tol * Math.sqrt(len2) ? Math.max(0, Math.min(1, t)) : null;
}

function splitPolygonAtPoints(poly, points) {
  const out = { x: [], y: [] };
  const n = poly?.x?.length ?? 0;
  if (n < 3) return poly;
  const scale = Math.hypot(
    Math.max(...poly.x) - Math.min(...poly.x),
    Math.max(...poly.y) - Math.min(...poly.y),
  ) || 1;
  const tol = 1e-7;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const a = [poly.x[i], poly.y[i]];
    const b = [poly.x[j], poly.y[j]];
    out.x.push(a[0]);
    out.y.push(a[1]);
    const hits = [];
    for (const p of points) {
      const t = pointOnSegmentFraction(p, a, b, tol);
      if (t === null || t <= tol || t >= 1 - tol) continue;
      hits.push({ t, p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] });
    }
    hits
      .sort((u, v) => u.t - v.t)
      .forEach(({ p }) => {
        const last = [out.x[out.x.length - 1], out.y[out.y.length - 1]];
        if (Math.hypot(last[0] - p[0], last[1] - p[1]) <= scale * tol) return;
        out.x.push(p[0]);
        out.y.push(p[1]);
      });
  }
  return out;
}

function splitBlockAtSupportPoints(block, points) {
  if (!points.length) return block;
  if (block?.pieces) {
    return {
      ...block,
      pieces: block.pieces.map((p) => splitPolygonAtPoints(p, points)),
    };
  }
  return splitPolygonAtPoints(block, points);
}

function currentSolidsForExport(blocks, thickness) {
  const m = state.model;
  const dome = domeOptions();
  // The exported mesh is built from the section, one part per block; the whole
  // dome is those parts instanced once per lune (see abaqusInput), so the
  // solids handed over here stay the single lune whatever the flag says.
  return solids(blocks, {
    poleni: dome.poleni,
    axisX: dome.axisX,
    angleDeg: dome.angleDeg,
    thickness,
    z: m.blocks.map((_, i) => blockZ(m, i)),
    layerDefinitions: angularMode() ? m.blocks.map((_, i) => angularLayerForBlock(m, i)) : null,
    referenceRadius: m.poleniRadius,
    steps: dome.poleni ? Math.max(2, Math.round(dome.angleDeg / 4)) : 1,
    align: state.solidAlign,
  });
}

function supportPointsForExport() {
  const m = state.model;
  // A running-bond assembly is not one voussoir chain, so the graphical
  // funicular endpoints are not its physical support points. Keep the supports
  // on the two end faces recorded when the traced ring was coursed.
  if (m?.stereotomy?.mode === 'subnormal' || m?.stereotomy?.thicknessBlocks > 1) {
    return [m.pointA, m.pointB].filter(Boolean);
  }
  const pts = state.lot?.points ?? [];
  if (pts.length >= 2) return [pts[pts.length - 1], pts[0]];
  return [m?.pointA, m?.pointB].filter(Boolean);
}

/**
 * The lunes the exported model stands on, and the axis they turn about.
 *
 * Only when the dome idealisation is on and the flag is set; otherwise one
 * sector, which is what the file has always carried.
 */
function domeRepetition() {
  const dome = domeOptions();
  if (angularMode() || !dome.poleni || !ui.full3D?.checked) return { domeSectors: 1 };
  const { sectors } = wholeDome(dome.angleDeg);
  return { domeSectors: sectors, domeAxisX: dome.axisX };
}

function abaqusFileName() {
  const base = (state.exampleName || 'alotia_arch')
    .replace(/\.[^.]+$/, '')
    .replace(/[^\w.-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'alotia_arch';
  return `${base}.inp`;
}

/**
 * The mechanism the exported model is to be held at and loaded with.
 *
 * The hinges of the shown mechanism that do not move are its absolute centres
 * of rotation, and they are what the arch turns about when it collapses; the
 * multiplier and the direction that activate it are what the lateral step has
 * to reach. Both come from the same mechanism, so the deck and the kinematic
 * result answer the same question and can be set beside one another.
 */
function mechanismForExport() {
  const shown = shownAlphaMechanism();
  if (!shown?.hinges?.length || !shown.motion) return null;
  const centres = rotationCentres(shown.hinges, shown.motion)
    .filter((c) => c.fixed && c.point);
  return {
    centres,
    alpha: Number.isFinite(shown.alpha) ? shown.alpha : null,
    direction: shown.direction,
    hinges: shown.hinges,
  };
}

/** A lateral ramp is specified independently of the graphical prediction. */
function abaqusMechanism() {
  const out = {};
  if (ui.abaqusSupports.value === 'mechanism-rollers') {
    const mech = mechanismForExport();
    if (!mech?.centres.length) throw new Error('Show a mechanism before selecting its fixed rotation centres as supports.');
    out.centres = mech.centres;
  }
  if (ui.abaqusLateral.checked) {
    const alphaMax = Number(ui.abaqusAlphaMax.value);
    if (!(alphaMax > 0) || !Number.isFinite(alphaMax)) throw new Error('Enter a positive lateral ramp limit.');
    out.lateral = { alphaMax, direction: Number(ui.abaqusAlphaDirection.value) };
  }
  return out;
}

/** The mesh density asked for in the panel, as the exporter wants it. */
function abaqusRefinement() {
  const across = Math.min(12, Math.max(2, Math.round(Number(ui.abaqusRefine?.value) || 3)));
  const through = Math.min(12, Math.max(1, Math.round(Number(ui.abaqusDepthMesh.value) || 1)));
  return { across, along: Math.max(2, Math.round(across * 0.7)), through };
}

function reportAbaqusExport(text) {
  ui.abaqusStatus.hidden = false;
  ui.abaqusStatus.textContent = text;
  ui.saveStatus.textContent = text;
}

async function exportAbaqus() {
  if (state.model?.blocks.some((_, i) => blockRole(state.model, i) !== 'structure')) {
    reportAbaqusExport('Load/fixed region roles can be saved in JSON. The Abaqus exporter accepts structural blocks.'); return;
  }
  if (angularMode()) { reportAbaqusExport('Save work preserves explicit angular geometry. Abaqus export is available for Z layers and legacy lunes.'); return; }
  try {
    const m = state.model;
    if (!m?.blocks?.length) throw new Error('no blocks to export');
    const supportMode = ui.abaqusSupports.value;
    const useAbutments = supportMode === 'unilateral-abutments';
    const supports = useAbutments ? [] : supportPointsForExport();
    const exportBlocks = supports.length
      ? m.blocks.map((block) => splitBlockAtSupportPoints(block, supports)) : m.blocks;
    const exportThickness = assignedThicknesses();
    const text = abaqusInput(m, {
      solids: currentSolidsForExport(exportBlocks, exportThickness),
      sections: exportBlocks,
      thickness: exportThickness,
      supports,
      supportMode,
      depthStarts: domeOptions().poleni ? null : m.blocks.map((_, i) => blockZ(m, i)),
      interlayerContact: ui.abaqusLayerContact.value,
      abutments: useAbutments ? layerAbutments(m) : [],
      generalContact: m.stereotomy?.mode === 'subnormal' || m.stereotomy?.thicknessBlocks > 1,
      // The joints, so that each contact pair is the two faces that actually
      // abut rather than two whole outlines.
      joints: m.joints ?? null,
      // How finely each voussoir is divided. Across the ring thickness is
      // where the gradient is, so that is what the control sets; along the
      // arch follows it, and never drops below two either.
      refine: abaqusRefinement(),
      // The whole dome: the parts are instanced once per lune, turned about
      // the axis, rather than meshed again.
      ...domeRepetition(),
      // The mechanism: where to hold the model, and the lateral action that
      // activates it. See mechanismForExport.
      ...abaqusMechanism(),
      forces: state.forces,
      friction: 0.6,
      system: state.system,
      title: abaqusFileName(),
    });
    const suggested = abaqusFileName();
    const blob = new Blob([text], { type: 'text/plain' });
    if ('showSaveFilePicker' in window) {
      const handle = await window.showSaveFilePicker({
        suggestedName: suggested,
        types: [{
          description: 'Abaqus input file',
          accept: { 'text/plain': ['.inp'] },
        }],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = suggested;
      a.click();
      URL.revokeObjectURL(url);
    }
    appendLog(`Exported Abaqus model ${suggested}`);
    reportAbaqusExport(`Exported ${suggested} (${(text.length / 1024).toFixed(0)} kB)`);
  } catch (e) {
    reportAbaqusExport(e.name === 'AbortError' ? 'Abaqus export cancelled.' : `Could not export Abaqus model. ${e.message}`);
  }
}

/** What the solid view is a picture of; a change means refit. */
function sideKey() {
  const m = state.model;
  const d = domeOptions();
  return `${m && m.blocks ? m.blocks.length : 0}:${d.poleni}:`
    + `${d.angleDeg}:${d.axisX}:${state.camera.az}:${state.camera.el}:`
    + `${JSON.stringify(m?.poleniLayers)}:${m?.poleniRadius}:${m?.layerMode}:${state.solidAlign}:${m?.groups?.map((g) => `${g.z}:${g.thickness}`).join(",")}:`
    + `${m && m.frame ? m.frame.units_per_pixel : 1}`;
}

/** The macro-block colours, as triples, to tint the solids with. */
const BODY_RGB = [
  [127, 179, 213], [240, 178, 122], [169, 223, 191],
  [215, 189, 226], [249, 231, 159], [174, 182, 191],
];

/**
 * Put the axis of revolution where the arch is, unless the user has moved it.
 *
 * Called whenever a model arrives from somewhere other than the tracer -- a
 * stored example, a reopened file -- because leaving it at zero would put the
 * axis off the edge of a plate traced in pixel coordinates and make every lune
 * absurdly wide.
 */
function resetAxis() {
  if (state.axisPicked) return;
  const m = state.model;
  if (!m) return;
  ui.domeAxis.value = defaultAxis(m.pointA, m.pointB, m.blocks).toPrecision(6);
}

/** What the Dome panel is asking for. */
function domeOptions() {
  return {
    poleni: ui.poleni.checked,
    angleDeg: Math.max(0.1, Number(ui.domeAngle.value) || 22.5),
    axisX: Number(ui.domeAxis.value) || 0,
  };
}

/**
 * Re-weigh the blocks under whichever idealisation is in force.
 *
 * Called wherever the geometry or the dome parameters move -- tracing,
 * scaling, changing the angle or the axis -- because the weights are the
 * ONLY thing the Poleni switch changes, and everything downstream reads them.
 */
function reweigh() {
  const m = state.model;
  if (!m || !m.blocks || !m.blocks.length) return;
  const gamma = Number(ui.gamma.value) || 20;
  const dome = domeOptions();
  ensureGroups();
  const fallback = { gamma, thickness: Math.max(0, Number(ui.thick.value) || 1) };
  const groupOf = (i) => groupForBlock(i, fallback);
  const assigned = assignedThicknesses();

  if (dome.poleni && angularMode()) {
    const data = m.blocks.map((b, i) => angularBlockProperties(b, angularLayerForBlock(m, i), {
      axisX: dome.axisX, referenceRadius: m.poleniRadius, gamma: Number(groupOf(i).gamma) || gamma,
    }));
    m.weights = data.map((d) => d.weight); m.thickness = data.map((d) => d.width);
  } else if (dome.poleni) {
    // Poleni scaling keeps each group's assigned thickness as a meridian datum
    // and maps it to the local chord of the lune.
    const { weights, widths } = luneWeights(m.blocks, {
      axisX: dome.axisX, angleDeg: dome.angleDeg, specificWeight: 1,
      thickness: assigned,
    });
    m.weights = weights.map((w, i) => w * (Number(groupOf(i).gamma) || gamma));
    // The out-of-plane dimension is no longer a constant the user typed: it is
    // the width of the lune, and it varies block by block.
    m.thickness = widths;
  } else {
    m.thickness = m.blocks.map((_, i) => Math.max(0, Number(groupOf(i).thickness) || 0));
    m.weights = m.blocks.map((b, i) => blockArea(b)
      * (Number(groupOf(i).gamma) || gamma) * m.thickness[i]);
  }

  state.layerContext = null;
  const total = m.weights.reduce((sum, w, i) => sum + (blockRole(m, i) === 'fixed' ? 0 : w), 0);
  state.basePole = [total / 4, -total / 2];
  reportDome();
  reportGroups();
}

/** Say how far the lune tapers, which is the number that explains the result. */
function reportDome() {
  const m = state.model;
  const dome = domeOptions();
  ui.domeAngle.disabled = !dome.poleni;
  ui.domeAxis.disabled = !dome.poleni;
  ui.pickAxis.disabled = !dome.poleni;

  if (!dome.poleni) {
    ui.domeStatus.textContent = 'off — constant Z depth';
    return;
  }
  if (!m || !m.blocks || !m.blocks.length) {
    ui.domeStatus.textContent = 'needs a traced arch';
    return;
  }
  if (angularMode()) {
    const widths = m.thickness ?? [];
    ui.domeStatus.textContent = `${layersOf(m).length} explicit angular layer(s) · widths ${Math.min(...widths).toPrecision(4)}–${Math.max(...widths).toPrecision(4)} ${SYSTEMS[state.system].length.label} · ${angularPeriod(m.blocks, dome.axisX) === 180 ? 'paired meridional section' : 'single-sided section'}`;
    return;
  }
  const r = widthRange(m.blocks, dome.axisX, dome.angleDeg, assignedThicknesses());
  const scaled = m.frame && m.frame.coordinates === 'physical';
  const show = (v) => (scaled ? format(v, 'length', state.system)
    : `${v.toPrecision(3)} px`);
  // With the whole dome asked for, say how many lunes it stands on and at
  // what angle: an angle typed by hand seldom divides 360, and the one that
  // closes the dome is the one drawn.
  let whole = '';
  if (ui.full3D?.checked) {
    const w = wholeDome(dome.angleDeg);
    whole = ` · whole dome: ${w.sectors} lunes of ${w.angleDeg.toFixed(2)}°`
      + (Math.abs(w.angleDeg - w.asked) > 5e-3 ? ` (${w.asked}° asked)` : '');
  }
  ui.domeStatus.textContent =
    `scaled chord ${show(r.max)} at the major parallel, `
    + `${show(r.min)} at the crown${whole}`;
}

/**
 * An exact circular ring from the three numbers, with no image to trace.
 *
 * The published figures for the admissible thrust band and the least
 * admissible thickness are computed on a semicircular ring at a stated
 * t/ri. Until this button existed that ring could only be built from a script,
 * and a reader wanting to check one point of those figures had to trace two
 * arcs over an image by hand -- which does not give the same numbers. With the
 * ring built here, switching on "Drive from the thrust" reports the band
 * directly, and it is the same quantity the figures plot.
 */
function mergeGeneratedLayer(previous, method) {
  const fresh = state.model;
  if (!previous?.blocks?.length) return;
  const z = zKey(ui.blockZ.value);
  const replaced = new Set((previous.groups ?? [])
    .filter((g) => g.method === method && (g.role ?? 'structure') === (ui.regionRole?.value ?? 'structure') && (previous.layerMode === 'poleni' ? creationMatchesGroup(g, previous) : zKey(g.z) === z)).map((g) => g.id));
  const keep = previous.blocks.map((_, i) => i).filter((i) => !replaced.has(previous.blockGroups?.[i]));
  if (!keep.length) return;
  const join = (field) => [...keep.map((i) => previous[field]?.[i]), ...(fresh[field] ?? [])];
  state.model = { ...previous, ...fresh, blocks: join('blocks'), centroids: join('centroids'),
    areas: join('areas'), weights: join('weights'), thickness: join('thickness'),
    groups: (previous.groups ?? []).filter((g) => !replaced.has(g.id)),
    blockGroups: keep.map((i) => previous.blockGroups?.[i]),
    joints: null, jointRecovery: null, forcePolygon: null, thrustLine: null };
  state.ringAuto = false; state.ringStudySource = null;
}

function generateRing(opt = {}) {
  const previousLayerModel = state.model;
  const previousLayerForces = state.forces;
  if (previousLayerModel?.blocks?.length && previousLayerModel.frame?.coordinates !== 'physical') {
    ui.warn.hidden = false; ui.warn.textContent = 'Scale the existing XY drawing before adding a parametric arch in physical units.'; return;
  }
  rememberLayer();
  applyRadiusTriStep();
  const resetStudy = opt && opt.resetStudy !== false;
  const ri = Math.max(1e-6, Number(ui.ringRi.value) || 4);
  const tri = Math.max(1e-6, Number(ui.ringTri.value) || 0.15);
  const n = Math.max(1, Math.round(Number(ui.ringN.value) || 16));
  const gamma = Number(ui.gamma.value) || 20;
  const thickness = Math.max(0, Number(ui.thick.value) || 1);

  const { blocks, joints } = circularRing({
    centre: [0, 0], innerRadius: ri, outerRadius: ri * (1 + tri),
    startAngle: 0, endAngle: 180, count: n,
  });
  const weights = weighBlocks(blocks, { specificWeight: gamma, thickness });
  const centroids = centroidsOf(blocks);
  const { pointA, pointB } = springings(joints);

  state.trace = { inner: [], outer: [], armed: null, cursor: null };
  state.profiles = { list: [], current: null, centre: null, picking: false };
  state.forces = { points: [], magnitudes: [], x: [], bases: [], placing: false };
  if (!previousLayerModel?.blocks?.length) { state.image = null; state.imageData = null; }
  state.ends = { A: null, B: null, picking: null, construction: null };
  state.model = {
    ...(previousLayerModel ?? {}),
    blocks, centroids, weights, joints,
    areas: blocks.map((p) => Math.abs(signedAreaOf(p))),
    thickness: blocks.map(() => thickness),
    groups: [],
    blockGroups: [],
    pointA, pointB,
    forcePolygon: null, thrustLine: null,
    name: `circular ring, t/ri = ${tri}`,
    units: null,
    // The ring is built in the units the fields are typed in, not in pixels:
    // the radius is a length and the weights follow from it.
    frame: { coordinates: 'physical', units_per_pixel: 1, inferred: false },
  };
  if (!state.axisPicked) {
    ui.domeAxis.value = defaultAxis(pointA, pointB, blocks).toPrecision(6);
  }
  mergeGeneratedLayer(previousLayerModel, 'ring');
  if (previousLayerModel?.blocks?.length) { state.forces = previousLayerForces; restoreLayer(); }
  newGroup('ring', blocks.length);
  reweigh();
  const total = state.model.weights.reduce((a, b) => a + b, 0);
  state.ringStudySource = currentRingStudySource({ ri, tri, n });
  state.ringAuto = !angularMode() && layersOf(state.model).length <= 1 && state.model.blocks.length === blocks.length;
  if (resetStudy) state.thicknessStudy = { ok: true, points: [] };
  const plotted = state.ringAuto ? recordRingState(state.ringStudySource) : { row: null, points: [] };
  state.selectedJoint = null;
  state.frozenBranch = null;
  state.plotFitKey = null;
  state.consistent = { ok: true, reason: null, extraRows: 0 };
  state.band = null; state.bandKey = null;
  state.mech = null; state.crossings = null;
  state.basePole = [total / 4, -total / 2];
  setThrustSlider(50);

  ui.ringStatus.textContent =
    `${n} blocks, ri = ${ri}, ro = ${(ri * (1 + tri)).toPrecision(6)}, `
    + `t/ri = ${tri} · ${state.ringStudySource.poleni ? 'Poleni' : 'barrel'} · `
    + (isCoupletStudy()
      ? (plotted.row?.free
        ? `Couplet H/W ${plotted.row.free.min.toPrecision(4)} - `
          + `${plotted.row.free.max.toPrecision(4)}`
        : 'no admissible Couplet line')
      : `${plotted.points.filter((p) => p.admissible).length}/`
        + `${plotted.points.length} admissible states`);
  if (angularMode()) ui.ringStatus.textContent = `${n} blocks · ${layerLabel(creationAngularLayer(false)?.id)} · explicit Poleni geometry`;
  if (!state.ringAuto) { state.ringStudySource = null; state.thicknessStudy = null; }
  ui.warn.hidden = true;
  ui.meta.textContent = `${state.model.blocks.length} blocks · circular ring · t/ri = ${tri}`;
  reportBlocks(blocks.length);
  reportScale();

  recompute();
  fitViews();
  appendLog(`Generated circular ring: ${n} blocks, ri = ${ri}, t/ri = ${tri}`);
  draw();
}

function generateThreePointRing() {
  const previousLayerModel = state.model;
  const previousLayerForces = state.forces;
  rememberLayer();
  const picked = state.threePointRing;
  const inner = picked.inner.map((p) => p && p.slice());
  const outer = picked.outer.map((p) => p && p.slice());
  // ITS OWN FIELD. This used to read the parametric ring's count, falling back
  // to the tracer's, and both of those live in panes the method tabs hide: the
  // subdivision was fixed at whatever those hidden fields happened to hold --
  // 16 -- with no control on screen to change it.
  const n = Math.max(1, Math.round(Number(ui.threePointN.value) || 16));
  const gamma = Number(ui.gamma.value) || 20;
  const thickness = Math.max(0, Number(ui.thick.value) || 1);
  let built;
  try {
    built = circularRingThroughPoints({ inner, outer, count: n });
  } catch (err) {
    ui.warn.hidden = false;
    ui.warn.textContent = err.message;
    return;
  }
  const { blocks, joints } = built;
  const weights = weighBlocks(blocks, { specificWeight: gamma, thickness });
  const centroids = centroidsOf(blocks);
  const { pointA, pointB } = springings(joints);

  state.trace = { inner: [], outer: [], armed: null, cursor: null };
  state.profiles = { list: [], current: null, centre: null, picking: false };
  state.forces = { points: [], magnitudes: [], x: [], bases: [], placing: false };
  state.ends = { A: null, B: null, picking: null, construction: null };
  state.model = {
    ...(state.model ?? {}),
    blocks, centroids, weights, joints,
    areas: blocks.map((p) => Math.abs(signedAreaOf(p))),
    thickness: blocks.map(() => thickness),
    groups: [],
    blockGroups: [],
    pointA, pointB,
    forcePolygon: null, thrustLine: null,
    name: '3-point circular arch',
    units: null,
    frame: state.model?.frame ?? { coordinates: 'pixels', units_per_pixel: 1, inferred: false },
  };
  clearPlotState();
  mergeGeneratedLayer(previousLayerModel, 'three');
  if (previousLayerModel?.blocks?.length) { state.forces = previousLayerForces; restoreLayer(); }
  newGroup('three', blocks.length);
  if (!state.axisPicked) {
    ui.domeAxis.value = defaultAxis(pointA, pointB, blocks).toPrecision(6);
  }
  reweigh();
  const total = state.model.weights.reduce((a, b) => a + b, 0);
  state.consistent = { ok: true, reason: null, extraRows: 0 };
  state.band = null; state.bandKey = null;
  state.mech = null; state.crossings = null;
  state.basePole = [total / 4, -total / 2];
  setThrustSlider(50);

  ui.threePointRingStatus.textContent = `${n} blocks · generated from 3+3 points`;
  ui.warn.hidden = true;
  ui.meta.textContent = `${n} blocks · 3-point circular arch`;

  reportBlocks(blocks.length);
  reportScale();
  recompute();
  fitViews();
  appendLog(`Generated 3-point circular arch: ${n} blocks`);
  draw();
}

/** Turn the two traced curves into an arch and hand it to the statics. */
function generateBlocks() {
  const t = state.trace;
  const n = Math.max(1, Number(ui.nBlocks.value) || 1);
  const gamma = Number(ui.gamma.value) || 20;

  const thickness = Math.max(0, Number(ui.thick.value) || 1);
  const cutMode = ui.traceCutMode?.value ?? 'stations';
  const blockWidth = Math.max(0, Number(ui.subnormalWidth?.value) || 0);
  const thicknessBlocks = cutMode === 'subnormal' ? 1 : Number(ui.traceThicknessBlocks.value);
  const staggerPercent = traceStaggerPercent();
  let built;
  try {
    built = blocksBetween(t.inner, t.outer, n, { cutMode, blockWidth, thicknessBlocks, staggerPercent });
  } catch (e) {
    // A click that throws used to do nothing at all.
    ui.warn.hidden = false;
    ui.warn.textContent = `${e.message}.`;
    appendLog(`Block generation failed (${cutMode}): ${e.message}`);
    draw();
    return;
  }
  const previous = state.model ?? null;
  const replaceId = previous?.groups?.find((g) => g.id === t.generatedGroupId
    && creationMatchesGroup(g, previous))?.id;
  const previousBlocks = previous?.blocks ?? [];
  const keep = previousBlocks.map((_, i) => i)
    .filter((i) => !replaceId || previous?.blockGroups?.[i] !== replaceId);
  const baseBlocks = keep.map((i) => previousBlocks[i]);
  const blocks = [...baseBlocks, ...built.blocks];
  const hasOtherBlocks = baseBlocks.length > 0;
  const joints = hasOtherBlocks ? null : built.joints;
  const weights = weighBlocks(blocks, { specificWeight: gamma, thickness });
  const centroids = centroidsOf(blocks);
  const ends = joints?.length >= 2 ? springings(joints)
    : built.endJoints?.length >= 2 ? springings(built.endJoints)
      : { pointA: previous?.pointA ?? null, pointB: previous?.pointB ?? null };
  const { pointA, pointB } = ends;
  const frame = previous?.frame
    ?? { coordinates: 'pixels', units_per_pixel: 1, inferred: false };

  state.model = {
    ...(previous ?? {}),
    blocks, centroids, weights, joints,
    groups: (previous?.groups ?? []).filter((g) => g.id !== replaceId),
    blockGroups: keep.map((i) => previous?.blockGroups?.[i]),
    areas: blocks.map((p) => Math.abs(signedAreaOf(p))),
    thickness: blocks.map(() => thickness),
    pointA, pointB,
    stereotomy: cutMode === 'subnormal' ? {
      mode: cutMode, courseHeight: built.courseHeight, meanWidth: built.meanWidth,
      courses: built.courses, requestedWidth: blockWidth,
    } : { mode: cutMode, thicknessBlocks, staggerPercent,
      staggerEnabled: ui.traceStagger.checked, staggerInput: Number(ui.traceStaggerPercent.value) },
    forcePolygon: null, thrustLine: null,
    units: previous?.units ?? null,
    frame,
  };
  const replacedGroup = previous?.groups?.find((g) => g.id === replaceId);
  let generatedGroup;
  if (replacedGroup) {
    generatedGroup = { ...replacedGroup, gamma, thickness, z: Number(ui.blockZ.value) || 0 };
    state.model.groups.push(generatedGroup);
    state.model.blockGroups.push(...built.blocks.map(() => generatedGroup.id));
    reportGroups();
  } else {
    generatedGroup = newGroup('trace', built.blocks.length);
  }
  t.generatedGroupId = generatedGroup?.id ?? null;
  // ONE RUN CARRIES ITS OWN CUTS; two runs concatenated do not. The joint list
  // was `blocks + runs` long where every panel downstream expects `blocks + 1`,
  // so a second trace added to the first was read against a list one too long.
  if (hasOtherBlocks) recoverJoints();
  clearPlotState();
  state.trace = { ...t, armed: null, cursor: null };
  // A traced arch has no stored solution to be inconsistent with.
  state.consistent = { ok: true, reason: null, extraRows: 0 };
  // The axis of revolution defaults to the mid-point of the springings, which
  // is right for any symmetric arch; the field and the picker override it.
  if (!state.axisPicked) {
    // Read back from the model: recoverJoints may have relocated the
    // springings, and the axis has to follow the arch it belongs to.
    const m2 = state.model;
    ui.domeAxis.value = defaultAxis(m2.pointA, m2.pointB, m2.blocks).toPrecision(6);
  }
  reweigh();
  const total = state.model.weights.reduce((s, v) => s + v, 0);
  state.band = null; state.bandKey = null;
  // Start from a pole giving a thrust of about a quarter of the total weight,
  // which for a normal arch puts the line roughly inside the ring.
  state.basePole = [total / 4, -total / 2];
  setThrustSlider(50);

  reportBlocks(blocks.length, built.flipped);
  describe();
  reportScale();
  ui.warn.hidden = true;

  recompute();
  fitViews();
  const slivers = built.slivers;
  appendLog(`${replacedGroup ? 'Regenerated' : 'Generated'} ${built.blocks.length} traced blocks`
    + (hasOtherBlocks ? ` (${blocks.length} total)` : '') + ` · ${cutMode}`
    + (thicknessBlocks > 1 ? ` · ${thicknessBlocks} blocks through thickness` : '')
    + (slivers?.merged ? ` · ${slivers.merged} sliver(s) merged into their neighbour` : '')
    + (slivers?.dropped ? ` · ${slivers.dropped} isolated sliver(s) dropped` : ''));
  draw();
}

/* ------------------------------------------------------------ interaction -- */

function attachNavigation(ax) {
  let dragging = false;
  let last = null;
  ax.canvas.addEventListener('pointerdown', (e) => {
    // Bring the transform up to date before reading a pointer position: the
    // layout may have moved since the last frame.
    ax.syncSize();
    if (ax === mainAx && reinforcementEditor.picking) {
      reinforcementEditor.pick(mainAx.toData([e.offsetX, e.offsetY]), mainAx); return;
    }
    // While a curve is armed, a click on the main axes adds a point instead
    // of starting a pan.
    if (ax === mainAx && state.forces.placing) {
      const fx = Number(ui.forceMagX.value) || 0;
      const fy = Number(ui.forceMag.value) || 0;
      const mag = forceMag2(fx, fy);
      if (mag > 0) {
        const p = mainAx.toData([e.offsetX, e.offsetY]);
        ensureForceBases();
        state.forces.z.push(angularMode() ? 0 : Number(ui.forceLayer.value) || 0);
        state.forces.layer.push(angularMode() ? ui.forceLayer.value : null);
        state.forces.points.push(p);
        state.forces.x.push(fx);
        state.forces.magnitudes.push(fy);
        ensureForceBases().bases[state.forces.magnitudes.length - 1] = [fx, fy];
        listForces();
        recompute();
        fitForceView();
        appendLog(`Added force X ${format(fx, 'force', state.system)}, `
          + `Y ${format(fy, 'force', state.system)} `
          + `at (${p[0].toPrecision(4)}, ${p[1].toPrecision(4)})`);
      }
      armForce();
      return;
    }
    if (ax === mainAx && state.threePointRing.picking) {
      const which = state.threePointRing.picking;
      const slot = state.threePointRing[which].findIndex((p) => !p);
      if (slot >= 0) {
        state.threePointRing[which][slot] = mainAx.toData([e.offsetX, e.offsetY]);
      }
      if (state.threePointRing[which].filter(Boolean).length >= 3) {
        state.threePointRing.picking = null;
      }
      reportThreePointRing();
      draw();
      return;
    }
    if (ax === mainAx && state.profiles.current) {
      const at = [e.offsetX, e.offsetY];
      const snap = profileSnapAt(at);
      state.profiles.current.push(snap ? [...snap.point] : mainAx.toData(at));
      state.snap = snap;
      reportProfiles();
      draw();
      return;
    }
    if (ax === mainAx && state.profiles.picking) {
      state.profiles.centre = mainAx.toData([e.offsetX, e.offsetY]);
      state.profiles.picking = false;
      ui.pickCutCentre.classList.remove('armed');
      ui.pickCutCentre.textContent = 'Pick the centre of the cuts';
      reportProfiles();
      draw();
      return;
    }
    if (ax === mainAx && state.newBlock) {
      const at = [e.offsetX, e.offsetY];
      const snap = snapAt(at);
      if (snap?.kind === 'edge') splitEdgeAt(snap.split);
      state.newBlock.push(snap ? snap.point : mainAx.toData(at));
      state.snap = null;
      if (state.newBlock.length >= Math.max(3, Number(ui.nSides.value) || 4)) {
        commitBlock();
      } else {
        draw();
      }
      return;
    }
    if (ax === mainAx && state.ends.picking) {
      state.ends[state.ends.picking] = mainAx.toData([e.offsetX, e.offsetY]);
      armEnd(state.ends.picking);          // disarms
      recompute();
      fitForceView();
      draw();
      return;
    }
    if (ax === mainAx && state.pickingAxis) {
      // Only the abscissa matters: the axis of a dome is vertical.
      ui.domeAxis.value = mainAx.toData([e.offsetX, e.offsetY])[0].toPrecision(6);
      state.axisPicked = true;
      state.pickingAxis = false;
      ui.pickAxis.classList.remove('armed');
      ui.pickAxis.textContent = 'Pick the axis on the drawing';
      reweigh();
      state.band = null; state.bandKey = null;
      state.solidFit = null;
      recompute();
      fitForceView();
      draw();
      return;
    }
    if (ax === mainAx && state.measurements?.picking) {
      const point = mainAx.toData([e.offsetX, e.offsetY]);
      state.measurements.draft.push(point);
      if (state.measurements.draft.length >= 2) {
        const [a, b] = state.measurements.draft;
        const value = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (value > 0) {
          state.measurements.items.push({ a: [...a], b: [...b] });
          appendLog(`Measured distance ${format(value, 'length', state.system)}`);
          stopMeasuring();
        } else {
          state.measurements.draft = [a];
        }
      }
      reportMeasurements();
      draw();
      return;
    }
    if (ax === mainAx && state.ref.picking) {
      state.ref.points.push(mainAx.toData([e.offsetX, e.offsetY]));
      if (state.ref.points.length >= 2) {
        state.ref.points = state.ref.points.slice(0, 2);
        disarmReference();
      }
      reportScale();
      draw();
      return;
    }
    if (ax === mainAx && traceArmed()) {
      state.trace[state.trace.armed].push(mainAx.toData([e.offsetX, e.offsetY]));
      reportTrace();
      draw();
      return;
    }
    if (ax === mainAx && pickAlphaHinge([e.offsetX, e.offsetY])) return;
    if (selectEquilibriumBlockAt(ax, e)) return;
    if (ax === mainAx) {
      const picked = pickJointAt([e.offsetX, e.offsetY]);
      if (picked !== null) {
        state.selectedJoint = picked;
        state.plotFitKey = null;
        showSide('heyman');
        draw();
        return;
      }
    }
    dragging = true;
    last = [e.offsetX, e.offsetY];
    ax.canvas.setPointerCapture(e.pointerId);
  });
  ax.canvas.addEventListener('click', (e) => {
    ax.syncSize();
    selectEquilibriumBlockAt(ax, e);
  });
  ax.canvas.addEventListener('pointermove', (e) => {
    if (ax === mainAx && (state.newBlock || state.profiles.current)) {
      // Shown before it is used: a snap the student cannot see is a click that
      // lands somewhere they did not aim at.
      const found = state.profiles.current ? profileSnapAt([e.offsetX, e.offsetY]) : snapAt([e.offsetX, e.offsetY]);
      const key = (v) => (v ? `${v.kind}:${v.point}` : '');
      const moved = key(found) !== key(state.snap);
      state.snap = found;
      if (moved) draw();
      return;
    }
    if (ax === mainAx && traceArmed()) {
      state.trace.cursor = mainAx.toData([e.offsetX, e.offsetY]);
      draw();
      return;
    }
    if (!dragging) return;
    const dx = e.offsetX - last[0];
    const dy = e.offsetY - last[1];
    if (ax === solidAx && !e.shiftKey) {
      // A three-dimensional view turns under the drag; panning it takes shift.
      // Elevation is clamped short of the poles, where the azimuth stops
      // meaning anything and the picture flips.
      state.camera.az -= dx * 0.5;
      state.camera.el = Math.max(-89, Math.min(89, state.camera.el + dy * 0.5));
    } else {
      ax.pan(dx, dy);
    }
    last = [e.offsetX, e.offsetY];
    draw();
  });
  const stop = () => { dragging = false; };
  ax.canvas.addEventListener('pointerup', stop);
  ax.canvas.addEventListener('pointercancel', stop);
  ax.canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    ax.zoomAt([e.offsetX, e.offsetY], e.deltaY > 0 ? 1.1 : 1 / 1.1);
    draw();
  }, { passive: false });
}

attachNavigation(mainAx);
attachNavigation(forceAx);
attachNavigation(solidAx);
attachNavigation(plotAx);

el('main').addEventListener('dblclick', (e) => { e.preventDefault(); if (reinforcementEditor.picking) reinforcementEditor.finish(); else finishTrace(); });
window.addEventListener('keydown', (e) => {
  if (reinforcementEditor.picking && ['Enter', 'Escape'].includes(e.key)) {
    if (e.key === 'Enter') reinforcementEditor.finish(); else { reinforcementEditor.cancel(); draw(); }
    return;
  }
  if (e.key === 'Enter') finishTrace();
  if (e.key === 'Escape' && state.measurements?.picking) {
    stopMeasuring();
    draw();
  }
  if (e.key === 'Escape' && traceArmed()) {
    state.trace[state.trace.armed] = [];
    finishTrace();
  }
});

ui.addForce.addEventListener('click', armForce);
ui.clearForces.addEventListener('click', () => {
  const n = state.forces.points.length;
  state.forces.points = [];
  state.forces.magnitudes = [];
  state.forces.x = [];
  state.forces.bases = [];
  state.forces.z = [];
  state.forces.layer = [];
  listForces();
  recompute();
  fitForceView();
  if (n) appendLog(`Cleared ${n} applied force${n === 1 ? '' : 's'}`);
  draw();
});

ui.pickRef.addEventListener('click', armReference);
ui.pickImageRef.addEventListener('click', armReference);
ui.measureDistance.addEventListener('click', armMeasurement);
ui.clearMeasurements.addEventListener('click', () => {
  const n = state.measurements?.items.length ?? 0;
  state.measurements = { items: [], draft: [], picking: false };
  if (n) appendLog(`Cleared ${n} measurement${n === 1 ? '' : 's'}`);
  reportMeasurements();
  draw();
});
ui.applyScale.addEventListener('click', applyScale);
ui.applyImageRefScale.addEventListener('click', applyScale);
ui.refLength.addEventListener('input', () => {
  ui.imageRefLength.value = ui.refLength.value;
  reportScale();
  draw();
});
ui.imageRefLength.addEventListener('input', () => {
  ui.refLength.value = ui.imageRefLength.value;
  reportScale();
  draw();
});
ui.imageAspectLocked.addEventListener('change', () => {
  reportImageLock();
  syncImageSizeField('width');
  reportScale();
});
ui.imageRealWidth.addEventListener('input', () => syncImageSizeField('width'));
ui.imageRealHeight.addEventListener('input', () => syncImageSizeField('height'));
function updateImagePerspective() {
  setImagePerspective(ui.imagePerspectiveV.value, ui.imagePerspectiveH.value);
  draw();
}
ui.imagePerspectiveV.addEventListener('input', updateImagePerspective);
ui.imagePerspectiveH.addEventListener('input', updateImagePerspective);
ui.resetImagePerspective.addEventListener('click', () => {
  setImagePerspective(0, 0);
  draw();
});
/**
 * Change the system of units, and CARRY EVERY QUANTITY WITH IT.
 *
 * The menu used to change only the labels, so an arch of 2 m became "2 mm" --
 * a different arch, with nothing on screen to say so, because every readout
 * agreed with every other about a number whose meaning had silently changed.
 *
 * Three kinds of quantity live in the state and they do not scale alike. A
 * length goes as kL and an area as kL squared; a FORCE goes as kF, which is a
 * different factor, because the three systems choose their force unit
 * independently of their length unit. The unit weight is a force over a
 * volume and goes as kF/kL^3 -- a factor of a millionth between SI and N-mm,
 * and the one that would be silently wrong if it followed the lengths.
 *
 * Nothing is converted while the arch is still in pixels: those numbers belong
 * to no system, and the menu then does what it always did, naming the system
 * the arch will be scaled into.
 */
ui.system.addEventListener('change', () => {
  const from = state.system;
  const to = ui.system.value;
  state.system = to;

  const scaled = state.model?.frame?.coordinates === 'physical';
  let convertedForceTarget = null;
  if (scaled && from !== to) {
    const { kL, kF, density } = conversionFactors(from, to);
    convertedForceTarget = angularMode() ? ui.forceLayer.value : zKey(Number(ui.forceLayer.value) * kL);
    const pt = (p) => (p ? [p[0] * kL, p[1] * kL] : p);
    const poly = (q) => (q ?? []).map(pt);

    rememberLayer();
    state.model = convertModel(state.model, from, to);
    const settings = {};
    Object.entries(state.layers.settings).forEach(([key, value]) => {
      settings[key === 'all' || key === EQUIVALENT_LAYER || key.startsWith('p:') ? key : zKey(Number(key) * kL)] = { ...value, A: pt(value.A), B: pt(value.B) };
    });
    state.layers.settings = settings;
    if (!['all', 'overlay', EQUIVALENT_LAYER].includes(state.layers.selection) && !state.layers.selection.startsWith('p:')) state.layers.selection = zKey(Number(state.layers.selection) * kL);
    if (state.layers.overlayLayer != null && !state.layers.overlayLayer.startsWith('p:')) state.layers.overlayLayer = zKey(Number(state.layers.overlayLayer) * kL);
    if (state.layers.normalizedBase) state.layers.normalizedBase *= kF / kL;
    state.layerContext = null;
    if (state.model.stereotomy) {
      state.model.stereotomy = {
        ...state.model.stereotomy,
        courseHeight: Number(state.model.stereotomy.courseHeight ?? 0) * kL,
        meanWidth: Number(state.model.stereotomy.meanWidth ?? 0) * kL,
        requestedWidth: Number(state.model.stereotomy.requestedWidth ?? 0) * kL,
      };
    }
    const forces = state.forces ?? { points: [], magnitudes: [] };
    state.forces = {
      ...forces,
      points: poly(forces.points),
      z: (forces.points ?? []).map((_, i) => (forces.z?.[i] ?? 0) * kL),
      x: (forces.x ?? []).map((v) => v * kF),
      magnitudes: (forces.magnitudes ?? []).map((v) => v * kF),
      bases: (forces.bases ?? forces.magnitudes ?? []).map((v, i) => (Array.isArray(v)
        ? [v[0] * kF, v[1] * kF]
        : [(forces.x?.[i] ?? 0) * kF, v * kF])),
    };
    // BOTH coordinates of the pole are forces: the abscissa is the horizontal
    // thrust and the ordinate divides the total weight between the reactions.
    state.basePole = state.basePole
      ? [state.basePole[0] * kF, state.basePole[1] * kF] : null;
    state.ends = {
      ...state.ends, A: pt(state.ends.A), B: pt(state.ends.B),
      construction: null,
    };
    const trace = state.trace ?? { inner: [], outer: [], armed: null, cursor: null };
    state.trace = {
      ...trace, inner: poly(trace.inner),
      outer: poly(trace.outer), cursor: null,
    };
    const profiles = state.profiles ?? { list: [], current: null, centre: null, picking: false };
    state.profiles = {
      ...profiles,
      list: (profiles.list ?? []).map(poly),
      current: profiles.current ? poly(profiles.current) : null,
      centre: pt(profiles.centre),
    };
    state.ref = { ...state.ref, points: poly(state.ref.points) };
    state.measurements = state.measurements
      ?? { items: [], draft: [], picking: false };
    state.measurements = {
      ...state.measurements,
      items: state.measurements.items.map((item) => ({ a: pt(item.a), b: pt(item.b) })),
      draft: poly(state.measurements.draft),
    };
    state.newBlock = state.newBlock ? poly(state.newBlock) : null;
    // The band is a FRACTION of the total load and so is dimensionless, but
    // its key is keyed on the load, which has just changed.
    state.band = null;
    state.bandKey = null;
    state.mech = null;
    state.crossings = null;

    // The typed fields carry units too. Converting the unit weight beats
    // resetting it to the typical value, which threw away whatever the student
    // had entered.
    const field = (elm, k) => {
      const v = Number(elm.value);
      if (isFinite(v)) elm.value = String(Number((v * k).toPrecision(6)));
    };
    field(ui.gamma, density);
    field(ui.thick, kL);
    field(ui.blockZ, kL);
    field(ui.poleniRadius, kL);
    field(ui.poleniChord, kL);
    field(ui.subnormalWidth, kL);
    field(ui.ringRi, kL);
    field(ui.refLength, kL);
    field(ui.domeAxis, kL);
    field(ui.forceMag, kF);
    field(ui.forceMagX, kF);
    if (state.model?.groups) {
      state.model.groups = state.model.groups.map((g) => ({
        ...g,
        gamma: Number.isFinite(Number(g.gamma)) ? Number(g.gamma) * density : g.gamma,
        thickness: Number.isFinite(Number(g.thickness)) ? Number(g.thickness) * kL : g.thickness,
      }));
    }
  } else if (!scaled) {
    // Nothing to carry: offer the density that suits the system instead.
    ui.gamma.value = String(SYSTEMS[to].typicalDensity);
  }

  reportScale();
  reportMeasurements();
  reportDome();
  reportLayers();
  if (convertedForceTarget != null) ui.forceLayer.value = convertedForceTarget;
  listForces();
  recompute();
  fitViews();
  appendLog(from === to ? `Selected unit system ${to}` : `Changed units from ${from} to ${to}`);
  draw();
});

ui.traceInner.addEventListener('click', () => arm('inner'));
ui.traceOuter.addEventListener('click', () => arm('outer'));
ui.makeBlocks.addEventListener('click', generateBlocks);
// The normal preview follows the block count and the cut mode as they change.
const retrace = () => { reportTrace(); draw(); };
ui.traceStagger.addEventListener('change', retrace);
ui.traceStaggerPercent.addEventListener('input', retrace);
ui.traceThicknessBlocks.addEventListener('input', retrace);
ui.traceThicknessBlocks.addEventListener('change', retrace);
ui.nBlocks.addEventListener('input', retrace);
ui.nBlocks.addEventListener('change', retrace);
ui.traceCutMode.addEventListener('change', retrace);
let subnormalRegeneration = null;
ui.subnormalWidth.addEventListener('input', () => {
  reportTrace();
  if (ui.traceCutMode.value !== 'subnormal' || !state.trace?.generatedGroupId
    || ui.makeBlocks.disabled) return;
  clearTimeout(subnormalRegeneration);
  subnormalRegeneration = setTimeout(() => generateBlocks(), 120);
});
document.querySelectorAll('.methodtabs button').forEach((button) => {
  button.addEventListener('click', () => {
    const method = button.dataset.method;
    document.querySelectorAll('.methodtabs button').forEach((b) => {
      b.classList.toggle('active', b === button);
    });
    document.querySelectorAll('[data-method-pane]').forEach((pane) => {
      pane.hidden = pane.dataset.methodPane !== method;
    });
  });
});
for (const sel of [ui.gammaTarget, ui.thickTarget]) {
  sel.addEventListener('change', () => {
    const m = state.model;
    if (!m?.groups?.length) return;
    const id = selectedGroupId(sel);
    const g = ['all', 'new'].includes(id) ? null : m.groups.find((x) => x.id === id);
    if (sel === ui.gammaTarget && g) ui.gamma.value = Number(g.gamma).toPrecision(6);
    if (sel === ui.thickTarget && g) ui.thick.value = Number(g.thickness).toPrecision(6);
  });
}
for (const f of [ui.gamma, ui.thick]) {
  f.addEventListener('input', () => {
    if (!state.model || !state.model.blocks || !state.model.blocks.length) return;
    const value = f === ui.gamma
      ? Math.max(0, Number(ui.gamma.value) || 0)
      : Math.max(0, Number(ui.thick.value) || 0);
    applyGroupProperty(f === ui.gamma ? 'gamma' : 'thickness', value);
  });
  f.addEventListener('change', () => {
    const select = f === ui.gamma ? ui.gammaTarget : ui.thickTarget;
    const label = select.value === 'all' ? 'all groups' : select.value === 'new' ? 'new blocks' : `group ${select.selectedIndex}`;
    appendLog(`${f === ui.gamma ? 'Changed material' : 'Changed Z depth'} for ${label}`);
  });
}
ui.lotLayer.addEventListener('change', () => changeLayer(ui.lotLayer.value));
ui.overlayLayer.addEventListener('change', () => changeLayer('overlay', ui.overlayLayer.value));
ui.normalizedThrust.addEventListener('change', () => {
  const h = Number(ui.normalizedThrust.value);
  if (!(h > 0) || !Number.isFinite(h)) return;
  state.layers.normalizedBase = h; setThrustSlider(50); recompute(); fitForceView(); draw();
});
ui.blockZ.addEventListener('change', () => {
  if (!Number.isFinite(Number(ui.blockZ.value))) ui.blockZ.value = '0';
});
ui.showGroups.addEventListener('change', draw);
ui.clearBlocks.addEventListener('click', () => {
  clearBlocks(selectedGroupId(ui.clearTarget));
});
// CURVES ONLY. This used to empty the model as well, which made it the one
// place blocks could be deleted -- inside the pane of one method, unreachable
// from the other four. Blocks are now cleared by group from the panel above,
// and this button does what its section is about: it discards the two traced
// polylines so the faces can be traced again.
ui.clearTrace.addEventListener('click', () => {
  if (traceArmed()) finishTrace();
  state.trace = { inner: [], outer: [], armed: null, cursor: null };
  reportTrace();
  appendLog('Cleared the traced curves');
  draw();
});

ui.imageFile.addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const dataUrl = String(reader.result);
    const img = new Image();
    img.onload = () => {
      const hasWork = !!(
        state.model?.blocks?.length
        || state.trace?.inner?.length
        || state.trace?.outer?.length
        || state.forces?.points?.length
      );
      // Mirrored once here, so the picture on screen is the picture in the
      // file; see mirroredImage. Everything below works with the copy.
      const shown = mirroredImage(img, file.type || '');
      state.image = shown.canvas;
      setImagePerspective(0, 0);
      state.imageData = {
        name: file.name,
        type: shown.type,
        width: shown.w,
        height: shown.h,
        dataUrl: shown.dataUrl,
      };
      if (hasWork && state.model) {
        state.model = {
          ...state.model,
          image: file.name,
          imageSize: [shown.w, shown.h],
        };
      } else {
        // A first image creates an empty arch in ITS pixel frame, so a trace on
        // top of it lands in the right coordinates.
        state.model = {
          name: file.name, blocks: [], centroids: [], weights: [],
          pointA: null, pointB: null, forcePolygon: null, thrustLine: null,
          units: null, lengthScaling: 1, massToWeight: 1,
          image: file.name, imageSize: [shown.w, shown.h],
          frame: { coordinates: 'pixels', units_per_pixel: 1, inferred: false },
        };
        clearPlotState();
        state.consistent = { ok: true, reason: null, extraRows: 0 };
        state.fp = null; state.lot = null; state.basePole = null;
        state.trace = { inner: [], outer: [], armed: null, cursor: null };
        state.measurements = { items: [], draft: [], picking: false };
        ui.thrustValue.textContent = 'trace the arch first';
        ui.thrustValueM.textContent = ui.thrustValue.textContent;
        ui.thrustValueP.textContent = ui.thrustValue.textContent;
      }
      const upp = state.model.frame?.coordinates === 'physical'
        ? state.model.frame.units_per_pixel : 1;
      ui.imageRealWidth.value = (shown.w * upp).toPrecision(6);
      ui.imageRealHeight.value = (shown.h * upp).toPrecision(6);
      ui.meta.textContent = `${file.name} · ${shown.w}×${shown.h} px`;
      ui.warn.hidden = true;
      if (hasWork) {
        if (state.fitAfterImageLoad) {
          recompute();
          fitViews();
        } else if (state.basePole) {
          recompute();
          fitForceView();
        }
      } else {
        mainAx.syncSize();
        mainAx.fit({ xmin: 0, xmax: shown.w, ymin: 0, ymax: shown.h });
      }
      // Cleared whatever branch ran: an opened session with no blocks yet took
      // the `else` above and left the flag armed for the next image.
      state.fitAfterImageLoad = false;
      reportScale();
      reportTrace();
      reportBlocks();
      reportGroups();
      appendLog(`${hasWork ? 'Replaced' : 'Loaded'} background image ${file.name}`);
      draw();
    };
    img.onerror = () => {
      ui.warn.hidden = false;
      ui.warn.textContent = 'could not decode that image';
    };
    img.src = dataUrl;
  };
  reader.onerror = () => {
    ui.warn.hidden = false;
    ui.warn.textContent = 'could not read that image';
  };
  reader.readAsDataURL(file);
});

ui.example.addEventListener('change', () => {
  // The blank entry is a real choice: it clears the desk.
  if (ui.example.value) loadExample(ui.example.value);
  else newWork();
});
ui.newWork.addEventListener('click', newWork);
function updateThrust() {
  recompute();
  // Refit the force plane only: the pole travels a long way and would leave
  // the view. The arch view is left alone, so the flattening of the thrust
  // line stays visible against a fixed frame.
  fitForceView();
  draw();
}
ui.thrust.addEventListener('input', updateThrust);
ui.doubleThrustRange.addEventListener('click', () => {
  state.thrustRangeMax = state.thrustRangeMax === 10 ? 5 : 10;
  ui.doubleThrustRange.textContent = `max ${state.thrustRangeMax}×`;
  ui.doubleThrustRange.classList.toggle('active', state.thrustRangeMax === 10);
  ui.doubleThrustRange.setAttribute('aria-pressed', String(state.thrustRangeMax === 10));
  updateThrust();
});
for (const k of ['startPos', 'split']) {
  ui[k].addEventListener('input', () => {
    recompute();
    // The pole moves along the load line, so the force plane must follow; the
    // arch view is left alone so the line's swing stays visible.
    fitForceView();
    draw();
  });
}
// ------------------------------------------------------------ view tools --

/** What the given axes is currently a picture of, in data coordinates. */
function contentBounds(ax) {
  const m = state.model;
  if (ax === mainAx) {
    const blockBounds = m && m.blocks && m.blocks.length ? bounds(m.blocks) : null;
    return mergeBounds(blockBounds, imageBounds(m));
  }
  if (ax === forceAx) {
    if (!state.fp) return null;
    const pts = forceStationPoints(state.fp);
    const xs = [state.fp.pole[0], ...pts.map((p) => p[0])];
    const ys = [state.fp.pole[1], ...pts.map((p) => p[1])];
    if (state.ends.construction?.trial) {
      xs.push(state.ends.construction.trial[0]);
      ys.push(state.ends.construction.trial[1]);
    }
    return {
      xmin: Math.min(...xs), xmax: Math.max(...xs),
      ymin: Math.min(...ys), ymax: Math.max(...ys),
    };
  }
  if (ax === plotAx) return plotContentBounds();
  // The solid view: the bounds of the projection, which move with the camera.
  return state.solidBounds ?? null;
}

/** Fit, fit-width, fit-height, zoom, on whichever plot the buttons belong to. */
function viewAction(ax, act) {
  ax.syncSize();
  if (act === 'in' || act === 'out') {
    // zoomAt takes CSS PIXELS, not data coordinates: zoom about the middle of
    // the drawing area, which is the centre of the box and not of the canvas.
    const b = ax.box;
    ax.zoomAt([b.x + b.w / 2, b.y + b.h / 2], act === 'in' ? 1 / 1.25 : 1.25);
  } else {
    const b = contentBounds(ax);
    if (!b) return;
    ax.fit(b, 0.06, act === 'fitx' ? 'x' : act === 'fity' ? 'y' : null);
    if (ax === forceAx) panForcePolygonLeft();
  }
  draw();
}

for (const row of document.querySelectorAll('.viewtools[data-ax]')) {
  row.addEventListener('click', (e) => {
    const act = e.target.dataset.act;
    if (!act) return;
    const which = row.dataset.ax;
    viewAction(which === 'main' ? mainAx
      : sideView() === 'solid' ? solidAx
        : (sideView() === 'heyman' || sideView() === 'radius') ? plotAx : forceAx, act);
  });
}

el('solidTools').addEventListener('click', (e) => {
  const which = e.target.dataset.view3d;
  if (!which) return;
  if (which.startsWith('align')) {
    state.solidAlign = which === 'alignLeft' ? 'left'
      : which === 'alignRight' ? 'right'
        : 'center';
    updateSolidAlignButtons();
    state.solidFit = null;
    appendLog(`Changed 3D Poleni alignment to ${state.solidAlign}`);
    draw();
    return;
  }
  if (which === 'axes') {
    state.showSolidAxes = !state.showSolidAxes;
    el('showSolidAxes').classList.toggle('active', state.showSolidAxes);
    draw();
    return;
  }
  state.camera = which === 'front'
    ? { az: -90, el: 0 }              // straight at the meridian plane
    : { az: -45, el: 30 };            // the three-quarter view MATLAB used
  state.solidFit = null;
  draw();
});
ui.exportAbaqus.addEventListener('click', exportAbaqus);
ui.abaqusLateral.addEventListener('change', () => {
  ui.abaqusAlphaMax.closest('label').hidden = !ui.abaqusLateral.checked;
  ui.abaqusAlphaDirection.closest('label').hidden = !ui.abaqusLateral.checked;
});
ui.full3D?.addEventListener('change', () => {
  drawSolidView();
  reportDome();
  if (sideView() === 'solid' && ui.poleni.checked) {
    ui.sideCaption.textContent = ui.full3D.checked
      ? 'Blocks — whole dome' : 'Blocks — dome lune';
  }
});

function updateSolidAlignButtons() {
  for (const [id, align] of [
    ['solidAlignCenter', 'center'],
    ['solidAlignLeft', 'left'],
    ['solidAlignRight', 'right'],
  ]) {
    const b = el(id);
    if (b) b.classList.toggle('active', state.solidAlign === align);
  }
}

// -------------------------------------------------- the panel's three tabs --

function showPanel(which) {
  if (which !== 'reinforcement') reinforcementEditor.cancel();
  if (which === 'mech' && state.reinforcementEnabled) { reinforcementMode(false); recompute(); }
  for (const [name, tab, pane] of [
    ['geom', ui.tabGeom, ui.paneGeom],
    ['lot', ui.tabLot, ui.paneLot],
    ['mech', ui.tabMech, ui.paneMech],
    ['reinforcement', ui.tabReinforcement, ui.paneReinforcement],
  ]) {
    const on = name === which;
    tab.classList.toggle('active', on);
    pane.hidden = !on;
  }
  el('panel').scrollTop = 0;
  if (which === 'lot') {
    listForces();
    recompute();
    fitForceView();
    // Only from a TEXT tab. Switching to the LoT panel used to force the force
    // polygon back on screen whatever was there, so a student who had the t/ri
    // study or the Heyman diagram up lost it by reaching for the thrust
    // slider. Notes and Log carry no drawing at all, so there it is a help.
    if (sideView() === 'notes' || sideView() === 'log') showSide('force');
  } else if (which === 'mech') {
    reportMechanism();
  } else if (which === 'reinforcement') {
    reinforcementEditor.report(); showSide('heyman');
  }
  draw();
}
ui.tabGeom.addEventListener('click', () => showPanel('geom'));
ui.tabLot.addEventListener('click', () => showPanel('lot'));
ui.tabMech.addEventListener('click', () => showPanel('mech'));
ui.tabReinforcement.addEventListener('click', () => showPanel('reinforcement'));

/**
 * Keep a duplicated control in step with the one the application listens to.
 *
 * Some controls appear in two tabs -- the thrust slider drives the mechanism
 * as much as the thrust line -- and a value must not live in two places. The
 * PRIMARY element stays the one `ui` refers to and every handler is attached
 * to; the clone writes into it and re-dispatches, so nothing else in the
 * application has to know the clone exists. The guard stops the echo: without
 * it each element would answer the other for ever.
 */
/**
 * Whether the thrust can be moved at all, said once for every copy of the
 * slider. Three controls carrying one parameter must not disagree about
 * being available: a live slider beside a dead one reads as a bug.
 */
function setThrustEnabled(on) {
  for (const el of [ui.thrust, ui.thrustM, ui.thrustP]) {
    if (el) el.disabled = !on;
  }
}

function mirror(primary, clone, event = 'input') {
  if (!primary || !clone) return;
  let echoing = false;
  const copy = (from, to) => {
    if (echoing) return;
    echoing = true;
    if (to.type === 'checkbox') to.checked = from.checked;
    else to.value = from.value;
    to.dispatchEvent(new Event(event, { bubbles: false }));
    echoing = false;
  };
  clone.addEventListener(event, () => copy(clone, primary));
  primary.addEventListener(event, () => copy(primary, clone));
}
// A star, not a chain: each copy mirrors the panel's slider, and the panel's
// own 'input' listener does the recomputation once, whichever was moved.
mirror(ui.thrust, ui.thrustM, 'input');
mirror(ui.thrust, ui.thrustP, 'input');
// NO LISTENER OF THEIR OWN. `mirror` copies the value onto ui.thrust and
// dispatches 'input' there, and ui.thrust's own listener does the work. Giving
// the two clones a second listener made every tick of any of the three sliders
// recompute and redraw three times over -- measured as six canvas clears where
// there should be two -- for one move of one control.
mirror(ui.imposeEnds, ui.imposeEnds2, 'change');
for (const b of [ui.pickA, ui.pickA2]) b.addEventListener('click', () => armEnd('A'));
for (const b of [ui.pickB, ui.pickB2]) b.addEventListener('click', () => armEnd('B'));
ui.imposeEnds.addEventListener('change', () => {
  // Ticking the box with nothing picked has nothing to impose: A and B are the
  // user's to place, anywhere they like, and the springings are only the most
  // common choice. The panel says which are still to be picked.
  if (ui.imposeEnds.checked && !(state.ends.A && state.ends.B)) {
    const m = analysisModel();
    if (m && m.joints && m.joints.length >= 2) {
      const { pointA, pointB } = springings(m.joints);
      state.ends.A = state.ends.A ?? pointA;
      state.ends.B = state.ends.B ?? pointB;
    }
  }
  recompute();
  fitForceView();
  draw();
});
mirror(ui.showCable, ui.showCable2, 'change');

// ------------------------------------------------ the side views --

function showSide(which) {
  const solid = which === 'solid';
  const heyman = which === 'heyman';
  const radius = which === 'radius';
  const notes = which === 'notes';
  const log = which === 'log';
  const table = which === 'blocktable';
  ui.tabBlockTable.classList.toggle('active', table);
  ui.tabSolid.classList.toggle('active', solid);
  ui.tabHeyman.classList.toggle('active', heyman);
  ui.tabRadius.classList.toggle('active', radius);
  ui.tabNotes.classList.toggle('active', notes);
  ui.tabLog.classList.toggle('active', log);
  ui.tabForce.classList.toggle('active',
    !solid && !heyman && !radius && !notes && !log && !table);
  el('solid').hidden = !solid;
  el('plot').hidden = !heyman && !radius;
  el('force').hidden = solid || heyman || radius || notes || log || table;
  ui.blockTablePane.hidden = !table;
  ui.notesPane.hidden = !notes;
  ui.logPane.hidden = !log;
  document.querySelector('.viewtools[data-ax="side"]').hidden = notes || log || table;
  el('solidTools').hidden = !solid;
  if (!solid) { ui.solidCompositeLegend.hidden = true; ui.solidCompositeStatus.hidden = true; }
  ui.radiusMetric.hidden = !radius;
  ui.plotStatus.hidden = !heyman && !radius;
  ui.heymanControls.hidden = !heyman;
  if (table) renderBlockTable();
  // Coming to the notes shows them as they read, unless they were left open
  // for writing.
  if (notes && !state.notesEditing) renderNotes();
  ui.sideCaption.textContent = table
    ? 'The blocks, their groups and their weights'
    : solid
    ? (ui.poleni.checked
      ? (ui.full3D?.checked ? 'Blocks — whole dome' : 'Blocks — dome lune')
      : 'Blocks — constant Z depth')
    : heyman ? 'Heyman N-M diagram'
      : radius ? 'Thickness study'
        : notes ? 'Project notes'
          : log ? 'Project log'
    : 'Force polygon';
  // The canvas that was hidden has no size to speak of, so it must be
  // re-measured the moment it is shown or the first draw lands on a stale box.
  solidAx.syncSize();
  forceAx.syncSize();
  plotAx.syncSize();
  // `draw` leaves at once when there is no arch, so on an empty desk these two
  // would keep whatever was last on them -- or nothing at all, on the first
  // load. They are the two views that have something to say about being empty.
  if (!state.model?.blocks?.length) {
    if (heyman) drawHeymanView();
    if (radius) drawRadiusView();
  }
  if (solid) state.solidFit = null;
  if (heyman || radius) state.plotFitKey = null;
  draw();
}
ui.tabForce.addEventListener('click', () => showSide('force'));
ui.tabBlockTable.addEventListener('click', () => showSide('blocktable'));
ui.addGroup.addEventListener('click', addEmptyGroup);
ui.tableFilter.addEventListener('change', () => {
  state.tableFilter = ui.tableFilter.value;
  renderBlockTable();
});
ui.tabSolid.addEventListener('click', () => showSide('solid'));
ui.showCompositeStrips.addEventListener('change', () => {
  state.showCompositeStrips = ui.showCompositeStrips.checked; state.solidFit = null; draw();
});
ui.tabHeyman.addEventListener('click', () => showSide('heyman'));
ui.tabRadius.addEventListener('click', () => showSide('radius'));
ui.tabNotes.addEventListener('click', () => showSide('notes'));
ui.tabLog.addEventListener('click', () => showSide('log'));
ui.projectNotes.addEventListener('input', () => {
  state.notes = ui.projectNotes.value;
});
ui.noteBold.addEventListener('click', () => editNotes((t, a, b) => toggleWrap(t, a, b, '**')));
ui.noteEmph.addEventListener('click', () => editNotes((t, a, b) => toggleWrap(t, a, b, '*')));
ui.noteUnder.addEventListener('click', () => editNotes((t, a, b) => toggleWrap(t, a, b, '_')));
ui.noteLink.addEventListener('click', () => editNotes(insertLink));
ui.noteStyle.addEventListener('change', () => {
  const prefix = ui.noteStyle.value;
  editNotes((t, a, b) => setBlockStyle(t, a, b, prefix));
  // Back to Body, because the menu says what to APPLY, not what the line is:
  // reading it as a state would need it to follow the cursor around.
  ui.noteStyle.value = '';
});
ui.noteEdit.addEventListener('click', () => showNotesEditing(!state.notesEditing));
// Clicking into the text is how one starts writing in everything else, and a
// reading view with nothing in it needs somewhere to click.
ui.notesRead.addEventListener('dblclick', () => showNotesEditing(true));

function setRadiusMetric(metric) {
  state.radiusMetric = metric;
  ui.radiusByWeight.classList.toggle('active', metric === 'weight');
  ui.radiusByThrust.classList.toggle('active', metric === 'thrust');
  ui.radiusByThrustRatio.classList.toggle('active', metric === 'ratio');
  state.plotFitKey = null;
  draw();
}

function setRadiusStudyMethod(method) {
  state.radiusStudyMethod = method === 'couplet' ? 'couplet' : 'scatter';
  ui.radiusStudyMethod.value = state.radiusStudyMethod;
  ui.radiusSampleControls.hidden = isCoupletStudy();
  if (isCoupletStudy() && state.radiusMetric === 'weight') setRadiusMetric('ratio');
  refreshRingStudy();
  state.plotFitKey = null;
  draw();
}

setRadiusStudyMethod(state.radiusStudyMethod);

ui.radiusStudyMethod.addEventListener('change', () => {
  setRadiusStudyMethod(ui.radiusStudyMethod.value);
});

ui.radiusByWeight.addEventListener('click', () => setRadiusMetric('weight'));
ui.radiusByThrust.addEventListener('click', () => setRadiusMetric('thrust'));
ui.radiusByThrustRatio.addEventListener('click', () => setRadiusMetric('ratio'));
for (const f of [ui.radiusASteps, ui.radiusBSteps, ui.radiusNSteps]) {
  f.addEventListener('change', () => {
    refreshRingStudy();
    draw();
  });
}
ui.radiusTriStep.addEventListener('input', () => {
  applyRadiusTriStep();
  draw();
});
ui.radiusTriStep.addEventListener('change', () => {
  applyRadiusTriStep({ commit: true });
  draw();
});
ui.radiusBand.addEventListener('click', () => {
  if (!state.ringStudySource) {
    ui.plotStatus.textContent = 'the band is a property of the parametric ring: '
      + 'generate one first.';
    return;
  }
  runBandStudy();
  draw();
});

ui.poleni.addEventListener('change', () => {
  rememberLayer();
  if (ui.poleni.checked) {
    if (!state.model) ensureTraceModel();
    ensureGroups();
    try { ensureAngularMode(); } catch (e) { ui.poleni.checked = false; ui.angularStatus.textContent = e.message; return; }
  } else if (state.model) state.model.layerMode = 'z';
  state.layers.selection = 'all'; state.layers.normalizedBase = null; state.layerContext = null; restoreLayer();
  reweigh();
  refreshRingStudy();
  state.band = null; state.bandKey = null;
  state.solidFit = null;
  ui.sideCaption.textContent = sideView() === 'solid'
    ? (ui.poleni.checked
      ? (ui.full3D?.checked ? 'Blocks — whole dome' : 'Blocks — dome lune')
      : 'Blocks — constant Z depth')
    : sideView() === 'heyman' ? 'Heyman N-M diagram'
      : sideView() === 'radius' ? 'Thickness study'
        : sideView() === 'notes' ? 'Project notes'
          : sideView() === 'log' ? 'Project log'
    : 'Force polygon';
  appendLog(ui.poleni.checked ? 'Enabled dome/Poleni weighting' : 'Disabled dome/Poleni weighting');
  recompute();
  fitForceView();
  draw();
});
for (const f of [ui.domeAxis]) {
  f.addEventListener('input', () => {
    if (!ui.poleni.checked) return;
    if (f === ui.domeAxis) state.axisPicked = true;
    reweigh();
    refreshRingStudy();
    state.band = null; state.bandKey = null;
    state.solidFit = null;
    recompute();
    fitForceView();
    draw();
  });
}
ui.domeAngle.addEventListener('input', () => {
  try { ui.poleniChord.value = String(referenceChord(Number(ui.poleniRadius.value), Number(ui.domeAngle.value))); } catch { /* incomplete input */ }
  if (ui.poleni.checked && !angularMode()) { reweigh(); recompute(); fitForceView(); draw(); }
});
ui.poleniChord.addEventListener('change', () => {
  try { ui.domeAngle.value = String(angleForChord(Number(ui.poleniRadius.value), Number(ui.poleniChord.value))); ui.angularStatus.textContent = 'Angle updated from the reference chord. Apply to save the layer.'; }
  catch (e) { ui.angularStatus.textContent = e.message; }
});
ui.poleniRadius.addEventListener('change', () => {
  try { ui.poleniChord.value = String(referenceChord(Number(ui.poleniRadius.value), Number(ui.domeAngle.value))); }
  catch (e) { ui.angularStatus.textContent = e.message; }
});
ui.poleniLayerSelect.addEventListener('change', () => {
  const l = state.model?.poleniLayers?.find((l) => l.id === ui.poleniLayerSelect.value);
  if (l) { ui.poleniStart.value = l.startAngle; ui.domeAngle.value = l.angleDeg; ui.poleniWidthMode.value = l.mode; }
  reportAngularControls();
});
ui.applyAngularLayer.addEventListener('click', applyAngularLayer);
ui.activatePoleniLayers.addEventListener('click', applyAngularLayer);
ui.repeatAngularLayer.addEventListener('click', repeatAngularLayers);
ui.pickAxis.addEventListener('click', () => {
  if (state.measurements?.picking) stopMeasuring();
  state.pickingAxis = !state.pickingAxis;
  if (state.pickingAxis) {
    if (traceArmed()) finishTrace();
    if (state.ref.picking) disarmReference();
  }
  ui.pickAxis.classList.toggle('armed', state.pickingAxis);
  ui.pickAxis.textContent = state.pickingAxis
    ? 'Click on the axis…' : 'Pick the axis on the drawing';
  draw();
});

ui.mechOn.addEventListener('change', () => {
  if (ui.mechOn.checked && state.reinforcementEnabled) reinforcementMode(false);
  if (!ui.mechOn.checked) {
    state.mech = null;
    ui.mechVerdict.className = 'verdict';
    ui.mechVerdict.textContent = '—';
    ui.mechCount.textContent = '';
    ui.mechBand.textContent = '';
    ui.mechAmp.disabled = true;
  } else if (!ui.showMech.checked) {
    // Turning the analysis on without showing it would be a readout with
    // nothing on the drawing to match.
    ui.showMech.checked = true;
  }
  ui.goHmin.disabled = !ui.mechOn.checked;
  ui.goHmax.disabled = !ui.mechOn.checked;
  recompute();
  fitForceView();
  draw();
});

ui.settlementSupport.addEventListener('change', reportSettlementControls);
function assignSettlement(reset = false) {
  const i = Number(ui.settlementSupport.value), m = state.model;
  if (!m?.blocks[i] || blockRole(m, i) !== 'fixed') return;
  const d = reset ? [0, 0] : [ui.settlementDx.valueAsNumber, ui.settlementDy.valueAsNumber];
  if (!d.every(Number.isFinite)) { ui.settlementStatus.textContent = 'Enter finite values for Δx and Δy.'; return; }
  m.blocks[i].supportDisplacement = d;
  state.regionMotion = null;
  reportSettlementControls(); reportMechanism(); draw();
  appendLog(`Support block #${i + 1}: imposed translation (${d.join(', ')}) ${SYSTEMS[state.system].length.label}`);
}
ui.settlementApply.addEventListener('click', () => assignSettlement());
ui.settlementReset.addEventListener('click', () => assignSettlement(true));
ui.settlementOn.addEventListener('change', () => {
  state.settlementPicking = false;
  if (ui.settlementOn.checked) { ui.showMech.checked = true; ui.mechAmp.value = 100; }
  reportMechanism(); draw();
});
ui.settlementPick.addEventListener('click', () => {
  ui.settlementOn.checked = true; ui.showMech.checked = true; ui.mechAmp.value = 100;
  state.settlementPicking = !state.settlementPicking;
  const s = currentAlpha(); if (s) s.picking = false;
  reportMechanism(); draw();
});
ui.settlementUse.addEventListener('click', () => {
  const shown = state.mech;
  if (!shown?.hinges?.length || shown.hinges.length < 3 || shown.hinges.length > 4
      || shown.hinges.some((h) => !['intrados', 'extrados'].includes(h.face))) {
    ui.settlementStatus.textContent = 'Show a three- or four-hinge pattern, or pick its hinges on the drawing.'; return;
  }
  settlementStudy().picks = shown.hinges.map((h) => ({ joint: h.joint, face: h.face }));
  state.settlementPicking = false; ui.settlementOn.checked = true; ui.showMech.checked = true; ui.mechAmp.value = 100;
  reportMechanism(); draw();
});
ui.settlementClear.addEventListener('click', () => {
  settlementStudy().picks = []; state.settlementPicking = false; reportMechanism(); draw();
});

ui.mechAmp.addEventListener('input', draw);
ui.profileSnap.addEventListener('change', () => { state.snap = null; draw(); });
ui.regionRole.addEventListener('change', () => { state.snap = null; reportProfiles(); draw(); });
ui.cutLoadRegion.addEventListener('click', cutLoadProfiles);
ui.equivalentSelect.addEventListener('click', () => changeLayer(EQUIVALENT_LAYER));
ui.alphaFind.addEventListener('click', findAlpha);
ui.alphaPick.addEventListener('click', () => {
  const s = alphaState();
  s.picking = !s.picking;
  // Starting from the minimum on show, so it can be edited a hinge at a time.
  if (s.picking && !s.picks.length) {
    const from = s.show === 'plus' ? s.plus : s.show === 'minus' ? s.minus : null;
    if (from) {
      s.picks = from.picks.map((p) => ({ ...p }));
      s.manual = mechanismMultiplier(multiplierInput(analysisModel(), analysisForces()), s.picks);
      s.show = "manual";
    }
  }
  showAlpha();
});
ui.alphaClear.addEventListener('click', () => {
  state.alpha = null;
  showAlpha();
});
ui.alphaShow.addEventListener('change', () => {
  const s = alphaState();
  s.show = ui.alphaShow.value;
  showAlpha();
});
ui.traceProfile.addEventListener('click', armProfile);
ui.clearProfiles.addEventListener('click', () => {
  state.profiles.list = [];
  state.profiles.current = null;
  ui.traceProfile.classList.remove('armed');
  ui.traceProfile.textContent = 'Trace an outline';
  reportProfiles();
  draw();
});
ui.pickCutCentre.addEventListener('click', () => {
  state.profiles.picking = !state.profiles.picking;
  if (state.profiles.picking && state.profiles.current) armProfile();
  ui.pickCutCentre.classList.toggle('armed', state.profiles.picking);
  ui.pickCutCentre.textContent = state.profiles.picking
    ? 'Click the centre…' : 'Pick the centre of the cuts';
  draw();
});
ui.cutProfile.addEventListener('click', cutProfiles);
ui.makeRing.addEventListener('click', () => {
  generateRing();
  showSide('radius');
});
ui.pickInnerArc.addEventListener('click', () => armThreePointRing('inner'));
ui.pickOuterArc.addEventListener('click', () => armThreePointRing('outer'));
ui.makeThreePointRing.addEventListener('click', generateThreePointRing);
ui.clearThreePointRing.addEventListener('click', () => {
  clearThreePointRing();
  reportThreePointRing();
  draw();
});
ui.ringTri.addEventListener('input', () => {
  applyRadiusTriStep();
  if (!state.ringAuto) return;
  generateRing({ resetStudy: false });
});
ui.ringTri.addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
  e.preventDefault();
  nudgeRingTri(e.key === 'ArrowUp' ? 1 : -1);
});
ui.ringTri.addEventListener('wheel', (e) => {
  if (document.activeElement !== ui.ringTri) return;
  e.preventDefault();
  nudgeRingTri(e.deltaY < 0 ? 1 : -1);
}, { passive: false });
for (const f of [ui.ringRi, ui.ringN]) {
  f.addEventListener('change', () => {
    if (!state.ringAuto) return;
    generateRing();
  });
}
ui.addBlock.addEventListener('click', armBlock);
ui.cableWeights.addEventListener('input', draw);
ui.thrustWidth.addEventListener('input', draw);
ui.showEquilibrium.addEventListener('change', refreshDraw);
ui.forceConstructionStep.addEventListener('input', () => {
  state.constructionStep = Number(ui.forceConstructionStep.value) || 0;
  draw();
});
for (const [b, pick] of [[ui.goHmin, (x) => x.min], [ui.goHmax, (x) => x.max]]) {
  b.addEventListener('click', () => {
    if (!state.band) return;
    // Through the slider's own event, so the two copies under the plot and in
    // the LoT pane follow. Setting ui.thrust.value alone left them sitting at
    // mid-travel while the arch was at a collapse state.
    setThrustSlider(sliderForThrust(pick(state.band)));
    updateThrust();
  });
}
ui.reset.addEventListener('click', () => { fitViews(); draw(); });
ui.applyImageSize.addEventListener('click', applyImageSize);

// -------------------------------------------------------- save and reopen --

/**
 * Hand the file to the browser.
 *
 * Prefer the File System Access API, because it lets the user choose the
 * folder and file name. Browsers without it fall back to the old download
 * path.
 */
async function saveWork() {
  try {
    const suggested = suggestedName(state);
    let name = suggested;
    let handle = null;
    if ('showSaveFilePicker' in window) {
      try {
        handle = await window.showSaveFilePicker({
          suggestedName: suggested,
          types: [{
            description: 'aLOTofImaginArches JSON session',
            accept: { 'application/json': ['.json'] },
          }],
        });
        name = handle.name || suggested;
      } catch (e) {
        if (e.name === 'AbortError') return;
        throw e;
      }
    } else {
      // Fallback for browsers that cannot choose a folder from a static page.
      const chosen = window.prompt('Save the session as', suggested);
      if (chosen === null) return;                 // cancelled
      name = chosen.trim() || suggested;
    }

    const fileName = /\.json$/i.test(name) ? name : `${name}.json`;
    state.notes = ui.projectNotes.value;
    state.dome = domeOptions();
    appendLog(`Saved session as ${fileName}`);
    rememberLayer();
    const data = serialise(state, {
      thrust: ui.thrust.value,
      startPos: ui.startPos.value,
      split: ui.split.value,
      thrustRangeMax: state.thrustRangeMax,
      imposeEnds: ui.imposeEnds.checked,
    });
    const text = JSON.stringify(data, null, 1);
    const blob = new Blob([text], { type: 'application/json' });
    if (handle) {
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
    }
    const kb = (text.length / 1024).toFixed(0);
    ui.saveStatus.textContent = `saved ${fileName} (${kb} kB)`;
  } catch (e) {
    ui.saveStatus.textContent = `could not save: ${e.message}`;
  }
}

/** Read a saved session back and put the app into it. */
function openWork(text, { source = null } = {}) {
  let data;
  try {
    data = deserialise(text);
  } catch (e) {
    ui.saveStatus.textContent = source
      ? `${source}: ${e.message}`
      : `could not open: ${e.message}`;
    if (source) {
      ui.warn.hidden = false;
      ui.warn.textContent = `${source}: ${e.message}`;
    }
    return;
  }

  resetLayers(data.layers);
  state.model = data.model;
  state.showCompositeStrips = data.showCompositeStrips !== false;
  ui.showCompositeStrips.checked = state.showCompositeStrips;
  reinforcementMode(!!data.reinforcementEnabled); reinforcementEditor.reset();
  clearPlotState();
  state.trace = data.trace
    ? { inner: data.trace.inner, outer: data.trace.outer,
      armed: null, cursor: null }
    : null;
  state.forces = data.forces;
  ensureForceBases();
  state.basePole = data.basePole
    ?? [totalLoad() / 4, -totalLoad() / 2];
  state.system = data.system;
  state.exampleName = data.exampleName;
  state.image = null;
  state.imageData = data.imageData ?? null;
  state.imagePerspective = {
    vertical: Number(data.imagePerspective?.vertical) || 0,
    horizontal: Number(data.imagePerspective?.horizontal) || 0,
  };
  state.measurements = {
    items: data.measurements ?? [], draft: [], picking: false,
  };
  state.notes = data.notes ?? '';
  state.log = data.log ?? [];
  appendLog(source
    ? `Loaded example ${source}`
    : (data.exampleName ? `Opened session ${data.exampleName}` : 'Opened saved session'));
  state.consistent = { ok: true, problems: [] };

  ui.system.value = data.system;
  ui.traceThicknessBlocks.value = String(data.model?.stereotomy?.thicknessBlocks ?? 1);
  ui.traceStagger.checked = data.model?.stereotomy?.staggerEnabled ?? false;
  ui.traceStaggerPercent.value = String(data.model?.stereotomy?.staggerInput ?? 50);
  const savedCutMode = data.model?.stereotomy?.mode;
  if ([...ui.traceCutMode.options].some((o) => o.value === savedCutMode)) {
    ui.traceCutMode.value = savedCutMode;
  }
  ui.subnormalWidth.value = data.model?.stereotomy?.requestedWidth > 0
    ? String(data.model.stereotomy.requestedWidth) : '';
  setImagePerspective(state.imagePerspective.vertical, state.imagePerspective.horizontal);
  ui.poleni.checked = !!data.dome.poleni;
  ui.domeAngle.value = data.dome.angleDeg;
  ui.domeAxis.value = data.dome.axisX;
  ui.poleniRadius.value = data.model?.poleniRadius ?? '';
  ui.poleniLayerSelect.value = 'new';
  state.solidAlign = data.dome.align ?? 'center';
  updateSolidAlignButtons();
  state.axisPicked = true;          // the file's axis, not a fresh default
  state.dome = data.dome;
  setThrustSlider(data.controls.thrust);
  state.thrustRangeMax = data.controls.thrustRangeMax === 10 ? 10 : 5;
  ui.doubleThrustRange.textContent = `max ${state.thrustRangeMax}×`;
  ui.doubleThrustRange.classList.toggle('active', state.thrustRangeMax === 10);
  ui.doubleThrustRange.setAttribute('aria-pressed', String(state.thrustRangeMax === 10));
  if (state.reinforcementEnabled) reinforcedStart(data.controls.startPos / 100);
  else ui.startPos.value = data.controls.startPos;
  ui.split.value = data.controls.split;
  // The ends the student imposed, and whether they were imposed at all. A file
  // saved with A and B set used to reopen holding at nothing.
  state.ends = {
    A: data.ends && data.ends.A ? [...data.ends.A] : null,
    B: data.ends && data.ends.B ? [...data.ends.B] : null,
    picking: null,
    construction: null,
  };
  ui.imposeEnds.checked = !!(data.ends && data.ends.imposed);
  ui.imposeEnds2.checked = ui.imposeEnds.checked;
  if (data.layers) restoreLayer();
  ensureGroups();
  if (state.trace) {
    const traceGroups = state.model?.groups?.filter((g) => g.method === 'trace') ?? [];
    state.trace.generatedGroupId = traceGroups[traceGroups.length - 1]?.id ?? null;
  }
  // A session saved before the joints could be found — a hand-built assembly,
  // or a file from a version that never looked — is given the same chance a
  // freshly drawn block gets. Cheap, and it is the difference between an arch
  // that reopens analysable and one that reopens as a picture.
  if (!state.model?.joints?.length) recoverJoints();
  syncProjectText();

  resetAxis();
  reportDome();
  recompute();
  fitViews();
  draw();
  if (state.imageData?.dataUrl) {
    replaceBackgroundImage(state.imageData.dataUrl, {
      name: state.imageData.name,
      type: state.imageData.type,
    }, () => {
      recompute();
      fitViews();
      draw();
    });
  }
  listForces();
  describe();
  reportBlocks();
  reportScale();
  reportMeasurements();
  reportGroups();
  if (source) {
    ui.saveStatus.textContent = `example — ${source}`;
  } else if (state.imageData?.dataUrl) {
    ui.saveStatus.textContent = `opened with background image (${state.imageData.name ?? 'embedded'})`;
  } else {
    const linkedImage = state.model?.image ?? data.imageName;
    if (linkedImage) requestMissingBackgroundImage(linkedImage);
    else ui.saveStatus.textContent = 'opened';
  }
}

ui.saveState.addEventListener('click', saveWork);
ui.loadState.addEventListener('click', () => ui.stateFile.click());
ui.stateFile.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => openWork(String(reader.result));
  reader.onerror = () => {
    ui.saveStatus.textContent = 'could not read that file';
  };
  reader.readAsText(file);
  // Clear it, or picking the same file twice in a row does nothing.
  e.target.value = '';
});
for (const k of ['showImage', 'showBlocks', 'showWeights', 'showThrust',
  'showCable', 'showLabels', 'showJoints', 'showConstruction', 'showRays',
  'showReactions', 'showScale', 'showTraceGuides', 'showBlockConstruction', 'showCalibration']) {
  ui[k].addEventListener('change', draw);
}
// SHOWING THE MECHANISM CHANGES THE LINE, not only what is drawn of it: with
// the mechanism active the thrust is held inside the band so the line cannot
// leave the masonry. Bound to `draw` alone, switching it on left the previous,
// escaping line on screen until something else happened to recompute.
ui.showMech.addEventListener('change', () => {
  if (ui.showMech.checked && state.reinforcementEnabled) reinforcementMode(false);
  recompute();
  draw();
});
ui.flipY.addEventListener('change', () => {
  if (ui.flipY.checked) flipBackgroundImage();
});
window.addEventListener('resize', () => {
  // A resize changes the box without touching the view, which breaks the equal
  // aspect and quietly falsifies every length read off the drawing.
  mainAx.syncSize();
  forceAx.syncSize();
  solidAx.syncSize();
  plotAx.syncSize();
  mainAx.reequalize();
  forceAx.reequalize();
  solidAx.reequalize();
  plotAx.reequalize();
  draw();
});

/**
 * A diagnostic hook, deliberately kept.
 *
 * `axis equal` is the one property of this drawing that cannot be checked by
 * looking at it -- a ten per cent anisotropy is invisible and falsifies every
 * length read off the picture. This exposes the two scales so that the
 * property can be MEASURED, from the console or from a test:
 *
 *     aLOT.scales()   ->  { sx, sy, ratio }   ratio must be 1
 */
window.aLOT = {
  scales(ax = mainAx) {
    ax.syncSize();
    const b = ax.box;
    return {
      sx: b.w / (ax.view.xmax - ax.view.xmin),
      sy: b.h / (ax.view.ymax - ax.view.ymin),
      get ratio() { return this.sx / this.sy; },
    };
  },
  state,
  axes: { main: mainAx, force: forceAx },
};

applyRadiusTriStep({ commit: true });
reportThreePointRing();
updateSolidAlignButtons();
// The notes open on the reading of them. The markup starts that way too, so
// there is no flash of the other one; this is what makes the two agree.
showNotesEditing(false);
loadCatalogue().catch((err) => {
  ui.meta.textContent = `could not load the examples: ${err.message}`;
});


// Render exports on independent canvases, including views currently hidden.
// A twofold pixel density preserves sharp ticks and text in the PNG.
function snapshotFigures(all) {
  const axes = [mainAx, forceAx, solidAx, plotAx];
  const saved = axes.map((ax) => ({
    canvas: ax.canvas, ctx: ax.ctx, syncSize: ax.syncSize,
    width: ax.width, height: ax.height, dpr: ax.dpr,
    view: { ...ax.view }, margin: [...ax.margin],
    title: ax.title, xlabel: ax.xlabel, ylabel: ax.ylabel,
  }));
  const cache = { solidFit: state.solidFit, plotFitKey: state.plotFitKey,
    solidBounds: state.solidBounds, showSolidAxes: state.showSolidAxes };
  const scale = ui.showScale.checked;
  const status = ui.plotStatus.textContent;
  const files = [];
  try {
    axes.forEach((ax, i) => {
      const canvas = document.createElement('canvas');
      const width = i === 0 ? Math.max(600, saved[i].width || 900) : 900;
      const height = i === 0 ? Math.max(400, saved[i].height || 600) : 650;
      canvas.width = Math.round(width * 2);
      canvas.height = Math.round(height * 2);
      ax.canvas = canvas;
      ax.ctx = canvas.getContext('2d');
      ax.syncSize = () => { ax.width = width; ax.height = height; ax.dpr = 2; };
      ax.syncSize();
      if (i === 2) ax.margin = [30, 30, 30, 30];
    });
    ui.showScale.checked = true;
    exportSide = sideView();
    draw();
    files.push(['01-main.png', mainAx.canvas.toDataURL('image/png')]);
    if (all) {
      exportSide = 'force';
      fitForceView();
      draw();
      files.push(['02-force-polygon.png', forceAx.canvas.toDataURL('image/png')]);
      exportSide = 'solid';
      state.solidFit = null;
      state.showSolidAxes = true;
      draw();
      files.push(['03-view-3d.png', solidAx.canvas.toDataURL('image/png')]);
      exportSide = 'heyman';
      state.plotFitKey = null;
      draw();
      files.push(['04-heyman.png', plotAx.canvas.toDataURL('image/png')]);
    }
    return files;
  } finally {
    exportSide = null;
    axes.forEach((ax, i) => Object.assign(ax, saved[i]));
    Object.assign(state, cache);
    ui.showScale.checked = scale;
    ui.plotStatus.textContent = status;
    draw();
  }
}

async function saveSnapshots(all) {
  if (!state.model) return;
  try {
    // One folder selection also avoids browser limits on multiple downloads.
    const folder = all && window.showDirectoryPicker
      ? await window.showDirectoryPicker({ mode: 'readwrite' }) : null;
    const files = snapshotFigures(all);
    const prefix = new Date().toISOString().replace(/[:.]/g, '-');
    for (const [suffix, url] of files) {
      const name = `${prefix}-${suffix}`;
      if (folder) {
        const handle = await folder.getFileHandle(name, { create: true });
        const writer = await handle.createWritable();
        await writer.write(await (await fetch(url)).blob());
        await writer.close();
      } else {
        const a = document.createElement('a');
        a.href = url;
        a.download = name;
        a.click();
      }
    }
    ui.saveStatus.textContent = `Saved ${files.length} PNG snapshot${all ? 's' : ''}`;
  } catch (error) {
    if (error.name !== 'AbortError') ui.saveStatus.textContent = `Snapshot failed: ${error.message}`;
  }
}
ui.snapshotMain.addEventListener('click', () => saveSnapshots(false));
ui.snapshotAll.addEventListener('click', () => saveSnapshots(true));
ui.figureFonts.addEventListener('click', () => el('fontDialog').showModal());
el('fontDialog').addEventListener('close', () => {
  if (el('fontDialog').returnValue !== 'apply') return;
  const size = Number(el('figureFontSize').value);
  setFigureFont(size, el('figureFontFamily').value);
  const k = Math.max(1, Math.min(1.8, size / 100 || 1));
  for (const ax of [mainAx, forceAx, plotAx]) {
    ax.margin = [Math.ceil(62 * k), Math.ceil(30 * k), Math.ceil(30 * k), Math.ceil(46 * k)];
    ax.reequalize();
  }
  draw();
});

// Install after the controls are wired; copied help reads live descriptions.
installContextHelp(document);
reinforcementEditor.init();
