import test from 'node:test';
import assert from 'node:assert/strict';

import {
  VERSION,
  VERSION_DATE,
  requireVersion,
  configureGlobal,
  getGlobalSetup,
  resetGlobalSetup,
  createContext,
  defaultContext,
  CHEMISTRY_CONSTANTS,
  getElementData,
  listElements,
  parseChemicalFormula,
  convertUnit,
  createElement,
  createElectronConfig,
  createMolecule,
  createChemicalEquation,
  createReactionThermodynamics,
  createAqueousSolution,
  createElectrochemicalCell,
  createElectrolyticCell,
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
} from '../index.js';

import {
  createSceneBuilder,
  buildScene,
  fitViewport,
  toViewportPoint,
  niceTicks,
  axesLayer,
  legendLayer,
  hitTestScene,
  getSceneLatexLabels,
  buildBohrAtomScene,
  buildOrbitalBoxScene,
  buildMoleculeGeometryScene,
  buildEnergyProfileScene,
  buildKineticsEquilibriumScene,
  buildTitrationCurveScene,
  buildGalvaniCellScene,
  buildElectrolyticCellScene,
} from '../ir/index.js';

import { SvgDriver, renderSvg } from '../drivers/svg/index.js';
import { CanvasDriver, renderCanvas } from '../drivers/canvas/index.js';
import {
  THEME_IDS,
  THEMES,
  getTheme,
  resolveTheme,
  contrastRatio,
  isWcagAA,
  listThemes,
} from '../themes/index.js';
import {
  FASTGENERALCHEMISTRY_ERROR_CODES,
  FastGeneralChemistryError,
  isFastGeneralChemistryError,
  isFastGeneralChemistryErrorCode,
} from '../errors/index.js';
import { encodeJson, decodeJson, toTable, toCsv } from '../serialization/index.js';
import type { Canvas2DLike } from '../types/index.js';

test('1. Version, config, context, constants & immutability', () => {
  assert.equal(VERSION, '2.0.0');
  assert.equal(VERSION_DATE, '2026-12-12');
  assert.equal(requireVersion('2.0.0'), true);
  assert.throws(() => requireVersion('3.0.0'), (err: unknown) => isFastGeneralChemistryError(err) && err.code === 'INVALID_OPTION');

  const updated = configureGlobal({ locale: 'en', theme: 'nordic-textbook', precision: 5 });
  assert.equal(updated.locale, 'en');
  assert.equal(getGlobalSetup().theme, 'nordic-textbook');
  assert.equal(Object.isFrozen(updated), true);
  resetGlobalSetup();

  const ctx = createContext({ temperatureK: 310, pressureBar: 1.5 });
  assert.equal(ctx.temperatureK, 310);
  assert.equal(Object.isFrozen(ctx), true);
  assert.equal(Object.isFrozen(defaultContext), true);
  assert.equal(Math.round(CHEMISTRY_CONSTANTS.F), 96485);
});

test('2. 12 Error codes, strict validation & unknown key rejection', () => {
  assert.equal(FASTGENERALCHEMISTRY_ERROR_CODES.length, 12);
  assert.equal(isFastGeneralChemistryErrorCode('INVALID_OPTION'), true);
  assert.equal(isFastGeneralChemistryErrorCode('UNKNOWN_CODE'), false);

  assert.throws(
    () => createElement('123bad', 'Fe'),
    (err: unknown) => err instanceof FastGeneralChemistryError && err.code === 'INVALID_ID',
  );
  assert.throws(
    () => createContext({ bogusKey: 1 } as never),
    (err: unknown) => isFastGeneralChemistryError(err) && err.code === 'INVALID_OPTION',
  );
  assert.throws(
    () => getElementData(999),
    (err: unknown) => isFastGeneralChemistryError(err) && err.code === 'NOT_FOUND',
  );
});

test('3. Periodic data (118 elements), formula parser, unit conversion & factories', () => {
  assert.equal(listElements().length, 118);
  const fe = getElementData('Fe');
  assert.equal(fe.atomicNumber, 26);
  assert.equal(fe.period, 4);

  const parsed = parseChemicalFormula('CuSO4·5H2O');
  assert.equal(parsed.counts['Cu'], 1);
  assert.equal(parsed.counts['S'], 1);
  assert.equal(parsed.counts['O'], 9);
  assert.equal(parsed.counts['H'], 10);

  const h2so4 = createMolecule('mol_h2so4', 'H2SO4', { name: 'Sulfuric acid' });
  assert.ok(Math.abs(h2so4.molarMass - 98.072) < 0.05);
  assert.equal(Object.isFrozen(h2so4), true);

  const tempK = convertUnit(25, 'C', 'K');
  assert.equal(tempK.value, 298.15);
  const barVal = convertUnit(1, 'atm', 'bar');
  assert.ok(Math.abs(barVal.value - 1.01325) < 1e-4);
  const molVal = convertUnit(18.015, 'g', 'mol', { molarMass: 18.015 });
  assert.ok(Math.abs(molVal.value - 1) < 1e-4);

  const eq = createChemicalEquation('eq_haber', {
    reactants: [{ formula: 'N2', coefficient: 1, state: 'g' }, { formula: 'H2', coefficient: 3, state: 'g' }],
    products: [{ formula: 'NH3', coefficient: 2, state: 'g' }],
    reversible: true,
  });
  assert.equal(eq.balanced, true);

  const thermo = createReactionThermodynamics('rxn_1', { equation: 'CH4 + 2O2 -> CO2 + 2H2O', deltaH298Kj: -890.3, activationEnergyKj: 150 });
  assert.equal(thermo.reactionType, 'exothermic');

  const sol = createAqueousSolution('sol_1', { soluteFormula: 'HCl', soluteKind: 'strong-acid', molarity: 0.1 });
  assert.equal(sol.molarity, 0.1);

  const cell = createElectrochemicalCell('cell_1', { leftCouple: 'Zn2+/Zn', rightCouple: 'Cu2+/Cu' });
  assert.equal(cell.anode.couple, 'Zn2+/Zn');
  assert.equal(cell.cathode.couple, 'Cu2+/Cu');

  const elCell = createElectrolyticCell('el_1', { mode: 'aqueous', electrolyte: 'CuSO4', currentA: 2, timeSeconds: 1930 });
  assert.equal(elCell.electrolyte, 'CuSO4');
});

test('4. Atomic structure (Cr, Cu exceptions, ions) & periodic trends', () => {
  const cr = computeElectronConfiguration(24);
  assert.equal(cr.isException, true);
  assert.equal(cr.condensedNotation, '[Ar] 3d⁵ 4s¹');
  assert.equal(cr.unpairedElectrons, 6);

  const cu = computeElectronConfiguration('Cu');
  assert.equal(cu.isException, true);
  assert.equal(cu.condensedNotation, '[Ar] 3d¹⁰ 4s¹');
  assert.equal(cu.unpairedElectrons, 1);

  const fe3 = createElectronConfig('ec_fe3', 'Fe', 3);
  assert.equal(fe3.totalElectrons, 23);
  assert.equal(fe3.condensedNotation, '[Ar] 3d⁵');
  assert.equal(fe3.unpairedElectrons, 5);

  const locS = locateInPeriodicTable('S');
  assert.equal(locS.period, 3);
  assert.equal(locS.groupLabel, 'VIA');
  assert.equal(locS.highestOxideFormula, 'SO3');
  assert.equal(locS.highestHydroxideFormula, 'H2SO4');

  const trends = comparePeriodicTrends(['Na', 'Mg', 'Al', 'Si', 'Cl']);
  assert.equal(trends.electronegativityOrderAscending[0], 'Na');
  assert.equal(trends.electronegativityOrderAscending[trends.electronegativityOrderAscending.length - 1], 'Cl');
});

test('5. Chemical bonding, Lewis/VSEPR & intermolecular forces', () => {
  const nacl = classifyChemicalBond('Na', 'Cl');
  assert.equal(nacl.classification, 'ionic');
  assert.ok(nacl.deltaChi > 2.0);

  const hcl = classifyChemicalBond('H', 'Cl');
  assert.equal(hcl.classification, 'polar-covalent');

  const h2o = analyzeLewisAndVsepr('H2O');
  assert.equal(h2o.hybridization, 'sp3');
  assert.equal(h2o.molecularGeometry, 'bent');
  assert.equal(h2o.lonePairsOnCentral, 2);
  assert.equal(h2o.isPolar, true);

  const co2 = analyzeLewisAndVsepr('CO2');
  assert.equal(co2.hybridization, 'sp');
  assert.equal(co2.molecularGeometry, 'linear');
  assert.equal(co2.isPolar, false);

  const imf = analyzeIntermolecularForces(['H2O', 'H2S', 'CH4']);
  assert.deepEqual(imf.boilingPointOrderAscending, ['CH4', 'H2S', 'H2O']);
});

test('6. Oxidation states, redox balancing (neutral/acidic/disproportionation) & enthalpy', () => {
  const kmno4 = computeOxidationStates('KMnO4');
  assert.equal(kmno4.states['Mn'], 7);
  assert.equal(kmno4.states['K'], 1);
  assert.equal(kmno4.states['O'], -2);

  const cuHno3 = balanceRedoxEquation('Cu + HNO3 -> Cu(NO3)2 + NO + H2O');
  assert.equal(cuHno3.balancedEquation, '3Cu + 8HNO3 → 3Cu(NO3)2 + 2NO + 4H2O');
  assert.equal(cuHno3.isRedox, true);
  assert.equal(cuHno3.reducingAgent, 'Cu');

  const disprop = balanceRedoxEquation('Cl2 + NaOH -> NaCl + NaClO + H2O');
  assert.equal(disprop.balancedEquation, 'Cl2 + 2NaOH → NaCl + NaClO + H2O');
  assert.equal(disprop.isDisproportionation, true);

  const ionicAcid = balanceRedoxEquation('MnO4- + Fe2+ -> Mn2+ + Fe3+', { medium: 'acidic' });
  assert.equal(ionicAcid.balancedEquation, 'MnO4- + 5Fe2+ + 8H+ → Mn2+ + 5Fe3+ + 4H2O');

  const dhForm = computeReactionEnthalpy({
    method: 'formation',
    reactants: [{ species: 'CH4(g)', coefficient: 1 }, { species: 'O2(g)', coefficient: 2 }],
    products: [{ species: 'CO2(g)', coefficient: 1 }, { species: 'H2O(l)', coefficient: 2 }],
  });
  assert.ok(Math.abs(dhForm.deltaH298Kj - (-890.3)) < 0.2);
  assert.equal(dhForm.reactionType, 'exothermic');

  const dhBond = computeReactionEnthalpy({
    method: 'bond-energy',
    brokenBonds: [{ bond: 'H-H', count: 1 }, { bond: 'Cl-Cl', count: 1 }],
    formedBonds: [{ bond: 'H-Cl', count: 2 }],
  });
  assert.equal(dhBond.deltaH298Kj, -183);

  const dhHess = computeReactionEnthalpy({
    method: 'hess',
    steps: [
      { label: 'C + O2 -> CO2', deltaHKj: -393.5, multiplier: 1 },
      { label: 'CO2 -> CO + 1/2 O2', deltaHKj: -283.0, multiplier: -1 },
    ],
  });
  assert.equal(dhHess.deltaH298Kj, -110.5);
});

test('7. Kinetics, chemical equilibrium (ICE), Le Chatelier, aqueous pH & titration', () => {
  const vh = computeReactionRate({ mode: 'vant-hoff', rateAtT1: 0.05, gamma: 3, t1C: 20, t2C: 50 });
  assert.equal(vh.rateRatio, 27);

  const arr = computeReactionRate({ mode: 'arrhenius', activationEnergyKj: 50, temperature1K: 300, temperature2K: 310, k1: 1 });
  assert.ok((arr.rateRatio ?? 0) > 1.8 && (arr.rateRatio ?? 0) < 2.1);

  const eq = computeChemicalEquilibrium({
    reactants: [
      { species: 'H2', coefficient: 1, initialM: 1.0 },
      { species: 'I2', coefficient: 1, initialM: 1.0 },
    ],
    products: [{ species: 'HI', coefficient: 2, initialM: 0 }],
    kc: 64,
    temperatureK: 700,
  });
  // Analytical check: (2x)^2 / (1-x)^2 = 64 -> 2x/(1-x) = 8 -> x = 0.8
  assert.ok(Math.abs(eq.extentX - 0.8) < 1e-4);
  assert.equal(eq.yieldPercent, 80);

  const shift = predictLeChatelierShift({ deltaHKj: -92, deltaNGas: -2, disturbance: 'increase-pressure' });
  assert.equal(shift.shift, 'forward');

  const phStrong = computeAqueousPh({ mode: 'strong-acid', concentrationM: 0.01 });
  assert.ok(Math.abs(phStrong.pH - 2.0) < 0.01);

  const phWeak = computeAqueousPh({ mode: 'weak-acid', concentrationM: 0.1, formula: 'CH3COOH' });
  assert.ok(Math.abs(phWeak.pH - 2.88) < 0.05);

  const phBuf = computeAqueousPh({ mode: 'buffer', acidMolarity: 0.1, conjugateBaseMolarity: 0.1, formula: 'CH3COOH' });
  assert.ok(Math.abs(phBuf.pH - 4.76) < 0.02);

  const titr = computeTitrationCurve({
    analyteFormula: 'CH3COOH',
    analyteKind: 'weak-acid',
    analyteMolarity: 0.1,
    analyteVolumeMl: 25,
    titrantMolarity: 0.1,
  });
  assert.equal(titr.equivalenceVolumeMl, 25);
  assert.ok(titr.equivalencePh > 8.5 && titr.equivalencePh < 9.0);
});

test('8. Electrochemistry: spontaneity, Galvani cell, Nernst & Faraday electrolysis', () => {
  const spont = predictRedoxSpontaneity('Cu2+/Cu', 'Zn2+/Zn');
  assert.equal(spont.spontaneous, true);
  assert.equal(spont.e0CellVolt, 1.1);

  const galv = computeGalvaniCell({
    anodeCouple: 'Zn2+/Zn',
    cathodeCouple: 'Cu2+/Cu',
    anodeConcentrationM: 0.1,
    cathodeConcentrationM: 1.0,
  });
  // E = 1.10 - (0.05916/2)*log10(0.1) = 1.1296 V
  assert.ok(Math.abs(galv.eCellVolt - 1.1296) < 0.002);

  const elec = computeElectrolysis({
    mode: 'aqueous',
    electrolyte: 'CuSO4',
    currentA: 5,
    timeSeconds: 1929.7, // ~0.1 mol e- -> 0.05 mol Cu -> ~3.177 g
    volumeL: 1.0,
  });
  assert.equal(elec.metalDepositedFormula, 'Cu');
  assert.ok(Math.abs(elec.metalMassGrams - 3.177) < 0.05);
  assert.ok(elec.finalPh !== null && elec.finalPh < 2.0);
});

test('9. All 12 Themes satisfy WCAG AA contrast (>= 4.5)', () => {
  assert.equal(THEME_IDS.length, 12);
  assert.equal(listThemes().length, 12);
  for (const id of THEME_IDS) {
    const theme = getTheme(id);
    assert.equal(Object.isFrozen(theme), true);
    const ratio = contrastRatio(theme.slots.ink, theme.slots.canvas);
    assert.ok(ratio >= 4.5, `Theme "${id}" failed WCAG AA contrast: ${ratio}`);
    assert.equal(isWcagAA(theme.slots.ink, theme.slots.canvas), true);
    assert.equal(resolveTheme(id).id, id);
  }
  assert.equal(THEMES['sgk-vietnam'].meta.mode, 'light');
});

test('10. SceneIR builders, SvgDriver, CanvasDriver, HitTest & Serialization', () => {
  const vp = fitViewport({ x: [0, 10], y: [0, 10] }, { width: 500, height: 300 });
  const pt = toViewportPoint([5, 5], vp);
  assert.equal(pt.length, 2);
  assert.ok(niceTicks(0, 14, 6).length >= 3);

  const customScene = createSceneBuilder({ width: 500, height: 300, theme: 'sgk-vietnam', showAxes: true })
    .setViewport({ x: [0, 10], y: [0, 10] })
    .addLayer(legendLayer([{ label: 'A', color: '#0369A1' }], vp, 'sgk-vietnam'))
    .addCircle({ id: 'c1', center: [5, 5], radius: 1, fill: '#0369A1' })
    .addText({ id: 't1', at: [5, 7], text: 'H2O', latex: '\\mathrm{H_2O}' })
    .build();
  assert.equal(Object.isFrozen(customScene), true);
  assert.equal(getSceneLatexLabels(customScene).length, 1);
  assert.ok(hitTestScene(customScene, pt[0], pt[1], 30).length >= 1);

  const built = buildScene([axesLayer(vp, 'blueprint-cad')], { width: 500, height: 300, theme: 'blueprint-cad', bounds: vp.bounds });
  assert.equal(built.theme, 'blueprint-cad');

  const scenes = [
    buildBohrAtomScene('Na'),
    buildOrbitalBoxScene('Cr'),
    buildMoleculeGeometryScene('H2O', { showHydrogenBond: true }),
    buildEnergyProfileScene({ deltaHKj: -92, eaUncatalyzedKj: 180, eaCatalyzedKj: 110 }),
    buildKineticsEquilibriumScene({ reactantLabel: 'N2O4', productLabel: 'NO2', initialReactantM: 1.0, equilibriumReactantM: 0.4, equilibriumProductM: 1.2 }),
    buildTitrationCurveScene({ analyteFormula: 'CH3COOH', analyteKind: 'weak-acid', analyteMolarity: 0.1, analyteVolumeMl: 25, titrantMolarity: 0.1 }),
    buildGalvaniCellScene({ anodeCouple: 'Zn2+/Zn', cathodeCouple: 'Cu2+/Cu' }),
    buildElectrolyticCellScene({ mode: 'aqueous', electrolyte: 'CuSO4', currentA: 2, timeSeconds: 1930 }),
  ];

  const svgDriver = new SvgDriver({ responsive: true });
  for (const sc of scenes) {
    const svg = svgDriver.render(sc);
    assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
    assert.ok(svg.includes('data-layer='));
    assert.equal(svg.includes('<script'), false);
    assert.equal(renderSvg(sc).endsWith('</svg>'), true);
  }

  // Test CanvasDriver against a minimal mock Canvas2DLike context
  let drawCalls = 0;
  const mockCtx: Canvas2DLike = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    save() {},
    restore() {},
    scale() {},
    clearRect() { drawCalls += 1; },
    fillRect() { drawCalls += 1; },
    strokeRect() { drawCalls += 1; },
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    rect() {},
    fill() { drawCalls += 1; },
    stroke() { drawCalls += 1; },
    setLineDash() {},
    fillText() { drawCalls += 1; },
  };
  const canvasDriver = new CanvasDriver();
  canvasDriver.render(scenes[0]!, mockCtx);
  renderCanvas(scenes[6]!, mockCtx);
  assert.ok(drawCalls > 15);

  // Serialization with BigInt & special numbers + Table/CSV
  const encoded = encodeJson({ ratio: { num: 8n, den: 3n }, inf: Number.POSITIVE_INFINITY, nan: Number.NaN });
  const decoded = decodeJson<{ ratio: { num: bigint; den: bigint }; inf: number; nan: number }>(encoded);
  assert.equal(decoded.package, 'fastgeneralchemistry');
  assert.equal(decoded.data.ratio.num, 8n);
  assert.equal(decoded.data.inf, Number.POSITIVE_INFINITY);
  assert.equal(Number.isNaN(decoded.data.nan), true);

  const tbl = toTable([{ symbol: 'H', Z: 1 }, { symbol: 'O', Z: 8 }], { title: 'Elements' });
  const csv = toCsv(tbl);
  assert.equal(csv, 'symbol,Z\nH,1\nO,8');
});
