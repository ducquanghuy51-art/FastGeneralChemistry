// ============================================================================
// fastgeneralchemistry — Compute Barrel Export (compute/index)
// ============================================================================

export {
  computeElectronConfiguration,
  locateInPeriodicTable,
  comparePeriodicTrends,
} from './atomic.js';

export {
  classifyChemicalBond,
  analyzeLewisAndVsepr,
  analyzeIntermolecularForces,
} from './bonding.js';

export {
  computeOxidationStates,
  balanceRedoxEquation,
  computeReactionEnthalpy,
} from './redox-thermo.js';
export type { EnthalpyInput } from './redox-thermo.js';

export {
  computeReactionRate,
  computeChemicalEquilibrium,
  predictLeChatelierShift,
  computeAqueousPh,
  computeTitrationCurve,
} from './kinetics-equilibrium.js';
export type {
  ReactionRateInput,
  EquilibriumSpeciesSpec,
  ChemicalEquilibriumInput,
  AqueousPhInput,
} from './kinetics-equilibrium.js';

export {
  predictRedoxSpontaneity,
  computeGalvaniCell,
  computeElectrolysis,
} from './electrochemistry.js';
export type { BatteryPresetId } from './electrochemistry.js';
