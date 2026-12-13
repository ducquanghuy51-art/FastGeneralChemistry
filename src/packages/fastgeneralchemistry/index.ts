// ============================================================================
// fastgeneralchemistry — Main Entry Point (.)
// Pure Functional, Deterministic General Chemistry Compute Library (Zero Deps)
// ============================================================================

// Version, Config & Context
export {
  VERSION,
  VERSION_DATE,
  requireVersion,
  configureGlobal,
  getGlobalSetup,
  resetGlobalSetup,
} from './core/config.js';
export { createContext, defaultContext } from './core/context.js';

// Core Periodic Data, Constants, Formula Parser & Unit Conversion
export {
  CHEMISTRY_CONSTANTS,
  STANDARD_ENTHALPIES,
  BOND_ENERGIES,
  ACID_BASE_CONSTANTS,
  STANDARD_POTENTIALS,
  getElementData,
  listElements,
  parseChemicalFormula,
  convertUnit,
} from './core/periodic-data.js';
export type { ParsedFormula, StandardPotentialEntry } from './core/periodic-data.js';

// Immutable Entity Factories
export {
  createElement,
  createElectronConfig,
  createMolecule,
  createChemicalEquation,
  createReactionThermodynamics,
  createAqueousSolution,
  createElectrochemicalCell,
  createElectrolyticCell,
} from './core/factories.js';

// Compute Modules (Atomic, Bonding, Redox, Thermo, Kinetics, Equilibrium, pH, Electrochemistry)
export {
  computeElectronConfiguration,
  locateInPeriodicTable,
  comparePeriodicTrends,
  classifyChemicalBond,
  analyzeLewisAndVsepr,
  analyzeIntermolecularForces,
  computeOxidationStates,
  balanceRedoxEquation,
  computeReactionEnthalpy,
  computeReactionRate,
  computeChemicalEquilibrium,
  predictLeChatelierShift,
  computeAqueousPh,
  computeTitrationCurve,
  predictRedoxSpontaneity,
  computeGalvaniCell,
  computeElectrolysis,
} from './compute/index.js';

export type {
  EnthalpyInput,
  ReactionRateInput,
  EquilibriumSpeciesSpec,
  ChemicalEquilibriumInput,
  AqueousPhInput,
  BatteryPresetId,
} from './compute/index.js';
