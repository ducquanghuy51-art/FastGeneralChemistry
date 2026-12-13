// ============================================================================
// JSAtlas — fastgeneralchemistry API Catalog: Pillars 1, 2, 3
// ============================================================================

import type { JsMajorGroup } from '../../types/atlas';

export const PILLARS_1_TO_3: readonly JsMajorGroup[] = [
  // --------------------------------------------------------------------------
  // TRỤ CỘT 1: Cấu hình, Phiên bản & Ngữ cảnh (config-context)
  // --------------------------------------------------------------------------
  {
    id: 'pillar-1-config',
    scope: 'public',
    name: '1. Cấu hình, Phiên bản & Ngữ cảnh',
    description: 'Quản lý phiên bản gói, thiết lập toàn cục và ngữ cảnh tính toán cục bộ bất biến.',
    groups: [
      {
        id: 'config-context',
        name: 'Phiên bản, Cấu hình & Ngữ cảnh',
        description: 'VERSION, requireVersion, configureGlobal, getGlobalSetup, createContext và defaultContext.',
        items: [
          {
            id: 'fgc-version',
            groupId: 'config-context',
            name: 'VERSION / VERSION_DATE',
            title: 'VERSION & VERSION_DATE',
            kind: 'const',
            subpath: '.',
            summary: 'Hằng số phiên bản SemVer (2.0.0) và ngày phát hành chuẩn của gói fastgeneralchemistry.',
            definition: 'Cung cấp thông tin phiên bản bất biến để kiểm tra tương thích với hệ sinh thái webdocs.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Xuất hằng số phiên bản chính thức.' }],
            relatedApis: [{ name: 'requireVersion', targetId: 'fgc-require-version', note: 'Kiểm tra phiên bản tối thiểu.' }],
            syntax: { signature: 'export const VERSION: "2.0.0"; export const VERSION_DATE: "2026-12-12";', parameters: [], returnType: 'string' },
            exampleCaption: 'Đọc phiên bản hiện hành của fastgeneralchemistry.',
            exampleCode: `import { VERSION, VERSION_DATE } from 'fastgeneralchemistry';

return {
  metrics: [
    { label: 'Phiên bản', value: VERSION },
    { label: 'Ngày phát hành', value: VERSION_DATE },
  ],
  result: { VERSION, VERSION_DATE },
};`,
          },
          {
            id: 'fgc-require-version',
            groupId: 'config-context',
            name: 'requireVersion',
            title: 'requireVersion(minVersion)',
            kind: 'function',
            subpath: '.',
            summary: 'Kiểm tra gói hiện tại có đạt yêu cầu phiên bản SemVer tối thiểu hay không (fail-fast).',
            definition: 'Trả về true nếu VERSION >= minVersion, ngược lại ném FastGeneralChemistryError với mã INVALID_OPTION.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Ràng buộc tương thích phiên bản.' }],
            relatedApis: [{ name: 'VERSION', targetId: 'fgc-version', note: 'Chuỗi phiên bản hiện tại.' }],
            syntax: {
              signature: 'function requireVersion(minVersion: string): boolean',
              parameters: [{ name: 'minVersion', type: 'string', required: true, description: 'Phiên bản tối thiểu dạng X.Y.Z.' }],
              returnType: 'boolean',
            },
            exampleCode: `import { VERSION, requireVersion } from 'fastgeneralchemistry';

const ok = requireVersion('2.0.0');
return {
  metrics: [
    { label: 'Current VERSION', value: VERSION },
    { label: 'Satisfies >= 2.0.0', value: String(ok) },
  ],
  result: { version: VERSION, satisfies: ok },
};`,
          },
          {
            id: 'fgc-configure-global',
            groupId: 'config-context',
            name: 'configureGlobal / getGlobalSetup / resetGlobalSetup',
            title: 'configureGlobal & getGlobalSetup',
            kind: 'function',
            subpath: '.',
            summary: 'Đọc, cập nhật và đặt lại thiết lập toàn cục bất biến (locale, theme, precision, tolerance).',
            definition: 'Mọi cấu hình trả về đều được deepFreeze và kiểm định khóa hợp lệ qua rejectUnknownKeys.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Thiết lập cấu hình mặc định của thư viện.' }],
            relatedApis: [{ name: 'createContext', targetId: 'fgc-create-context', note: 'Tạo ngữ cảnh cục bộ kế thừa cấu hình toàn cục.' }],
            syntax: {
              signature: 'function configureGlobal(options: GlobalSetupOptions): GlobalSetup',
              parameters: [{ name: 'options', type: 'GlobalSetupOptions', required: true, description: 'Đối tượng chứa locale, theme, tolerance, precision, angleUnit, seed.' }],
              returnType: 'GlobalSetup',
            },
            exampleCode: `import { configureGlobal, getGlobalSetup, resetGlobalSetup } from 'fastgeneralchemistry';

const updated = configureGlobal({ locale: 'vi', theme: 'nordic-textbook', precision: 5 });
const current = getGlobalSetup();
const restored = resetGlobalSetup();

return {
  metrics: [
    { label: 'Theme cập nhật', value: updated.theme },
    { label: 'Precision', value: String(current.precision) },
    { label: 'Sau khi reset', value: restored.theme },
  ],
  result: { updated, restored },
};`,
          },
          {
            id: 'fgc-create-context',
            groupId: 'config-context',
            name: 'createContext / defaultContext',
            title: 'createContext(options?) & defaultContext',
            kind: 'function',
            subpath: '.',
            summary: 'Khởi tạo ngữ cảnh tính toán hóa lý bất biến (nhiệt độ T, áp suất P, độ chính xác, theme).',
            definition: 'Mọi hàm thuần đều có thể nhận cấu hình cục bộ qua FastGeneralChemistryContext thay vì phụ thuộc biến toàn cục.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Quản lý trạng thái cấu hình cục bộ bất biến.' }],
            relatedApis: [{ name: 'configureGlobal', targetId: 'fgc-configure-global', note: 'Thiết lập giá trị kế thừa toàn cục.' }],
            syntax: {
              signature: 'function createContext(options?: ContextOptions): FastGeneralChemistryContext',
              parameters: [{ name: 'options', type: 'ContextOptions', required: false, description: 'Tùy chọn temperatureK, pressureBar, theme, precision.' }],
              returnType: 'FastGeneralChemistryContext',
            },
            exampleCode: `import { createContext, defaultContext } from 'fastgeneralchemistry';

const labCtx = createContext({ temperatureK: 310.15, pressureBar: 1.0, theme: 'sgk-vietnam', precision: 4 });
return {
  metrics: [
    { label: 'Default T₀', value: String(defaultContext.temperatureK), unit: 'K' },
    { label: 'Custom T', value: String(labCtx.temperatureK), unit: 'K' },
    { label: 'Frozen', value: String(Object.isFrozen(labCtx)) },
  ],
  result: { defaultContext, labCtx },
};`,
          },
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // TRỤ CỘT 2: Khởi tạo & Biến đổi Dữ liệu (data-create, data-special, data-transform)
  // --------------------------------------------------------------------------
  {
    id: 'pillar-2-data',
    scope: 'public',
    name: '2. Khởi tạo & Biến đổi Dữ liệu',
    description: 'Cơ sở dữ liệu 118 nguyên tố, hằng số hóa lý, bảng tra cứu chuẩn, quy đổi đơn vị và 8 factory thực thể bất biến.',
    groups: [
      {
        id: 'data-special',
        name: 'Cơ sở Dữ liệu Nguyên tố & Hằng số Hóa lý',
        description: 'CHEMISTRY_CONSTANTS, bảng 118 nguyên tố, ΔfH°, Eb, Ka/Kb và dãy thế điện cực chuẩn E°.',
        items: [
          {
            id: 'fgc-constants',
            groupId: 'data-special',
            name: 'CHEMISTRY_CONSTANTS',
            title: 'CHEMISTRY_CONSTANTS',
            kind: 'const',
            subpath: '.',
            summary: 'Bộ hằng số hóa lý chuẩn SI & GDPT 2018 (N_A, R, F = 96485 C/mol, T₀ = 298.15 K, V_m = 24.79 L/mol).',
            definition: 'Đối tượng bất biến chứa toàn bộ hằng số vật lý – hóa học chuẩn xác dùng thống nhất cho toàn bộ thư viện.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Cung cấp hằng số hóa lý chuẩn.' }],
            relatedApis: [{ name: 'convertUnit', targetId: 'fgc-convert-unit', note: 'Quy đổi đơn vị hóa học.' }],
            syntax: { signature: 'export const CHEMISTRY_CONSTANTS: Readonly<{ N_A, R, F, T_0, V_M_25C_1BAR, K_W_298, ... }>', parameters: [] },
            exampleCode: `import { CHEMISTRY_CONSTANTS } from 'fastgeneralchemistry';
import { toTable } from 'fastgeneralchemistry/serialization';

const rows = Object.entries(CHEMISTRY_CONSTANTS).map(([symbol, value]) => ({
  symbol,
  value,
}));
return {
  metrics: [
    { label: 'Faraday F', value: CHEMISTRY_CONSTANTS.F.toFixed(2), unit: 'C/mol' },
    { label: 'Khí lý tưởng R', value: CHEMISTRY_CONSTANTS.R.toFixed(4), unit: 'J/(mol·K)' },
    { label: 'V_m (25°C, 1 bar)', value: String(CHEMISTRY_CONSTANTS.V_M_25C_1BAR), unit: 'L/mol' },
    { label: 'Nernst 298 K', value: String(CHEMISTRY_CONSTANTS.NERNST_298), unit: 'V' },
  ],
  table: toTable(rows, { title: 'Hằng số Hóa lý Chuẩn' }),
  result: CHEMISTRY_CONSTANTS,
};`,
          },
          {
            id: 'fgc-reference-tables',
            groupId: 'data-special',
            name: 'STANDARD_ENTHALPIES / BOND_ENERGIES / ACID_BASE_CONSTANTS / STANDARD_POTENTIALS',
            title: 'Bảng tra cứu Nhiệt tạo thành, E_b, Ka/Kb & E°',
            kind: 'const',
            subpath: '.',
            summary: 'Kho dữ liệu chuẩn ΔfH°₂₉₈, năng lượng liên kết Eb, hằng số Ka/Kb và dãy thế điện cực chuẩn E°.',
            definition: 'Cung cấp dữ liệu chuẩn xác được đóng băng sẵn để phục vụ tính toán nhiệt hóa học, dung dịch pH và điện hóa.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Bảng tra cứu hóa học đại cương chuẩn.' }],
            relatedApis: [
              { name: 'computeReactionEnthalpy', targetId: 'fgc-reaction-enthalpy', note: 'Sử dụng ΔfH° và Eb.' },
              { name: 'computeGalvaniCell', targetId: 'fgc-galvani-cell', note: 'Sử dụng bảng E°.' },
            ],
            syntax: { signature: 'export const STANDARD_ENTHALPIES, BOND_ENERGIES, ACID_BASE_CONSTANTS, STANDARD_POTENTIALS', parameters: [] },
            exampleCode: `import { STANDARD_ENTHALPIES, BOND_ENERGIES, ACID_BASE_CONSTANTS, STANDARD_POTENTIALS } from 'fastgeneralchemistry';
import { toTable } from 'fastgeneralchemistry/serialization';

const rows = Object.values(STANDARD_POTENTIALS).slice(0, 12).map((e) => ({
  couple: e.couple,
  e0Volt: e.e0Volt,
  electrons: e.electrons,
  halfReaction: e.halfReaction,
}));

return {
  metrics: [
    { label: 'Số chất ΔfH°₂₉₈', value: String(Object.keys(STANDARD_ENTHALPIES).length) },
    { label: 'Số liên kết Eb', value: String(Object.keys(BOND_ENERGIES).length) },
    { label: 'Số acid/base Ka/Kb', value: String(Object.keys(ACID_BASE_CONSTANTS).length) },
    { label: 'Số cặp E°', value: String(Object.keys(STANDARD_POTENTIALS).length) },
  ],
  table: toTable(rows, { title: 'Dãy thế điện cực chuẩn E° (298.15 K)' }),
  result: { enthalpies: Object.keys(STANDARD_ENTHALPIES).length, potentials: Object.keys(STANDARD_POTENTIALS).length },
};`,
          },
          {
            id: 'fgc-get-element-data',
            groupId: 'data-special',
            name: 'getElementData / listElements',
            title: 'getElementData(id) & listElements(filter?)',
            kind: 'function',
            subpath: '.',
            summary: 'Tra cứu dữ liệu chuẩn của bất kỳ nguyên tố nào trong 118 nguyên tố (theo Z hoặc ký hiệu) và lọc theo chu kỳ/nhóm/họ.',
            definition: 'Trả về bản ghi ElementRecord bất biến gồm Z, nguyên tử khối, độ âm điện Pauling, bán kính pm, năng lượng ion hóa I₁ và các số oxi hóa phổ biến.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Truy vấn cơ sở dữ liệu Bảng tuần hoàn 118 nguyên tố.' }],
            relatedApis: [{ name: 'locateInPeriodicTable', targetId: 'fgc-locate-periodic', note: 'Phân tích vị trí & oxide cao nhất.' }],
            syntax: {
              signature: 'function getElementData(identifier: number | string): ElementRecord',
              parameters: [{ name: 'identifier', type: 'number | string', required: true, description: 'Số hiệu nguyên tử Z (1..118) hoặc ký hiệu hóa học (vd: "Fe", 26).' }],
              returnType: 'ElementRecord',
            },
            exampleCode: `import { getElementData, listElements } from 'fastgeneralchemistry';
import { toTable } from 'fastgeneralchemistry/serialization';

const fe = getElementData('Fe');
const period3 = listElements({ period: 3 });
const rows = period3.map((e) => ({
  Z: e.atomicNumber,
  symbol: e.symbol,
  mass: e.atomicMass,
  chi: e.electronegativity ?? '-',
  radiusPm: e.atomicRadiusPm,
  I1_kJ: e.firstIonizationKjMol,
  group: e.groupLabel,
}));

return {
  metrics: [
    { label: 'Tổng số nguyên tố', value: String(listElements().length) },
    { label: 'Fe (Z)', value: String(fe.atomicNumber) },
    { label: 'Độ âm điện Fe', value: String(fe.electronegativity) },
    { label: 'Chu kỳ 3', value: String(period3.length), unit: 'nguyên tố' },
  ],
  table: toTable(rows, { title: 'Các nguyên tố Chu kỳ 3' }),
  result: { fe, period3Count: period3.length },
};`,
          },
        ],
      },
      {
        id: 'data-transform',
        name: 'Phân tích Công thức & Quy đổi Đơn vị',
        description: 'parseChemicalFormula (hỗ trợ ngoặc lồng, tinh thể ngậm nước, điện tích ion) và convertUnit.',
        items: [
          {
            id: 'fgc-parse-formula',
            groupId: 'data-transform',
            name: 'parseChemicalFormula',
            title: 'parseChemicalFormula(formula)',
            kind: 'function',
            subpath: '.',
            summary: 'Phân tích công thức hóa học thành số nguyên tử từng nguyên tố và điện tích ion.',
            definition: 'Hỗ trợ dấu ngoặc lồng (vd: Fe2(SO4)3), muối ngậm nước (CuSO4·5H2O), trạng thái pha và điện tích ion (MnO4-, Cr2O7^2-, Fe3+).',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Trình phân tích công thức hóa học thuần.' }],
            relatedApis: [{ name: 'createMolecule', targetId: 'fgc-create-molecule', note: 'Tính phân tử khối & % khối lượng.' }],
            syntax: {
              signature: 'function parseChemicalFormula(rawFormula: string): ParsedFormula',
              parameters: [{ name: 'rawFormula', type: 'string', required: true, description: 'Chuỗi công thức phân tử hoặc ion.' }],
              returnType: 'ParsedFormula',
            },
            exampleCode: `import { parseChemicalFormula } from 'fastgeneralchemistry';
import { toTable } from 'fastgeneralchemistry/serialization';

const hydrate = parseChemicalFormula('CuSO4·5H2O');
const permanganate = parseChemicalFormula('MnO4-');
const dichromate = parseChemicalFormula('Cr2O7^2-');

const rows = Object.entries(hydrate.counts).map(([element, atoms]) => ({ element, atoms }));
return {
  metrics: [
    { label: 'CuSO4·5H2O (số O)', value: String(hydrate.counts.O) },
    { label: 'Điện tích MnO4-', value: String(permanganate.charge) },
    { label: 'Điện tích Cr2O7^2-', value: String(dichromate.charge) },
  ],
  table: toTable(rows, { title: 'Thành phần nguyên tử trong CuSO4·5H2O' }),
  result: { hydrate, permanganate, dichromate },
};`,
          },
          {
            id: 'fgc-convert-unit',
            groupId: 'data-transform',
            name: 'convertUnit',
            title: 'convertUnit(value, from, to, options?)',
            kind: 'function',
            subpath: '.',
            summary: 'Quy đổi đơn vị hóa học chuẩn: mol ↔ g, atm ↔ bar ↔ Pa, kJ ↔ kcal, °C ↔ K, L ↔ mL ↔ m³.',
            definition: 'Kiểm định tương thích thứ nguyên trước khi tính; ném INVALID_INPUT nếu hai đơn vị không cùng đại lượng.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Bộ chuyển đổi đơn vị hóa học.' }],
            relatedApis: [{ name: 'CHEMISTRY_CONSTANTS', targetId: 'fgc-constants', note: 'Hằng số chuyển đổi chuẩn.' }],
            syntax: {
              signature: 'function convertUnit(value: number, from: UnitKind, to: UnitKind, options?: { molarMass?: number }): UnitConversionResult',
              parameters: [
                { name: 'value', type: 'number', required: true, description: 'Giá trị số hữu hạn cần quy đổi.' },
                { name: 'from', type: 'UnitKind', required: true, description: 'Đơn vị nguồn.' },
                { name: 'to', type: 'UnitKind', required: true, description: 'Đơn vị đích.' },
                { name: 'options.molarMass', type: 'number', required: false, description: 'Phân tử khối (g/mol) khi đổi giữa khối lượng và mol.' },
              ],
              returnType: 'UnitConversionResult',
            },
            exampleCode: `import { convertUnit } from 'fastgeneralchemistry';
import { toTable } from 'fastgeneralchemistry/serialization';

const c1 = convertUnit(25, 'C', 'K');
const c2 = convertUnit(1, 'atm', 'bar');
const c3 = convertUnit(100, 'kJ', 'kcal');
const c4 = convertUnit(9.8, 'g', 'mol', { molarMass: 98.079 });

const rows = [c1, c2, c3, c4].map((c) => ({ from: c.from, input: c.input, to: c.to, value: c.value }));
return {
  metrics: [
    { label: '25 °C → K', value: String(c1.value), unit: 'K' },
    { label: '1 atm → bar', value: String(c2.value), unit: 'bar' },
    { label: '100 kJ → kcal', value: String(c3.value), unit: 'kcal' },
    { label: '9.8 g H2SO4', value: c4.value.toFixed(4), unit: 'mol' },
  ],
  table: toTable(rows, { title: 'Bảng kết quả quy đổi đơn vị' }),
  result: [c1, c2, c3, c4],
};`,
          },
        ],
      },
      {
        id: 'data-create',
        name: 'Khởi tạo 8 Thực thể Hóa học Bất biến (Factories)',
        description: 'Element, ElectronConfig, Molecule, ChemicalEquation, ReactionThermodynamics, AqueousSolution, ElectrochemicalCell, ElectrolyticCell.',
        items: [
          {
            id: 'fgc-create-element',
            groupId: 'data-create',
            name: 'createElement',
            title: 'createElement(id, atomicNumberOrSymbol, meta?)',
            kind: 'function',
            subpath: '.',
            summary: 'Khởi tạo thực thể ElementEntity bất biến có gắn mã định danh Identifier chuẩn.',
            definition: 'Tích hợp đầy đủ thuộc tính nguyên tố hóa học từ bảng tuần hoàn cùng kiểm định id theo biểu thức chuẩn.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Factory tạo thực thể nguyên tố.' }],
            relatedApis: [{ name: 'createElectronConfig', targetId: 'fgc-create-econfig', note: 'Khởi tạo cấu hình electron cho nguyên tố.' }],
            syntax: {
              signature: 'function createElement(id: Identifier, atomicNumberOrSymbol: number | string, meta?: Record<string, unknown>): ElementEntity',
              parameters: [
                { name: 'id', type: 'Identifier', required: true, description: 'Mã thực thể khớp /^[A-Za-z][A-Za-z0-9_-]*$/.' },
                { name: 'atomicNumberOrSymbol', type: 'number | string', required: true, description: 'Số hiệu nguyên tử Z hoặc ký hiệu.' },
              ],
              returnType: 'ElementEntity',
            },
            exampleCode: `import { createElement } from 'fastgeneralchemistry';
import { buildBohrAtomScene } from 'fastgeneralchemistry/ir';

const cl = createElement('el_chlorine', 'Cl');
const scene = buildBohrAtomScene(cl.atomicNumber);
return {
  scene,
  metrics: [
    { label: 'Ký hiệu', value: cl.symbol },
    { label: 'Z', value: String(cl.atomicNumber) },
    { label: 'Độ âm điện', value: String(cl.electronegativity) },
    { label: 'Nhóm', value: cl.groupLabel },
  ],
  result: cl,
};`,
          },
          {
            id: 'fgc-create-econfig',
            groupId: 'data-create',
            name: 'createElectronConfig',
            title: 'createElectronConfig(id, element, charge?)',
            kind: 'function',
            subpath: '.',
            summary: 'Khởi tạo thực thể cấu hình electron bất biến cho nguyên tử trung hòa hoặc ion (hỗ trợ ngoại lệ Cr, Cu).',
            definition: 'Tính đầy đủ phân bố theo lớp, phân lớp, ô lượng tử và đóng băng bằng deepFreeze.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Factory thực thể cấu hình electron.' }],
            relatedApis: [{ name: 'computeElectronConfiguration', targetId: 'fgc-electron-config', note: 'Hàm tính lõi cấu hình electron.' }],
            syntax: {
              signature: 'function createElectronConfig(id: Identifier, atomicNumberOrSymbol: number | string, charge?: number): ElectronConfigEntity',
              parameters: [
                { name: 'id', type: 'Identifier', required: true, description: 'Mã thực thể.' },
                { name: 'atomicNumberOrSymbol', type: 'number | string', required: true, description: 'Nguyên tố (Z hoặc ký hiệu).' },
                { name: 'charge', type: 'number', required: false, description: 'Điện tích ion (mặc định 0).' },
              ],
              returnType: 'ElectronConfigEntity',
            },
            exampleCode: `import { createElectronConfig } from 'fastgeneralchemistry';
import { buildOrbitalBoxScene } from 'fastgeneralchemistry/ir';

const fe3 = createElectronConfig('ec_fe3_plus', 'Fe', 3);
const scene = buildOrbitalBoxScene('Fe', { charge: 3 });
return {
  scene,
  metrics: [
    { label: 'Cấu hình Fe³⁺', value: fe3.condensedNotation },
    { label: 'Tổng số e', value: String(fe3.totalElectrons) },
    { label: 'e độc thân', value: String(fe3.unpairedElectrons) },
    { label: 'Từ tính', value: fe3.magneticProperty },
  ],
  result: fe3,
};`,
          },
          {
            id: 'fgc-create-molecule',
            groupId: 'data-create',
            name: 'createMolecule',
            title: 'createMolecule(id, formula, options?)',
            kind: 'function',
            subpath: '.',
            summary: 'Khởi tạo thực thể MoleculeEntity bất biến kèm phân tử khối chính xác và % khối lượng từng nguyên tố.',
            definition: 'Tự động phân tích công thức phân tử, tính M (g/mol) và phần trăm khối lượng từng nguyên tố.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Factory thực thể phân tử.' }],
            relatedApis: [{ name: 'analyzeLewisAndVsepr', targetId: 'fgc-lewis-vsepr', note: 'Phân tích cấu trúc Lewis & hình học VSEPR.' }],
            syntax: {
              signature: 'function createMolecule(id: Identifier, formula: string, options?: { name?: string; bonds?: MoleculeBond[] }): MoleculeEntity',
              parameters: [
                { name: 'id', type: 'Identifier', required: true, description: 'Mã thực thể.' },
                { name: 'formula', type: 'string', required: true, description: 'Công thức hóa học (vd: "H2SO4", "C6H12O6").' },
              ],
              returnType: 'MoleculeEntity',
            },
            exampleCode: `import { createMolecule } from 'fastgeneralchemistry';
import { toTable } from 'fastgeneralchemistry/serialization';

const glucose = createMolecule('mol_glucose', 'C6H12O6', { name: 'Glucose' });
const rows = glucose.composition.map((a) => ({
  symbol: a.symbol,
  count: a.count,
  atomicMass: a.atomicMass,
  massPercent: glucose.massPercent[a.symbol],
}));

return {
  metrics: [
    { label: 'Công thức', value: glucose.formula },
    { label: 'Phân tử khối M', value: glucose.molarMass.toFixed(3), unit: 'g/mol' },
    { label: '%C', value: String(glucose.massPercent.C), unit: '%' },
    { label: '%O', value: String(glucose.massPercent.O), unit: '%' },
  ],
  table: toTable(rows, { title: 'Thành phần khối lượng Glucose (C6H12O6)' }),
  result: glucose,
};`,
          },
          {
            id: 'fgc-create-equation',
            groupId: 'data-create',
            name: 'createChemicalEquation',
            title: 'createChemicalEquation(id, spec)',
            kind: 'function',
            subpath: '.',
            summary: 'Khởi tạo thực thể phương trình hóa học bất biến và tự động kiểm định bảo toàn nguyên tử + điện tích.',
            definition: 'Hỗ trợ cả phản ứng một chiều (→) và thuận nghịch (⇌) cùng ký hiệu pha (s, l, g, aq).',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Factory thực thể phương trình hóa học.' }],
            relatedApis: [{ name: 'balanceRedoxEquation', targetId: 'fgc-balance-redox', note: 'Cân bằng tự động phương trình oxi hóa–khử.' }],
            syntax: {
              signature: 'function createChemicalEquation(id: Identifier, spec: { reactants, products, reversible? }): ChemicalEquationEntity',
              parameters: [
                { name: 'id', type: 'Identifier', required: true, description: 'Mã thực thể.' },
                { name: 'spec', type: 'object', required: true, description: 'Danh sách chất đầu, sản phẩm và cờ reversible.' },
              ],
              returnType: 'ChemicalEquationEntity',
            },
            exampleCode: `import { createChemicalEquation } from 'fastgeneralchemistry';

const haber = createChemicalEquation('eq_haber', {
  reactants: [
    { formula: 'N2', coefficient: 1, state: 'g' },
    { formula: 'H2', coefficient: 3, state: 'g' },
  ],
  products: [{ formula: 'NH3', coefficient: 2, state: 'g' }],
  reversible: true,
});

return {
  metrics: [
    { label: 'Phương trình', value: haber.display },
    { label: 'Đã cân bằng', value: String(haber.balanced) },
    { label: 'Thuận nghịch', value: String(haber.reversible) },
  ],
  result: haber,
};`,
          },
          {
            id: 'fgc-create-thermo',
            groupId: 'data-create',
            name: 'createReactionThermodynamics',
            title: 'createReactionThermodynamics(id, spec)',
            kind: 'function',
            subpath: '.',
            summary: 'Khởi tạo thực thể nhiệt động lực học phản ứng bất biến (ΔrH°₂₉₈, Ea, Ea xúc tác, phân loại tỏa/thu nhiệt).',
            definition: 'Lưu trữ cấu hình năng lượng phản ứng chuẩn để đưa trực tiếp vào giản đồ năng lượng SceneIR.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Factory thực thể nhiệt hóa học.' }],
            relatedApis: [{ name: 'buildEnergyProfileScene', targetId: 'fgc-scene-energy', note: 'Dựng giản đồ năng lượng phản ứng.' }],
            syntax: {
              signature: 'function createReactionThermodynamics(id: Identifier, spec: { equation, deltaH298Kj, activationEnergyKj?, catalyzedEaKj? }): ReactionThermodynamicsEntity',
              parameters: [
                { name: 'id', type: 'Identifier', required: true, description: 'Mã thực thể.' },
                { name: 'spec', type: 'object', required: true, description: 'Phương trình, ΔrH°298 (kJ) và năng lượng hoạt hóa Ea.' },
              ],
              returnType: 'ReactionThermodynamicsEntity',
            },
            exampleCode: `import { createReactionThermodynamics } from 'fastgeneralchemistry';
import { buildEnergyProfileScene } from 'fastgeneralchemistry/ir';

const rxn = createReactionThermodynamics('thermo_haber', {
  equation: 'N2(g) + 3H2(g) ⇌ 2NH3(g)',
  deltaH298Kj: -91.8,
  activationEnergyKj: 230,
  catalyzedEaKj: 95,
});
const scene = buildEnergyProfileScene({
  title: rxn.equation,
  deltaHKj: rxn.deltaH298Kj,
  eaUncatalyzedKj: rxn.activationEnergyKj,
  eaCatalyzedKj: rxn.catalyzedEaKj,
});

return {
  scene,
  metrics: [
    { label: 'ΔrH°₂₉₈', value: String(rxn.deltaH298Kj), unit: 'kJ' },
    { label: 'Loại phản ứng', value: rxn.reactionType },
    { label: 'Ea (không xt)', value: String(rxn.activationEnergyKj), unit: 'kJ/mol' },
    { label: 'Ea (có xúc tác Fe)', value: String(rxn.catalyzedEaKj), unit: 'kJ/mol' },
  ],
  result: rxn,
};`,
          },
          {
            id: 'fgc-create-solution',
            groupId: 'data-create',
            name: 'createAqueousSolution',
            title: 'createAqueousSolution(id, spec)',
            kind: 'function',
            subpath: '.',
            summary: 'Khởi tạo thực thể dung dịch nước bất biến (acid/base mạnh-yếu, dung dịch đệm, nồng độ mol, thể tích, Ka/Kb).',
            definition: 'Đóng gói đầy đủ tham số trạng thái dung dịch điện li ở 298.15 K để tính pH hoặc dựng đường cong chuẩn độ.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Factory thực thể dung dịch nước.' }],
            relatedApis: [{ name: 'computeAqueousPh', targetId: 'fgc-aqueous-ph', note: 'Tính pH, pOH và độ điện li.' }],
            syntax: {
              signature: 'function createAqueousSolution(id: Identifier, spec: { soluteFormula, soluteKind, molarity, volumeL?, ka?, kb? }): AqueousSolutionEntity',
              parameters: [
                { name: 'id', type: 'Identifier', required: true, description: 'Mã thực thể.' },
                { name: 'spec', type: 'object', required: true, description: 'Thông số chất tan, nồng độ M và hằng số phân li.' },
              ],
              returnType: 'AqueousSolutionEntity',
            },
            exampleCode: `import { createAqueousSolution, computeAqueousPh } from 'fastgeneralchemistry';

const sol = createAqueousSolution('sol_acetic', {
  soluteFormula: 'CH3COOH',
  soluteKind: 'weak-acid',
  molarity: 0.1,
  volumeL: 0.25,
  ka: 1.75e-5,
});
const ph = computeAqueousPh({ mode: 'weak-acid', concentrationM: sol.molarity, ka: sol.ka });

return {
  metrics: [
    { label: 'Chất tan', value: sol.soluteFormula },
    { label: 'Nồng độ C_M', value: String(sol.molarity), unit: 'M' },
    { label: 'pH tính được', value: String(ph.pH) },
    { label: 'Độ điện li α', value: String(ph.ionizationPercent), unit: '%' },
  ],
  result: { sol, ph },
};`,
          },
          {
            id: 'fgc-create-ecell',
            groupId: 'data-create',
            name: 'createElectrochemicalCell',
            title: 'createElectrochemicalCell(id, spec)',
            kind: 'function',
            subpath: '.',
            summary: 'Khởi tạo thực thể Pin Galvani bất biến, tự động phân cực Anot (-) / Catot (+) theo thế điện cực chuẩn E°.',
            definition: 'Nhận hai cặp oxi hóa–khử và nồng độ ion, tự động xuất sơ đồ pin chuẩn theo IUPAC.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Factory thực thể pin điện hóa.' }],
            relatedApis: [{ name: 'computeGalvaniCell', targetId: 'fgc-galvani-cell', note: 'Tính sức điện động chuẩn & Nernst.' }],
            syntax: {
              signature: 'function createElectrochemicalCell(id: Identifier, spec: { leftCouple, rightCouple, temperatureK? }): ElectrochemicalCellEntity',
              parameters: [
                { name: 'id', type: 'Identifier', required: true, description: 'Mã thực thể.' },
                { name: 'spec', type: 'object', required: true, description: 'Hai cặp oxi hóa–khử và nồng độ tùy chọn.' },
              ],
              returnType: 'ElectrochemicalCellEntity',
            },
            exampleCode: `import { createElectrochemicalCell, computeGalvaniCell } from 'fastgeneralchemistry';
import { buildGalvaniCellScene } from 'fastgeneralchemistry/ir';

const cell = createElectrochemicalCell('cell_daniell', {
  leftCouple: { couple: 'Zn2+/Zn', concentrationM: 0.1 },
  rightCouple: { couple: 'Cu2+/Cu', concentrationM: 1.0 },
});
const calc = computeGalvaniCell(cell);
const scene = buildGalvaniCellScene({
  anodeCouple: cell.anode.couple,
  cathodeCouple: cell.cathode.couple,
  anodeConcentrationM: cell.anode.concentrationM,
  cathodeConcentrationM: cell.cathode.concentrationM,
});

return {
  scene,
  metrics: [
    { label: 'Sơ đồ pin', value: cell.cellNotation },
    { label: 'E°_pin', value: calc.e0CellVolt.toFixed(2), unit: 'V' },
    { label: 'E_pin (Nernst)', value: calc.eCellVolt.toFixed(4), unit: 'V' },
  ],
  result: { cell, calc },
};`,
          },
          {
            id: 'fgc-create-electrolytic',
            groupId: 'data-create',
            name: 'createElectrolyticCell',
            title: 'createElectrolyticCell(id, spec)',
            kind: 'function',
            subpath: '.',
            summary: 'Khởi tạo thực thể bình điện phân bất biến (điện phân nóng chảy / dung dịch, điện cực trơ / dương cực tan).',
            definition: 'Lưu trữ thông số dòng điện I, thời gian t, hiệu suất và chất điện li để áp dụng định luật Faraday.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Factory thực thể bình điện phân.' }],
            relatedApis: [{ name: 'computeElectrolysis', targetId: 'fgc-electrolysis', note: 'Tính khối lượng kim loại & khí theo định luật Faraday.' }],
            syntax: {
              signature: 'function createElectrolyticCell(id: Identifier, spec: { mode, electrolyte, currentA, timeSeconds, electrodeType? }): ElectrolyticCellEntity',
              parameters: [
                { name: 'id', type: 'Identifier', required: true, description: 'Mã thực thể.' },
                { name: 'spec', type: 'object', required: true, description: 'Chế độ nóng chảy/dung dịch, chất điện li, I (A), t (s).' },
              ],
              returnType: 'ElectrolyticCellEntity',
            },
            exampleCode: `import { createElectrolyticCell, computeElectrolysis } from 'fastgeneralchemistry';
import { buildElectrolyticCellScene } from 'fastgeneralchemistry/ir';

const tank = createElectrolyticCell('tank_cuso4', {
  mode: 'aqueous',
  electrolyte: 'CuSO4',
  electrodeType: 'inert',
  currentA: 5,
  timeSeconds: 1930,
  volumeL: 1.0,
});
const res = computeElectrolysis(tank);
const scene = buildElectrolyticCellScene(tank);

return {
  scene,
  metrics: [
    { label: 'Kim loại bám catot', value: \`\${res.metalMassGrams.toFixed(3)} g \${res.metalDepositedFormula}\` },
    { label: 'Khí ở anot (25°C)', value: res.gasAtAnode ? \`\${res.gasAtAnode.volumeL25C.toFixed(3)} L \${res.gasAtAnode.formula}\` : 'Không' },
    { label: 'pH sau điện phân', value: String(res.finalPh) },
  ],
  result: { tank, res },
};`,
          },
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // TRỤ CỘT 3: Tính toán, Giải thuật & Kiểm tra (compute-metrics, compute-algorithms, compute-predicates)
  // --------------------------------------------------------------------------
  {
    id: 'pillar-3-compute',
    scope: 'public',
    name: '3. Tính toán, Giải thuật & Kiểm tra',
    description: 'Lõi giải thuật Hóa học Đại cương: Nguyên tử – Tuần hoàn, Liên kết – VSEPR, Oxi hóa–Khử, Nhiệt hóa học, Động hóa học, Cân bằng – pH và Điện hóa.',
    groups: [
      {
        id: 'compute-metrics',
        name: 'Cấu tạo Nguyên tử & Bảng Tuần hoàn',
        description: 'Viết cấu hình electron (kể cả ngoại lệ Cr, Cu), phân bố ô lượng tử, định vị bảng tuần hoàn và so sánh xu hướng tuần hoàn.',
        items: [
          {
            id: 'fgc-electron-config',
            groupId: 'compute-metrics',
            name: 'computeElectronConfiguration',
            title: 'computeElectronConfiguration(element, charge?)',
            kind: 'function',
            subpath: '.',
            summary: 'Viết cấu hình electron đầy đủ/thu gọn theo quy tắc Klechkowski, Pauli, Hund và các ngoại lệ Cr, Cu, Mo, Ag...',
            definition: 'Tính số electron theo từng lớp K/L/M/N, từng ô lượng tử (mũi tên spin), số e lớp ngoài cùng và số e độc thân.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Giải thuật cấu tạo vỏ nguyên tử & ion.' }],
            relatedApis: [
              { name: 'buildOrbitalBoxScene', targetId: 'fgc-scene-orbital', note: 'Vẽ sơ đồ ô lượng tử trực quan.' },
              { name: 'locateInPeriodicTable', targetId: 'fgc-locate-periodic', note: 'Xác định vị trí trong bảng tuần hoàn.' },
            ],
            syntax: {
              signature: 'function computeElectronConfiguration(atomicNumberOrSymbol: number | string, charge?: number): ElectronConfigEntity',
              parameters: [
                { name: 'atomicNumberOrSymbol', type: 'number | string', required: true, description: 'Số hiệu nguyên tử Z (1..118) hoặc ký hiệu.' },
                { name: 'charge', type: 'number', required: false, description: 'Điện tích ion (mặc định 0).' },
              ],
              returnType: 'ElectronConfigEntity',
            },
            exampleCode: `import { computeElectronConfiguration } from 'fastgeneralchemistry';
import { buildOrbitalBoxScene } from 'fastgeneralchemistry/ir';

const cr = computeElectronConfiguration(24);
const scene = buildOrbitalBoxScene(24);

return {
  scene,
  metrics: [
    { label: 'Cấu hình thu gọn Cr', value: cr.condensedNotation },
    { label: 'Ngoại lệ bán bão hòa', value: String(cr.isException) },
    { label: 'Số e độc thân', value: String(cr.unpairedElectrons) },
    { label: 'Phân bố lớp', value: cr.shells.join(' / ') },
  ],
  result: cr,
};`,
          },
          {
            id: 'fgc-locate-periodic',
            groupId: 'compute-metrics',
            name: 'locateInPeriodicTable',
            title: 'locateInPeriodicTable(element)',
            kind: 'function',
            subpath: '.',
            summary: 'Xác định ô, chu kỳ, nhóm A/B, họ s/p/d/f, phân loại kim loại/phi kim và công thức oxide/hydroxide cao nhất.',
            definition: 'Tự động suy ra công thức oxide ứng với hóa trị cao nhất và tính acid–base của oxide/hydroxide.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Phân tích vị trí bảng tuần hoàn.' }],
            relatedApis: [{ name: 'comparePeriodicTrends', targetId: 'fgc-periodic-trends', note: 'So sánh xu hướng biến đổi tuần hoàn.' }],
            syntax: {
              signature: 'function locateInPeriodicTable(atomicNumberOrSymbol: number | string): PeriodicLocationResult',
              parameters: [{ name: 'atomicNumberOrSymbol', type: 'number | string', required: true, description: 'Z hoặc ký hiệu nguyên tố.' }],
              returnType: 'PeriodicLocationResult',
            },
            exampleCode: `import { locateInPeriodicTable } from 'fastgeneralchemistry';
import { toTable } from 'fastgeneralchemistry/serialization';

const items = ['Na', 'Al', 'Si', 'P', 'S', 'Cl'].map((s) => locateInPeriodicTable(s));
const rows = items.map((x) => ({
  symbol: x.symbol,
  Z: x.cell,
  period: x.period,
  group: x.groupLabel,
  block: x.block,
  oxide: x.highestOxideFormula ?? '-',
  hydroxide: x.highestHydroxideFormula ?? '-',
  character: x.oxideAcidBaseCharacter,
}));

return {
  metrics: [
    { label: 'S (ô / chu kỳ / nhóm)', value: \`\${items[4].cell} / \${items[4].period} / \${items[4].groupLabel}\` },
    { label: 'Oxide cao nhất của S', value: items[4].highestOxideFormula },
    { label: 'Hydroxide cao nhất', value: items[4].highestHydroxideFormula },
  ],
  table: toTable(rows, { title: 'Oxide & Hydroxide cao nhất của các nguyên tố Chu kỳ 3' }),
  result: items,
};`,
          },
          {
            id: 'fgc-periodic-trends',
            groupId: 'compute-metrics',
            name: 'comparePeriodicTrends',
            title: 'comparePeriodicTrends(identifiers)',
            kind: 'function',
            subpath: '.',
            summary: 'So sánh quy luật biến đổi tuần hoàn: bán kính nguyên tử, độ âm điện, năng lượng ion hóa I₁ và tính kim loại/phi kim.',
            definition: 'Xếp thứ tự tăng dần các đại lượng đặc trưng cho danh sách nguyên tố bất kỳ.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Phân tích xu hướng tuần hoàn.' }],
            relatedApis: [{ name: 'locateInPeriodicTable', targetId: 'fgc-locate-periodic', note: 'Vị trí chi tiết từng nguyên tố.' }],
            syntax: {
              signature: 'function comparePeriodicTrends(identifiers: readonly (number | string)[]): PeriodicTrendComparison',
              parameters: [{ name: 'identifiers', type: '(number | string)[]', required: true, description: 'Danh sách ít nhất 2 nguyên tố.' }],
              returnType: 'PeriodicTrendComparison',
            },
            exampleCode: `import { comparePeriodicTrends } from 'fastgeneralchemistry';
import { toTable } from 'fastgeneralchemistry/serialization';

const cmp = comparePeriodicTrends(['Na', 'Mg', 'Al', 'P', 'Cl']);
return {
  metrics: [
    { label: 'Bán kính tăng dần', value: cmp.radiusOrderAscending.join(' < ') },
    { label: 'Độ âm điện tăng dần', value: cmp.electronegativityOrderAscending.join(' < ') },
    { label: 'Tính kim loại tăng dần', value: cmp.metallicCharacterOrderAscending.join(' < ') },
  ],
  table: toTable(cmp.elements, { title: 'So sánh thông số tuần hoàn (Na → Cl)' }),
  result: cmp,
};`,
          },
        ],
      },
      {
        id: 'compute-predicates',
        name: 'Liên kết Hóa học, VSEPR & Tương tác Liên phân tử',
        description: 'Phân loại liên kết theo Δχ, phân tích Lewis/lai hóa/VSEPR và dự đoán nhiệt độ sôi từ liên kết hydrogen & van der Waals.',
        items: [
          {
            id: 'fgc-classify-bond',
            groupId: 'compute-predicates',
            name: 'classifyChemicalBond',
            title: 'classifyChemicalBond(elementA, elementB, options?)',
            kind: 'function',
            subpath: '.',
            summary: 'Dự đoán bản chất liên kết (ion, cộng hóa trị phân cực/không cực theo Δχ, % đặc tính ion, chiều phân cực).',
            definition: 'Áp dụng thang độ âm điện Pauling chuẩn (Δχ < 0.4, 0.4 ≤ Δχ < 1.7, Δχ ≥ 1.7) cùng phân tích liên kết cho–nhận.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Phân loại bản chất liên kết hóa học.' }],
            relatedApis: [{ name: 'analyzeLewisAndVsepr', targetId: 'fgc-lewis-vsepr', note: 'Phân tích toàn phân tử theo VSEPR.' }],
            syntax: {
              signature: 'function classifyChemicalBond(elementA: number | string, elementB: number | string, options?: { isCoordinate?: boolean }): ChemicalBondAnalysis',
              parameters: [
                { name: 'elementA', type: 'number | string', required: true, description: 'Nguyên tố thứ nhất.' },
                { name: 'elementB', type: 'number | string', required: true, description: 'Nguyên tố thứ hai.' },
              ],
              returnType: 'ChemicalBondAnalysis',
            },
            exampleCode: `import { classifyChemicalBond } from 'fastgeneralchemistry';
import { toTable } from 'fastgeneralchemistry/serialization';

const pairs = [
  classifyChemicalBond('Na', 'Cl'),
  classifyChemicalBond('H', 'Cl'),
  classifyChemicalBond('C', 'H'),
  classifyChemicalBond('N', 'H', { isCoordinate: true }),
];
const rows = pairs.map((b) => ({
  bond: \`\${b.elementA}-\${b.elementB}\`,
  deltaChi: b.deltaChi,
  type: b.classification,
  ionicPct: b.ionicCharacterPercent,
  negativeEnd: b.partialNegative ?? '-',
}));

return {
  metrics: [
    { label: 'Na–Cl (Δχ)', value: \`\${pairs[0].deltaChi} (\${pairs[0].classification})\` },
    { label: 'H–Cl (Δχ)', value: \`\${pairs[1].deltaChi} (\${pairs[1].classification})\` },
    { label: 'C–H (Δχ)', value: \`\${pairs[2].deltaChi} (\${pairs[2].classification})\` },
  ],
  table: toTable(rows, { title: 'Phân loại liên kết theo hiệu độ âm điện Δχ' }),
  result: pairs,
};`,
          },
          {
            id: 'fgc-lewis-vsepr',
            groupId: 'compute-predicates',
            name: 'analyzeLewisAndVsepr',
            title: 'analyzeLewisAndVsepr(formula)',
            kind: 'function',
            subpath: '.',
            summary: 'Phân tích công thức Lewis, quy tắc octet, lai hóa (sp, sp², sp³...) và hình học phân tử theo VSEPR.',
            definition: 'Xác định ký hiệu AX_mE_n, số cặp e liên kết, cặp e tự do, góc liên kết lý thuyết và tính phân cực của phân tử.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Giải thuật Lewis & VSEPR.' }],
            relatedApis: [{ name: 'buildMoleculeGeometryScene', targetId: 'fgc-scene-molecule', note: 'Vẽ mô hình phân tử 2D + H-bond.' }],
            syntax: {
              signature: 'function analyzeLewisAndVsepr(formula: string): LewisVseprResult',
              parameters: [{ name: 'formula', type: 'string', required: true, description: 'Công thức phân tử hoặc ion (vd: "H2O", "NH3", "CO2", "CH4", "BF3", "SF6").' }],
              returnType: 'LewisVseprResult',
            },
            exampleCode: `import { analyzeLewisAndVsepr } from 'fastgeneralchemistry';
import { buildMoleculeGeometryScene } from 'fastgeneralchemistry/ir';

const nh3 = analyzeLewisAndVsepr('NH3');
const scene = buildMoleculeGeometryScene('NH3');

return {
  scene,
  metrics: [
    { label: 'Ký hiệu VSEPR', value: nh3.axNotation },
    { label: 'Hình học phân tử', value: nh3.molecularGeometry },
    { label: 'Lai hóa', value: nh3.hybridization },
    { label: 'Góc liên kết', value: \`\${nh3.idealBondAngleDeg}°\` },
  ],
  result: nh3,
};`,
          },
          {
            id: 'fgc-intermolecular',
            groupId: 'compute-predicates',
            name: 'analyzeIntermolecularForces',
            title: 'analyzeIntermolecularForces(formulas)',
            kind: 'function',
            subpath: '.',
            summary: 'Phân tích liên kết hydrogen (liên/nội phân tử) và tương tác van der Waals; xếp thứ tự nhiệt độ sôi & độ tan.',
            definition: 'Giải thích xu hướng nhiệt độ sôi bất thường của H2O, HF, NH3 và xu hướng van der Waals tăng theo M.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Phân tích tương tác liên phân tử.' }],
            relatedApis: [{ name: 'buildMoleculeGeometryScene', targetId: 'fgc-scene-molecule', note: 'Minh họa liên kết hydrogen.' }],
            syntax: {
              signature: 'function analyzeIntermolecularForces(formulas: readonly string[]): IntermolecularAnalysisResult',
              parameters: [{ name: 'formulas', type: 'string[]', required: true, description: 'Danh sách các phân tử cần so sánh.' }],
              returnType: 'IntermolecularAnalysisResult',
            },
            exampleCode: `import { analyzeIntermolecularForces } from 'fastgeneralchemistry';
import { toTable } from 'fastgeneralchemistry/serialization';

const res = analyzeIntermolecularForces(['CH4', 'H2S', 'NH3', 'HF', 'H2O']);
const rows = res.entries.map((e) => ({
  formula: e.formula,
  M: e.molarMass,
  hBond: e.hasIntermolecularHBond ? 'Có' : 'Không',
  force: e.dominantForce,
  bpC: e.estimatedBoilingPointC,
  solubility: e.waterSolubility,
}));

return {
  metrics: [
    { label: 'Thứ tự t°_s tăng dần', value: res.boilingPointOrderAscending.join(' < ') },
  ],
  table: toTable(rows, { title: 'So sánh liên kết Hydrogen & Van der Waals' }),
  result: res,
};`,
          },
        ],
      },
      {
        id: 'compute-algorithms',
        name: 'Oxi hóa–Khử, Nhiệt hóa học, Động học, Cân bằng pH & Điện hóa',
        description: 'Giải thuật cốt lõi: cân bằng oxi hóa–khử, ΔrH°₂₉₈, tốc độ phản ứng, bảng ICE, pH/chuẩn độ, pin Galvani và điện phân Faraday.',
        items: [
          {
            id: 'fgc-oxidation-states',
            groupId: 'compute-algorithms',
            name: 'computeOxidationStates',
            title: 'computeOxidationStates(formula, overrideCharge?)',
            kind: 'function',
            subpath: '.',
            summary: 'Xác định chính xác số oxi hóa của từng nguyên tố trong hợp chất, ion đa nguyên tử và trường hợp đặc biệt (H2O2, FeS2, Fe3O4).',
            definition: 'Sử dụng số học hữu tỷ chính xác BigRat để biểu diễn cả số oxi hóa trung bình phân số như Fe trong Fe3O4 (+8/3).',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Tính số oxi hóa chính xác.' }],
            relatedApis: [{ name: 'balanceRedoxEquation', targetId: 'fgc-balance-redox', note: 'Cân bằng phương trình oxi hóa–khử.' }],
            syntax: {
              signature: 'function computeOxidationStates(formula: string, overrideCharge?: number): OxidationStateResult',
              parameters: [
                { name: 'formula', type: 'string', required: true, description: 'Công thức phân tử hoặc ion (vd: "KMnO4", "Cr2O7^2-", "Fe3O4").' },
                { name: 'overrideCharge', type: 'number', required: false, description: 'Ghi đè tổng điện tích (tùy chọn).' },
              ],
              returnType: 'OxidationStateResult',
            },
            exampleCode: `import { computeOxidationStates } from 'fastgeneralchemistry';
import { toTable } from 'fastgeneralchemistry/serialization';

const samples = ['KMnO4', 'K2Cr2O7', 'NH4NO3', 'FeS2', 'Fe3O4'].map((f) => computeOxidationStates(f));
const rows = samples.flatMap((s) =>
  s.breakdown.map((b) => ({
    formula: s.formula,
    element: b.symbol,
    atoms: b.count,
    oxidationState: b.display,
  })),
);

return {
  metrics: [
    { label: 'Mn trong KMnO4', value: '+7' },
    { label: 'Cr trong K2Cr2O7', value: '+6' },
    { label: 'Fe trong Fe3O4', value: '+8/3 (≈ 2.67)' },
  ],
  table: toTable(rows, { title: 'Bảng số oxi hóa các hợp chất điển hình' }),
  result: samples,
};`,
          },
          {
            id: 'fgc-balance-redox',
            groupId: 'compute-algorithms',
            name: 'balanceRedoxEquation',
            title: 'balanceRedoxEquation(equation, options?)',
            kind: 'function',
            subpath: '.',
            summary: 'Cân bằng tự động phương trình oxi hóa–khử (môi trường trung tính, acid, base và phản ứng tự oxi hóa–khử) bằng khử Gauss hữu tỷ & thăng bằng electron.',
            definition: 'Tự nhận diện chất khử, chất oxi hóa, xuất bán phản ứng nhường/nhận electron và tổng số electron trao đổi.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Giải thuật cân bằng oxi hóa–khử tự động.' }],
            relatedApis: [{ name: 'computeOxidationStates', targetId: 'fgc-oxidation-states', note: 'Xác định số oxi hóa đầu vào.' }],
            syntax: {
              signature: 'function balanceRedoxEquation(equation: string, options?: { medium?: "neutral" | "acidic" | "basic" }): BalancedRedoxResult',
              parameters: [
                { name: 'equation', type: 'string', required: true, description: 'Sơ đồ phản ứng dạng "A + B -> C + D".' },
                { name: 'options.medium', type: '"neutral" | "acidic" | "basic"', required: false, description: 'Môi trường phản ứng (tự thêm H+/OH-/H2O cho phương trình ion).' },
              ],
              returnType: 'BalancedRedoxResult',
            },
            exampleCode: `import { balanceRedoxEquation } from 'fastgeneralchemistry';
import { toTable } from 'fastgeneralchemistry/serialization';

const r1 = balanceRedoxEquation('Cu + HNO3 -> Cu(NO3)2 + NO + H2O');
const r2 = balanceRedoxEquation('MnO4- + Fe2+ -> Mn2+ + Fe3+', { medium: 'acidic' });
const r3 = balanceRedoxEquation('Cl2 + NaOH -> NaCl + NaClO + H2O');

const rows = [r1, r2, r3].map((r) => ({
  balanced: r.balancedEquation,
  reductant: r.reducingAgent ?? '-',
  oxidant: r.oxidizingAgent ?? '-',
  electrons: r.totalElectronsTransferred,
  disprop: r.isDisproportionation ? 'Tự oxh–khử' : 'Thường',
}));

return {
  metrics: [
    { label: 'Cu + HNO3', value: r1.balancedEquation },
    { label: 'Ion môi trường acid', value: r2.balancedEquation },
    { label: 'Tự oxi hóa–khử', value: r3.balancedEquation },
  ],
  table: toTable(rows, { title: 'Kết quả cân bằng oxi hóa–khử tự động' }),
  result: { r1, r2, r3 },
};`,
          },
          {
            id: 'fgc-reaction-enthalpy',
            groupId: 'compute-algorithms',
            name: 'computeReactionEnthalpy',
            title: 'computeReactionEnthalpy(input)',
            kind: 'function',
            subpath: '.',
            summary: 'Tính biến thiên enthalpy chuẩn ΔrH°₂₉₈ theo 3 phương pháp: nhiệt tạo thành ΔfH°₂₉₈, năng lượng liên kết Eb và định luật Hess.',
            definition: 'Phân loại phản ứng tỏa nhiệt / thu nhiệt và tính nhiệt lượng giải phóng/hấp thụ ứng với lượng chất mol tùy chọn.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Tính toán nhiệt hóa học.' }],
            relatedApis: [{ name: 'buildEnergyProfileScene', targetId: 'fgc-scene-energy', note: 'Dựng giản đồ năng lượng tỏa/thu nhiệt.' }],
            syntax: {
              signature: 'function computeReactionEnthalpy(input: EnthalpyInput): EnthalpyReactionResult',
              parameters: [{ name: 'input', type: 'EnthalpyInput', required: true, description: 'Cấu hình theo method: "formation" | "bond-energy" | "hess".' }],
              returnType: 'EnthalpyReactionResult',
            },
            exampleCode: `import { computeReactionEnthalpy } from 'fastgeneralchemistry';
import { buildEnergyProfileScene } from 'fastgeneralchemistry/ir';

const combustion = computeReactionEnthalpy({
  method: 'formation',
  reactants: [
    { species: 'CH4(g)', coefficient: 1 },
    { species: 'O2(g)', coefficient: 2 },
  ],
  products: [
    { species: 'CO2(g)', coefficient: 1 },
    { species: 'H2O(l)', coefficient: 2 },
  ],
  molesReacted: 0.5,
});

const scene = buildEnergyProfileScene({
  title: 'Đốt cháy methane: CH4 + 2O2 → CO2 + 2H2O',
  reactantsLabel: 'CH4 + 2O2',
  productsLabel: 'CO2 + 2H2O',
  deltaHKj: combustion.deltaH298Kj,
  eaUncatalyzedKj: 150,
  eaCatalyzedKj: 85,
});

return {
  scene,
  metrics: [
    { label: 'ΔrH°₂₉₈', value: String(combustion.deltaH298Kj), unit: 'kJ' },
    { label: 'Loại phản ứng', value: combustion.reactionType },
    { label: 'Nhiệt lượng (0.5 mol)', value: String(combustion.heatTransferredKj), unit: 'kJ' },
  ],
  result: combustion,
};`,
          },
          {
            id: 'fgc-reaction-rate',
            groupId: 'compute-algorithms',
            name: 'computeReactionRate',
            title: 'computeReactionRate(input)',
            kind: 'function',
            subpath: '.',
            summary: 'Tính tốc độ trung bình, định luật tác dụng khối lượng v = k·C_A^a·C_B^b, quy tắc Van’t Hoff (γ) và phương trình Arrhenius (Ea).',
            definition: 'Hỗ trợ 4 chế độ động hóa học chuẩn THPT & đại cương kèm phân tích tác động của nhiệt độ, nồng độ, xúc tác.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Tính toán động hóa học.' }],
            relatedApis: [{ name: 'buildKineticsEquilibriumScene', targetId: 'fgc-scene-kinetics', note: 'Đồ thị nồng độ–thời gian.' }],
            syntax: {
              signature: 'function computeReactionRate(input: ReactionRateInput): ReactionRateResult',
              parameters: [{ name: 'input', type: 'ReactionRateInput', required: true, description: 'mode: "average" | "rate-law" | "vant-hoff" | "arrhenius".' }],
              returnType: 'ReactionRateResult',
            },
            exampleCode: `import { computeReactionRate } from 'fastgeneralchemistry';

const law = computeReactionRate({
  mode: 'rate-law',
  rateConstantK: 0.25,
  reactants: [
    { name: 'NO', concentrationM: 0.4, order: 2 },
    { name: 'O2', concentrationM: 0.5, order: 1 },
  ],
});
const vantHoff = computeReactionRate({ mode: 'vant-hoff', rateAtT1: 0.02, gamma: 2.5, t1C: 20, t2C: 50 });
const arrhenius = computeReactionRate({ mode: 'arrhenius', activationEnergyKj: 60, temperature1K: 300, temperature2K: 320, k1: 0.1 });

return {
  metrics: [
    { label: 'Tốc độ tức thời v', value: law.rate.display },
    { label: 'Van’t Hoff (20→50°C)', value: vantHoff.rate.display },
    { label: 'Arrhenius k₂/k₁', value: String(arrhenius.rateRatio) },
  ],
  result: { law, vantHoff, arrhenius },
};`,
          },
          {
            id: 'fgc-equilibrium',
            groupId: 'compute-algorithms',
            name: 'computeChemicalEquilibrium',
            title: 'computeChemicalEquilibrium(input)',
            kind: 'function',
            subpath: '.',
            summary: 'Tính hằng số cân bằng Kc, Kp, thương số Q, chiều phản ứng và giải chính xác bảng ICE tìm nồng độ cân bằng & hiệu suất.',
            definition: 'Sử dụng thuật toán chia đôi đơn điệu trên miền mức độ phản ứng hợp lệ để đảm bảo nghiệm duy nhất và chính xác tới 10⁻¹².',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Giải hệ cân bằng hóa học & bảng ICE.' }],
            relatedApis: [
              { name: 'predictLeChatelierShift', targetId: 'fgc-le-chatelier', note: 'Dự đoán chuyển dịch cân bằng.' },
              { name: 'buildKineticsEquilibriumScene', targetId: 'fgc-scene-kinetics', note: 'Vẽ đồ thị tiến tới cân bằng.' },
            ],
            syntax: {
              signature: 'function computeChemicalEquilibrium(input: ChemicalEquilibriumInput): ChemicalEquilibriumResult',
              parameters: [{ name: 'input', type: 'ChemicalEquilibriumInput', required: true, description: 'Danh sách chất đầu/sản phẩm kèm hệ số, nồng độ đầu, Kc và nhiệt độ T.' }],
              returnType: 'ChemicalEquilibriumResult',
            },
            exampleCode: `import { computeChemicalEquilibrium } from 'fastgeneralchemistry';
import { buildKineticsEquilibriumScene } from 'fastgeneralchemistry/ir';
import { toTable } from 'fastgeneralchemistry/serialization';

const eq = computeChemicalEquilibrium({
  reactants: [
    { species: 'H2', coefficient: 1, initialM: 1.0 },
    { species: 'I2', coefficient: 1, initialM: 1.0 },
  ],
  products: [{ species: 'HI', coefficient: 2, initialM: 0 }],
  kc: 64,
  temperatureK: 700,
});

const scene = buildKineticsEquilibriumScene({
  reactantLabel: 'H2 / I2',
  productLabel: 'HI',
  initialReactantM: 1.0,
  equilibriumReactantM: eq.iceTable[0].equilibrium,
  equilibriumProductM: eq.iceTable[2].equilibrium,
});

return {
  scene,
  metrics: [
    { label: 'Chiều diễn biến', value: eq.direction },
    { label: 'Mức độ phản ứng x', value: String(eq.extentX), unit: 'M' },
    { label: 'Hiệu suất H', value: String(eq.yieldPercent), unit: '%' },
    { label: 'Kp (bar)', value: String(eq.kp) },
  ],
  table: toTable(eq.iceTable, { title: 'Bảng ICE (Ban đầu – Phản ứng – Cân bằng)' }),
  result: eq,
};`,
          },
          {
            id: 'fgc-le-chatelier',
            groupId: 'compute-algorithms',
            name: 'predictLeChatelierShift',
            title: 'predictLeChatelierShift(spec)',
            kind: 'function',
            subpath: '.',
            summary: 'Dự đoán chiều chuyển dịch cân bằng hóa học và sự thay đổi hằng số K theo nguyên lý Le Chatelier.',
            definition: 'Phân tích tác động của nồng độ, áp suất (Δn_khí), nhiệt độ (dấu ΔrH) và chất xúc tác.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Phân tích chuyển dịch cân bằng.' }],
            relatedApis: [{ name: 'computeChemicalEquilibrium', targetId: 'fgc-equilibrium', note: 'Tính định lượng bảng ICE.' }],
            syntax: {
              signature: 'function predictLeChatelierShift(spec: { deltaHKj, deltaNGas, disturbance }): LeChatelierResult',
              parameters: [
                { name: 'spec.deltaHKj', type: 'number', required: true, description: 'ΔrH° của chiều thuận (kJ).' },
                { name: 'spec.deltaNGas', type: 'number', required: true, description: 'Độ biến thiên số mol khí Δn.' },
                { name: 'spec.disturbance', type: 'string', required: true, description: 'Yếu tố tác động lên hệ cân bằng.' },
              ],
              returnType: 'LeChatelierResult',
            },
            exampleCode: `import { predictLeChatelierShift } from 'fastgeneralchemistry';
import { toTable } from 'fastgeneralchemistry/serialization';

const cases = ['increase-pressure', 'increase-temperature', 'decrease-temperature', 'add-catalyst'].map((d) =>
  predictLeChatelierShift({ deltaHKj: -92, deltaNGas: -2, disturbance: d }),
);

return {
  metrics: [
    { label: 'Tăng áp suất (Haber)', value: cases[0].shift },
    { label: 'Tăng nhiệt độ', value: cases[1].shift },
    { label: 'Thêm xúc tác Fe', value: cases[3].shift },
  ],
  table: toTable(cases, { title: 'Nguyên lý Le Chatelier cho tổng hợp NH3 (ΔrH = -92 kJ, Δn = -2)' }),
  result: cases,
};`,
          },
          {
            id: 'fgc-aqueous-ph',
            groupId: 'compute-algorithms',
            name: 'computeAqueousPh',
            title: 'computeAqueousPh(input)',
            kind: 'function',
            subpath: '.',
            summary: 'Tính chính xác pH, pOH, [H⁺], [OH⁻] cho acid/base mạnh, acid/base yếu (Ka/Kb), trộn dung dịch và dung dịch đệm (Henderson–Hasselbalch).',
            definition: 'Giải phương trình bậc hai bảo toàn điện tích kể cả nước tự điện li Kw = 10⁻¹⁴ để không sai số ở nồng độ rất loãng.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Cân bằng acid–base trong dung dịch nước.' }],
            relatedApis: [{ name: 'computeTitrationCurve', targetId: 'fgc-titration', note: 'Tính đường cong chuẩn độ pH.' }],
            syntax: {
              signature: 'function computeAqueousPh(input: AqueousPhInput): AqueousPhResult',
              parameters: [{ name: 'input', type: 'AqueousPhInput', required: true, description: 'mode: "strong-acid" | "strong-base" | "weak-acid" | "weak-base" | "buffer" | "mix-strong".' }],
              returnType: 'AqueousPhResult',
            },
            exampleCode: `import { computeAqueousPh } from 'fastgeneralchemistry';
import { toTable } from 'fastgeneralchemistry/serialization';

const strong = computeAqueousPh({ mode: 'strong-acid', concentrationM: 0.01 });
const weak = computeAqueousPh({ mode: 'weak-acid', concentrationM: 0.1, formula: 'CH3COOH' });
const buf = computeAqueousPh({ mode: 'buffer', acidMolarity: 0.15, conjugateBaseMolarity: 0.25, formula: 'CH3COOH' });
const mix = computeAqueousPh({ mode: 'mix-strong', acidConcentrationM: 0.1, acidVolumeL: 0.1, baseConcentrationM: 0.15, baseVolumeL: 0.1 });

const rows = [
  { sample: 'HCl 0.01 M', pH: strong.pH, pOH: strong.pOH, regime: strong.regime },
  { sample: 'CH3COOH 0.1 M', pH: weak.pH, pOH: weak.pOH, regime: weak.regime },
  { sample: 'Đệm CH3COOH/CH3COO⁻', pH: buf.pH, pOH: buf.pOH, regime: buf.regime },
  { sample: 'Trộn HCl + NaOH dư', pH: mix.pH, pOH: mix.pOH, regime: mix.regime },
];

return {
  metrics: [
    { label: 'pH HCl 0.01 M', value: String(strong.pH) },
    { label: 'pH CH3COOH 0.1 M', value: String(weak.pH) },
    { label: 'pH Dung dịch đệm', value: String(buf.pH) },
    { label: 'pH Hỗn hợp trộn', value: String(mix.pH) },
  ],
  table: toTable(rows, { title: 'Kết quả tính pH các hệ dung dịch nước (25°C)' }),
  result: { strong, weak, buf, mix },
};`,
          },
          {
            id: 'fgc-titration',
            groupId: 'compute-algorithms',
            name: 'computeTitrationCurve',
            title: 'computeTitrationCurve(spec)',
            kind: 'function',
            subpath: '.',
            summary: 'Tính toán toàn bộ đường cong chuẩn độ acid mạnh/yếu bằng base mạnh, xác định điểm tương đương, điểm nửa tương đương (pH = pKa) và chất chỉ thị phù hợp.',
            definition: 'Sinh tập điểm dày quanh bước nhảy pH để dựng đồ thị chuẩn độ chữ S sắc nét.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Giải thuật đường cong chuẩn độ acid–base.' }],
            relatedApis: [{ name: 'buildTitrationCurveScene', targetId: 'fgc-scene-titration', note: 'Vẽ đồ thị đường cong chuẩn độ.' }],
            syntax: {
              signature: 'function computeTitrationCurve(spec: { analyteFormula, analyteKind, analyteMolarity, analyteVolumeMl, titrantMolarity }): TitrationCurveResult',
              parameters: [{ name: 'spec', type: 'object', required: true, description: 'Thông số dung dịch cần chuẩn độ và dung dịch chuẩn (NaOH).' }],
              returnType: 'TitrationCurveResult',
            },
            exampleCode: `import { computeTitrationCurve } from 'fastgeneralchemistry';
import { buildTitrationCurveScene } from 'fastgeneralchemistry/ir';

const spec = {
  analyteFormula: 'CH3COOH',
  analyteKind: 'weak-acid',
  analyteMolarity: 0.1,
  analyteVolumeMl: 25,
  titrantMolarity: 0.1,
};
const curve = computeTitrationCurve(spec);
const scene = buildTitrationCurveScene(spec);

return {
  scene,
  metrics: [
    { label: 'V tương đương', value: String(curve.equivalenceVolumeMl), unit: 'mL' },
    { label: 'pH điểm tương đương', value: String(curve.equivalencePh) },
    { label: 'pH tại V/2 (= pKa)', value: String(curve.halfEquivalencePh) },
    { label: 'Chỉ thị đề xuất', value: curve.recommendedIndicator },
  ],
  result: curve,
};`,
          },
          {
            id: 'fgc-redox-spontaneity',
            groupId: 'compute-algorithms',
            name: 'predictRedoxSpontaneity',
            title: 'predictRedoxSpontaneity(oxidizingCouple, reducingCouple)',
            kind: 'function',
            subpath: '.',
            summary: 'Dự đoán chiều tự diễn biến của phản ứng oxi hóa–khử dựa trên dãy điện hóa chuẩn E°, tính ΔG° = −nFE° và hằng số K.',
            definition: 'Áp dụng quy tắc alpha trên dãy thế điện cực chuẩn để kiểm tra chiều phản ứng tự phát.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Dự đoán tự diễn biến điện hóa.' }],
            relatedApis: [{ name: 'computeGalvaniCell', targetId: 'fgc-galvani-cell', note: 'Lập pin Galvani từ hai cặp.' }],
            syntax: {
              signature: 'function predictRedoxSpontaneity(oxidizingCoupleKey: string, reducingCoupleKey: string): RedoxSpontaneityResult',
              parameters: [
                { name: 'oxidizingCoupleKey', type: 'string', required: true, description: 'Cặp chứa chất oxi hóa (vd: "Fe3+/Fe2+").' },
                { name: 'reducingCoupleKey', type: 'string', required: true, description: 'Cặp chứa chất khử (vd: "Cu2+/Cu").' },
              ],
              returnType: 'RedoxSpontaneityResult',
            },
            exampleCode: `import { predictRedoxSpontaneity } from 'fastgeneralchemistry';

const rxn = predictRedoxSpontaneity('Fe3+/Fe2+', 'Cu2+/Cu');
return {
  metrics: [
    { label: 'Tự diễn biến', value: String(rxn.spontaneous) },
    { label: 'E°_phản ứng', value: rxn.e0CellVolt.toFixed(2), unit: 'V' },
    { label: 'ΔG°₂₉₈', value: rxn.deltaG0Kj.toFixed(2), unit: 'kJ' },
    { label: 'Phản ứng', value: rxn.reactionDisplay },
  ],
  result: rxn,
};`,
          },
          {
            id: 'fgc-galvani-cell',
            groupId: 'compute-algorithms',
            name: 'computeGalvaniCell',
            title: 'computeGalvaniCell(input)',
            kind: 'function',
            subpath: '.',
            summary: 'Tính sức điện động chuẩn E°_pin, phương trình Nernst ở 298 K và cung cấp thông số 4 hệ pin–ắc quy chuẩn (Zn–Cu, H₂–O₂, ắc quy chì, Li-ion).',
            definition: 'Trả về đầy đủ phản ứng ở anot, catot, phản ứng tổng, chiều dòng electron và biến thiên năng lượng tự do ΔG°.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Tính toán pin Galvani & ắc quy.' }],
            relatedApis: [{ name: 'buildGalvaniCellScene', targetId: 'fgc-scene-galvani', note: 'Vẽ sơ đồ 2 bán pin & cầu muối.' }],
            syntax: {
              signature: 'function computeGalvaniCell(input: ElectrochemicalCellEntity | { preset } | { anodeCouple, cathodeCouple, ... }): GalvaniCellResult',
              parameters: [{ name: 'input', type: 'object', required: true, description: 'Thực thể pin, mã preset ("zn-cu" | "fuel-cell-h2-o2" | "lead-acid" | "li-ion") hoặc hai cặp oxi hóa–khử.' }],
              returnType: 'GalvaniCellResult',
            },
            exampleCode: `import { computeGalvaniCell } from 'fastgeneralchemistry';
import { toTable } from 'fastgeneralchemistry/serialization';

const presets = ['zn-cu', 'fuel-cell-h2-o2', 'lead-acid', 'li-ion'].map((p) => computeGalvaniCell({ preset: p }));
const rows = presets.map((c) => ({
  name: c.presetName,
  e0Volt: c.e0CellVolt,
  electrons: c.electrons,
  overall: c.overallReaction,
}));

return {
  metrics: [
    { label: 'Pin Zn–Cu', value: \`\${presets[0].e0CellVolt} V\` },
    { label: 'Pin nhiên liệu H2–O2', value: \`\${presets[1].e0CellVolt} V\` },
    { label: 'Ắc quy chì', value: \`\${presets[2].e0CellVolt} V\` },
    { label: 'Pin Li-ion', value: \`\${presets[3].e0CellVolt} V\` },
  ],
  table: toTable(rows, { title: 'So sánh 4 nguồn điện hóa học tiêu biểu' }),
  result: presets,
};`,
          },
          {
            id: 'fgc-electrolysis',
            groupId: 'compute-algorithms',
            name: 'computeElectrolysis',
            title: 'computeElectrolysis(input)',
            kind: 'function',
            subpath: '.',
            summary: 'Phân tích thứ tự điện phân (nóng chảy & dung dịch, điện cực trơ vs dương cực tan) và áp dụng định luật Faraday tính khối lượng kim loại, thể tích khí và pH.',
            definition: 'Tính chính xác Q = I·t, số mol electron n_e = Q/F, m = A·I·t/(n·F), thể tích khí ở 25°C 1 bar và pH sau điện phân.',
            modules: [{ name: 'fastgeneralchemistry', purpose: 'Giải bài toán điện phân & mạ điện.' }],
            relatedApis: [{ name: 'buildElectrolyticCellScene', targetId: 'fgc-scene-electrolysis', note: 'Vẽ sơ đồ bình điện phân.' }],
            syntax: {
              signature: 'function computeElectrolysis(input: ElectrolyticCellEntity | { mode, electrolyte, currentA, timeSeconds, electrodeType? }): ElectrolysisResult',
              parameters: [{ name: 'input', type: 'object', required: true, description: 'Chế độ nóng chảy/dung dịch, chất điện li (CuSO4, NaCl, Al2O3, AgNO3...), I (A), t (s).' }],
              returnType: 'ElectrolysisResult',
            },
            exampleCode: `import { computeElectrolysis } from 'fastgeneralchemistry';
import { buildElectrolyticCellScene } from 'fastgeneralchemistry/ir';

const spec = {
  mode: 'aqueous',
  electrolyte: 'NaCl',
  currentA: 9.6485,
  timeSeconds: 1000,
  volumeL: 1.0,
};
const res = computeElectrolysis(spec);
const scene = buildElectrolyticCellScene(spec);

return {
  scene,
  metrics: [
    { label: 'Số mol e trao đổi', value: res.faradayMolesElectrons.toFixed(4), unit: 'mol' },
    { label: 'Khí H₂ (catot)', value: \`\${res.gasAtCathode.volumeL25C.toFixed(3)} L\` },
    { label: 'Khí Cl₂ (anot)', value: \`\${res.gasAtAnode.volumeL25C.toFixed(3)} L\` },
    { label: 'pH dung dịch NaOH', value: String(res.finalPh) },
  ],
  result: res,
};`,
          },
        ],
      },
    ],
  },
];
