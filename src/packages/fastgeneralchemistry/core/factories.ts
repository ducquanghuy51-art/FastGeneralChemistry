// ============================================================================
// fastgeneralchemistry — Immutable Entity Factories (core/factories)
// ============================================================================

import { computeElectronConfiguration } from '../compute/atomic.js';
import { FastGeneralChemistryError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import {
  assertPlainObject,
  rejectUnknownKeys,
  validateFinite,
  validateIdentifier,
  validateNonEmptyString,
  validateNonNegative,
  validatePositive,
  validateRange,
} from '../internal/validation/index.js';
import type {
  AqueousSolutionEntity,
  ChemicalEquationEntity,
  ElectrochemicalCellEntity,
  ElectrodeHalfCell,
  ElectrolyticCellEntity,
  ElectronConfigEntity,
  ElementEntity,
  EquationSpecies,
  Identifier,
  MoleculeAtom,
  MoleculeBond,
  MoleculeEntity,
  ReactionThermodynamicsEntity,
  SoluteKind,
} from '../types/index.js';
import { CHEMISTRY_CONSTANTS, getElementData, parseChemicalFormula, STANDARD_POTENTIALS } from './periodic-data.js';

export function createElement(
  id: Identifier,
  atomicNumberOrSymbol: number | string,
  meta?: Readonly<Record<string, unknown>> | undefined,
): ElementEntity {
  const op = 'createElement';
  const validId = validateIdentifier(id, op, 'id');
  const data = getElementData(atomicNumberOrSymbol);
  return deepFreeze({
    kind: 'element',
    id: validId,
    ...data,
    ...(meta !== undefined ? { meta } : {}),
  });
}

export function createElectronConfig(
  id: Identifier,
  atomicNumberOrSymbol: number | string,
  charge = 0,
): ElectronConfigEntity {
  const op = 'createElectronConfig';
  const validId = validateIdentifier(id, op, 'id');
  const computed = computeElectronConfiguration(atomicNumberOrSymbol, charge);
  return deepFreeze({
    ...computed,
    id: validId,
  });
}

export function createMolecule(
  id: Identifier,
  formula: string,
  options?: {
    readonly name?: string | undefined;
    readonly bonds?: readonly MoleculeBond[] | undefined;
    readonly meta?: Readonly<Record<string, unknown>> | undefined;
  },
): MoleculeEntity {
  const op = 'createMolecule';
  const validId = validateIdentifier(id, op, 'id');
  const cleanFormula = validateNonEmptyString(formula, op, 'formula');
  if (options !== undefined) {
    assertPlainObject(options, op, 'options');
    rejectUnknownKeys(options as Record<string, unknown>, ['name', 'bonds', 'meta'], op);
  }

  const parsed = parseChemicalFormula(cleanFormula);
  const composition: MoleculeAtom[] = [];
  let molarMass = 0;

  for (const [symbol, count] of Object.entries(parsed.counts)) {
    const el = getElementData(symbol);
    molarMass += el.atomicMass * count;
    composition.push({ symbol, count, atomicMass: el.atomicMass });
  }

  const roundedMolarMass = Number(molarMass.toFixed(4));
  const massPercent: Record<string, number> = {};
  for (const atom of composition) {
    massPercent[atom.symbol] = Number((((atom.atomicMass * atom.count) / molarMass) * 100).toFixed(2));
  }

  return deepFreeze({
    kind: 'molecule',
    id: validId,
    formula: cleanFormula,
    ...(options?.name !== undefined ? { name: options.name } : {}),
    charge: parsed.charge,
    composition,
    molarMass: roundedMolarMass,
    massPercent,
    ...(options?.bonds !== undefined ? { bonds: options.bonds } : {}),
    ...(options?.meta !== undefined ? { meta: options.meta } : {}),
  });
}

function checkEquationBalanced(
  reactants: readonly EquationSpecies[],
  products: readonly EquationSpecies[],
): boolean {
  const lhs: Record<string, number> = {};
  const rhs: Record<string, number> = {};
  let chargeL = 0;
  let chargeR = 0;

  for (const r of reactants) {
    const p = parseChemicalFormula(r.formula);
    chargeL += r.coefficient * p.charge;
    for (const [el, cnt] of Object.entries(p.counts)) {
      lhs[el] = (lhs[el] ?? 0) + cnt * r.coefficient;
    }
  }
  for (const pr of products) {
    const p = parseChemicalFormula(pr.formula);
    chargeR += pr.coefficient * p.charge;
    for (const [el, cnt] of Object.entries(p.counts)) {
      rhs[el] = (rhs[el] ?? 0) + cnt * pr.coefficient;
    }
  }

  if (Math.abs(chargeL - chargeR) > 1e-6) return false;
  const allEls = new Set([...Object.keys(lhs), ...Object.keys(rhs)]);
  for (const el of allEls) {
    if (Math.abs((lhs[el] ?? 0) - (rhs[el] ?? 0)) > 1e-6) return false;
  }
  return true;
}

export function createChemicalEquation(
  id: Identifier,
  spec: {
    readonly reactants: readonly { readonly formula: string; readonly coefficient?: number | undefined; readonly state?: 's' | 'l' | 'g' | 'aq' | undefined }[];
    readonly products: readonly { readonly formula: string; readonly coefficient?: number | undefined; readonly state?: 's' | 'l' | 'g' | 'aq' | undefined }[];
    readonly reversible?: boolean | undefined;
  },
): ChemicalEquationEntity {
  const op = 'createChemicalEquation';
  const validId = validateIdentifier(id, op, 'id');
  assertPlainObject(spec, op, 'spec');
  rejectUnknownKeys(spec as Record<string, unknown>, ['reactants', 'products', 'reversible'], op);

  if (!Array.isArray(spec.reactants) || spec.reactants.length === 0) {
    throw new FastGeneralChemistryError('MISSING_FIELD', op, 'reactants must be a non-empty array.', {
      field: 'reactants',
    });
  }
  if (!Array.isArray(spec.products) || spec.products.length === 0) {
    throw new FastGeneralChemistryError('MISSING_FIELD', op, 'products must be a non-empty array.', {
      field: 'products',
    });
  }

  const mapSpecies = (
    list: readonly { readonly formula: string; readonly coefficient?: number | undefined; readonly state?: 's' | 'l' | 'g' | 'aq' | undefined }[],
  ): EquationSpecies[] =>
    list.map((item) => {
      const f = validateNonEmptyString(item.formula, op, 'formula');
      const coeff = item.coefficient !== undefined ? validatePositive(item.coefficient, op, 'coefficient') : 1;
      const parsed = parseChemicalFormula(f);
      return {
        formula: f,
        coefficient: coeff,
        ...(item.state !== undefined ? { state: item.state } : {}),
        charge: parsed.charge,
      };
    });

  const reactants = mapSpecies(spec.reactants);
  const products = mapSpecies(spec.products);
  const reversible = spec.reversible ?? false;
  const balanced = checkEquationBalanced(reactants, products);

  const fmtSide = (list: readonly EquationSpecies[]): string =>
    list
      .map((s) => `${s.coefficient === 1 ? '' : `${s.coefficient}`}${s.formula}${s.state ? `(${s.state})` : ''}`)
      .join(' + ');

  const arrow = reversible ? ' ⇌ ' : ' → ';
  const display = `${fmtSide(reactants)}${arrow}${fmtSide(products)}`;

  return deepFreeze({
    kind: 'chemical-equation',
    id: validId,
    reactants,
    products,
    reversible,
    balanced,
    display,
  });
}

export function createReactionThermodynamics(
  id: Identifier,
  spec: {
    readonly equation: string;
    readonly deltaH298Kj: number;
    readonly activationEnergyKj?: number | undefined;
    readonly catalyzedEaKj?: number | undefined;
    readonly deltaS298J?: number | undefined;
  },
): ReactionThermodynamicsEntity {
  const op = 'createReactionThermodynamics';
  const validId = validateIdentifier(id, op, 'id');
  assertPlainObject(spec, op, 'spec');
  rejectUnknownKeys(
    spec as Record<string, unknown>,
    ['equation', 'deltaH298Kj', 'activationEnergyKj', 'catalyzedEaKj', 'deltaS298J'],
    op,
  );

  const equation = validateNonEmptyString(spec.equation, op, 'equation');
  const deltaH298Kj = validateFinite(spec.deltaH298Kj, op, 'deltaH298Kj');
  const activationEnergyKj =
    spec.activationEnergyKj !== undefined ? validatePositive(spec.activationEnergyKj, op, 'activationEnergyKj') : undefined;
  const catalyzedEaKj =
    spec.catalyzedEaKj !== undefined ? validatePositive(spec.catalyzedEaKj, op, 'catalyzedEaKj') : undefined;
  const deltaS298J = spec.deltaS298J !== undefined ? validateFinite(spec.deltaS298J, op, 'deltaS298J') : undefined;

  const reactionType =
    deltaH298Kj < -1e-9 ? 'exothermic' : deltaH298Kj > 1e-9 ? 'endothermic' : 'thermoneutral';

  return deepFreeze({
    kind: 'reaction-thermodynamics',
    id: validId,
    equation,
    deltaH298Kj,
    ...(activationEnergyKj !== undefined ? { activationEnergyKj } : {}),
    ...(catalyzedEaKj !== undefined ? { catalyzedEaKj } : {}),
    ...(deltaS298J !== undefined ? { deltaS298J } : {}),
    reactionType,
  });
}

export function createAqueousSolution(
  id: Identifier,
  spec: {
    readonly soluteFormula: string;
    readonly soluteKind: SoluteKind;
    readonly molarity: number;
    readonly volumeL?: number | undefined;
    readonly ka?: number | undefined;
    readonly kb?: number | undefined;
    readonly conjugateMolarity?: number | undefined;
    readonly temperatureK?: number | undefined;
  },
): AqueousSolutionEntity {
  const op = 'createAqueousSolution';
  const validId = validateIdentifier(id, op, 'id');
  assertPlainObject(spec, op, 'spec');
  rejectUnknownKeys(
    spec as Record<string, unknown>,
    ['soluteFormula', 'soluteKind', 'molarity', 'volumeL', 'ka', 'kb', 'conjugateMolarity', 'temperatureK'],
    op,
  );

  const soluteFormula = validateNonEmptyString(spec.soluteFormula, op, 'soluteFormula');
  const molarity = validateNonNegative(spec.molarity, op, 'molarity');
  const volumeL = spec.volumeL !== undefined ? validatePositive(spec.volumeL, op, 'volumeL') : 1.0;
  const ka = spec.ka !== undefined ? validatePositive(spec.ka, op, 'ka') : undefined;
  const kb = spec.kb !== undefined ? validatePositive(spec.kb, op, 'kb') : undefined;
  const conjugateMolarity =
    spec.conjugateMolarity !== undefined
      ? validateNonNegative(spec.conjugateMolarity, op, 'conjugateMolarity')
      : undefined;
  const temperatureK =
    spec.temperatureK !== undefined
      ? validatePositive(spec.temperatureK, op, 'temperatureK')
      : CHEMISTRY_CONSTANTS.T_0;

  return deepFreeze({
    kind: 'aqueous-solution',
    id: validId,
    soluteFormula,
    soluteKind: spec.soluteKind,
    molarity,
    volumeL,
    ...(ka !== undefined ? { ka } : {}),
    ...(kb !== undefined ? { kb } : {}),
    ...(conjugateMolarity !== undefined ? { conjugateMolarity } : {}),
    temperatureK,
  });
}

function resolveHalfCell(
  input:
    | string
    | {
        readonly couple: string;
        readonly concentrationM?: number | undefined;
        readonly e0Volt?: number | undefined;
        readonly electrons?: number | undefined;
      },
  op: string,
  field: string,
): ElectrodeHalfCell {
  if (typeof input === 'string') {
    const entry = STANDARD_POTENTIALS[input];
    if (!entry) {
      throw new FastGeneralChemistryError('NOT_FOUND', op, `Unknown redox couple "${input}".`, {
        field,
        received: input,
      });
    }
    return {
      couple: entry.couple,
      oxidized: entry.oxidized,
      reduced: entry.reduced,
      e0Volt: entry.e0Volt,
      electrons: entry.electrons,
      concentrationM: 1.0,
    };
  }

  assertPlainObject(input, op, field);
  const entry = STANDARD_POTENTIALS[input.couple];
  const concentrationM =
    input.concentrationM !== undefined ? validatePositive(input.concentrationM, op, `${field}.concentrationM`) : 1.0;

  if (entry) {
    return {
      couple: entry.couple,
      oxidized: entry.oxidized,
      reduced: entry.reduced,
      e0Volt: input.e0Volt !== undefined ? validateFinite(input.e0Volt, op, `${field}.e0Volt`) : entry.e0Volt,
      electrons:
        input.electrons !== undefined ? validatePositive(input.electrons, op, `${field}.electrons`) : entry.electrons,
      concentrationM,
    };
  }

  if (input.e0Volt === undefined || input.electrons === undefined) {
    throw new FastGeneralChemistryError(
      'MISSING_FIELD',
      op,
      `Custom couple "${input.couple}" requires e0Volt and electrons.`,
      { field },
    );
  }
  const parts = input.couple.split('/');
  return {
    couple: input.couple,
    oxidized: parts[0] ?? input.couple,
    reduced: parts[1] ?? input.couple,
    e0Volt: validateFinite(input.e0Volt, op, `${field}.e0Volt`),
    electrons: validatePositive(input.electrons, op, `${field}.electrons`),
    concentrationM,
  };
}

export function createElectrochemicalCell(
  id: Identifier,
  spec: {
    readonly leftCouple:
      | string
      | {
          readonly couple: string;
          readonly concentrationM?: number | undefined;
          readonly e0Volt?: number | undefined;
          readonly electrons?: number | undefined;
        };
    readonly rightCouple:
      | string
      | {
          readonly couple: string;
          readonly concentrationM?: number | undefined;
          readonly e0Volt?: number | undefined;
          readonly electrons?: number | undefined;
        };
    readonly temperatureK?: number | undefined;
  },
): ElectrochemicalCellEntity {
  const op = 'createElectrochemicalCell';
  const validId = validateIdentifier(id, op, 'id');
  assertPlainObject(spec, op, 'spec');
  rejectUnknownKeys(spec as Record<string, unknown>, ['leftCouple', 'rightCouple', 'temperatureK'], op);

  const left = resolveHalfCell(spec.leftCouple, op, 'leftCouple');
  const right = resolveHalfCell(spec.rightCouple, op, 'rightCouple');
  const temperatureK =
    spec.temperatureK !== undefined
      ? validatePositive(spec.temperatureK, op, 'temperatureK')
      : CHEMISTRY_CONSTANTS.T_0;

  // Automatic anode/cathode assignment: lower E° is anode (-), higher E° is cathode (+)
  const [anode, cathode] = left.e0Volt <= right.e0Volt ? [left, right] : [right, left];
  const cellNotation = `(-) ${anode.reduced} | ${anode.oxidized} (${anode.concentrationM} M) || ${cathode.oxidized} (${cathode.concentrationM} M) | ${cathode.reduced} (+)`;

  return deepFreeze({
    kind: 'electrochemical-cell',
    id: validId,
    anode,
    cathode,
    temperatureK,
    cellNotation,
  });
}

export function createElectrolyticCell(
  id: Identifier,
  spec: {
    readonly mode: 'molten' | 'aqueous';
    readonly electrolyte: string;
    readonly molarity?: number | undefined;
    readonly volumeL?: number | undefined;
    readonly electrodeType?: 'inert' | 'active' | undefined;
    readonly anodeMaterial?: string | undefined;
    readonly cathodeMaterial?: string | undefined;
    readonly currentA: number;
    readonly timeSeconds: number;
    readonly efficiency?: number | undefined;
  },
): ElectrolyticCellEntity {
  const op = 'createElectrolyticCell';
  const validId = validateIdentifier(id, op, 'id');
  assertPlainObject(spec, op, 'spec');
  rejectUnknownKeys(
    spec as Record<string, unknown>,
    [
      'mode',
      'electrolyte',
      'molarity',
      'volumeL',
      'electrodeType',
      'anodeMaterial',
      'cathodeMaterial',
      'currentA',
      'timeSeconds',
      'efficiency',
    ],
    op,
  );

  if (spec.mode !== 'molten' && spec.mode !== 'aqueous') {
    throw new FastGeneralChemistryError('INVALID_OPTION', op, 'mode must be "molten" or "aqueous".', {
      field: 'mode',
      received: spec.mode,
    });
  }

  const electrolyte = validateNonEmptyString(spec.electrolyte, op, 'electrolyte');
  const currentA = validatePositive(spec.currentA, op, 'currentA');
  const timeSeconds = validatePositive(spec.timeSeconds, op, 'timeSeconds');
  const efficiency =
    spec.efficiency !== undefined ? validateRange(spec.efficiency, 0.01, 1.0, op, 'efficiency') : 1.0;
  const electrodeType = spec.electrodeType ?? 'inert';
  const anodeMaterial = spec.anodeMaterial ?? (electrodeType === 'inert' ? 'Graphite (C)' : 'Cu');
  const cathodeMaterial = spec.cathodeMaterial ?? (electrodeType === 'inert' ? 'Graphite (C)' : 'Fe');

  return deepFreeze({
    kind: 'electrolytic-cell',
    id: validId,
    mode: spec.mode,
    electrolyte,
    ...(spec.molarity !== undefined ? { molarity: validatePositive(spec.molarity, op, 'molarity') } : {}),
    ...(spec.volumeL !== undefined ? { volumeL: validatePositive(spec.volumeL, op, 'volumeL') } : {}),
    electrodeType,
    anodeMaterial,
    cathodeMaterial,
    currentA,
    timeSeconds,
    efficiency,
  });
}
