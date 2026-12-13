// ============================================================================
// fastgeneralchemistry — Kinetics, Equilibrium & Aqueous pH
// ============================================================================

import { ACID_BASE_CONSTANTS, CHEMISTRY_CONSTANTS } from '../core/periodic-data.js';
import { FastGeneralChemistryError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import {
  validateFinite,
  validateNonNegative,
  validatePositive,
} from '../internal/validation/index.js';
import type {
  AqueousPhResult,
  ChemicalEquilibriumResult,
  IceRow,
  LeChatelierResult,
  ReactionRateResult,
  TitrationCurveResult,
  TitrationPoint,
} from '../types/index.js';

// ============================================================================
// 1. Reaction Kinetics (Average, Rate Law, Van't Hoff, Arrhenius)
// ============================================================================

export type ReactionRateInput =
  | {
      readonly mode: 'average';
      readonly initialConcentrationM: number;
      readonly finalConcentrationM: number;
      readonly deltaTimeSeconds: number;
      readonly stoichiometricCoeff?: number | undefined;
    }
  | {
      readonly mode: 'rate-law';
      readonly rateConstantK: number;
      readonly reactants: readonly { readonly name: string; readonly concentrationM: number; readonly order: number }[];
    }
  | {
      readonly mode: 'vant-hoff';
      readonly rateAtT1: number;
      readonly gamma: number;
      readonly t1C: number;
      readonly t2C: number;
    }
  | {
      readonly mode: 'arrhenius';
      readonly preExponentialA?: number | undefined;
      readonly activationEnergyKj: number;
      readonly temperature1K: number;
      readonly temperature2K?: number | undefined;
      readonly k1?: number | undefined;
    };

export function computeReactionRate(input: ReactionRateInput): ReactionRateResult {
  const op = 'computeReactionRate';

  if (input.mode === 'average') {
    const c1 = validateNonNegative(input.initialConcentrationM, op, 'initialConcentrationM');
    const c2 = validateNonNegative(input.finalConcentrationM, op, 'finalConcentrationM');
    const dt = validatePositive(input.deltaTimeSeconds, op, 'deltaTimeSeconds');
    const coeff =
      input.stoichiometricCoeff !== undefined
        ? validatePositive(input.stoichiometricCoeff, op, 'stoichiometricCoeff')
        : 1;
    const v = Math.abs(c2 - c1) / (coeff * dt);
    const val = Number(v.toPrecision(6));
    return deepFreeze({
      kind: 'reaction-rate',
      mode: 'average',
      rate: { value: val, unit: 'M/s', display: `v_tb = ${val} M/s` },
      factorNotes: [
        `ΔC = |${c2} - ${c1}| = ${Math.abs(c2 - c1).toFixed(4)} M trong Δt = ${dt} s (hệ số tỉ lượng ${coeff}).`,
        'Tốc độ trung bình phản ứng giảm dần theo thời gian khi nồng độ chất tham gia giảm.',
      ],
    });
  }

  if (input.mode === 'rate-law') {
    const k = validatePositive(input.rateConstantK, op, 'rateConstantK');
    if (!Array.isArray(input.reactants) || input.reactants.length === 0) {
      throw new FastGeneralChemistryError('MISSING_FIELD', op, 'reactants array cannot be empty.');
    }
    let v = k;
    let totalOrder = 0;
    const parts: string[] = [];
    for (const r of input.reactants) {
      const c = validateNonNegative(r.concentrationM, op, `reactants.${r.name}.concentrationM`);
      const ord = validateNonNegative(r.order, op, `reactants.${r.name}.order`);
      v *= Math.pow(c, ord);
      totalOrder += ord;
      parts.push(`[${r.name}]^${ord}`);
    }
    const val = Number(v.toPrecision(6));
    return deepFreeze({
      kind: 'reaction-rate',
      mode: 'rate-law',
      rate: { value: val, unit: 'M/s', display: `v = ${val} M/s` },
      rateConstant: k,
      orderTotal: totalOrder,
      factorNotes: [
        `Biểu thức định luật tác dụng khối lượng: v = k·${parts.join('·')} (bậc tổng = ${totalOrder}).`,
        'Tăng nồng độ chất phản ứng hoặc áp suất (với chất khí) làm tăng tần số va chạm có hiệu quả.',
      ],
    });
  }

  if (input.mode === 'vant-hoff') {
    const v1 = validatePositive(input.rateAtT1, op, 'rateAtT1');
    const gamma = validatePositive(input.gamma, op, 'gamma');
    const t1 = validateFinite(input.t1C, op, 't1C');
    const t2 = validateFinite(input.t2C, op, 't2C');
    const ratio = Math.pow(gamma, (t2 - t1) / 10);
    const v2 = v1 * ratio;
    const val = Number(v2.toPrecision(6));
    const ratioRounded = Number(ratio.toPrecision(6));
    return deepFreeze({
      kind: 'reaction-rate',
      mode: 'vant-hoff',
      rate: { value: val, unit: 'M/s', display: `v₂ = ${val} M/s (×${ratioRounded})` },
      rateRatio: ratioRounded,
      factorNotes: [
        `Quy tắc Van't Hoff: v₂/v₁ = γ^((T₂−T₁)/10) = ${gamma}^((${t2}−${t1})/10) = ${ratioRounded}.`,
        'Mỗi khi tăng nhiệt độ thêm 10 °C, tốc độ phản ứng tăng lên γ lần (thường 2–4 lần).',
      ],
    });
  }

  // Arrhenius mode
  const eaKj = validatePositive(input.activationEnergyKj, op, 'activationEnergyKj');
  const eaJ = eaKj * 1000;
  const t1 = validatePositive(input.temperature1K, op, 'temperature1K');

  if (input.temperature2K !== undefined) {
    const t2 = validatePositive(input.temperature2K, op, 'temperature2K');
    const lnRatio = (-eaJ / CHEMISTRY_CONSTANTS.R) * (1 / t2 - 1 / t1);
    const ratio = Math.exp(lnRatio);
    const k1 = input.k1 !== undefined ? validatePositive(input.k1, op, 'k1') : 1;
    const k2 = k1 * ratio;
    const val = Number(k2.toPrecision(6));
    const ratioRounded = Number(ratio.toPrecision(6));
    return deepFreeze({
      kind: 'reaction-rate',
      mode: 'arrhenius',
      rate: { value: val, display: `k₂ = ${val} (k₂/k₁ = ${ratioRounded})` },
      rateRatio: ratioRounded,
      rateConstant: val,
      factorNotes: [
        `Phương trình Arrhenius: ln(k₂/k₁) = -(Ea/R)·(1/T₂ − 1/T₁) = ${lnRatio.toFixed(4)}.`,
        'Chất xúc tác làm giảm năng lượng hoạt hóa Ea, nhờ đó tăng hằng số tốc độ k mà không bị tiêu hao.',
      ],
    });
  }

  const A = input.preExponentialA !== undefined ? validatePositive(input.preExponentialA, op, 'preExponentialA') : 1e10;
  const k = A * Math.exp(-eaJ / (CHEMISTRY_CONSTANTS.R * t1));
  const val = Number(k.toPrecision(6));
  return deepFreeze({
    kind: 'reaction-rate',
    mode: 'arrhenius',
    rate: { value: val, display: `k = ${val}` },
    rateConstant: val,
    factorNotes: [
      `k = A·exp(-Ea/(R·T)) tại T = ${t1} K, Ea = ${eaKj} kJ/mol.`,
      'Ea càng nhỏ hoặc T càng cao thì số phân tử hoạt động có năng lượng ≥ Ea càng lớn.',
    ],
  });
}

// ============================================================================
// 2. Chemical Equilibrium (Kc, Kp, Q, ICE Table Solver) & Le Chatelier
// ============================================================================

export interface EquilibriumSpeciesSpec {
  readonly species: string;
  readonly coefficient: number;
  readonly initialM: number;
  readonly isGas?: boolean | undefined;
}

export interface ChemicalEquilibriumInput {
  readonly reactants: readonly EquilibriumSpeciesSpec[];
  readonly products: readonly EquilibriumSpeciesSpec[];
  readonly kc: number;
  readonly temperatureK?: number | undefined;
}

export function computeChemicalEquilibrium(input: ChemicalEquilibriumInput): ChemicalEquilibriumResult {
  const op = 'computeChemicalEquilibrium';
  const kc = validatePositive(input.kc, op, 'kc');
  const tempK =
    input.temperatureK !== undefined
      ? validatePositive(input.temperatureK, op, 'temperatureK')
      : CHEMISTRY_CONSTANTS.T_0;

  if (!Array.isArray(input.reactants) || input.reactants.length === 0) {
    throw new FastGeneralChemistryError('MISSING_FIELD', op, 'reactants must be non-empty.');
  }
  if (!Array.isArray(input.products) || input.products.length === 0) {
    throw new FastGeneralChemistryError('MISSING_FIELD', op, 'products must be non-empty.');
  }

  const reactants = input.reactants.map((r) => ({
    species: r.species,
    coefficient: validatePositive(r.coefficient, op, `reactants.${r.species}.coefficient`),
    initialM: validateNonNegative(r.initialM, op, `reactants.${r.species}.initialM`),
    isGas: r.isGas ?? true,
  }));
  const products = input.products.map((p) => ({
    species: p.species,
    coefficient: validatePositive(p.coefficient, op, `products.${p.species}.coefficient`),
    initialM: validateNonNegative(p.initialM, op, `products.${p.species}.initialM`),
    isGas: p.isGas ?? true,
  }));

  const deltaN =
    products.filter((p) => p.isGas).reduce((s, p) => s + p.coefficient, 0) -
    reactants.filter((r) => r.isGas).reduce((s, r) => s + r.coefficient, 0);

  // Kp (in bar) = Kc * (R_L_BAR * T)^deltaN
  const kp = Number((kc * Math.pow(CHEMISTRY_CONSTANTS.R_L_BAR * tempK, deltaN)).toPrecision(6));

  const evalQ = (x: number): number => {
    let num = 1;
    let den = 1;
    for (const p of products) {
      const c = p.initialM + p.coefficient * x;
      if (c < 0) return -1;
      num *= Math.pow(c, p.coefficient);
    }
    for (const r of reactants) {
      const c = r.initialM - r.coefficient * x;
      if (c <= 0) return Number.POSITIVE_INFINITY;
      den *= Math.pow(c, r.coefficient);
    }
    return num / den;
  };

  const q0 = evalQ(0);
  const direction: 'forward' | 'reverse' | 'at-equilibrium' =
    Math.abs(q0 - kc) / kc < 1e-6 ? 'at-equilibrium' : q0 < kc ? 'forward' : 'reverse';

  // Monotone bisection on valid extent interval (xMin, xMax)
  // Q(x) is strictly increasing with x!
  const xMax = Math.min(...reactants.map((r) => r.initialM / r.coefficient));
  const xMin = -Math.min(...products.map((p) => p.initialM / p.coefficient));

  let xEq = 0;
  if (direction !== 'at-equilibrium') {
    let lo = direction === 'forward' ? 0 : xMin + 1e-12;
    let hi = direction === 'forward' ? xMax - 1e-12 : 0;
    if (hi > lo) {
      for (let iter = 0; iter < 100; iter += 1) {
        const mid = 0.5 * (lo + hi);
        const qMid = evalQ(mid);
        if (!Number.isFinite(qMid) || qMid > kc) {
          hi = mid;
        } else {
          lo = mid;
        }
        if (Math.abs(hi - lo) < 1e-12) break;
      }
      xEq = 0.5 * (lo + hi);
    }
  }

  const iceTable: IceRow[] = [
    ...reactants.map((r) => {
      const chg = -r.coefficient * xEq;
      return {
        species: r.species,
        side: 'reactant' as const,
        coefficient: r.coefficient,
        initial: Number(r.initialM.toFixed(5)),
        change: Number(chg.toFixed(5)),
        equilibrium: Number(Math.max(0, r.initialM + chg).toFixed(5)),
      };
    }),
    ...products.map((p) => {
      const chg = p.coefficient * xEq;
      return {
        species: p.species,
        side: 'product' as const,
        coefficient: p.coefficient,
        initial: Number(p.initialM.toFixed(5)),
        change: Number(chg.toFixed(5)),
        equilibrium: Number(Math.max(0, p.initialM + chg).toFixed(5)),
      };
    }),
  ];

  const yieldPercent = xMax > 0 && xEq > 0 ? Number(((xEq / xMax) * 100).toFixed(2)) : 0;

  return deepFreeze({
    kind: 'chemical-equilibrium',
    kc,
    kp,
    deltaN,
    reactionQuotientQ: Number.isFinite(q0) ? Number(q0.toPrecision(6)) : Number.POSITIVE_INFINITY,
    direction,
    extentX: Number(xEq.toFixed(6)),
    yieldPercent,
    iceTable,
  });
}

export function predictLeChatelierShift(spec: {
  readonly deltaHKj: number;
  readonly deltaNGas: number;
  readonly disturbance:
    | 'increase-reactant'
    | 'decrease-reactant'
    | 'increase-product'
    | 'decrease-product'
    | 'increase-pressure'
    | 'decrease-pressure'
    | 'increase-temperature'
    | 'decrease-temperature'
    | 'add-catalyst';
}): LeChatelierResult {
  const op = 'predictLeChatelierShift';
  const dh = validateFinite(spec.deltaHKj, op, 'deltaHKj');
  const dn = validateFinite(spec.deltaNGas, op, 'deltaNGas');

  let shift: 'forward' | 'reverse' | 'no-shift' = 'no-shift';
  let kChanged = false;
  let explanation = '';

  switch (spec.disturbance) {
    case 'increase-reactant':
      shift = 'forward';
      explanation = 'Tăng nồng độ chất tham gia → cân bằng chuyển dịch theo chiều thuận để làm giảm nồng độ chất đó.';
      break;
    case 'decrease-reactant':
      shift = 'reverse';
      explanation = 'Giảm nồng độ chất tham gia → cân bằng chuyển dịch theo chiều nghịch để bù lại.';
      break;
    case 'increase-product':
      shift = 'reverse';
      explanation = 'Tăng nồng độ sản phẩm → cân bằng chuyển dịch theo chiều nghịch để tiêu thụ bớt sản phẩm.';
      break;
    case 'decrease-product':
      shift = 'forward';
      explanation = 'Giảm nồng độ sản phẩm → cân bằng chuyển dịch theo chiều thuận để tạo thêm sản phẩm.';
      break;
    case 'increase-pressure':
      if (dn < 0) {
        shift = 'forward';
        explanation = `Tăng áp suất (Δn_khí = ${dn} < 0) → cân bằng chuyển dịch sang chiều thuận (ít phân tử khí hơn).`;
      } else if (dn > 0) {
        shift = 'reverse';
        explanation = `Tăng áp suất (Δn_khí = ${dn} > 0) → cân bằng chuyển dịch sang chiều nghịch (ít phân tử khí hơn).`;
      } else {
        shift = 'no-shift';
        explanation = 'Δn_khí = 0 → thay đổi áp suất không làm chuyển dịch cân bằng.';
      }
      break;
    case 'decrease-pressure':
      if (dn > 0) {
        shift = 'forward';
        explanation = `Giảm áp suất (Δn_khí = ${dn} > 0) → cân bằng chuyển dịch sang chiều thuận (nhiều phân tử khí hơn).`;
      } else if (dn < 0) {
        shift = 'reverse';
        explanation = `Giảm áp suất (Δn_khí = ${dn} < 0) → cân bằng chuyển dịch sang chiều nghịch (nhiều phân tử khí hơn).`;
      } else {
        shift = 'no-shift';
        explanation = 'Δn_khí = 0 → giảm áp suất không làm chuyển dịch cân bằng.';
      }
      break;
    case 'increase-temperature':
      kChanged = true;
      if (dh > 0) {
        shift = 'forward';
        explanation = `Phản ứng thuận thu nhiệt (ΔrH = +${dh} kJ > 0) → tăng nhiệt độ làm cân bằng chuyển dịch theo chiều thuận, K tăng.`;
      } else if (dh < 0) {
        shift = 'reverse';
        explanation = `Phản ứng thuận tỏa nhiệt (ΔrH = ${dh} kJ < 0) → tăng nhiệt độ làm cân bằng chuyển dịch theo chiều nghịch (chiều thu nhiệt), K giảm.`;
      } else {
        kChanged = false;
        shift = 'no-shift';
        explanation = 'ΔrH = 0 → nhiệt độ không làm chuyển dịch cân bằng.';
      }
      break;
    case 'decrease-temperature':
      kChanged = true;
      if (dh < 0) {
        shift = 'forward';
        explanation = `Phản ứng thuận tỏa nhiệt (ΔrH = ${dh} kJ < 0) → giảm nhiệt độ làm cân bằng chuyển dịch theo chiều thuận, K tăng.`;
      } else if (dh > 0) {
        shift = 'reverse';
        explanation = `Phản ứng thuận thu nhiệt (ΔrH = +${dh} kJ > 0) → giảm nhiệt độ làm cân bằng chuyển dịch theo chiều nghịch, K giảm.`;
      } else {
        kChanged = false;
        shift = 'no-shift';
        explanation = 'ΔrH = 0 → nhiệt độ không làm chuyển dịch cân bằng.';
      }
      break;
    case 'add-catalyst':
      shift = 'no-shift';
      kChanged = false;
      explanation = 'Chất xúc tác tăng tốc độ phản ứng thuận và nghịch như nhau → không làm chuyển dịch cân bằng, chỉ rút ngắn thời gian đạt cân bằng.';
      break;
  }

  return deepFreeze({
    kind: 'le-chatelier',
    disturbance: spec.disturbance,
    shift,
    kChanged,
    explanation,
  });
}

// ============================================================================
// 3. Aqueous Solution pH (Strong, Weak, Mixing, Buffer) & Titration Curve
// ============================================================================

export type AqueousPhInput =
  | {
      readonly mode: 'strong-acid';
      readonly concentrationM: number;
      readonly proticCount?: number | undefined;
    }
  | {
      readonly mode: 'strong-base';
      readonly concentrationM: number;
      readonly hydroxideCount?: number | undefined;
    }
  | {
      readonly mode: 'weak-acid';
      readonly concentrationM: number;
      readonly ka?: number | undefined;
      readonly formula?: string | undefined;
    }
  | {
      readonly mode: 'weak-base';
      readonly concentrationM: number;
      readonly kb?: number | undefined;
      readonly formula?: string | undefined;
    }
  | {
      readonly mode: 'buffer';
      readonly acidMolarity: number;
      readonly conjugateBaseMolarity: number;
      readonly ka?: number | undefined;
      readonly pKa?: number | undefined;
      readonly formula?: string | undefined;
    }
  | {
      readonly mode: 'mix-strong';
      readonly acidConcentrationM: number;
      readonly acidVolumeL: number;
      readonly acidProticCount?: number | undefined;
      readonly baseConcentrationM: number;
      readonly baseVolumeL: number;
      readonly baseHydroxideCount?: number | undefined;
    };

function buildPhPayload(
  hPlus: number,
  methodUsed: string,
  extra?: { readonly ionizationPercent?: number | undefined; readonly bufferNote?: string | undefined },
): AqueousPhResult {
  const safeH = Math.max(1e-15, hPlus);
  const ohMinus = CHEMISTRY_CONSTANTS.K_W_298 / safeH;
  const pH = Number((-Math.log10(safeH)).toFixed(3));
  const pOH = Number((14 - pH).toFixed(3));
  const regime: 'acidic' | 'neutral' | 'basic' =
    Math.abs(pH - 7) < 0.02 ? 'neutral' : pH < 7 ? 'acidic' : 'basic';

  return deepFreeze({
    kind: 'aqueous-ph',
    pH,
    pOH,
    hPlusM: Number(safeH.toExponential(4)),
    ohMinusM: Number(ohMinus.toExponential(4)),
    regime,
    ...(extra?.ionizationPercent !== undefined ? { ionizationPercent: extra.ionizationPercent } : {}),
    ...(extra?.bufferNote !== undefined ? { bufferNote: extra.bufferNote } : {}),
    methodUsed,
  });
}

export function computeAqueousPh(input: AqueousPhInput): AqueousPhResult {
  const op = 'computeAqueousPh';
  const kw = CHEMISTRY_CONSTANTS.K_W_298;

  if (input.mode === 'strong-acid') {
    const c = validateNonNegative(input.concentrationM, op, 'concentrationM');
    const n = input.proticCount !== undefined ? validatePositive(input.proticCount, op, 'proticCount') : 1;
    const ca = c * n;
    // Exact quadratic accounting for water autoionization: [H+]^2 - Ca[H+] - Kw = 0
    const h = 0.5 * (ca + Math.sqrt(ca * ca + 4 * kw));
    return buildPhPayload(h, 'Strong acid exact charge-balance ([H+]² − Ca[H+] − Kw = 0)');
  }

  if (input.mode === 'strong-base') {
    const c = validateNonNegative(input.concentrationM, op, 'concentrationM');
    const n = input.hydroxideCount !== undefined ? validatePositive(input.hydroxideCount, op, 'hydroxideCount') : 1;
    const cb = c * n;
    const oh = 0.5 * (cb + Math.sqrt(cb * cb + 4 * kw));
    return buildPhPayload(kw / oh, 'Strong base exact charge-balance ([OH-]² − Cb[OH-] − Kw = 0)');
  }

  if (input.mode === 'weak-acid') {
    const c = validatePositive(input.concentrationM, op, 'concentrationM');
    const ka =
      input.ka ??
      (input.formula && ACID_BASE_CONSTANTS[input.formula]?.kind === 'weak-acid'
        ? ACID_BASE_CONSTANTS[input.formula]!.k
        : undefined);
    if (ka === undefined) {
      throw new FastGeneralChemistryError('MISSING_FIELD', op, 'Provide ka or a known weak acid formula.');
    }
    validatePositive(ka, op, 'ka');
    // Solve x^2 + Ka*x - Ka*C = 0
    const x = 0.5 * (-ka + Math.sqrt(ka * ka + 4 * ka * c));
    const h = Math.max(x, 1e-7);
    const alpha = Number(((x / c) * 100).toFixed(2));
    return buildPhPayload(h, `Weak acid equilibrium (Ka = ${ka.toExponential(2)})`, {
      ionizationPercent: alpha,
    });
  }

  if (input.mode === 'weak-base') {
    const c = validatePositive(input.concentrationM, op, 'concentrationM');
    const kb =
      input.kb ??
      (input.formula && ACID_BASE_CONSTANTS[input.formula]?.kind === 'weak-base'
        ? ACID_BASE_CONSTANTS[input.formula]!.k
        : undefined);
    if (kb === undefined) {
      throw new FastGeneralChemistryError('MISSING_FIELD', op, 'Provide kb or a known weak base formula.');
    }
    validatePositive(kb, op, 'kb');
    const x = 0.5 * (-kb + Math.sqrt(kb * kb + 4 * kb * c));
    const oh = Math.max(x, 1e-7);
    const alpha = Number(((x / c) * 100).toFixed(2));
    return buildPhPayload(kw / oh, `Weak base equilibrium (Kb = ${kb.toExponential(2)})`, {
      ionizationPercent: alpha,
    });
  }

  if (input.mode === 'buffer') {
    const ca = validatePositive(input.acidMolarity, op, 'acidMolarity');
    const cb = validatePositive(input.conjugateBaseMolarity, op, 'conjugateBaseMolarity');
    let pKa: number;
    if (input.pKa !== undefined) {
      pKa = validateFinite(input.pKa, op, 'pKa');
    } else if (input.ka !== undefined) {
      pKa = -Math.log10(validatePositive(input.ka, op, 'ka'));
    } else if (input.formula && ACID_BASE_CONSTANTS[input.formula]?.kind === 'weak-acid') {
      pKa = -Math.log10(ACID_BASE_CONSTANTS[input.formula]!.k);
    } else {
      throw new FastGeneralChemistryError('MISSING_FIELD', op, 'Provide pKa, ka, or known weak acid formula.');
    }

    const pH = pKa + Math.log10(cb / ca);
    const h = Math.pow(10, -pH);
    const ratio = cb / ca;
    const effective = ratio >= 0.1 && ratio <= 10;
    return buildPhPayload(h, 'Henderson–Hasselbalch equation (pH = pKa + log([A⁻]/[HA]))', {
      bufferNote: effective
        ? `Dung dịch đệm hoạt động tốt (tỉ lệ [A⁻]/[HA] = ${ratio.toFixed(2)} nằm trong vùng [0.1, 10], pH ≈ pKa ± 1).`
        : `Tỉ lệ [A⁻]/[HA] = ${ratio.toFixed(2)} nằm ngoài vùng đệm tối ưu [0.1, 10].`,
    });
  }

  // mix-strong
  const ca = validateNonNegative(input.acidConcentrationM, op, 'acidConcentrationM');
  const va = validatePositive(input.acidVolumeL, op, 'acidVolumeL');
  const na = input.acidProticCount !== undefined ? validatePositive(input.acidProticCount, op, 'acidProticCount') : 1;
  const cb = validateNonNegative(input.baseConcentrationM, op, 'baseConcentrationM');
  const vb = validatePositive(input.baseVolumeL, op, 'baseVolumeL');
  const nb = input.baseHydroxideCount !== undefined ? validatePositive(input.baseHydroxideCount, op, 'baseHydroxideCount') : 1;

  const molH = ca * va * na;
  const molOH = cb * vb * nb;
  const vTotal = va + vb;

  if (Math.abs(molH - molOH) < 1e-12) {
    return buildPhPayload(1e-7, 'Strong acid–base mixing at exact neutralization point');
  }
  if (molH > molOH) {
    const excessH = (molH - molOH) / vTotal;
    const h = 0.5 * (excessH + Math.sqrt(excessH * excessH + 4 * kw));
    return buildPhPayload(h, 'Strong acid–base mixing (excess H⁺)');
  }
  const excessOH = (molOH - molH) / vTotal;
  const oh = 0.5 * (excessOH + Math.sqrt(excessOH * excessOH + 4 * kw));
  return buildPhPayload(kw / oh, 'Strong acid–base mixing (excess OH⁻)');
}

export function computeTitrationCurve(spec: {
  readonly analyteFormula: string;
  readonly analyteKind: 'strong-acid' | 'weak-acid';
  readonly analyteMolarity: number;
  readonly analyteVolumeMl: number;
  readonly ka?: number | undefined;
  readonly titrantFormula?: string | undefined;
  readonly titrantMolarity: number;
  readonly maxVolumeMl?: number | undefined;
  readonly steps?: number | undefined;
}): TitrationCurveResult {
  const op = 'computeTitrationCurve';
  const ca = validatePositive(spec.analyteMolarity, op, 'analyteMolarity');
  const va = validatePositive(spec.analyteVolumeMl, op, 'analyteVolumeMl');
  const cb = validatePositive(spec.titrantMolarity, op, 'titrantMolarity');
  const steps = spec.steps !== undefined ? Math.max(20, Math.min(200, Math.round(spec.steps))) : 60;

  const vEq = (ca * va) / cb;
  const maxV = spec.maxVolumeMl !== undefined ? validatePositive(spec.maxVolumeMl, op, 'maxVolumeMl') : vEq * 2;
  const ka =
    spec.analyteKind === 'weak-acid'
      ? (spec.ka ?? ACID_BASE_CONSTANTS[spec.analyteFormula]?.k ?? 1.75e-5)
      : null;

  const kw = CHEMISTRY_CONSTANTS.K_W_298;

  const pHAtVolume = (vb: number): number => {
    const vTot = va + vb;
    if (spec.analyteKind === 'strong-acid') {
      const diff = (ca * va - cb * vb) / vTot;
      if (Math.abs(diff) < 1e-10) return 7.0;
      if (diff > 0) {
        const h = 0.5 * (diff + Math.sqrt(diff * diff + 4 * kw));
        return -Math.log10(h);
      }
      const oh = 0.5 * (-diff + Math.sqrt(diff * diff + 4 * kw));
      return 14 + Math.log10(oh);
    }

    // Weak acid + strong base
    const kaVal = ka!;
    if (vb <= 1e-9) {
      const h = 0.5 * (-kaVal + Math.sqrt(kaVal * kaVal + 4 * kaVal * ca));
      return -Math.log10(h);
    }
    const molAcidInit = ca * va;
    const molBase = cb * vb;
    if (Math.abs(molBase - molAcidInit) / molAcidInit < 1e-5) {
      // Equivalence point: hydrolysis of conjugate base A-
      const cSalt = molAcidInit / vTot;
      const kb = kw / kaVal;
      const oh = 0.5 * (-kb + Math.sqrt(kb * kb + 4 * kb * cSalt));
      return 14 + Math.log10(oh);
    }
    if (molBase < molAcidInit) {
      // Buffer region (solve exact quadratic for H+ in HA/A- mixture)
      const cA = (molAcidInit - molBase) / vTot;
      const cB = molBase / vTot;
      // [H+]^2 + (cB + Ka)[H+] - Ka*cA = 0
      const bCoef = cB + kaVal;
      const h = 0.5 * (-bCoef + Math.sqrt(bCoef * bCoef + 4 * kaVal * cA));
      return -Math.log10(Math.max(h, 1e-14));
    }
    // Excess strong base
    const cOH = (molBase - molAcidInit) / vTot;
    const oh = 0.5 * (cOH + Math.sqrt(cOH * cOH + 4 * kw));
    return 14 + Math.log10(oh);
  };

  // Build dense sampling around equivalence point for smooth S-curve
  const volSet = new Set<number>();
  for (let i = 0; i <= steps; i += 1) {
    volSet.add(Number(((i / steps) * maxV).toFixed(4)));
  }
  for (const offset of [-1.0, -0.5, -0.2, -0.05, 0, 0.05, 0.2, 0.5, 1.0]) {
    const v = vEq + offset;
    if (v >= 0 && v <= maxV) volSet.add(Number(v.toFixed(4)));
  }
  if (vEq / 2 <= maxV) volSet.add(Number((vEq / 2).toFixed(4)));

  const sortedVols = [...volSet].sort((a, b) => a - b);
  const points: TitrationPoint[] = sortedVols.map((v) => {
    const ph = Number(pHAtVolume(v).toFixed(3));
    let region: TitrationPoint['region'] = 'excess';
    if (v === 0) region = 'initial';
    else if (Math.abs(v - vEq) < 0.01) region = 'equivalence';
    else if (spec.analyteKind === 'weak-acid' && Math.abs(v - vEq / 2) < 0.05) region = 'half-equivalence';
    else if (v < vEq) region = 'buffer';
    return { volumeAddedMl: v, pH: ph, region };
  });

  const eqPh = Number(pHAtVolume(vEq).toFixed(2));
  const halfEqPh = spec.analyteKind === 'weak-acid' ? Number((-Math.log10(ka!)).toFixed(2)) : null;
  const recommendedIndicator =
    eqPh >= 8.0
      ? 'Phenolphthalein (khoảng đổi màu pH 8.2–10.0)'
      : eqPh <= 6.0
        ? 'Methyl đỏ / Methyl da cam (pH 3.1–6.2)'
        : 'Bromothymol xanh hoặc Phenolphthalein (pH 6.0–8.5)';

  return deepFreeze({
    kind: 'titration-curve',
    analyte: spec.analyteFormula,
    titrant: spec.titrantFormula ?? 'NaOH',
    equivalenceVolumeMl: Number(vEq.toFixed(3)),
    equivalencePh: eqPh,
    halfEquivalenceVolumeMl: Number((vEq / 2).toFixed(3)),
    halfEquivalencePh: halfEqPh,
    recommendedIndicator,
    points,
  });
}
