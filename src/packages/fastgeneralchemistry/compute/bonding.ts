// ============================================================================
// fastgeneralchemistry — Chemical Bonding, VSEPR & Intermolecular Forces
// ============================================================================

import { getElementData, parseChemicalFormula } from '../core/periodic-data.js';
import { FastGeneralChemistryError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import type {
  BondClassification,
  BondOrder,
  ChemicalBondAnalysis,
  HybridizationType,
  IntermolecularAnalysisResult,
  IntermolecularForceEntry,
  LewisVseprResult,
  VseprGeometry,
} from '../types/index.js';

export function classifyChemicalBond(
  elementA: number | string,
  elementB: number | string,
  options?: { readonly isCoordinate?: boolean | undefined },
): ChemicalBondAnalysis {
  const op = 'classifyChemicalBond';
  const elA = getElementData(elementA);
  const elB = getElementData(elementB);

  if (elA.electronegativity === null || elB.electronegativity === null) {
    throw new FastGeneralChemistryError(
      'COMPUTATION_FAILED',
      op,
      `Electronegativity is undefined for noble gas or superheavy element (${elA.symbol}, ${elB.symbol}).`,
      { field: 'element', received: [elA.symbol, elB.symbol] },
    );
  }

  const chiA = elA.electronegativity;
  const chiB = elB.electronegativity;
  const deltaChi = Number(Math.abs(chiA - chiB).toFixed(3));

  // Standard Vietnamese GDPT 2018 & Pauling thresholds:
  // 0 <= Δχ < 0.4: nonpolar covalent; 0.4 <= Δχ < 1.7: polar covalent; Δχ >= 1.7: ionic
  let classification: BondClassification;
  if (deltaChi < 0.4) {
    classification = 'nonpolar-covalent';
  } else if (deltaChi < 1.7) {
    classification = 'polar-covalent';
  } else {
    classification = 'ionic';
  }

  // Pauling percent ionic character formula: 100 * (1 - exp(-0.25 * Δχ^2))
  const ionicCharacterPercent = Number((100 * (1 - Math.exp(-0.25 * deltaChi * deltaChi))).toFixed(2));

  let partialPositive: string | null = null;
  let partialNegative: string | null = null;
  if (deltaChi >= 0.05) {
    if (chiA < chiB) {
      partialPositive = elA.symbol;
      partialNegative = elB.symbol;
    } else {
      partialPositive = elB.symbol;
      partialNegative = elA.symbol;
    }
  }

  const donorAcceptors = new Set(['N', 'O', 'P', 'S', 'F', 'Cl', 'B', 'Al', 'H', 'C']);
  const coordinateBondPossible =
    Boolean(options?.isCoordinate) ||
    (classification !== 'ionic' && donorAcceptors.has(elA.symbol) && donorAcceptors.has(elB.symbol));

  const labelVi =
    classification === 'ionic'
      ? 'liên kết ion'
      : classification === 'polar-covalent'
        ? 'liên kết cộng hóa trị phân cực'
        : 'liên kết cộng hóa trị không phân cực';

  const explanation = `Hiệu độ âm điện Δχ = |${chiA} - ${chiB}| = ${deltaChi} → ${labelVi} (~${ionicCharacterPercent}% đặc tính ion)${
    partialNegative ? `; cặp e lệch về phía ${partialNegative} (δ⁻)` : ''
  }${options?.isCoordinate ? '; hình thành theo cơ chế cho–nhận (cặp e dùng chung do 1 nguyên tử cung cấp).' : '.'}`;

  return deepFreeze({
    kind: 'bond-analysis',
    elementA: elA.symbol,
    elementB: elB.symbol,
    chiA,
    chiB,
    deltaChi,
    classification,
    ionicCharacterPercent,
    partialPositive,
    partialNegative,
    coordinateBondPossible,
    explanation,
  });
}

// Known curated Lewis/VSEPR profiles for standard molecules & ions + general solver
interface VseprProfile {
  readonly central: string;
  readonly ligands: readonly string[];
  readonly lonePairs: number;
  readonly bondOrders: readonly BondOrder[];
  readonly octetNote: string;
  readonly followsOctet: boolean;
  readonly lewisAscii: string;
  readonly angleDeg: number;
}

const CURATED_VSEPR: Readonly<Record<string, VseprProfile>> = {
  H2O: {
    central: 'O',
    ligands: ['H', 'H'],
    lonePairs: 2,
    bondOrders: [1, 1],
    followsOctet: true,
    octetNote: 'O đạt 8e (2 cặp liên kết + 2 cặp chưa liên kết), H đạt 2e.',
    lewisAscii: 'H - :Ö: - H',
    angleDeg: 104.5,
  },
  CO2: {
    central: 'C',
    ligands: ['O', 'O'],
    lonePairs: 0,
    bondOrders: [2, 2],
    followsOctet: true,
    octetNote: 'C và cả hai nguyên tử O đều thỏa mãn quy tắc octet.',
    lewisAscii: ':Ö = C = Ö:',
    angleDeg: 180,
  },
  NH3: {
    central: 'N',
    ligands: ['H', 'H', 'H'],
    lonePairs: 1,
    bondOrders: [1, 1, 1],
    followsOctet: true,
    octetNote: 'N đạt 8e (3 liên kết đơn + 1 cặp e tự do), H đạt 2e.',
    lewisAscii: 'H - N(:)(H) - H',
    angleDeg: 107.0,
  },
  'NH4+': {
    central: 'N',
    ligands: ['H', 'H', 'H', 'H'],
    lonePairs: 0,
    bondOrders: [1, 1, 1, 1],
    followsOctet: true,
    octetNote: 'Ion NH4+ có 1 liên kết cho–nhận N→H+; N thỏa quy tắc octet.',
    lewisAscii: '[H - N(H)(H) - H]+',
    angleDeg: 109.5,
  },
  CH4: {
    central: 'C',
    ligands: ['H', 'H', 'H', 'H'],
    lonePairs: 0,
    bondOrders: [1, 1, 1, 1],
    followsOctet: true,
    octetNote: 'C tạo 4 liên kết đơn C-H, đạt bền vững octet.',
    lewisAscii: 'H - C(H)(H) - H',
    angleDeg: 109.5,
  },
  BF3: {
    central: 'B',
    ligands: ['F', 'F', 'F'],
    lonePairs: 0,
    bondOrders: [1, 1, 1],
    followsOctet: false,
    octetNote: 'Ngoại lệ thiếu octet: nguyên tử B trung tâm chỉ có 6e lớp ngoài cùng.',
    lewisAscii: 'F - B(F) - F',
    angleDeg: 120,
  },
  BeCl2: {
    central: 'Be',
    ligands: ['Cl', 'Cl'],
    lonePairs: 0,
    bondOrders: [1, 1],
    followsOctet: false,
    octetNote: 'Ngoại lệ thiếu octet: nguyên tử Be chỉ có 4e hóa trị bao quanh.',
    lewisAscii: 'Cl - Be - Cl',
    angleDeg: 180,
  },
  SO2: {
    central: 'S',
    ligands: ['O', 'O'],
    lonePairs: 1,
    bondOrders: [2, 1],
    followsOctet: true,
    octetNote: 'S có 1 liên kết đôi S=O, 1 liên kết cho–nhận S→O và 1 cặp e tự do.',
    lewisAscii: 'O = S(:) -> O',
    angleDeg: 119,
  },
  SO3: {
    central: 'S',
    ligands: ['O', 'O', 'O'],
    lonePairs: 0,
    bondOrders: [2, 2, 2],
    followsOctet: false,
    octetNote: 'Cấu trúc cộng hưởng tam giác phẳng đối xứng (hoặc mở rộng octet ở S).',
    lewisAscii: 'O = S(=O) = O',
    angleDeg: 120,
  },
  H2S: {
    central: 'S',
    ligands: ['H', 'H'],
    lonePairs: 2,
    bondOrders: [1, 1],
    followsOctet: true,
    octetNote: 'S đạt 8e với 2 cặp liên kết S-H và 2 cặp e chưa liên kết.',
    lewisAscii: 'H - :S: - H',
    angleDeg: 92.1,
  },
  PCl5: {
    central: 'P',
    ligands: ['Cl', 'Cl', 'Cl', 'Cl', 'Cl'],
    lonePairs: 0,
    bondOrders: [1, 1, 1, 1, 1],
    followsOctet: false,
    octetNote: 'Ngoại lệ mở rộng octet: P có 10e (5 cặp liên kết, lai hóa sp³d).',
    lewisAscii: 'PCl5 (lưỡng tháp tam giác)',
    angleDeg: 90,
  },
  SF6: {
    central: 'S',
    ligands: ['F', 'F', 'F', 'F', 'F', 'F'],
    lonePairs: 0,
    bondOrders: [1, 1, 1, 1, 1, 1],
    followsOctet: false,
    octetNote: 'Ngoại lệ mở rộng octet: S có 12e (6 cặp liên kết, lai hóa sp³d²).',
    lewisAscii: 'SF6 (bát diện đều)',
    angleDeg: 90,
  },
  HCN: {
    central: 'C',
    ligands: ['H', 'N'],
    lonePairs: 0,
    bondOrders: [1, 3],
    followsOctet: true,
    octetNote: 'C tạo 1 liên kết đơn C-H và 1 liên kết ba C≡N, đạt octet.',
    lewisAscii: 'H - C ≡ N:',
    angleDeg: 180,
  },
  CCl4: {
    central: 'C',
    ligands: ['Cl', 'Cl', 'Cl', 'Cl'],
    lonePairs: 0,
    bondOrders: [1, 1, 1, 1],
    followsOctet: true,
    octetNote: 'C đạt octet; 4 liên kết phân cực triệt tiêu nhau do đối xứng tứ diện đều.',
    lewisAscii: 'Cl - C(Cl)(Cl) - Cl',
    angleDeg: 109.5,
  },
  CHCl3: {
    central: 'C',
    ligands: ['H', 'Cl', 'Cl', 'Cl'],
    lonePairs: 0,
    bondOrders: [1, 1, 1, 1],
    followsOctet: true,
    octetNote: 'C đạt octet; phân tử bất đối xứng nên phân cực.',
    lewisAscii: 'H - C(Cl)(Cl) - Cl',
    angleDeg: 109.5,
  },
  HCl: {
    central: 'Cl',
    ligands: ['H'],
    lonePairs: 3,
    bondOrders: [1],
    followsOctet: true,
    octetNote: 'Cl đạt 8e, H đạt 2e; liên kết đơn phân cực về phía Cl.',
    lewisAscii: 'H - Cl:::',
    angleDeg: 180,
  },
  N2: {
    central: 'N',
    ligands: ['N'],
    lonePairs: 1,
    bondOrders: [3],
    followsOctet: true,
    octetNote: 'Hai nguyên tử N liên kết ba (N≡N), mỗi nguyên tử đạt 8e.',
    lewisAscii: ':N ≡ N:',
    angleDeg: 180,
  },
  O2: {
    central: 'O',
    ligands: ['O'],
    lonePairs: 2,
    bondOrders: [2],
    followsOctet: true,
    octetNote: 'Hai nguyên tử O nối đôi O=O, mỗi nguyên tử đạt 8e.',
    lewisAscii: ':Ö = Ö:',
    angleDeg: 180,
  },
};

function valenceElectronsMainGroup(symbol: string): number {
  const el = getElementData(symbol);
  if (el.group >= 13 && el.group <= 18) return el.group - 10;
  if (el.group <= 2) return el.group;
  return 2;
}

function geometryFromSteric(
  steric: number,
  lonePairs: number,
): {
  hybridization: HybridizationType;
  electronGeometry: VseprGeometry;
  molecularGeometry: VseprGeometry;
  angleDeg: number;
} {
  if (steric <= 1) {
    return { hybridization: 'none', electronGeometry: 'linear', molecularGeometry: 'linear', angleDeg: 180 };
  }
  if (steric === 2) {
    return { hybridization: 'sp', electronGeometry: 'linear', molecularGeometry: 'linear', angleDeg: 180 };
  }
  if (steric === 3) {
    return {
      hybridization: 'sp2',
      electronGeometry: 'trigonal-planar',
      molecularGeometry: lonePairs === 0 ? 'trigonal-planar' : 'bent',
      angleDeg: lonePairs === 0 ? 120 : 118,
    };
  }
  if (steric === 4) {
    if (lonePairs === 0) {
      return { hybridization: 'sp3', electronGeometry: 'tetrahedral', molecularGeometry: 'tetrahedral', angleDeg: 109.5 };
    }
    if (lonePairs === 1) {
      return {
        hybridization: 'sp3',
        electronGeometry: 'tetrahedral',
        molecularGeometry: 'trigonal-pyramidal',
        angleDeg: 107,
      };
    }
    if (lonePairs === 2) {
      return { hybridization: 'sp3', electronGeometry: 'tetrahedral', molecularGeometry: 'bent', angleDeg: 104.5 };
    }
    return { hybridization: 'sp3', electronGeometry: 'tetrahedral', molecularGeometry: 'linear', angleDeg: 180 };
  }
  if (steric === 5) {
    const geom: VseprGeometry =
      lonePairs === 0
        ? 'trigonal-bipyramidal'
        : lonePairs === 1
          ? 'seesaw'
          : lonePairs === 2
            ? 't-shaped'
            : 'linear';
    return { hybridization: 'sp3d', electronGeometry: 'trigonal-bipyramidal', molecularGeometry: geom, angleDeg: 90 };
  }
  const geom: VseprGeometry =
    lonePairs === 0 ? 'octahedral' : lonePairs === 1 ? 'square-pyramidal' : 'square-planar';
  return { hybridization: 'sp3d2', electronGeometry: 'octahedral', molecularGeometry: geom, angleDeg: 90 };
}

export function analyzeLewisAndVsepr(formula: string): LewisVseprResult {
  const op = 'analyzeLewisAndVsepr';
  const clean = formula.trim();
  const parsed = parseChemicalFormula(clean);

  // Total valence electrons
  let totalValence = -parsed.charge;
  for (const [sym, cnt] of Object.entries(parsed.counts)) {
    totalValence += valenceElectronsMainGroup(sym) * cnt;
  }

  const curated = CURATED_VSEPR[clean];
  let centralAtom: string;
  let surroundingAtoms: string[];
  let lonePairsOnCentral: number;
  let bondOrders: readonly BondOrder[];
  let followsOctet: boolean;
  let octetNote: string;
  let lewisAscii: string;
  let overrideAngle: number | null = null;

  if (curated) {
    centralAtom = curated.central;
    surroundingAtoms = [...curated.ligands];
    lonePairsOnCentral = curated.lonePairs;
    bondOrders = curated.bondOrders;
    followsOctet = curated.followsOctet;
    octetNote = curated.octetNote;
    lewisAscii = curated.lewisAscii;
    overrideAngle = curated.angleDeg;
  } else {
    // Generic single-center ABn solver
    const entries = Object.entries(parsed.counts);
    const totalAtoms = entries.reduce((s, [, c]) => s + c, 0);
    if (totalAtoms < 2) {
      throw new FastGeneralChemistryError('INVALID_INPUT', op, `Formula "${formula}" must contain at least 2 atoms.`);
    }
    // Choose central atom: non-H atom with smallest count, then lowest electronegativity
    const nonH = entries.filter(([sym]) => sym !== 'H');
    const sortedCandidates = (nonH.length > 0 ? nonH : entries).sort((a, b) => {
      if (a[1] !== b[1]) return a[1] - b[1];
      const chiA = getElementData(a[0]).electronegativity ?? 2.5;
      const chiB = getElementData(b[0]).electronegativity ?? 2.5;
      return chiA - chiB;
    });
    centralAtom = sortedCandidates[0]![0];
    surroundingAtoms = [];
    for (const [sym, cnt] of entries) {
      const rem = sym === centralAtom ? cnt - 1 : cnt;
      for (let i = 0; i < rem; i += 1) {
        surroundingAtoms.push(sym);
      }
    }

    const bondingPairs = surroundingAtoms.length;
    const electronsForLigands = surroundingAtoms.reduce((acc, s) => acc + (s === 'H' ? 2 : 8), 0);
    const remainingOnCentral = Math.max(0, totalValence - electronsForLigands);
    lonePairsOnCentral = Math.floor(remainingOnCentral / 2);
    bondOrders = surroundingAtoms.map(() => 1 as BondOrder);
    const centralElectrons = bondingPairs * 2 + lonePairsOnCentral * 2;
    followsOctet = centralElectrons === 8;
    octetNote = followsOctet
      ? `Nguyên tử trung tâm ${centralAtom} thỏa mãn quy tắc octet (8e).`
      : `Nguyên tử trung tâm ${centralAtom} có ${centralElectrons}e bao quanh (ngoại lệ octet).`;
    lewisAscii = `${centralAtom}(${surroundingAtoms.join(', ')}) — ${lonePairsOnCentral} cặp e tự do`;
  }

  const bondingPairs = surroundingAtoms.length;
  const stericNumber = bondingPairs + lonePairsOnCentral;
  const geom = geometryFromSteric(stericNumber, lonePairsOnCentral);
  const axNotation = `AX${bondingPairs}${lonePairsOnCentral > 0 ? `E${lonePairsOnCentral}` : ''}`;

  // Molecular polarity: symmetric geometries with identical ligands & no unbalanced lone pairs are nonpolar
  const allLigandsIdentical = new Set(surroundingAtoms).size <= 1;
  const symmetricGeometries = new Set<VseprGeometry>([
    'linear',
    'trigonal-planar',
    'tetrahedral',
    'trigonal-bipyramidal',
    'octahedral',
    'square-planar',
  ]);
  const isDiatomicSame = surroundingAtoms.length === 1 && surroundingAtoms[0] === centralAtom;
  const isDiatomicDifferent = surroundingAtoms.length === 1 && surroundingAtoms[0] !== centralAtom;

  let isPolar: boolean;
  if (isDiatomicSame) {
    isPolar = false;
  } else if (isDiatomicDifferent) {
    const chiA = getElementData(centralAtom).electronegativity ?? 2.2;
    const chiB = getElementData(surroundingAtoms[0]!).electronegativity ?? 2.2;
    isPolar = Math.abs(chiA - chiB) >= 0.4;
  } else {
    isPolar = !(symmetricGeometries.has(geom.molecularGeometry) && allLigandsIdentical);
  }

  return deepFreeze({
    kind: 'lewis-vsepr',
    formula: clean,
    centralAtom,
    surroundingAtoms,
    totalValenceElectrons: totalValence,
    bondingPairs,
    lonePairsOnCentral,
    stericNumber,
    axNotation,
    hybridization: geom.hybridization,
    electronGeometry: geom.electronGeometry,
    molecularGeometry: geom.molecularGeometry,
    idealBondAngleDeg: overrideAngle ?? geom.angleDeg,
    followsOctet,
    octetNote,
    isPolar,
    bondOrders,
    lewisAscii,
  });
}

interface ImfKnown {
  readonly bpC: number;
  readonly hBondInter: boolean;
  readonly hBondIntra: boolean;
  readonly polar: boolean;
  readonly solubility: 'high' | 'moderate' | 'low';
  readonly reason: string;
}

const KNOWN_IMF: Readonly<Record<string, ImfKnown>> = {
  H2O: { bpC: 100, hBondInter: true, hBondIntra: false, polar: true, solubility: 'high', reason: 'Mạng lưới liên kết hydrogen liên phân tử dày đặc (2 H + 2 cặp e trên O).' },
  HF: { bpC: 19.5, hBondInter: true, hBondIntra: false, polar: true, solubility: 'high', reason: 'Liên kết hydrogen H···F rất bền làm t°_s cao vượt trội so với HCl, HBr, HI.' },
  NH3: { bpC: -33.3, hBondInter: true, hBondIntra: false, polar: true, solubility: 'high', reason: 'Tạo liên kết hydrogen liên phân tử N-H···N và dễ tan trong nước.' },
  C2H5OH: { bpC: 78.4, hBondInter: true, hBondIntra: false, polar: true, solubility: 'high', reason: 'Nhóm -OH tạo liên kết hydrogen liên phân tử và với H2O.' },
  CH3COOH: { bpC: 118.1, hBondInter: true, hBondIntra: false, polar: true, solubility: 'high', reason: 'Tạo liên kết hydrogen dạng dimer bền vững giữa nhóm -COOH.' },
  CH3OH: { bpC: 64.7, hBondInter: true, hBondIntra: false, polar: true, solubility: 'high', reason: 'Nhóm -OH tạo liên kết hydrogen liên phân tử mạnh.' },
  HCl: { bpC: -85.1, hBondInter: false, hBondIntra: false, polar: true, solubility: 'high', reason: 'Không tạo liên kết hydrogen đáng kể; tương tác lưỡng cực–lưỡng cực + van der Waals.' },
  HBr: { bpC: -66.4, hBondInter: false, hBondIntra: false, polar: true, solubility: 'high', reason: 'Tương tác van der Waals tăng theo khối lượng phân tử lớn hơn HCl.' },
  HI: { bpC: -35.4, hBondInter: false, hBondIntra: false, polar: true, solubility: 'high', reason: 'Tương tác khuếch tán London lớn do M lớn (128 g/mol).' },
  H2S: { bpC: -60.3, hBondInter: false, hBondIntra: false, polar: true, solubility: 'moderate', reason: 'S có độ âm điện nhỏ hơn O nhiều nên không tạo liên kết hydrogen.' },
  CH4: { bpC: -161.5, hBondInter: false, hBondIntra: false, polar: false, solubility: 'low', reason: 'Phân tử không phân cực, chỉ có tương tác van der Waals (London) rất yếu.' },
  C2H6: { bpC: -88.6, hBondInter: false, hBondIntra: false, polar: false, solubility: 'low', reason: 'Không phân cực, tương tác London lớn hơn CH4 do M lớn hơn.' },
  CO2: { bpC: -78.5, hBondInter: false, hBondIntra: false, polar: false, solubility: 'moderate', reason: 'Phân tử thẳng không phân cực, tương tác van der Waals yếu.' },
  Cl2: { bpC: -34.0, hBondInter: false, hBondIntra: false, polar: false, solubility: 'moderate', reason: 'Phân tử không phân cực, chỉ có lực khuếch tán London.' },
  Br2: { bpC: 58.8, hBondInter: false, hBondIntra: false, polar: false, solubility: 'low', reason: 'M = 160 g/mol, tương tác van der Waals mạnh hơn Cl2 nên là chất lỏng.' },
  I2: { bpC: 184.3, hBondInter: false, hBondIntra: false, polar: false, solubility: 'low', reason: 'M = 254 g/mol, tương tác van der Waals lớn nhất nhóm halogen nên là chất rắn.' },
  'o-nitrophenol': { bpC: 216, hBondInter: false, hBondIntra: true, polar: true, solubility: 'low', reason: 'Liên kết hydrogen nội phân tử (-OH···O2N-) làm giảm liên kết liên phân tử → t°_s thấp hơn đồng phân para.' },
};

export function analyzeIntermolecularForces(formulas: readonly string[]): IntermolecularAnalysisResult {
  const op = 'analyzeIntermolecularForces';
  if (!Array.isArray(formulas) || formulas.length === 0) {
    throw new FastGeneralChemistryError('INVALID_INPUT', op, 'Provide at least one chemical formula.', {
      field: 'formulas',
    });
  }

  const rawEntries = formulas.map((formula) => {
    const clean = formula.trim();
    const known = KNOWN_IMF[clean];
    if (known) {
      let molarMass = 139.11;
      try {
        const parsed = parseChemicalFormula(clean);
        molarMass = Object.entries(parsed.counts).reduce(
          (s, [sym, cnt]) => s + getElementData(sym).atomicMass * cnt,
          0,
        );
      } catch {
        // Organic name like o-nitrophenol uses known molar mass
      }
      const dominantForce: IntermolecularForceEntry['dominantForce'] = known.hBondInter
        ? 'hydrogen-bond'
        : known.polar
          ? 'dipole-dipole'
          : 'london-dispersion';
      return {
        formula: clean,
        molarMass: Number(molarMass.toFixed(2)),
        isPolar: known.polar,
        hasIntermolecularHBond: known.hBondInter,
        hasIntramolecularHBond: known.hBondIntra,
        dominantForce,
        estimatedBoilingPointC: known.bpC,
        waterSolubility: known.solubility,
        reason: known.reason,
      };
    }

    const parsed = parseChemicalFormula(clean);
    const molarMass = Number(
      Object.entries(parsed.counts)
        .reduce((s, [sym, cnt]) => s + getElementData(sym).atomicMass * cnt, 0)
        .toFixed(2),
    );
    const hasH = (parsed.counts['H'] ?? 0) > 0;
    const hasFON =
      (parsed.counts['F'] ?? 0) > 0 || (parsed.counts['O'] ?? 0) > 0 || (parsed.counts['N'] ?? 0) > 0;
    const hBondInter = hasH && hasFON;
    const polar = Object.keys(parsed.counts).length > 1;
    const dominantForce: IntermolecularForceEntry['dominantForce'] = hBondInter
      ? 'hydrogen-bond'
      : polar
        ? 'dipole-dipole'
        : 'london-dispersion';
    const estBp = Number((-180 + molarMass * 1.45 + (hBondInter ? 120 : polar ? 35 : 0)).toFixed(1));
    return {
      formula: clean,
      molarMass,
      isPolar: polar,
      hasIntermolecularHBond: hBondInter,
      hasIntramolecularHBond: false,
      dominantForce,
      estimatedBoilingPointC: estBp,
      waterSolubility: hBondInter ? ('high' as const) : polar ? ('moderate' as const) : ('low' as const),
      reason: hBondInter
        ? 'Có nhóm chứa H gắn với F/O/N → hình thành liên kết hydrogen liên phân tử.'
        : polar
          ? 'Phân tử phân cực → tương tác lưỡng cực–lưỡng cực và van der Waals.'
          : 'Phân tử không phân cực → chỉ có tương tác van der Waals (tăng theo M).',
    };
  });

  const sorted = [...rawEntries].sort((a, b) => a.estimatedBoilingPointC - b.estimatedBoilingPointC);
  const rankMap = new Map<string, number>();
  sorted.forEach((item, idx) => rankMap.set(item.formula, idx + 1));

  const entries: IntermolecularForceEntry[] = rawEntries.map((item) => ({
    ...item,
    relativeBoilingRank: rankMap.get(item.formula) ?? 1,
  }));

  const boilingPointOrderAscending = sorted.map((s) => s.formula);
  const explanation = `Thứ tự nhiệt độ sôi tăng dần: ${boilingPointOrderAscending.join(' < ')}. Liên kết hydrogen liên phân tử làm tăng mạnh nhiệt độ sôi và độ tan trong nước; giữa các phân tử tương đồng không có liên kết hydrogen, tương tác van der Waals tăng theo khối lượng phân tử M.`;

  return deepFreeze({
    kind: 'intermolecular-analysis',
    entries,
    boilingPointOrderAscending,
    explanation,
  });
}
