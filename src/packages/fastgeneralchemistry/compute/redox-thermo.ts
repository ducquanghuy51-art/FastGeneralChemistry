// ============================================================================
// fastgeneralchemistry — Redox Balancing & Thermochemistry (compute/redox-thermo)
// ============================================================================

import {
  BOND_ENERGIES,
  getElementData,
  parseChemicalFormula,
  STANDARD_ENTHALPIES,
} from '../core/periodic-data.js';
import { FastGeneralChemistryError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import { validateFinite, validateNonEmptyString, validatePositive } from '../internal/validation/index.js';
import type {
  BalancedRedoxResult,
  BigRat,
  EnthalpyReactionResult,
  EquationSpecies,
  OxidationStateResult,
  RedoxHalfReaction,
} from '../types/index.js';

// ============================================================================
// Exact BigInt Rational Arithmetic (BigRat) for deterministic equation solving
// ============================================================================

function absBig(a: bigint): bigint {
  return a < 0n ? -a : a;
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = absBig(a);
  let y = absBig(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

function lcmBig(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n;
  return absBig((a / gcdBig(a, b)) * b);
}

function makeRat(num: bigint, den = 1n): BigRat {
  if (den === 0n) {
    throw new FastGeneralChemistryError('COMPUTATION_FAILED', 'BigRat', 'Division by zero in rational arithmetic.');
  }
  const sign = den < 0n ? -1n : 1n;
  const n = num * sign;
  const d = absBig(den);
  const g = gcdBig(n, d);
  return { num: n / g, den: d / g };
}

function addRat(a: BigRat, b: BigRat): BigRat {
  return makeRat(a.num * b.den + b.num * a.den, a.den * b.den);
}

function subRat(a: BigRat, b: BigRat): BigRat {
  return makeRat(a.num * b.den - b.num * a.den, a.den * b.den);
}

function mulRat(a: BigRat, b: BigRat): BigRat {
  return makeRat(a.num * b.num, a.den * b.den);
}

function divRat(a: BigRat, b: BigRat): BigRat {
  return makeRat(a.num * b.den, a.den * b.num);
}

function ratToNumber(r: BigRat): number {
  return Number(r.num) / Number(r.den);
}

function formatOxState(val: number): string {
  if (Math.abs(val) < 1e-9) return '0';
  const rounded = Number.isInteger(val) ? String(val) : val.toFixed(2).replace(/\.?0+$/, '');
  return val > 0 ? `+${rounded}` : rounded;
}

// ============================================================================
// Oxidation State Calculator
// ============================================================================

const GROUP_1_METALS = new Set(['Li', 'Na', 'K', 'Rb', 'Cs', 'Fr']);
const GROUP_2_METALS = new Set(['Be', 'Mg', 'Ca', 'Sr', 'Ba', 'Ra']);
const FIXED_METALS: Readonly<Record<string, number>> = {
  Al: 3,
  Zn: 2,
  Ag: 1,
  Cd: 2,
};

export function computeOxidationStates(formula: string, overrideCharge?: number): OxidationStateResult {
  const op = 'computeOxidationStates';
  const clean = validateNonEmptyString(formula, op, 'formula');
  const parsed = parseChemicalFormula(clean);
  const totalCharge = overrideCharge !== undefined ? overrideCharge : parsed.charge;
  const elements = Object.keys(parsed.counts);

  const exact: Record<string, BigRat> = {};

  if (elements.length === 1) {
    const sym = elements[0]!;
    const count = parsed.counts[sym]!;
    exact[sym] = makeRat(BigInt(totalCharge), BigInt(count));
  } else {
    // Special well-known peroxides, superoxides, FeS2, OF2, hydrides
    const base = parsed.baseFormula;
    if (base === 'H2O2' || base === 'Na2O2' || base === 'BaO2') {
      exact['O'] = makeRat(-1n);
    } else if (base === 'KO2') {
      exact['K'] = makeRat(1n);
      exact['O'] = makeRat(-1n, 2n);
    } else if (base === 'OF2') {
      exact['F'] = makeRat(-1n);
      exact['O'] = makeRat(2n);
    } else if (base === 'FeS2') {
      exact['Fe'] = makeRat(2n);
      exact['S'] = makeRat(-1n);
    } else if (base === 'Fe3O4') {
      exact['O'] = makeRat(-2n);
      exact['Fe'] = makeRat(8n, 3n);
    }

    // Standard IUPAC priority rules for remaining elements
    const remaining = (): string[] => elements.filter((el) => exact[el] === undefined);

    for (const el of remaining()) {
      if (el === 'F') exact[el] = makeRat(-1n);
      else if (GROUP_1_METALS.has(el)) exact[el] = makeRat(1n);
      else if (GROUP_2_METALS.has(el)) exact[el] = makeRat(2n);
      else if (FIXED_METALS[el] !== undefined) exact[el] = makeRat(BigInt(FIXED_METALS[el]!));
    }

    // Hydrogen: -1 in binary metal hydrides, +1 otherwise
    if (exact['H'] === undefined && parsed.counts['H'] !== undefined && remaining().length > 1) {
      const onlyMetalWithH =
        elements.length === 2 &&
        elements.some((el) => el !== 'H' && (GROUP_1_METALS.has(el) || GROUP_2_METALS.has(el) || el === 'Al'));
      exact['H'] = makeRat(onlyMetalWithH ? -1n : 1n);
    }

    // Oxygen: -2 unless solved already
    if (exact['O'] === undefined && parsed.counts['O'] !== undefined && remaining().length > 1) {
      exact['O'] = makeRat(-2n);
    }

    // Halogens Cl, Br, I: -1 if combined with metals/H and no O
    if (remaining().length > 1 && parsed.counts['O'] === undefined) {
      for (const hal of ['Cl', 'Br', 'I']) {
        if (exact[hal] === undefined && parsed.counts[hal] !== undefined && remaining().length > 1) {
          exact[hal] = makeRat(-1n);
        }
      }
    }

    // Common polyatomic anions in ternary salts e.g. FeSO4, Cu(NO3)2, Fe2(SO4)3, K2Cr2O7, KMnO4
    if (remaining().length === 2) {
      const rem = remaining();
      if (parsed.counts['O'] !== undefined) {
        if (rem.includes('N') && base.includes('NO3')) {
          exact['N'] = makeRat(5n);
        } else if (rem.includes('S') && base.includes('SO4')) {
          exact['S'] = makeRat(6n);
        } else if (rem.includes('S') && base.includes('SO3')) {
          exact['S'] = makeRat(4n);
        } else if (rem.includes('C') && base.includes('CO3')) {
          exact['C'] = makeRat(4n);
        } else if (rem.includes('P') && base.includes('PO4')) {
          exact['P'] = makeRat(5n);
        }
      }
    }

    // Solve final unknown by charge balance
    const remFinal = remaining();
    if (remFinal.length === 1) {
      const unk = remFinal[0]!;
      let knownSum = makeRat(0n);
      for (const [el, val] of Object.entries(exact)) {
        knownSum = addRat(knownSum, mulRat(val, makeRat(BigInt(parsed.counts[el]!))));
      }
      const rhs = subRat(makeRat(BigInt(totalCharge)), knownSum);
      exact[unk] = divRat(rhs, makeRat(BigInt(parsed.counts[unk]!)));
    } else if (remFinal.length > 1) {
      // Fallback: assign most electronegative remaining its minimum common oxidation state, solve last
      const sortedByChi = [...remFinal].sort(
        (a, b) => (getElementData(b).electronegativity ?? 2) - (getElementData(a).electronegativity ?? 2),
      );
      for (let i = 0; i < sortedByChi.length - 1; i += 1) {
        const el = sortedByChi[i]!;
        const common = getElementData(el).commonOxidationStates;
        exact[el] = makeRat(BigInt(common[0] ?? 0));
      }
      const last = sortedByChi[sortedByChi.length - 1]!;
      let knownSum = makeRat(0n);
      for (const [el, val] of Object.entries(exact)) {
        knownSum = addRat(knownSum, mulRat(val, makeRat(BigInt(parsed.counts[el]!))));
      }
      exact[last] = divRat(subRat(makeRat(BigInt(totalCharge)), knownSum), makeRat(BigInt(parsed.counts[last]!)));
    }
  }

  const states: Record<string, number> = {};
  const breakdown = elements.map((symbol) => {
    const r = exact[symbol]!;
    const numVal = Number(ratToNumber(r).toFixed(4));
    states[symbol] = numVal;
    return {
      symbol,
      count: parsed.counts[symbol]!,
      oxidationState: numVal,
      display: `${symbol}: ${formatOxState(numVal)}`,
    };
  });

  return deepFreeze({
    kind: 'oxidation-states',
    formula: clean,
    totalCharge,
    states,
    exactStates: exact,
    breakdown,
  });
}

// ============================================================================
// Automatic Redox Equation Balancer (Exact Rational Nullspace + Electron Bookkeeping)
// ============================================================================

function computeNullspaceBasisVector(matrix: BigRat[][], numCols: number): readonly bigint[] | null {
  const numRows = matrix.length;
  const A = matrix.map((row) => row.map((v) => ({ ...v })));
  const pivotCols: number[] = [];
  let row = 0;

  for (let col = 0; col < numCols && row < numRows; col += 1) {
    let pivot = -1;
    for (let r = row; r < numRows; r += 1) {
      if (A[r]![col]!.num !== 0n) {
        pivot = r;
        break;
      }
    }
    if (pivot === -1) continue;

    // Swap rows
    const tmp = A[row]!;
    A[row] = A[pivot]!;
    A[pivot] = tmp;

    // Normalize pivot row
    const pivotVal = A[row]![col]!;
    for (let c = col; c < numCols; c += 1) {
      A[row]![c] = divRat(A[row]![c]!, pivotVal);
    }

    // Eliminate column in all other rows
    for (let r = 0; r < numRows; r += 1) {
      if (r === row) continue;
      const factor = A[r]![col]!;
      if (factor.num === 0n) continue;
      for (let c = col; c < numCols; c += 1) {
        A[r]![c] = subRat(A[r]![c]!, mulRat(factor, A[row]![c]!));
      }
    }

    pivotCols.push(col);
    row += 1;
  }

  const pivotSet = new Set(pivotCols);
  const freeCols: number[] = [];
  for (let c = 0; c < numCols; c += 1) {
    if (!pivotSet.has(c)) freeCols.push(c);
  }

  if (freeCols.length !== 1) {
    return null;
  }

  const freeCol = freeCols[0]!;
  const vec: BigRat[] = Array.from({ length: numCols }, () => makeRat(0n));
  vec[freeCol] = makeRat(1n);

  for (let r = 0; r < pivotCols.length; r += 1) {
    const pCol = pivotCols[r]!;
    const coeff = A[r]![freeCol]!;
    vec[pCol] = makeRat(-coeff.num, coeff.den);
  }

  // Convert rational vector to smallest positive integers
  let commonDen = 1n;
  for (const v of vec) {
    commonDen = lcmBig(commonDen, v.den);
  }

  let ints = vec.map((v) => (v.num * commonDen) / v.den);
  if (ints[0]! < 0n) {
    ints = ints.map((x) => -x);
  }

  if (ints.some((x) => x <= 0n)) {
    return null;
  }

  let commonGcd = ints[0]!;
  for (let i = 1; i < ints.length; i += 1) {
    commonGcd = gcdBig(commonGcd, ints[i]!);
  }

  return ints.map((x) => x / commonGcd);
}

function splitEquationString(eq: string, op: string): {
  reactants: string[];
  products: string[];
} {
  const arrowMatch = /\s*(?:->|→|⇌|<=>|=)\s*/.exec(eq);
  if (!arrowMatch) {
    throw new FastGeneralChemistryError(
      'PARSE_ERROR',
      op,
      `Equation "${eq}" must contain a reaction arrow (->, →, or =).`,
      { field: 'equation', received: eq },
    );
  }

  const lhs = eq.slice(0, arrowMatch.index).trim();
  const rhs = eq.slice(arrowMatch.index + arrowMatch[0].length).trim();

  const splitSide = (side: string): string[] =>
    side
      .split(/\s+\+\s+/)
      .map((token) => token.trim().replace(/^\d+\s*/, ''))
      .filter((t) => t.length > 0);

  const reactants = splitSide(lhs);
  const products = splitSide(rhs);

  if (reactants.length === 0 || products.length === 0) {
    throw new FastGeneralChemistryError('PARSE_ERROR', op, `Missing reactants or products in "${eq}".`);
  }
  return { reactants, products };
}

export function balanceRedoxEquation(
  equation: string,
  options?: { readonly medium?: 'neutral' | 'acidic' | 'basic' | undefined },
): BalancedRedoxResult {
  const op = 'balanceRedoxEquation';
  const cleanEq = validateNonEmptyString(equation, op, 'equation');
  const { reactants: rawReactants, products: rawProducts } = splitEquationString(cleanEq, op);

  const reactantsList = [...rawReactants];
  const productsList = [...rawProducts];

  const allSpeciesNames = (): readonly string[] => [...reactantsList, ...productsList];

  // Auto-detect medium from species if not specified
  const detectedMedium: 'neutral' | 'acidic' | 'basic' =
    options?.medium ??
    (allSpeciesNames().some((s) => s === 'H+' || s === 'H2SO4' || s === 'HCl' || s === 'HNO3')
      ? 'acidic'
      : allSpeciesNames().some((s) => s === 'OH-' || s === 'NaOH' || s === 'KOH')
        ? 'basic'
        : 'neutral');

  const tryBalance = (lhsNames: readonly string[], rhsNames: readonly string[]): readonly bigint[] | null => {
    const parsedL = lhsNames.map((f) => parseChemicalFormula(f));
    const parsedR = rhsNames.map((f) => parseChemicalFormula(f));
    const elSet = new Set<string>();
    for (const p of [...parsedL, ...parsedR]) {
      for (const el of Object.keys(p.counts)) elSet.add(el);
    }
    const elements = [...elSet];
    const numCols = lhsNames.length + rhsNames.length;
    const matrix: BigRat[][] = [];

    for (const el of elements) {
      const row: BigRat[] = [];
      for (const p of parsedL) row.push(makeRat(BigInt(p.counts[el] ?? 0)));
      for (const p of parsedR) row.push(makeRat(-BigInt(p.counts[el] ?? 0)));
      matrix.push(row);
    }

    // Charge conservation row
    const chargeRow: BigRat[] = [];
    for (const p of parsedL) chargeRow.push(makeRat(BigInt(p.charge)));
    for (const p of parsedR) chargeRow.push(makeRat(-BigInt(p.charge)));
    if (chargeRow.some((r) => r.num !== 0n)) {
      matrix.push(chargeRow);
    }

    return computeNullspaceBasisVector(matrix, numCols);
  };

  let coeffs = tryBalance(reactantsList, productsList);

  // If ionic redox equation is missing H+/OH-/H2O in acidic or basic medium, auto-append them
  if (!coeffs && (detectedMedium === 'acidic' || detectedMedium === 'basic')) {
    const ion = detectedMedium === 'acidic' ? 'H+' : 'OH-';
    const candidates: readonly (readonly [string[], string[]])[] = [
      [[...reactantsList, ion], [...productsList, 'H2O']],
      [[...reactantsList, 'H2O'], [...productsList, ion]],
      [[...reactantsList, ion, 'H2O'], [...productsList]],
      [[...reactantsList], [...productsList, ion, 'H2O']],
    ];
    for (const [cL, cR] of candidates) {
      const attempt = tryBalance(cL, cR);
      if (attempt) {
        reactantsList.length = 0;
        reactantsList.push(...cL);
        productsList.length = 0;
        productsList.push(...cR);
        coeffs = attempt;
        break;
      }
    }
  }

  if (!coeffs) {
    throw new FastGeneralChemistryError(
      'COMPUTATION_FAILED',
      op,
      `Could not find a unique positive integer balance for equation "${equation}". Check species or medium.`,
      { field: 'equation', received: equation },
    );
  }

  const reactants: EquationSpecies[] = reactantsList.map((formula, idx) => ({
    formula,
    coefficient: Number(coeffs![idx]!),
    charge: parseChemicalFormula(formula).charge,
  }));

  const products: EquationSpecies[] = productsList.map((formula, idx) => ({
    formula,
    coefficient: Number(coeffs![reactantsList.length + idx]!),
    charge: parseChemicalFormula(formula).charge,
  }));

  // Analyze oxidation state changes for redox electron balance summary
  const rOx = reactants.map((r) => ({ species: r, ox: computeOxidationStates(r.formula) }));
  const pOx = products.map((p) => ({ species: p, ox: computeOxidationStates(p.formula) }));

  const halfReactions: RedoxHalfReaction[] = [];
  let reducingAgent: string | null = null;
  let oxidizingAgent: string | null = null;
  let totalOxElectrons = 0;

  const allElements = new Set<string>();
  for (const item of [...rOx, ...pOx]) {
    for (const el of Object.keys(item.ox.states)) allElements.add(el);
  }

  for (const el of allElements) {
    const rStates = rOx
      .filter((item) => item.ox.states[el] !== undefined)
      .map((item) => ({
        formula: item.species.formula,
        coeff: item.species.coefficient,
        atoms: parseChemicalFormula(item.species.formula).counts[el] ?? 0,
        state: item.ox.states[el]!,
      }));
    const pStates = pOx
      .filter((item) => item.ox.states[el] !== undefined)
      .map((item) => ({
        formula: item.species.formula,
        coeff: item.species.coefficient,
        atoms: parseChemicalFormula(item.species.formula).counts[el] ?? 0,
        state: item.ox.states[el]!,
      }));

    for (const rs of rStates) {
      for (const ps of pStates) {
        const diff = Number((ps.state - rs.state).toFixed(4));
        if (Math.abs(diff) > 1e-6) {
          const isOx = diff > 0;
          const ePerAtom = Math.abs(diff);
          const countTransferred = Math.min(rs.coeff * rs.atoms, ps.coeff * ps.atoms);
          const totalE = Number((ePerAtom * countTransferred).toFixed(4));
          if (isOx) {
            reducingAgent = reducingAgent ?? rs.formula;
            totalOxElectrons += totalE;
          } else {
            oxidizingAgent = oxidizingAgent ?? rs.formula;
          }
          halfReactions.push({
            element: el,
            fromState: rs.state,
            toState: ps.state,
            electronsTransferred: ePerAtom,
            role: isOx ? 'oxidation' : 'reduction',
            factor: countTransferred,
            display: isOx
              ? `${el}(${formatOxState(rs.state)}) → ${el}(${formatOxState(ps.state)}) + ${ePerAtom}e⁻  [×${countTransferred}]`
              : `${el}(${formatOxState(rs.state)}) + ${ePerAtom}e⁻ → ${el}(${formatOxState(ps.state)})  [×${countTransferred}]`,
          });
        }
      }
    }
  }

  const isRedox = halfReactions.length > 0;
  const isDisproportionation =
    isRedox && reducingAgent !== null && oxidizingAgent !== null && reducingAgent === oxidizingAgent;

  const fmt = (list: readonly EquationSpecies[]): string =>
    list.map((s) => `${s.coefficient === 1 ? '' : s.coefficient}${s.formula}`).join(' + ');

  return deepFreeze({
    kind: 'balanced-redox',
    inputEquation: cleanEq,
    balancedEquation: `${fmt(reactants)} → ${fmt(products)}`,
    medium: detectedMedium,
    isRedox,
    isDisproportionation,
    reducingAgent,
    oxidizingAgent,
    totalElectronsTransferred: Math.round(totalOxElectrons),
    halfReactions,
    reactants,
    products,
  });
}

// ============================================================================
// Thermochemistry: ΔrH°298 via Formation Enthalpies, Bond Energies, or Hess's Law
// ============================================================================

export type EnthalpyInput =
  | {
      readonly method: 'formation';
      readonly reactants: readonly { readonly species: string; readonly coefficient: number; readonly deltaHfKj?: number | undefined }[];
      readonly products: readonly { readonly species: string; readonly coefficient: number; readonly deltaHfKj?: number | undefined }[];
      readonly molesReacted?: number | undefined;
    }
  | {
      readonly method: 'bond-energy';
      readonly brokenBonds: readonly { readonly bond: string; readonly count: number; readonly energyKj?: number | undefined }[];
      readonly formedBonds: readonly { readonly bond: string; readonly count: number; readonly energyKj?: number | undefined }[];
      readonly molesReacted?: number | undefined;
    }
  | {
      readonly method: 'hess';
      readonly steps: readonly { readonly label: string; readonly deltaHKj: number; readonly multiplier?: number | undefined }[];
      readonly molesReacted?: number | undefined;
    };

export function computeReactionEnthalpy(input: EnthalpyInput): EnthalpyReactionResult {
  const op = 'computeReactionEnthalpy';
  const molesReacted =
    input.molesReacted !== undefined ? validatePositive(input.molesReacted, op, 'molesReacted') : 1;

  let deltaH = 0;
  const steps: string[] = [];
  let formulaDisplay = '';

  if (input.method === 'formation') {
    let sumProd = 0;
    let sumReact = 0;
    for (const p of input.products) {
      const coeff = validatePositive(p.coefficient, op, 'products.coefficient');
      const dh = p.deltaHfKj ?? STANDARD_ENTHALPIES[p.species];
      if (dh === undefined) {
        throw new FastGeneralChemistryError(
          'NOT_FOUND',
          op,
          `Missing ΔfH°298 for product "${p.species}". Provide deltaHfKj explicitly.`,
          { field: 'products', received: p.species },
        );
      }
      sumProd += coeff * dh;
      steps.push(`Sản phẩm: ${coeff} × ΔfH°(${p.species}) = ${coeff} × (${dh}) = ${(coeff * dh).toFixed(2)} kJ`);
    }
    for (const r of input.reactants) {
      const coeff = validatePositive(r.coefficient, op, 'reactants.coefficient');
      const dh = r.deltaHfKj ?? STANDARD_ENTHALPIES[r.species];
      if (dh === undefined) {
        throw new FastGeneralChemistryError(
          'NOT_FOUND',
          op,
          `Missing ΔfH°298 for reactant "${r.species}". Provide deltaHfKj explicitly.`,
          { field: 'reactants', received: r.species },
        );
      }
      sumReact += coeff * dh;
      steps.push(`Chất đầu: ${coeff} × ΔfH°(${r.species}) = ${coeff} × (${dh}) = ${(coeff * dh).toFixed(2)} kJ`);
    }
    deltaH = sumProd - sumReact;
    formulaDisplay = `ΔrH°₂₉₈ = ΣΔfH°(sản phẩm) − ΣΔfH°(chất đầu) = ${sumProd.toFixed(2)} − (${sumReact.toFixed(2)}) = ${deltaH.toFixed(2)} kJ`;
  } else if (input.method === 'bond-energy') {
    let sumBroken = 0;
    let sumFormed = 0;
    for (const b of input.brokenBonds) {
      const count = validatePositive(b.count, op, 'brokenBonds.count');
      const eb = b.energyKj ?? BOND_ENERGIES[b.bond];
      if (eb === undefined) {
        throw new FastGeneralChemistryError('NOT_FOUND', op, `Unknown bond energy for "${b.bond}".`, {
          field: 'brokenBonds',
          received: b.bond,
        });
      }
      sumBroken += count * eb;
      steps.push(`Liên kết bị phá vỡ: ${count} × Eb(${b.bond}) = ${count} × ${eb} = ${(count * eb).toFixed(2)} kJ`);
    }
    for (const b of input.formedBonds) {
      const count = validatePositive(b.count, op, 'formedBonds.count');
      const eb = b.energyKj ?? BOND_ENERGIES[b.bond];
      if (eb === undefined) {
        throw new FastGeneralChemistryError('NOT_FOUND', op, `Unknown bond energy for "${b.bond}".`, {
          field: 'formedBonds',
          received: b.bond,
        });
      }
      sumFormed += count * eb;
      steps.push(`Liên kết hình thành: ${count} × Eb(${b.bond}) = ${count} × ${eb} = ${(count * eb).toFixed(2)} kJ`);
    }
    deltaH = sumBroken - sumFormed;
    formulaDisplay = `ΔrH°₂₉₈ = ΣEb(chất đầu) − ΣEb(sản phẩm) = ${sumBroken.toFixed(2)} − ${sumFormed.toFixed(2)} = ${deltaH.toFixed(2)} kJ`;
  } else {
    if (!Array.isArray(input.steps) || input.steps.length === 0) {
      throw new FastGeneralChemistryError('MISSING_FIELD', op, 'Hess law requires at least one step.', {
        field: 'steps',
      });
    }
    for (const st of input.steps) {
      const mult = st.multiplier !== undefined ? validateFinite(st.multiplier, op, 'multiplier') : 1;
      const dh = validateFinite(st.deltaHKj, op, 'deltaHKj');
      const contrib = mult * dh;
      deltaH += contrib;
      steps.push(`${st.label}: (${mult}) × (${dh} kJ) = ${contrib.toFixed(2)} kJ`);
    }
    formulaDisplay = `ΔrH°₂₉₈ (Định luật Hess) = Σ(c_i · ΔH_i) = ${deltaH.toFixed(2)} kJ`;
  }

  const roundedDeltaH = Number(deltaH.toFixed(3));
  const heatTransferredKj = Number((roundedDeltaH * molesReacted).toFixed(3));
  const reactionType =
    roundedDeltaH < -1e-6 ? 'exothermic' : roundedDeltaH > 1e-6 ? 'endothermic' : 'thermoneutral';

  return deepFreeze({
    kind: 'reaction-enthalpy',
    method: input.method,
    deltaH298Kj: roundedDeltaH,
    reactionType,
    molesReacted,
    heatTransferredKj,
    formulaDisplay,
    steps,
  });
}
