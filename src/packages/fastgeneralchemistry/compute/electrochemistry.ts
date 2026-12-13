// ============================================================================
// fastgeneralchemistry — Electrochemistry: Galvani Cells, Nernst & Electrolysis
// ============================================================================

import { CHEMISTRY_CONSTANTS, getElementData, STANDARD_POTENTIALS } from '../core/periodic-data.js';
import { FastGeneralChemistryError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import { validatePositive, validateRange } from '../internal/validation/index.js';
import type {
  ElectrochemicalCellEntity,
  ElectrolyticCellEntity,
  ElectrolysisResult,
  GalvaniCellResult,
  RedoxSpontaneityResult,
} from '../types/index.js';

function lcm(a: number, b: number): number {
  const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
  return Math.abs((a * b) / gcd(a, b));
}

export function predictRedoxSpontaneity(
  oxidizingCoupleKey: string,
  reducingCoupleKey: string,
): RedoxSpontaneityResult {
  const op = 'predictRedoxSpontaneity';
  const ox = STANDARD_POTENTIALS[oxidizingCoupleKey];
  const red = STANDARD_POTENTIALS[reducingCoupleKey];

  if (!ox) {
    throw new FastGeneralChemistryError('NOT_FOUND', op, `Unknown redox couple "${oxidizingCoupleKey}".`, {
      field: 'oxidizingCoupleKey',
      received: oxidizingCoupleKey,
    });
  }
  if (!red) {
    throw new FastGeneralChemistryError('NOT_FOUND', op, `Unknown redox couple "${reducingCoupleKey}".`, {
      field: 'reducingCoupleKey',
      received: reducingCoupleKey,
    });
  }

  const e0Cell = Number((ox.e0Volt - red.e0Volt).toFixed(4));
  const n = lcm(ox.electrons, red.electrons);
  const deltaG0Kj = Number(((-n * CHEMISTRY_CONSTANTS.F * e0Cell) / 1000).toFixed(3));
  const logK = (n * e0Cell) / CHEMISTRY_CONSTANTS.NERNST_298;
  const kEq = logK > 300 ? Number.POSITIVE_INFINITY : Number(Math.pow(10, logK).toPrecision(4));
  const spontaneous = e0Cell > 0;

  const multOx = n / ox.electrons;
  const multRed = n / red.electrons;
  const fmt = (m: number, s: string): string => (m === 1 ? s : `${m}${s}`);

  const reactionDisplay = spontaneous
    ? `${fmt(multOx, ox.oxidized)} + ${fmt(multRed, red.reduced)} → ${fmt(multOx, ox.reduced)} + ${fmt(multRed, red.oxidized)} (tự diễn biến)`
    : `${fmt(multOx, ox.oxidized)} + ${fmt(multRed, red.reduced)} ↛ không tự diễn biến (chiều nghịch tự diễn biến)`;

  return deepFreeze({
    kind: 'redox-spontaneity',
    oxidizingCouple: ox.couple,
    reducingCouple: red.couple,
    e0CellVolt: e0Cell,
    deltaG0Kj,
    electrons: n,
    equilibriumConstantK: kEq,
    spontaneous,
    reactionDisplay,
  });
}

export type BatteryPresetId = 'zn-cu' | 'fuel-cell-h2-o2' | 'lead-acid' | 'li-ion';

const BATTERY_PRESETS: Readonly<Record<BatteryPresetId, GalvaniCellResult>> = deepFreeze({
  'zn-cu': {
    kind: 'galvani-cell',
    presetName: 'Pin Galvani Zn–Cu (Daniell)',
    anodeCouple: 'Zn2+/Zn',
    cathodeCouple: 'Cu2+/Cu',
    anodeReaction: 'Zn(s) → Zn²⁺(aq) + 2e⁻ (oxi hóa)',
    cathodeReaction: 'Cu²⁺(aq) + 2e⁻ → Cu(s) (khử)',
    overallReaction: 'Zn(s) + Cu²⁺(aq) → Zn²⁺(aq) + Cu(s)',
    cellNotation: '(-) Zn | Zn²⁺ (1 M) || Cu²⁺ (1 M) | Cu (+)',
    electrons: 2,
    e0CellVolt: 1.10,
    eCellVolt: 1.10,
    reactionQuotientQ: 1,
    deltaG0Kj: -212.268,
    electronFlow: 'Anot Zn (-) → dây dẫn ngoài → Catot Cu (+)',
  },
  'fuel-cell-h2-o2': {
    kind: 'galvani-cell',
    presetName: 'Pin nhiên liệu Hydrogen–Oxygen (H₂–O₂)',
    anodeCouple: 'H2O/H2',
    cathodeCouple: 'O2/OH-',
    anodeReaction: '2H₂(g) + 4OH⁻(aq) → 4H₂O(l) + 4e⁻',
    cathodeReaction: 'O₂(g) + 2H₂O(l) + 4e⁻ → 4OH⁻(aq)',
    overallReaction: '2H₂(g) + O₂(g) → 2H₂O(l)',
    cellNotation: '(-) Pt, H₂ | KOH(aq) | O₂, Pt (+)',
    electrons: 4,
    e0CellVolt: 1.23,
    eCellVolt: 1.23,
    reactionQuotientQ: 1,
    deltaG0Kj: -474.708,
    electronFlow: 'Anot H₂ (-) → mạch ngoài → Catot O₂ (+)',
  },
  'lead-acid': {
    kind: 'galvani-cell',
    presetName: 'Ắc quy chì (Lead–Acid Battery)',
    anodeCouple: 'PbSO4/Pb',
    cathodeCouple: 'PbO2/PbSO4',
    anodeReaction: 'Pb(s) + SO₄²⁻(aq) → PbSO₄(s) + 2e⁻',
    cathodeReaction: 'PbO₂(s) + 4H⁺(aq) + SO₄²⁻(aq) + 2e⁻ → PbSO₄(s) + 2H₂O(l)',
    overallReaction: 'Pb(s) + PbO₂(s) + 2H₂SO₄(aq) ⇌ 2PbSO₄(s) + 2H₂O(l)',
    cellNotation: '(-) Pb | PbSO₄ | H₂SO₄(aq) | PbO₂, PbSO₄ | Pb (+)',
    electrons: 2,
    e0CellVolt: 2.04,
    eCellVolt: 2.04,
    reactionQuotientQ: 1,
    deltaG0Kj: -393.66,
    electronFlow: 'Bản cực Pb (-) → mạch ngoài → Bản cực PbO₂ (+)',
  },
  'li-ion': {
    kind: 'galvani-cell',
    presetName: 'Pin Lithium-ion (Li-ion)',
    anodeCouple: 'Li+/LiC6',
    cathodeCouple: 'LiCoO2/CoO2',
    anodeReaction: 'LiₓC₆ → xLi⁺ + xe⁻ + 6C (phóng điện)',
    cathodeReaction: 'Li₁₋ₓCoO₂ + xLi⁺ + xe⁻ → LiCoO₂ (phóng điện)',
    overallReaction: 'LiₓC₆ + Li₁₋ₓCoO₂ ⇌ 6C + LiCoO₂',
    cellNotation: '(-) C₆Liₓ | Muối Li⁺ (dung môi hữu cơ) | Li₁₋ₓCoO₂ (+)',
    electrons: 1,
    e0CellVolt: 3.70,
    eCellVolt: 3.70,
    reactionQuotientQ: 1,
    deltaG0Kj: -356.996,
    electronFlow: 'Anot graphite (-) → mạch ngoài → Catot oxide LiCoO₂ (+)',
  },
});

export function computeGalvaniCell(
  input:
    | ElectrochemicalCellEntity
    | { readonly preset: BatteryPresetId }
    | {
        readonly anodeCouple: string;
        readonly cathodeCouple: string;
        readonly anodeConcentrationM?: number | undefined;
        readonly cathodeConcentrationM?: number | undefined;
        readonly temperatureK?: number | undefined;
      },
): GalvaniCellResult {
  const op = 'computeGalvaniCell';

  if ('preset' in input) {
    const found = BATTERY_PRESETS[input.preset];
    if (!found) {
      throw new FastGeneralChemistryError('NOT_FOUND', op, `Unknown battery preset "${String(input.preset)}".`, {
        field: 'preset',
        received: input.preset,
      });
    }
    return found;
  }

  let anodeOx: string;
  let anodeRed: string;
  let anodeE0: number;
  let anodeE: number;
  let anodeC: number;
  let anodeCouple: string;

  let cathodeOx: string;
  let cathodeRed: string;
  let cathodeE0: number;
  let cathodeE: number;
  let cathodeC: number;
  let cathodeCouple: string;
  let tempK: number;

  if ('kind' in input) {
    anodeCouple = input.anode.couple;
    anodeOx = input.anode.oxidized;
    anodeRed = input.anode.reduced;
    anodeE0 = input.anode.e0Volt;
    anodeE = input.anode.electrons;
    anodeC = input.anode.concentrationM;

    cathodeCouple = input.cathode.couple;
    cathodeOx = input.cathode.oxidized;
    cathodeRed = input.cathode.reduced;
    cathodeE0 = input.cathode.e0Volt;
    cathodeE = input.cathode.electrons;
    cathodeC = input.cathode.concentrationM;
    tempK = input.temperatureK;
  } else {
    const aEntry = STANDARD_POTENTIALS[input.anodeCouple];
    const cEntry = STANDARD_POTENTIALS[input.cathodeCouple];
    if (!aEntry || !cEntry) {
      throw new FastGeneralChemistryError(
        'NOT_FOUND',
        op,
        `Unknown redox couple (${input.anodeCouple}, ${input.cathodeCouple}).`,
      );
    }
    const [an, ca] =
      aEntry.e0Volt <= cEntry.e0Volt
        ? [
            { entry: aEntry, conc: input.anodeConcentrationM ?? 1 },
            { entry: cEntry, conc: input.cathodeConcentrationM ?? 1 },
          ]
        : [
            { entry: cEntry, conc: input.cathodeConcentrationM ?? 1 },
            { entry: aEntry, conc: input.anodeConcentrationM ?? 1 },
          ];
    anodeCouple = an.entry.couple;
    anodeOx = an.entry.oxidized;
    anodeRed = an.entry.reduced;
    anodeE0 = an.entry.e0Volt;
    anodeE = an.entry.electrons;
    anodeC = validatePositive(an.conc, op, 'anodeConcentrationM');

    cathodeCouple = ca.entry.couple;
    cathodeOx = ca.entry.oxidized;
    cathodeRed = ca.entry.reduced;
    cathodeE0 = ca.entry.e0Volt;
    cathodeE = ca.entry.electrons;
    cathodeC = validatePositive(ca.conc, op, 'cathodeConcentrationM');
    tempK = input.temperatureK !== undefined ? validatePositive(input.temperatureK, op, 'temperatureK') : CHEMISTRY_CONSTANTS.T_0;
  }

  const n = lcm(anodeE, cathodeE);
  const multAnode = n / anodeE;
  const multCathode = n / cathodeE;

  const e0Cell = Number((cathodeE0 - anodeE0).toFixed(4));
  const q = Math.pow(anodeC, multAnode) / Math.pow(cathodeC, multCathode);
  const nernstFactor = (CHEMISTRY_CONSTANTS.R * tempK * Math.LN10) / CHEMISTRY_CONSTANTS.F;
  const eCell = Number((e0Cell - (nernstFactor / n) * Math.log10(q)).toFixed(4));
  const deltaG0Kj = Number(((-n * CHEMISTRY_CONSTANTS.F * e0Cell) / 1000).toFixed(3));

  const fmt = (m: number, s: string): string => (m === 1 ? s : `${m}${s}`);
  const anodeReaction = `${fmt(multAnode, anodeRed)} → ${fmt(multAnode, anodeOx)} + ${n}e⁻`;
  const cathodeReaction = `${fmt(multCathode, cathodeOx)} + ${n}e⁻ → ${fmt(multCathode, cathodeRed)}`;
  const overallReaction = `${fmt(multAnode, anodeRed)} + ${fmt(multCathode, cathodeOx)} → ${fmt(multAnode, anodeOx)} + ${fmt(multCathode, cathodeRed)}`;
  const cellNotation = `(-) ${anodeRed} | ${anodeOx} (${anodeC} M) || ${cathodeOx} (${cathodeC} M) | ${cathodeRed} (+)`;

  return deepFreeze({
    kind: 'galvani-cell',
    anodeCouple,
    cathodeCouple,
    anodeReaction,
    cathodeReaction,
    overallReaction,
    cellNotation,
    electrons: n,
    e0CellVolt: e0Cell,
    eCellVolt: eCell,
    reactionQuotientQ: Number(q.toPrecision(5)),
    deltaG0Kj,
    electronFlow: `Anot ${anodeRed} (-) → mạch ngoài → Catot ${cathodeRed} (+)`,
  });
}

// ============================================================================
// Electrolysis & Faraday's Laws (Molten & Aqueous, Inert & Active Electrodes)
// ============================================================================

interface ElectrolyteProfile {
  readonly cation: string;
  readonly cationSymbol: string;
  readonly cationCharge: number;
  readonly cationReducedInWater: boolean;
  readonly anion: string;
  readonly anionOxidizedInWater: boolean;
  readonly anodeGas: string;
  readonly anodeElectronsPerGasMol: number;
}

const ELECTROLYTE_DB: Readonly<Record<string, ElectrolyteProfile>> = {
  CuSO4: {
    cation: 'Cu2+',
    cationSymbol: 'Cu',
    cationCharge: 2,
    cationReducedInWater: true,
    anion: 'SO4^2-',
    anionOxidizedInWater: false,
    anodeGas: 'O2',
    anodeElectronsPerGasMol: 4,
  },
  CuCl2: {
    cation: 'Cu2+',
    cationSymbol: 'Cu',
    cationCharge: 2,
    cationReducedInWater: true,
    anion: 'Cl-',
    anionOxidizedInWater: true,
    anodeGas: 'Cl2',
    anodeElectronsPerGasMol: 2,
  },
  AgNO3: {
    cation: 'Ag+',
    cationSymbol: 'Ag',
    cationCharge: 1,
    cationReducedInWater: true,
    anion: 'NO3-',
    anionOxidizedInWater: false,
    anodeGas: 'O2',
    anodeElectronsPerGasMol: 4,
  },
  NaCl: {
    cation: 'Na+',
    cationSymbol: 'Na',
    cationCharge: 1,
    cationReducedInWater: false,
    anion: 'Cl-',
    anionOxidizedInWater: true,
    anodeGas: 'Cl2',
    anodeElectronsPerGasMol: 2,
  },
  Al2O3: {
    cation: 'Al3+',
    cationSymbol: 'Al',
    cationCharge: 3,
    cationReducedInWater: false,
    anion: 'O2-',
    anionOxidizedInWater: true,
    anodeGas: 'O2',
    anodeElectronsPerGasMol: 4,
  },
  NiSO4: {
    cation: 'Ni2+',
    cationSymbol: 'Ni',
    cationCharge: 2,
    cationReducedInWater: true,
    anion: 'SO4^2-',
    anionOxidizedInWater: false,
    anodeGas: 'O2',
    anodeElectronsPerGasMol: 4,
  },
  ZnSO4: {
    cation: 'Zn2+',
    cationSymbol: 'Zn',
    cationCharge: 2,
    cationReducedInWater: true,
    anion: 'SO4^2-',
    anionOxidizedInWater: false,
    anodeGas: 'O2',
    anodeElectronsPerGasMol: 4,
  },
  KCl: {
    cation: 'K+',
    cationSymbol: 'K',
    cationCharge: 1,
    cationReducedInWater: false,
    anion: 'Cl-',
    anionOxidizedInWater: true,
    anodeGas: 'Cl2',
    anodeElectronsPerGasMol: 2,
  },
};

export function computeElectrolysis(
  input:
    | ElectrolyticCellEntity
    | {
        readonly mode: 'molten' | 'aqueous';
        readonly electrolyte: string;
        readonly currentA: number;
        readonly timeSeconds: number;
        readonly electrodeType?: 'inert' | 'active' | undefined;
        readonly molarity?: number | undefined;
        readonly volumeL?: number | undefined;
        readonly efficiency?: number | undefined;
      },
): ElectrolysisResult {
  const op = 'computeElectrolysis';
  const currentA = validatePositive(input.currentA, op, 'currentA');
  const timeSeconds = validatePositive(input.timeSeconds, op, 'timeSeconds');
  const efficiency =
    input.efficiency !== undefined ? validateRange(input.efficiency, 0.01, 1.0, op, 'efficiency') : 1.0;
  const electrodeType = input.electrodeType ?? 'inert';
  const profile = ELECTROLYTE_DB[input.electrolyte];

  if (!profile) {
    throw new FastGeneralChemistryError(
      'NOT_FOUND',
      op,
      `Unsupported electrolyte "${input.electrolyte}". Supported: ${Object.keys(ELECTROLYTE_DB).join(', ')}.`,
      { field: 'electrolyte', received: input.electrolyte },
    );
  }

  const chargeQ = currentA * timeSeconds * efficiency;
  const nElectrons = chargeQ / CHEMISTRY_CONSTANTS.F;
  const atomicMass = getElementData(profile.cationSymbol).atomicMass;

  let cathodeHalf = '';
  let anodeHalf = '';
  let overallEquation = '';
  let metalFormula: string | null = null;
  let metalMass = 0;
  let gasCathode: { readonly formula: string; readonly moles: number; readonly volumeL25C: number } | null = null;
  let gasAnode: { readonly formula: string; readonly moles: number; readonly volumeL25C: number } | null = null;
  let finalPh: number | null = null;
  const notes: string[] = [];

  if (input.mode === 'molten') {
    metalFormula = profile.cationSymbol;
    const molMetal = nElectrons / profile.cationCharge;
    metalMass = Number((molMetal * atomicMass).toFixed(4));
    const molGas = nElectrons / profile.anodeElectronsPerGasMol;
    gasAnode = {
      formula: profile.anodeGas,
      moles: Number(molGas.toFixed(5)),
      volumeL25C: Number((molGas * CHEMISTRY_CONSTANTS.V_M_25C_1BAR).toFixed(4)),
    };
    cathodeHalf = `${profile.cation} + ${profile.cationCharge}e⁻ → ${profile.cationSymbol}`;
    anodeHalf =
      profile.anodeGas === 'Cl2' ? '2Cl⁻ → Cl₂↑ + 2e⁻' : '2O²⁻ → O₂↑ + 4e⁻';
    overallEquation = `${input.electrolyte} (nóng chảy) —đpnc→ ${profile.cationSymbol} + ${profile.anodeGas}↑`;
    notes.push('Điện phân nóng chảy dùng để điều chế kim loại mạnh (IA, IIA, Al).');
  } else {
    // Aqueous electrolysis
    const volL = input.volumeL ?? 1.0;
    const maxSaltMoles = input.molarity !== undefined ? input.molarity * volL : Number.POSITIVE_INFINITY;
    const maxMetalElectrons = maxSaltMoles * profile.cationCharge;
    const eForMetal = profile.cationReducedInWater ? Math.min(nElectrons, maxMetalElectrons) : 0;
    const eForH2 = nElectrons - eForMetal;

    if (eForMetal > 0) {
      metalFormula = profile.cationSymbol;
      metalMass = Number(((eForMetal / profile.cationCharge) * atomicMass).toFixed(4));
      cathodeHalf = `${profile.cation} + ${profile.cationCharge}e⁻ → ${profile.cationSymbol}↓`;
    }
    if (eForH2 > 1e-9) {
      const molH2 = eForH2 / 2;
      gasCathode = {
        formula: 'H2',
        moles: Number(molH2.toFixed(5)),
        volumeL25C: Number((molH2 * CHEMISTRY_CONSTANTS.V_M_25C_1BAR).toFixed(4)),
      };
      cathodeHalf = cathodeHalf
        ? `${cathodeHalf}; sau đó 2H₂O + 2e⁻ → H₂↑ + 2OH⁻`
        : '2H₂O + 2e⁻ → H₂↑ + 2OH⁻ (cation nhóm IA/IIA/Al³⁺ không bị khử trong nước)';
    }

    if (electrodeType === 'active') {
      anodeHalf = `${profile.cationSymbol}(anot tan) → ${profile.cation} + ${profile.cationCharge}e⁻ (mạ điện / tinh luyện kim loại)`;
      overallEquation = `${profile.cationSymbol}(anot) → ${profile.cationSymbol}(catot) (nồng độ dung dịch ${input.electrolyte} không đổi)`;
      finalPh = 7.0;
      notes.push('Hiện tượng dương cực tan: khối lượng anot giảm đúng bằng khối lượng kim loại bám vào catot.');
    } else if (profile.anionOxidizedInWater) {
      const molCl2 = nElectrons / profile.anodeElectronsPerGasMol;
      gasAnode = {
        formula: profile.anodeGas,
        moles: Number(molCl2.toFixed(5)),
        volumeL25C: Number((molCl2 * CHEMISTRY_CONSTANTS.V_M_25C_1BAR).toFixed(4)),
      };
      anodeHalf = '2Cl⁻ → Cl₂↑ + 2e⁻';
      if (!profile.cationReducedInWater) {
        overallEquation = `2${input.electrolyte} + 2H₂O —đpdd có màng ngăn→ 2${profile.cationSymbol}OH + H₂↑ + Cl₂↑`;
        const ohConc = eForH2 / volL;
        finalPh = Number((14 + Math.log10(Math.max(ohConc, 1e-7))).toFixed(2));
        notes.push('Dung dịch sau điện phân có môi trường kiềm (pH > 7) do tạo thành OH⁻ ở catot.');
      } else {
        overallEquation = `${input.electrolyte} —đpdd→ ${profile.cationSymbol} + Cl₂↑`;
        finalPh = 7.0;
      }
    } else {
      // Water oxidized at anode -> O2 + 4H+
      const molO2 = nElectrons / 4;
      gasAnode = {
        formula: 'O2',
        moles: Number(molO2.toFixed(5)),
        volumeL25C: Number((molO2 * CHEMISTRY_CONSTANTS.V_M_25C_1BAR).toFixed(4)),
      };
      anodeHalf = '2H₂O → O₂↑ + 4H⁺ + 4e⁻ (anion chứa O như SO₄²⁻, NO₃⁻ không bị oxi hóa)';
      overallEquation = `2${input.electrolyte} + 2H₂O —đpdd→ 2${profile.cationSymbol} + O₂↑ + 2H₂SO₄/HNO₃`;
      const netH = (nElectrons - eForH2) / volL;
      finalPh = netH > 1e-7 ? Number((-Math.log10(netH)).toFixed(2)) : 7.0;
      notes.push('Nước bị oxi hóa ở anot sinh ra H⁺ nên pH dung dịch giảm sau điện phân.');
    }
  }

  notes.push(
    `Định luật Faraday: Q = I·t = ${chargeQ.toFixed(1)} C ⇒ n(e) = Q/F = ${nElectrons.toFixed(5)} mol.`,
  );

  return deepFreeze({
    kind: 'electrolysis',
    mode: input.mode,
    electrolyte: input.electrolyte,
    electrodeType,
    chargeCoulombs: Number(chargeQ.toFixed(2)),
    faradayMolesElectrons: Number(nElectrons.toFixed(6)),
    cathodeHalfReaction: cathodeHalf,
    anodeHalfReaction: anodeHalf,
    overallEquation,
    metalDepositedFormula: metalFormula,
    metalMassGrams: metalMass,
    gasAtCathode: gasCathode,
    gasAtAnode: gasAnode,
    finalPh,
    notes,
  });
}
