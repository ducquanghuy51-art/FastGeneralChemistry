// ============================================================================
// fastgeneralchemistry — Atomic Structure & Periodic Table (compute/atomic)
// ============================================================================

import { getElementData } from '../core/periodic-data.js';
import { FastGeneralChemistryError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import { validateIntegerRange } from '../internal/validation/index.js';
import type {
  ElectronConfigEntity,
  PeriodicLocationResult,
  PeriodicTrendComparison,
  SpinArrow,
  SubshellOccupancy,
} from '../types/index.js';

interface SubshellSpec {
  readonly n: number;
  readonly l: number;
  readonly label: string;
  readonly capacity: number;
}

const KLECHKOWSKI_ORDER: readonly SubshellSpec[] = [
  { n: 1, l: 0, label: '1s', capacity: 2 },
  { n: 2, l: 0, label: '2s', capacity: 2 },
  { n: 2, l: 1, label: '2p', capacity: 6 },
  { n: 3, l: 0, label: '3s', capacity: 2 },
  { n: 3, l: 1, label: '3p', capacity: 6 },
  { n: 4, l: 0, label: '4s', capacity: 2 },
  { n: 3, l: 2, label: '3d', capacity: 10 },
  { n: 4, l: 1, label: '4p', capacity: 6 },
  { n: 5, l: 0, label: '5s', capacity: 2 },
  { n: 4, l: 2, label: '4d', capacity: 10 },
  { n: 5, l: 1, label: '5p', capacity: 6 },
  { n: 6, l: 0, label: '6s', capacity: 2 },
  { n: 4, l: 3, label: '4f', capacity: 14 },
  { n: 5, l: 2, label: '5d', capacity: 10 },
  { n: 6, l: 1, label: '6p', capacity: 6 },
  { n: 7, l: 0, label: '7s', capacity: 2 },
  { n: 5, l: 3, label: '5f', capacity: 14 },
  { n: 6, l: 2, label: '6d', capacity: 10 },
  { n: 7, l: 1, label: '7p', capacity: 6 },
];

// Ground-state Madelung/Klechkowski exceptions (neutral atoms)
const GROUND_EXCEPTIONS: Readonly<Record<number, Readonly<Record<string, number>>>> = {
  24: { '4s': 1, '3d': 5 }, // Cr
  29: { '4s': 1, '3d': 10 }, // Cu
  41: { '5s': 1, '4d': 4 }, // Nb
  42: { '5s': 1, '4d': 5 }, // Mo
  44: { '5s': 1, '4d': 7 }, // Ru
  45: { '5s': 1, '4d': 8 }, // Rh
  46: { '5s': 0, '4d': 10 }, // Pd
  47: { '5s': 1, '4d': 10 }, // Ag
  57: { '4f': 0, '5d': 1 }, // La
  58: { '4f': 1, '5d': 1 }, // Ce
  64: { '4f': 7, '5d': 1 }, // Gd
  78: { '6s': 1, '5d': 9 }, // Pt
  79: { '6s': 1, '5d': 10 }, // Au
  89: { '5f': 0, '6d': 1 }, // Ac
  90: { '5f': 0, '6d': 2 }, // Th
  91: { '5f': 2, '6d': 1 }, // Pa
  92: { '5f': 3, '6d': 1 }, // U
  93: { '5f': 4, '6d': 1 }, // Np
  96: { '5f': 7, '6d': 1 }, // Cm
  103: { '5f': 14, '6d': 0, '7p': 1 }, // Lr
};

const NOBLE_GASES: readonly { readonly z: number; readonly symbol: string }[] = [
  { z: 86, symbol: 'Rn' },
  { z: 54, symbol: 'Xe' },
  { z: 36, symbol: 'Kr' },
  { z: 18, symbol: 'Ar' },
  { z: 10, symbol: 'Ne' },
  { z: 2, symbol: 'He' },
];

const SHELL_NAMES = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'] as const;

const SUPERSCRIPT_MAP: Readonly<Record<string, string>> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

function toSuperscript(n: number): string {
  return String(n)
    .split('')
    .map((ch) => SUPERSCRIPT_MAP[ch] ?? ch)
    .join('');
}

function buildOrbitalBoxes(l: number, electrons: number): readonly (readonly SpinArrow[])[] {
  const numOrbitals = 2 * l + 1;
  const boxes: SpinArrow[][] = Array.from({ length: numOrbitals }, () => []);
  // Hund's rule: fill spin-up singly first, then pair with spin-down (Pauli)
  let remaining = electrons;
  for (let i = 0; i < numOrbitals && remaining > 0; i += 1) {
    boxes[i]!.push('up');
    remaining -= 1;
  }
  for (let i = 0; i < numOrbitals && remaining > 0; i += 1) {
    boxes[i]!.push('down');
    remaining -= 1;
  }
  return boxes;
}

function fillNeutralCounts(z: number): { counts: Map<string, number>; isException: boolean } {
  const counts = new Map<string, number>();
  let remaining = z;
  for (const sub of KLECHKOWSKI_ORDER) {
    if (remaining <= 0) break;
    const take = Math.min(remaining, sub.capacity);
    counts.set(sub.label, take);
    remaining -= take;
  }

  const override = GROUND_EXCEPTIONS[z];
  if (override) {
    for (const [label, val] of Object.entries(override)) {
      if (val === 0) {
        counts.delete(label);
      } else {
        counts.set(label, val);
      }
    }
    return { counts, isException: true };
  }
  return { counts, isException: false };
}

export function computeElectronConfiguration(
  atomicNumberOrSymbol: number | string,
  charge = 0,
): ElectronConfigEntity {
  const op = 'computeElectronConfiguration';
  const el = getElementData(atomicNumberOrSymbol);
  validateIntegerRange(charge, -4, Math.min(8, el.atomicNumber), op, 'charge');

  const totalElectrons = el.atomicNumber - charge;
  if (totalElectrons < 0 || totalElectrons > 118) {
    throw new FastGeneralChemistryError(
      'INVALID_INPUT',
      op,
      `Resulting electron count (${totalElectrons}) is out of valid range [0, 118].`,
      { field: 'charge', received: charge },
    );
  }

  let counts: Map<string, number>;
  let isException = false;

  if (charge === 0) {
    const res = fillNeutralCounts(el.atomicNumber);
    counts = res.counts;
    isException = res.isException;
  } else if (charge < 0) {
    // Anion: add electrons following Klechkowski order
    const res = fillNeutralCounts(totalElectrons);
    counts = res.counts;
    isException = false;
  } else {
    // Cation: start from neutral atom and remove electrons from highest principal quantum number n first (then highest l)
    const res = fillNeutralCounts(el.atomicNumber);
    counts = new Map(res.counts);
    isException = res.isException;
    let toRemove = charge;
    const removalOrder = [...KLECHKOWSKI_ORDER].sort((a, b) => (b.n !== a.n ? b.n - a.n : b.l - a.l));
    for (const sub of removalOrder) {
      if (toRemove <= 0) break;
      const present = counts.get(sub.label) ?? 0;
      if (present > 0) {
        const take = Math.min(present, toRemove);
        const left = present - take;
        if (left === 0) {
          counts.delete(sub.label);
        } else {
          counts.set(sub.label, left);
        }
        toRemove -= take;
      }
    }
  }

  // Sort occupied subshells in shell order (n ascending, then l ascending) for standard display
  const occupiedSpecs = KLECHKOWSKI_ORDER.filter((s) => (counts.get(s.label) ?? 0) > 0).sort((a, b) =>
    a.n !== b.n ? a.n - b.n : a.l - b.l,
  );

  // Determine last filled subshell in Klechkowski order
  const filledInEnergyOrder = KLECHKOWSKI_ORDER.filter((s) => (counts.get(s.label) ?? 0) > 0);
  const lastSubshell =
    filledInEnergyOrder.length > 0 ? filledInEnergyOrder[filledInEnergyOrder.length - 1]!.label : 'none';

  const subshells: SubshellOccupancy[] = occupiedSpecs.map((spec) => {
    const eCount = counts.get(spec.label) ?? 0;
    return {
      n: spec.n,
      l: spec.l,
      subshell: spec.label,
      capacity: spec.capacity,
      electrons: eCount,
      orbitals: buildOrbitalBoxes(spec.l, eCount),
    };
  });

  const fullNotation =
    subshells.length > 0
      ? subshells.map((s) => `${s.subshell}${toSuperscript(s.electrons)}`).join(' ')
      : '0';

  // Condensed notation using preceding noble gas core
  let condensedNotation = fullNotation;
  const noble = NOBLE_GASES.find((ng) => ng.z < totalElectrons);
  if (noble) {
    const coreCounts = fillNeutralCounts(noble.z).counts;
    const matchesCore = [...coreCounts.entries()].every(([lbl, cnt]) => (counts.get(lbl) ?? 0) >= cnt);
    if (matchesCore) {
      const outerParts = subshells
        .map((s) => {
          const coreAmt = coreCounts.get(s.subshell) ?? 0;
          const rem = s.electrons - coreAmt;
          return rem > 0 ? `${s.subshell}${toSuperscript(rem)}` : null;
        })
        .filter((x): x is string => x !== null);
      condensedNotation = outerParts.length > 0 ? `[${noble.symbol}] ${outerParts.join(' ')}` : `[${noble.symbol}]`;
    }
  }

  const maxN = subshells.reduce((acc, s) => Math.max(acc, s.n), 0);
  const shells: number[] = [];
  const shellLabels: { readonly shell: string; readonly n: number; readonly electrons: number }[] = [];
  for (let n = 1; n <= maxN; n += 1) {
    const sum = subshells.filter((s) => s.n === n).reduce((a, b) => a + b.electrons, 0);
    shells.push(sum);
    shellLabels.push({ shell: SHELL_NAMES[n - 1] ?? `n${n}`, n, electrons: sum });
  }

  const outermostElectrons = maxN > 0 ? (shells[maxN - 1] ?? 0) : 0;

  // Valence electrons: outermost s/p + partially filled (n-1)d for transition metals
  let valenceElectrons = outermostElectrons;
  if (el.block === 'd' && charge === 0 && maxN >= 4) {
    const dSub = subshells.find((s) => s.n === maxN - 1 && s.l === 2);
    if (dSub && dSub.electrons < 10) {
      valenceElectrons += dSub.electrons;
    }
  }

  const unpairedElectrons = subshells.reduce(
    (sum, s) => sum + s.orbitals.filter((box) => box.length === 1).length,
    0,
  );

  const chargeTag = charge === 0 ? '' : charge > 0 ? `_p${charge}` : `_m${Math.abs(charge)}`;

  return deepFreeze({
    kind: 'electron-config',
    id: `ec_${el.symbol}${chargeTag}`,
    atomicNumber: el.atomicNumber,
    symbol: el.symbol,
    charge,
    totalElectrons,
    isException,
    fullNotation,
    condensedNotation,
    shells,
    shellLabels,
    subshells,
    valenceElectrons,
    outermostElectrons,
    unpairedElectrons,
    lastSubshell,
    magneticProperty: unpairedElectrons > 0 ? 'paramagnetic' : 'diamagnetic',
  });
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function buildHighestOxideAndHydroxide(
  symbol: string,
  groupLabel: string,
  category: string,
): {
  highestOx: number | null;
  oxide: string | null;
  hydroxide: string | null;
  character: 'basic' | 'amphoteric' | 'acidic' | 'neutral';
} {
  if (category === 'noble-gas' || symbol === 'F' || symbol === 'O') {
    return { highestOx: null, oxide: null, hydroxide: null, character: 'neutral' };
  }

  const groupANum: Readonly<Record<string, number>> = {
    IA: 1,
    IIA: 2,
    IIIA: 3,
    IVA: 4,
    VA: 5,
    VIA: 6,
    VIIA: 7,
  };

  const valence = groupANum[groupLabel] ?? null;
  if (valence === null) {
    return { highestOx: null, oxide: null, hydroxide: null, character: 'basic' };
  }

  const g = gcd(valence, 2);
  const subEl = 2 / g;
  const subO = valence / g;
  const oxide = `${symbol}${subEl === 1 ? '' : subEl}O${subO === 1 ? '' : subO}`;

  let hydroxide: string;
  if (valence <= 3) {
    hydroxide = valence === 1 ? `${symbol}OH` : `${symbol}(OH)${valence}`;
  } else if (valence === 4) {
    hydroxide = `H2${symbol}O3`;
  } else if (valence === 5) {
    hydroxide = symbol === 'P' ? `H3${symbol}O4` : `H${symbol}O3`;
  } else if (valence === 6) {
    hydroxide = `H2${symbol}O4`;
  } else {
    hydroxide = `H${symbol}O4`;
  }

  let character: 'basic' | 'amphoteric' | 'acidic' | 'neutral' = 'basic';
  if (symbol === 'Be' || symbol === 'Al' || symbol === 'Zn' || symbol === 'Ga' || symbol === 'Sn' || symbol === 'Pb') {
    character = 'amphoteric';
  } else if (valence >= 4 || symbol === 'B' || symbol === 'H') {
    character = symbol === 'H' ? 'neutral' : 'acidic';
  }

  return { highestOx: valence, oxide, hydroxide, character };
}

export function locateInPeriodicTable(atomicNumberOrSymbol: number | string): PeriodicLocationResult {
  const el = getElementData(atomicNumberOrSymbol);
  let metallicType: 'metal' | 'nonmetal' | 'metalloid' | 'noble-gas';
  if (el.category === 'noble-gas') {
    metallicType = 'noble-gas';
  } else if (el.category === 'metalloid') {
    metallicType = 'metalloid';
  } else if (el.category === 'reactive-nonmetal' || el.category === 'halogen') {
    metallicType = 'nonmetal';
  } else {
    metallicType = 'metal';
  }

  const oxInfo = buildHighestOxideAndHydroxide(el.symbol, el.groupLabel, el.category);

  return deepFreeze({
    kind: 'periodic-location',
    atomicNumber: el.atomicNumber,
    symbol: el.symbol,
    nameVi: el.nameVi,
    cell: el.atomicNumber,
    period: el.period,
    group: el.group,
    groupLabel: el.groupLabel,
    block: el.block,
    category: el.category,
    metallicType,
    highestOxidationState: oxInfo.highestOx,
    highestOxideFormula: oxInfo.oxide,
    highestHydroxideFormula: oxInfo.hydroxide,
    oxideAcidBaseCharacter: oxInfo.character,
  });
}

export function comparePeriodicTrends(
  identifiers: readonly (number | string)[],
): PeriodicTrendComparison {
  const op = 'comparePeriodicTrends';
  if (!Array.isArray(identifiers) || identifiers.length < 2) {
    throw new FastGeneralChemistryError(
      'INVALID_INPUT',
      op,
      'Provide at least 2 elements to compare periodic trends.',
      { field: 'identifiers', expected: 'array of length >= 2', received: identifiers },
    );
  }

  const seen = new Set<number>();
  const records = identifiers.map((id) => {
    const el = getElementData(id);
    if (seen.has(el.atomicNumber)) {
      throw new FastGeneralChemistryError('DUPLICATE_ID', op, `Duplicate element "${el.symbol}" in comparison.`, {
        field: 'identifiers',
        received: el.symbol,
      });
    }
    seen.add(el.atomicNumber);
    const loc = locateInPeriodicTable(el.atomicNumber);
    return {
      symbol: el.symbol,
      atomicNumber: el.atomicNumber,
      period: el.period,
      group: el.group,
      atomicRadiusPm: el.atomicRadiusPm,
      electronegativity: el.electronegativity,
      firstIonizationKjMol: el.firstIonizationKjMol,
      oxideCharacter: loc.oxideAcidBaseCharacter,
    };
  });

  const radiusOrderAscending = [...records]
    .sort((a, b) => a.atomicRadiusPm - b.atomicRadiusPm)
    .map((r) => r.symbol);

  const electronegativityOrderAscending = [...records]
    .filter((r) => r.electronegativity !== null)
    .sort((a, b) => (a.electronegativity ?? 0) - (b.electronegativity ?? 0))
    .map((r) => r.symbol);

  const ionizationOrderAscending = [...records]
    .sort((a, b) => a.firstIonizationKjMol - b.firstIonizationKjMol)
    .map((r) => r.symbol);

  // Metallic character increases with atomic radius and decreases with electronegativity / ionization energy
  const metallicScore = (r: (typeof records)[number]): number =>
    r.atomicRadiusPm / 100 - (r.electronegativity ?? 2.0) * 0.8 - r.firstIonizationKjMol / 2000;

  const metallicCharacterOrderAscending = [...records]
    .sort((a, b) => metallicScore(a) - metallicScore(b))
    .map((r) => r.symbol);

  const nonmetallicCharacterOrderAscending = [...metallicCharacterOrderAscending].reverse();

  const summary = `Bán kính tăng dần: ${radiusOrderAscending.join(' < ')}; Độ âm điện tăng dần: ${
    electronegativityOrderAscending.length > 0 ? electronegativityOrderAscending.join(' < ') : 'N/A'
  }; Tính kim loại tăng dần: ${metallicCharacterOrderAscending.join(' < ')}.`;

  return deepFreeze({
    kind: 'periodic-trend-comparison',
    elements: records,
    radiusOrderAscending,
    electronegativityOrderAscending,
    ionizationOrderAscending,
    metallicCharacterOrderAscending,
    nonmetallicCharacterOrderAscending,
    summary,
  });
}
