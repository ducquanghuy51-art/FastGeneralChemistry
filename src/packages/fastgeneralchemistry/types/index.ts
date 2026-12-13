// ============================================================================
// fastgeneralchemistry — Shared Types & Contracts (./types)
// Pure TypeScript ESM · Zero external runtime dependencies
// ============================================================================

export type Identifier = string;

export type LocaleId = 'vi' | 'en';
export type AngleUnit = 'deg' | 'rad';

export interface BaseEntity<K extends string> {
  readonly kind: K;
  readonly id: Identifier;
  readonly meta?: Readonly<Record<string, unknown>> | undefined;
}

export type Payload<K extends string, T extends object> = Readonly<{ readonly kind: K } & T>;

export interface MathValue {
  readonly value: number | null;
  readonly exact?: string | undefined;
  readonly unit?: string | undefined;
  readonly display: string;
}

export interface BigRat {
  readonly num: bigint;
  readonly den: bigint;
}

export interface GlobalSetupOptions {
  readonly locale?: LocaleId | undefined;
  readonly theme?: ThemeId | undefined;
  readonly tolerance?: number | undefined;
  readonly seed?: number | null | undefined;
  readonly angleUnit?: AngleUnit | undefined;
  readonly precision?: number | undefined;
}

export interface GlobalSetup {
  readonly locale: LocaleId;
  readonly theme: ThemeId;
  readonly tolerance: number;
  readonly seed: number | null;
  readonly angleUnit: AngleUnit;
  readonly precision: number;
}

export interface FastGeneralChemistryContext {
  readonly kind: 'context';
  readonly locale: LocaleId;
  readonly theme: ThemeId;
  readonly tolerance: number;
  readonly seed: number | null;
  readonly angleUnit: AngleUnit;
  readonly precision: number;
  readonly temperatureK: number;
  readonly pressureBar: number;
}

export interface ContextOptions extends GlobalSetupOptions {
  readonly temperatureK?: number | undefined;
  readonly pressureBar?: number | undefined;
}

// ============================================================================
// 12 Standard Error Codes
// ============================================================================

export type ErrorCode =
  | 'INVALID_OPTION'
  | 'INVALID_ID'
  | 'MISSING_FIELD'
  | 'NOT_FOUND'
  | 'DUPLICATE_ID'
  | 'WRONG_KIND'
  | 'INVALID_INPUT'
  | 'PARSE_ERROR'
  | 'COMPUTATION_FAILED'
  | 'LIMIT_EXCEEDED'
  | 'ABORTED'
  | 'IO_ERROR';

export interface ErrorDetails {
  readonly field?: string | undefined;
  readonly expected?: string | undefined;
  readonly received?: unknown;
  readonly context?: Readonly<Record<string, unknown>> | undefined;
}

// ============================================================================
// 12 Standard Theme IDs & ThemeSpec
// ============================================================================

export type ThemeId =
  | 'sgk-vietnam'
  | 'nordic-textbook'
  | 'ams-classic'
  | 'swiss-editorial'
  | 'architect-sketch'
  | 'manuscript-parchment'
  | 'exam-universal'
  | 'blueprint-cad'
  | 'chalkboard-atelier'
  | 'cinema-dark'
  | 'obsidian-glass'
  | 'risograph-studio';

export interface ThemeMeta {
  readonly name: string;
  readonly mode: 'light' | 'dark';
  readonly printSafe: boolean;
  readonly colorblindSafe: boolean;
  readonly category: 'textbook' | 'editorial' | 'technical' | 'cinema';
}

export interface ThemeSlots {
  readonly canvas: string;
  readonly grid: string;
  readonly axis: string;
  readonly ink: string;
  readonly primary: string;
  readonly secondary: string;
  readonly accent: string;
  readonly highlight: string;
  readonly muted: string;
  readonly series: readonly string[];
}

export interface ThemeSpec {
  readonly id: ThemeId;
  readonly meta: ThemeMeta;
  readonly showBackground: boolean;
  readonly slots: ThemeSlots;
}

// ============================================================================
// SceneIR & Drivers Contracts
// ============================================================================

export type Point2D = readonly [number, number];

export interface Bounds2D {
  readonly x: readonly [number, number];
  readonly y: readonly [number, number];
}

export interface ViewportPadding {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

export interface Viewport {
  readonly width: number;
  readonly height: number;
  readonly bounds: Bounds2D;
  readonly padding: ViewportPadding;
  readonly scaleX: number;
  readonly scaleY: number;
}

export interface LatexLabel {
  readonly id: string;
  readonly at: Point2D;
  readonly text: string;
  readonly latex: string;
  readonly anchor?: 'start' | 'middle' | 'end' | undefined;
  readonly fontSize?: number | undefined;
  readonly color?: string | undefined;
}

export type ScenePrimitive =
  | {
      readonly kind: 'line';
      readonly id: string;
      readonly from: Point2D;
      readonly to: Point2D;
      readonly stroke?: string | undefined;
      readonly width?: number | undefined;
      readonly dash?: readonly number[] | undefined;
      readonly arrowEnd?: boolean | undefined;
      readonly arrowStart?: boolean | undefined;
      readonly opacity?: number | undefined;
    }
  | {
      readonly kind: 'polyline';
      readonly id: string;
      readonly points: readonly Point2D[];
      readonly stroke?: string | undefined;
      readonly fill?: string | undefined;
      readonly width?: number | undefined;
      readonly dash?: readonly number[] | undefined;
      readonly closed?: boolean | undefined;
      readonly opacity?: number | undefined;
    }
  | {
      readonly kind: 'circle';
      readonly id: string;
      readonly center: Point2D;
      readonly radius: number;
      readonly stroke?: string | undefined;
      readonly fill?: string | undefined;
      readonly width?: number | undefined;
      readonly dash?: readonly number[] | undefined;
      readonly opacity?: number | undefined;
    }
  | {
      readonly kind: 'rect';
      readonly id: string;
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      readonly rx?: number | undefined;
      readonly stroke?: string | undefined;
      readonly fill?: string | undefined;
      readonly strokeWidth?: number | undefined;
      readonly dash?: readonly number[] | undefined;
      readonly opacity?: number | undefined;
    }
  | {
      readonly kind: 'arc';
      readonly id: string;
      readonly center: Point2D;
      readonly radius: number;
      readonly startAngle: number;
      readonly endAngle: number;
      readonly stroke?: string | undefined;
      readonly width?: number | undefined;
      readonly opacity?: number | undefined;
    }
  | {
      readonly kind: 'text';
      readonly id: string;
      readonly at: Point2D;
      readonly text: string;
      readonly latex?: string | undefined;
      readonly color?: string | undefined;
      readonly fontSize?: number | undefined;
      readonly fontWeight?: 'normal' | 'medium' | 'semibold' | 'bold' | undefined;
      readonly anchor?: 'start' | 'middle' | 'end' | undefined;
      readonly baseline?: 'top' | 'middle' | 'bottom' | undefined;
      readonly fontFamily?: 'sans' | 'mono' | undefined;
    };

export interface SceneLayer {
  readonly id: string;
  readonly label?: string | undefined;
  readonly visible?: boolean | undefined;
  readonly primitives: readonly ScenePrimitive[];
}

export interface SceneIR {
  readonly kind: 'scene-ir';
  readonly version: '2.0';
  readonly width: number;
  readonly height: number;
  readonly theme: ThemeId;
  readonly viewport: Viewport;
  readonly layers: readonly SceneLayer[];
  readonly latexLabels: readonly LatexLabel[];
  readonly meta?: Readonly<Record<string, unknown>> | undefined;
}

export interface SceneBuilderOptions {
  readonly width?: number | undefined;
  readonly height?: number | undefined;
  readonly theme?: ThemeId | undefined;
  readonly grid?: boolean | undefined;
  readonly showAxes?: boolean | undefined;
  readonly padding?: Partial<ViewportPadding> | undefined;
  readonly bounds?: Bounds2D | undefined;
  readonly meta?: Readonly<Record<string, unknown>> | undefined;
}

export interface SvgRenderOptions {
  readonly includeBackground?: boolean | undefined;
  readonly title?: string | undefined;
  readonly className?: string | undefined;
  readonly responsive?: boolean | undefined;
  readonly layerIds?: readonly string[] | undefined;
}

export interface CanvasRenderOptions {
  readonly includeBackground?: boolean | undefined;
  readonly clear?: boolean | undefined;
  readonly pixelRatio?: number | undefined;
  readonly layerIds?: readonly string[] | undefined;
}

/** Structural Canvas 2D context interface so ./canvas stays 100% DOM-free. */
export interface Canvas2DLike {
  fillStyle: string;
  strokeStyle: string;
  lineWidth: number;
  globalAlpha: number;
  font: string;
  textAlign: 'left' | 'right' | 'center' | 'start' | 'end';
  textBaseline: 'top' | 'hanging' | 'middle' | 'alphabetic' | 'ideographic' | 'bottom';
  save(): void;
  restore(): void;
  scale(x: number, y: number): void;
  clearRect(x: number, y: number, w: number, h: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  strokeRect(x: number, y: number, w: number, h: number): void;
  beginPath(): void;
  closePath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  arc(x: number, y: number, radius: number, startAngle: number, endAngle: number, counterclockwise?: boolean): void;
  rect(x: number, y: number, w: number, h: number): void;
  fill(): void;
  stroke(): void;
  setLineDash(segments: number[]): void;
  fillText(text: string, x: number, y: number): void;
}

export interface HitTestResult {
  readonly layerId: string;
  readonly primitiveId: string;
  readonly kind: ScenePrimitive['kind'];
  readonly distance: number;
}

// ============================================================================
// Table & Serialization Contracts
// ============================================================================

export interface TableColumn {
  readonly key: string;
  readonly label: string;
  readonly align?: 'left' | 'center' | 'right' | undefined;
}

export interface TableData {
  readonly kind: 'table';
  readonly title?: string | undefined;
  readonly columns: readonly TableColumn[];
  readonly rows: readonly Readonly<Record<string, string | number | boolean | null>>[];
}

export interface SerializedEnvelope<T = unknown> {
  readonly schemaVersion: '2.0';
  readonly package: 'fastgeneralchemistry';
  readonly data: T;
}

// ============================================================================
// Domain Entities: General Chemistry
// ============================================================================

export type ElementBlock = 's' | 'p' | 'd' | 'f';
export type ElementCategory =
  | 'alkali-metal'
  | 'alkaline-earth'
  | 'transition-metal'
  | 'post-transition-metal'
  | 'metalloid'
  | 'reactive-nonmetal'
  | 'halogen'
  | 'noble-gas'
  | 'lanthanide'
  | 'actinide';

export type ElementGroupFamily = 'IA' | 'IIA' | 'IIIA' | 'IVA' | 'VA' | 'VIA' | 'VIIA' | 'VIIIA' | 'IB' | 'IIB' | 'IIIB' | 'IVB' | 'VB' | 'VIB' | 'VIIB' | 'VIIIB';

export interface ElementRecord {
  readonly atomicNumber: number;
  readonly symbol: string;
  readonly nameVi: string;
  readonly nameEn: string;
  readonly atomicMass: number;
  readonly electronegativity: number | null;
  readonly atomicRadiusPm: number;
  readonly firstIonizationKjMol: number;
  readonly period: number;
  readonly group: number;
  readonly groupLabel: ElementGroupFamily;
  readonly block: ElementBlock;
  readonly category: ElementCategory;
  readonly commonOxidationStates: readonly number[];
}

export interface ElementEntity extends BaseEntity<'element'>, ElementRecord {}

export type SpinArrow = 'up' | 'down';

export interface SubshellOccupancy {
  readonly n: number;
  readonly l: number;
  readonly subshell: string;
  readonly capacity: number;
  readonly electrons: number;
  readonly orbitals: readonly (readonly SpinArrow[])[];
}

export interface ElectronConfigEntity extends BaseEntity<'electron-config'> {
  readonly atomicNumber: number;
  readonly symbol: string;
  readonly charge: number;
  readonly totalElectrons: number;
  readonly isException: boolean;
  readonly fullNotation: string;
  readonly condensedNotation: string;
  readonly shells: readonly number[];
  readonly shellLabels: readonly { readonly shell: string; readonly n: number; readonly electrons: number }[];
  readonly subshells: readonly SubshellOccupancy[];
  readonly valenceElectrons: number;
  readonly outermostElectrons: number;
  readonly unpairedElectrons: number;
  readonly lastSubshell: string;
  readonly magneticProperty: 'paramagnetic' | 'diamagnetic';
}

export type BondOrder = 1 | 2 | 3;

export interface MoleculeBond {
  readonly from: number;
  readonly to: number;
  readonly order: BondOrder;
  readonly isCoordinate?: boolean | undefined;
}

export interface MoleculeAtom {
  readonly symbol: string;
  readonly count: number;
  readonly atomicMass: number;
}

export interface MoleculeEntity extends BaseEntity<'molecule'> {
  readonly formula: string;
  readonly name?: string | undefined;
  readonly charge: number;
  readonly composition: readonly MoleculeAtom[];
  readonly molarMass: number;
  readonly massPercent: Readonly<Record<string, number>>;
  readonly bonds?: readonly MoleculeBond[] | undefined;
}

export interface EquationSpecies {
  readonly formula: string;
  readonly coefficient: number;
  readonly state?: 's' | 'l' | 'g' | 'aq' | undefined;
  readonly charge: number;
}

export interface ChemicalEquationEntity extends BaseEntity<'chemical-equation'> {
  readonly reactants: readonly EquationSpecies[];
  readonly products: readonly EquationSpecies[];
  readonly reversible: boolean;
  readonly balanced: boolean;
  readonly display: string;
}

export interface ReactionThermodynamicsEntity extends BaseEntity<'reaction-thermodynamics'> {
  readonly equation: string;
  readonly deltaH298Kj: number;
  readonly activationEnergyKj?: number | undefined;
  readonly catalyzedEaKj?: number | undefined;
  readonly deltaS298J?: number | undefined;
  readonly reactionType: 'exothermic' | 'endothermic' | 'thermoneutral';
}

export type SoluteKind = 'strong-acid' | 'weak-acid' | 'strong-base' | 'weak-base' | 'salt' | 'buffer' | 'neutral';

export interface AqueousSolutionEntity extends BaseEntity<'aqueous-solution'> {
  readonly soluteFormula: string;
  readonly soluteKind: SoluteKind;
  readonly molarity: number;
  readonly volumeL: number;
  readonly ka?: number | undefined;
  readonly kb?: number | undefined;
  readonly conjugateMolarity?: number | undefined;
  readonly temperatureK: number;
}

export interface ElectrodeHalfCell {
  readonly couple: string;
  readonly oxidized: string;
  readonly reduced: string;
  readonly e0Volt: number;
  readonly electrons: number;
  readonly concentrationM: number;
}

export interface ElectrochemicalCellEntity extends BaseEntity<'electrochemical-cell'> {
  readonly anode: ElectrodeHalfCell;
  readonly cathode: ElectrodeHalfCell;
  readonly temperatureK: number;
  readonly cellNotation: string;
}

export interface ElectrolyticCellEntity extends BaseEntity<'electrolytic-cell'> {
  readonly mode: 'molten' | 'aqueous';
  readonly electrolyte: string;
  readonly molarity?: number | undefined;
  readonly volumeL?: number | undefined;
  readonly electrodeType: 'inert' | 'active';
  readonly anodeMaterial: string;
  readonly cathodeMaterial: string;
  readonly currentA: number;
  readonly timeSeconds: number;
  readonly efficiency: number;
}

// ============================================================================
// Compute Input & Result Payloads
// ============================================================================

export type UnitKind =
  | 'mol'
  | 'g'
  | 'kg'
  | 'mg'
  | 'L'
  | 'mL'
  | 'm3'
  | 'Pa'
  | 'kPa'
  | 'bar'
  | 'atm'
  | 'mmHg'
  | 'J'
  | 'kJ'
  | 'cal'
  | 'kcal'
  | 'C'
  | 'K';

export interface UnitConversionResult {
  readonly kind: 'unit-conversion';
  readonly input: number;
  readonly from: UnitKind;
  readonly to: UnitKind;
  readonly value: number;
  readonly display: string;
}

export interface PeriodicLocationResult {
  readonly kind: 'periodic-location';
  readonly atomicNumber: number;
  readonly symbol: string;
  readonly nameVi: string;
  readonly cell: number;
  readonly period: number;
  readonly group: number;
  readonly groupLabel: ElementGroupFamily;
  readonly block: ElementBlock;
  readonly category: ElementCategory;
  readonly metallicType: 'metal' | 'nonmetal' | 'metalloid' | 'noble-gas';
  readonly highestOxidationState: number | null;
  readonly highestOxideFormula: string | null;
  readonly highestHydroxideFormula: string | null;
  readonly oxideAcidBaseCharacter: 'basic' | 'amphoteric' | 'acidic' | 'neutral';
}

export interface PeriodicTrendComparison {
  readonly kind: 'periodic-trend-comparison';
  readonly elements: readonly {
    readonly symbol: string;
    readonly atomicNumber: number;
    readonly period: number;
    readonly group: number;
    readonly atomicRadiusPm: number;
    readonly electronegativity: number | null;
    readonly firstIonizationKjMol: number;
    readonly oxideCharacter: 'basic' | 'amphoteric' | 'acidic' | 'neutral';
  }[];
  readonly radiusOrderAscending: readonly string[];
  readonly electronegativityOrderAscending: readonly string[];
  readonly ionizationOrderAscending: readonly string[];
  readonly metallicCharacterOrderAscending: readonly string[];
  readonly nonmetallicCharacterOrderAscending: readonly string[];
  readonly summary: string;
}

export type BondClassification = 'nonpolar-covalent' | 'polar-covalent' | 'ionic';

export interface ChemicalBondAnalysis {
  readonly kind: 'bond-analysis';
  readonly elementA: string;
  readonly elementB: string;
  readonly chiA: number;
  readonly chiB: number;
  readonly deltaChi: number;
  readonly classification: BondClassification;
  readonly ionicCharacterPercent: number;
  readonly partialPositive: string | null;
  readonly partialNegative: string | null;
  readonly coordinateBondPossible: boolean;
  readonly explanation: string;
}

export type HybridizationType = 'sp' | 'sp2' | 'sp3' | 'sp3d' | 'sp3d2' | 'none';
export type VseprGeometry =
  | 'linear'
  | 'trigonal-planar'
  | 'bent'
  | 'tetrahedral'
  | 'trigonal-pyramidal'
  | 'trigonal-bipyramidal'
  | 'seesaw'
  | 't-shaped'
  | 'octahedral'
  | 'square-pyramidal'
  | 'square-planar';

export interface LewisVseprResult {
  readonly kind: 'lewis-vsepr';
  readonly formula: string;
  readonly centralAtom: string;
  readonly surroundingAtoms: readonly string[];
  readonly totalValenceElectrons: number;
  readonly bondingPairs: number;
  readonly lonePairsOnCentral: number;
  readonly stericNumber: number;
  readonly axNotation: string;
  readonly hybridization: HybridizationType;
  readonly electronGeometry: VseprGeometry;
  readonly molecularGeometry: VseprGeometry;
  readonly idealBondAngleDeg: number;
  readonly followsOctet: boolean;
  readonly octetNote: string;
  readonly isPolar: boolean;
  readonly bondOrders: readonly BondOrder[];
  readonly lewisAscii: string;
}

export interface IntermolecularForceEntry {
  readonly formula: string;
  readonly molarMass: number;
  readonly isPolar: boolean;
  readonly hasIntermolecularHBond: boolean;
  readonly hasIntramolecularHBond: boolean;
  readonly dominantForce: 'hydrogen-bond' | 'dipole-dipole' | 'london-dispersion';
  readonly relativeBoilingRank: number;
  readonly estimatedBoilingPointC: number;
  readonly waterSolubility: 'high' | 'moderate' | 'low';
  readonly reason: string;
}

export interface IntermolecularAnalysisResult {
  readonly kind: 'intermolecular-analysis';
  readonly entries: readonly IntermolecularForceEntry[];
  readonly boilingPointOrderAscending: readonly string[];
  readonly explanation: string;
}

export interface OxidationStateResult {
  readonly kind: 'oxidation-states';
  readonly formula: string;
  readonly totalCharge: number;
  readonly states: Readonly<Record<string, number>>;
  readonly exactStates: Readonly<Record<string, BigRat>>;
  readonly breakdown: readonly {
    readonly symbol: string;
    readonly count: number;
    readonly oxidationState: number;
    readonly display: string;
  }[];
}

export interface RedoxHalfReaction {
  readonly element: string;
  readonly fromState: number;
  readonly toState: number;
  readonly electronsTransferred: number;
  readonly role: 'oxidation' | 'reduction';
  readonly factor: number;
  readonly display: string;
}

export interface BalancedRedoxResult {
  readonly kind: 'balanced-redox';
  readonly inputEquation: string;
  readonly balancedEquation: string;
  readonly medium: 'neutral' | 'acidic' | 'basic';
  readonly isRedox: boolean;
  readonly isDisproportionation: boolean;
  readonly reducingAgent: string | null;
  readonly oxidizingAgent: string | null;
  readonly totalElectronsTransferred: number;
  readonly halfReactions: readonly RedoxHalfReaction[];
  readonly reactants: readonly EquationSpecies[];
  readonly products: readonly EquationSpecies[];
}

export interface EnthalpyReactionResult {
  readonly kind: 'reaction-enthalpy';
  readonly method: 'formation' | 'bond-energy' | 'hess';
  readonly deltaH298Kj: number;
  readonly reactionType: 'exothermic' | 'endothermic' | 'thermoneutral';
  readonly molesReacted: number;
  readonly heatTransferredKj: number;
  readonly formulaDisplay: string;
  readonly steps: readonly string[];
}

export interface ReactionRateResult {
  readonly kind: 'reaction-rate';
  readonly mode: 'average' | 'rate-law' | 'vant-hoff' | 'arrhenius';
  readonly rate: MathValue;
  readonly rateRatio?: number | undefined;
  readonly rateConstant?: number | undefined;
  readonly orderTotal?: number | undefined;
  readonly factorNotes: readonly string[];
}

export interface IceRow {
  readonly species: string;
  readonly side: 'reactant' | 'product';
  readonly coefficient: number;
  readonly initial: number;
  readonly change: number;
  readonly equilibrium: number;
}

export interface ChemicalEquilibriumResult {
  readonly kind: 'chemical-equilibrium';
  readonly kc: number;
  readonly kp: number;
  readonly deltaN: number;
  readonly reactionQuotientQ: number;
  readonly direction: 'forward' | 'reverse' | 'at-equilibrium';
  readonly extentX: number;
  readonly yieldPercent: number;
  readonly iceTable: readonly IceRow[];
}

export interface LeChatelierResult {
  readonly kind: 'le-chatelier';
  readonly disturbance: string;
  readonly shift: 'forward' | 'reverse' | 'no-shift';
  readonly kChanged: boolean;
  readonly explanation: string;
}

export interface AqueousPhResult {
  readonly kind: 'aqueous-ph';
  readonly pH: number;
  readonly pOH: number;
  readonly hPlusM: number;
  readonly ohMinusM: number;
  readonly regime: 'acidic' | 'neutral' | 'basic';
  readonly ionizationPercent?: number | undefined;
  readonly bufferNote?: string | undefined;
  readonly methodUsed: string;
}

export interface TitrationPoint {
  readonly volumeAddedMl: number;
  readonly pH: number;
  readonly region: 'initial' | 'buffer' | 'half-equivalence' | 'equivalence' | 'excess';
}

export interface TitrationCurveResult {
  readonly kind: 'titration-curve';
  readonly analyte: string;
  readonly titrant: string;
  readonly equivalenceVolumeMl: number;
  readonly equivalencePh: number;
  readonly halfEquivalenceVolumeMl: number;
  readonly halfEquivalencePh: number | null;
  readonly recommendedIndicator: string;
  readonly points: readonly TitrationPoint[];
}

export interface RedoxSpontaneityResult {
  readonly kind: 'redox-spontaneity';
  readonly oxidizingCouple: string;
  readonly reducingCouple: string;
  readonly e0CellVolt: number;
  readonly deltaG0Kj: number;
  readonly electrons: number;
  readonly equilibriumConstantK: number;
  readonly spontaneous: boolean;
  readonly reactionDisplay: string;
}

export interface GalvaniCellResult {
  readonly kind: 'galvani-cell';
  readonly presetName?: string | undefined;
  readonly anodeCouple: string;
  readonly cathodeCouple: string;
  readonly anodeReaction: string;
  readonly cathodeReaction: string;
  readonly overallReaction: string;
  readonly cellNotation: string;
  readonly electrons: number;
  readonly e0CellVolt: number;
  readonly eCellVolt: number;
  readonly reactionQuotientQ: number;
  readonly deltaG0Kj: number;
  readonly electronFlow: string;
}

export interface ElectrolysisResult {
  readonly kind: 'electrolysis';
  readonly mode: 'molten' | 'aqueous';
  readonly electrolyte: string;
  readonly electrodeType: 'inert' | 'active';
  readonly chargeCoulombs: number;
  readonly faradayMolesElectrons: number;
  readonly cathodeHalfReaction: string;
  readonly anodeHalfReaction: string;
  readonly overallEquation: string;
  readonly metalDepositedFormula: string | null;
  readonly metalMassGrams: number;
  readonly gasAtCathode: { readonly formula: string; readonly moles: number; readonly volumeL25C: number } | null;
  readonly gasAtAnode: { readonly formula: string; readonly moles: number; readonly volumeL25C: number } | null;
  readonly finalPh: number | null;
  readonly notes: readonly string[];
}
