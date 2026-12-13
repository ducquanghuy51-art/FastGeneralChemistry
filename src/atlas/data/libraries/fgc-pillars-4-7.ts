// ============================================================================
// JSAtlas — fastgeneralchemistry API Catalog: Pillars 4, 5, 6, 7
// ============================================================================

import type { JsMajorGroup } from '../../types/atlas';

export const PILLARS_4_TO_7: readonly JsMajorGroup[] = [
  // --------------------------------------------------------------------------
  // TRỤ CỘT 4: Giao diện, Theme & Màu sắc (themes-presets, themes-scope, themes-color-wcag)
  // --------------------------------------------------------------------------
  {
    id: 'pillar-4-themes',
    scope: 'public',
    name: '4. Giao diện, Theme & Màu sắc',
    description: '12 ThemeId chuẩn hệ sinh thái webdocs cùng bộ kiểm định độ tương phản WCAG AA (>= 4.5).',
    groups: [
      {
        id: 'themes-presets',
        name: '12 ThemeId Chuẩn & Truy xuất Theme',
        description: 'THEME_IDS, THEMES, getTheme, resolveTheme, listThemes và isThemeId.',
        items: [
          {
            id: 'fgc-themes-list',
            groupId: 'themes-presets',
            name: 'THEME_IDS / THEMES / listThemes',
            title: '12 ThemeId Chuẩn (./themes)',
            kind: 'const',
            subpath: './themes',
            summary: 'Danh sách đầy đủ 12 ThemeId thống nhất ánh xạ 1-1 sang Slidekit-Studio, Remotion-Studio và MDX-Book-Studio.',
            definition: 'Gồm 7 theme sáng/sách giáo khoa và 5 theme tối/kỹ thuật, mọi bảng màu đều đạt chuẩn độ tương phản WCAG AA.',
            modules: [{ name: 'fastgeneralchemistry/themes', purpose: 'Hệ thống theme chuẩn hóa.' }],
            relatedApis: [{ name: 'contrastRatio', targetId: 'fgc-contrast-wcag', note: 'Kiểm định WCAG AA cho từng theme.' }],
            syntax: { signature: 'export const THEME_IDS: readonly ThemeId[]; export function listThemes(): readonly ThemeSpec[];', parameters: [], returnType: 'readonly ThemeSpec[]' },
            exampleCode: `import { listThemes, contrastRatio } from 'fastgeneralchemistry/themes';
import { toTable } from 'fastgeneralchemistry/serialization';

const all = listThemes();
const rows = all.map((t) => ({
  id: t.id,
  name: t.meta.name,
  mode: t.meta.mode,
  printSafe: t.meta.printSafe ? 'Có' : 'Không',
  inkOnCanvas: contrastRatio(t.slots.ink, t.slots.canvas),
}));

return {
  swatches: all,
  metrics: [
    { label: 'Tổng số Theme', value: String(all.length) },
    { label: 'Theme sáng', value: String(all.filter((t) => t.meta.mode === 'light').length) },
    { label: 'Theme tối', value: String(all.filter((t) => t.meta.mode === 'dark').length) },
  ],
  table: toTable(rows, { title: 'Bảng kiểm định 12 Theme chuẩn WCAG AA' }),
  result: { count: all.length, ids: all.map((t) => t.id) },
};`,
          },
          {
            id: 'fgc-get-resolve-theme',
            groupId: 'themes-presets',
            name: 'getTheme / resolveTheme / isThemeId',
            title: 'getTheme(id), resolveTheme(id?) & isThemeId(val)',
            kind: 'function',
            subpath: './themes',
            summary: 'Truy xuất ThemeSpec bất biến theo mã ThemeId và kiểm tra type guard isThemeId.',
            definition: 'resolveTheme() trả về mặc định "sgk-vietnam" khi không truyền tham số, ném INVALID_OPTION nếu mã không hợp lệ.',
            modules: [{ name: 'fastgeneralchemistry/themes', purpose: 'Phân giải & kiểm tra ThemeId.' }],
            relatedApis: [{ name: 'listThemes', targetId: 'fgc-themes-list', note: 'Danh sách 12 theme.' }],
            syntax: {
              signature: 'function getTheme(id: ThemeId): ThemeSpec; function resolveTheme(id?: ThemeId): ThemeSpec;',
              parameters: [{ name: 'id', type: 'ThemeId', required: false, description: 'Mã theme chuẩn.' }],
              returnType: 'ThemeSpec',
            },
            exampleCode: `import { getTheme, resolveTheme, isThemeId } from 'fastgeneralchemistry/themes';
import { buildBohrAtomScene } from 'fastgeneralchemistry/ir';

const blueprint = getTheme('blueprint-cad');
const fallback = resolveTheme();
const scene = buildBohrAtomScene('Cu', { theme: blueprint.id });

return {
  scene,
  swatches: [fallback, blueprint],
  metrics: [
    { label: 'isThemeId("blueprint-cad")', value: String(isThemeId('blueprint-cad')) },
    { label: 'isThemeId("fake")', value: String(isThemeId('fake')) },
    { label: 'Mặc định', value: fallback.id },
  ],
  result: { blueprint, fallback },
};`,
          },
        ],
      },
      {
        id: 'themes-color-wcag',
        name: 'Kiểm định Màu sắc & Độ tương phản WCAG AA',
        description: 'relativeLuminance, contrastRatio và isWcagAA kiểm chứng tự động độ đọc >= 4.5.',
        items: [
          {
            id: 'fgc-contrast-wcag',
            groupId: 'themes-color-wcag',
            name: 'contrastRatio / relativeLuminance / isWcagAA',
            title: 'contrastRatio(fg, bg) & isWcagAA(fg, bg)',
            kind: 'function',
            subpath: './themes',
            summary: 'Tính độ chói tương đối và tỷ lệ tương phản màu theo tiêu chuẩn WCAG 2.1 (đạt AA >= 4.5).',
            definition: 'Thuần toán học sRGB → linear luminance không dùng bất kỳ thư viện màu ngoài nào.',
            modules: [{ name: 'fastgeneralchemistry/themes', purpose: 'Kiểm định tương phản WCAG.' }],
            relatedApis: [{ name: 'listThemes', targetId: 'fgc-themes-list', note: 'Toàn bộ 12 theme đạt chuẩn AA.' }],
            syntax: {
              signature: 'function contrastRatio(foregroundHex: string, backgroundHex: string): number',
              parameters: [
                { name: 'foregroundHex', type: 'string', required: true, description: 'Mã màu chữ dạng #RRGGBB.' },
                { name: 'backgroundHex', type: 'string', required: true, description: 'Mã màu nền dạng #RRGGBB.' },
              ],
              returnType: 'number',
            },
            exampleCode: `import { contrastRatio, relativeLuminance, isWcagAA, getTheme } from 'fastgeneralchemistry/themes';

const sgk = getTheme('sgk-vietnam');
const chalk = getTheme('chalkboard-atelier');
const r1 = contrastRatio(sgk.slots.ink, sgk.slots.canvas);
const r2 = contrastRatio(chalk.slots.ink, chalk.slots.canvas);

return {
  swatches: [sgk, chalk],
  metrics: [
    { label: 'SGK Việt Nam contrast', value: \`\${r1}:1 (AA: \${isWcagAA(sgk.slots.ink, sgk.slots.canvas)})\` },
    { label: 'Chalkboard contrast', value: \`\${r2}:1 (AA: \${isWcagAA(chalk.slots.ink, chalk.slots.canvas)})\` },
    { label: 'Luminance #0F172A', value: relativeLuminance('#0F172A').toFixed(4) },
  ],
  result: { sgkRatio: r1, chalkRatio: r2 },
};`,
          },
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // TRỤ CỘT 5: Đồ họa, Bảng biểu & Tuần tự hóa (graphics-scene, graphics-render, graphics-tables-exports)
  // --------------------------------------------------------------------------
  {
    id: 'pillar-5-graphics',
    scope: 'public',
    name: '5. Đồ họa, Bảng biểu & Tuần tự hóa',
    description: 'Lớp đồ họa trung gian SceneIR đa lớp (8 sơ đồ hóa học), SvgDriver, CanvasDriver và xuất JSON/CSV/Table.',
    groups: [
      {
        id: 'graphics-scene',
        name: 'Lõi SceneIR & 8 Bộ dựng Sơ đồ Hóa học Đa lớp',
        description: 'createSceneBuilder, buildScene, fitViewport, axesLayer, legendLayer, hitTestScene và 8 sơ đồ hóa học chuyên dụng.',
        items: [
          {
            id: 'fgc-scene-builder',
            groupId: 'graphics-scene',
            name: 'createSceneBuilder / buildScene',
            title: 'createSceneBuilder(options) & buildScene(layers, options)',
            kind: 'function',
            subpath: './ir',
            summary: 'Bộ dựng SceneIR bất biến theo phong cách fluent với hệ trục tọa độ, lưới, layers tách bước và nhãn KaTeX.',
            definition: 'Tách biệt hoàn toàn dữ liệu hình học trung gian khỏi driver SVG/Canvas.',
            modules: [{ name: 'fastgeneralchemistry/ir', purpose: 'Khởi tạo đối tượng SceneIR chuẩn 2.0.' }],
            relatedApis: [
              { name: 'renderSvg', targetId: 'fgc-svg-driver', note: 'Xuất SceneIR sang chuỗi SVG.' },
              { name: 'renderCanvas', targetId: 'fgc-canvas-driver', note: 'Vẽ SceneIR lên Canvas 2D.' },
            ],
            syntax: {
              signature: 'function createSceneBuilder(options?: SceneBuilderOptions): SceneBuilder',
              parameters: [{ name: 'options', type: 'SceneBuilderOptions', required: false, description: 'Kích thước width/height, theme, grid, showAxes.' }],
              returnType: 'SceneBuilder',
            },
            exampleCode: `import { createSceneBuilder } from 'fastgeneralchemistry/ir';

const pts = Array.from({ length: 41 }, (_, i) => {
  const t = i * 0.5;
  return [t, Number((1.0 * Math.exp(-0.18 * t)).toFixed(4))];
});

const scene = createSceneBuilder({ width: 580, height: 320, theme: 'sgk-vietnam', showAxes: true, grid: true })
  .setViewport({ x: [0, 20], y: [0, 1.1] })
  .addPolyline({ id: 'decay_curve', points: pts, stroke: '#0369A1', width: 2.6 })
  .addText({ id: 'lbl_rate', at: [8, 0.72], text: 'Phản ứng bậc 1: [A] = [A]₀·e^(-kt)', latex: '[A]_t = [A]_0 e^{-kt}', color: '#C2410C', fontWeight: 'bold' })
  .build();

return {
  scene,
  metrics: [
    { label: 'Số lớp (layers)', value: String(scene.layers.length) },
    { label: 'Số nhãn KaTeX', value: String(scene.latexLabels.length) },
  ],
  result: { version: scene.version, layers: scene.layers.map((l) => l.id) },
};`,
          },
          {
            id: 'fgc-ir-utils',
            groupId: 'graphics-scene',
            name: 'fitViewport / toViewportPoint / niceTicks / axesLayer / legendLayer / hitTestScene / getSceneLatexLabels',
            title: 'Bộ hàm tiện ích SceneIR bắt buộc',
            kind: 'function',
            subpath: './ir',
            summary: 'Đầy đủ 7 hàm tiện ích đồ họa chuẩn guide-003: tính khung nhìn, chiếu tọa độ, chia vạch đẹp, lớp trục, chú giải, hit-test và trích xuất KaTeX.',
            definition: 'Đảm bảo khả năng tương tác, chọn điểm (hit-test) và đồng bộ nhãn KaTeX trên Slidekit/Remotion/MDX.',
            modules: [{ name: 'fastgeneralchemistry/ir', purpose: 'Tiện ích ánh xạ không gian & tương tác SceneIR.' }],
            relatedApis: [{ name: 'createSceneBuilder', targetId: 'fgc-scene-builder', note: 'Dựng SceneIR từ các lớp.' }],
            syntax: {
              signature: 'fitViewport, toViewportPoint, niceTicks, axesLayer, legendLayer, hitTestScene, getSceneLatexLabels',
              parameters: [{ name: 'bounds', type: 'Bounds2D', required: true, description: 'Miền giá trị x, y cần chiếu lên viewport.' }],
              returnType: 'Viewport / SceneLayer / HitTestResult[]',
            },
            exampleCode: `import { fitViewport, toViewportPoint, niceTicks, axesLayer, legendLayer, buildScene, hitTestScene, getSceneLatexLabels } from 'fastgeneralchemistry/ir';

const vp = fitViewport({ x: [0, 10], y: [0, 100] }, { width: 560, height: 320 });
const ticks = niceTicks(0, 100, 6);
const pt = toViewportPoint([5, 50], vp);
const scene = buildScene(
  [
    axesLayer(vp, 'nordic-textbook', { xLabel: 'Thời gian (s)', yLabel: 'Hiệu suất (%)' }),
    {
      id: 'data',
      label: 'Đường cong mẫu',
      primitives: [
        { kind: 'circle', id: 'p_mid', center: [5, 50], radius: 0.35, fill: '#D97706' },
        { kind: 'text', id: 'lbl', at: [5.4, 56], text: 'H = 50% tại t = 5s', latex: 'H = 50\\%' },
      ],
    },
    legendLayer([{ label: 'Hiệu suất H(%)', color: '#D97706' }], vp, 'nordic-textbook'),
  ],
  { width: 560, height: 320, theme: 'nordic-textbook', bounds: vp.bounds },
);
const hits = hitTestScene(scene, pt[0], pt[1], 18);
const latex = getSceneLatexLabels(scene);

return {
  scene,
  metrics: [
    { label: 'Vạch chia y', value: ticks.join(', ') },
    { label: 'Tọa độ pixel [5,50]', value: \`(\${pt[0]}, \${pt[1]})\` },
    { label: 'HitTest trúng', value: String(hits.length) },
    { label: 'Nhãn KaTeX', value: String(latex.length) },
  ],
  result: { ticks, pt, hits, latex },
};`,
          },
          {
            id: 'fgc-scene-bohr',
            groupId: 'graphics-scene',
            name: 'buildBohrAtomScene',
            title: 'buildBohrAtomScene(element, options?)',
            kind: 'function',
            subpath: './ir',
            summary: 'Dựng sơ đồ lớp vỏ nguyên tử Bohr (hạt nhân +Z, các lớp K/L/M/N, electron phân bố đều) tách 4 layers độc lập.',
            definition: 'Hỗ trợ mọi nguyên tố từ Z = 1 đến Z = 118 và ion mang điện tích, kèm thông số chu kỳ/nhóm/từ tính.',
            modules: [{ name: 'fastgeneralchemistry/ir', purpose: 'Dựng hình nguyên tử Bohr đa lớp.' }],
            relatedApis: [{ name: 'buildOrbitalBoxScene', targetId: 'fgc-scene-orbital', note: 'Sơ đồ ô lượng tử chi tiết.' }],
            syntax: {
              signature: 'function buildBohrAtomScene(atomicNumberOrSymbol: number | string, options?: { charge?: number; theme?: ThemeId }): SceneIR',
              parameters: [{ name: 'atomicNumberOrSymbol', type: 'number | string', required: true, description: 'Z hoặc ký hiệu nguyên tố (vd: "Na", "Cl", "Fe").' }],
              returnType: 'SceneIR',
            },
            exampleCode: `import { buildBohrAtomScene } from 'fastgeneralchemistry/ir';

const scene = buildBohrAtomScene('Mg', { theme: 'sgk-vietnam' });
return {
  scene,
  metrics: [
    { label: 'Nguyên tố', value: 'Mg (Z = 12)' },
    { label: 'Số lớp SceneIR', value: String(scene.layers.length) },
    { label: 'Các lớp', value: scene.layers.map((l) => l.id).join(' → ') },
  ],
  result: { layers: scene.layers.map((l) => l.label), latexLabels: scene.latexLabels },
};`,
          },
          {
            id: 'fgc-scene-orbital',
            groupId: 'graphics-scene',
            name: 'buildOrbitalBoxScene',
            title: 'buildOrbitalBoxScene(element, options?)',
            kind: 'function',
            subpath: './ir',
            summary: 'Dựng sơ đồ ô lượng tử (AO) với mũi tên spin lên/xuống tuân thủ nguyên lý Pauli và quy tắc Hund.',
            definition: 'Hiển thị trực quan các phân lớp ngoài cùng, giúp dễ dàng đếm số electron độc thân và nhận diện ngoại lệ Cr, Cu.',
            modules: [{ name: 'fastgeneralchemistry/ir', purpose: 'Dựng sơ đồ ô lượng tử.' }],
            relatedApis: [{ name: 'computeElectronConfiguration', targetId: 'fgc-electron-config', note: 'Tính dữ liệu cấu hình electron.' }],
            syntax: {
              signature: 'function buildOrbitalBoxScene(atomicNumberOrSymbol: number | string, options?: { charge?: number; theme?: ThemeId }): SceneIR',
              parameters: [{ name: 'atomicNumberOrSymbol', type: 'number | string', required: true, description: 'Nguyên tố cần vẽ sơ đồ ô lượng tử.' }],
              returnType: 'SceneIR',
            },
            exampleCode: `import { buildOrbitalBoxScene } from 'fastgeneralchemistry/ir';

const scene = buildOrbitalBoxScene('O', { theme: 'sgk-vietnam' });
return {
  scene,
  metrics: [
    { label: 'Nguyên tố', value: 'O (Z = 8)' },
    { label: 'Layers', value: scene.layers.map((l) => l.id).join(', ') },
  ],
  result: { layers: scene.layers.map((l) => l.label), latexLabels: scene.latexLabels },
};`,
          },
          {
            id: 'fgc-scene-molecule',
            groupId: 'graphics-scene',
            name: 'buildMoleculeGeometryScene',
            title: 'buildMoleculeGeometryScene(formula, options?)',
            kind: 'function',
            subpath: './ir',
            summary: 'Dựng công thức cấu tạo & hình học phân tử 2D (VSEPR), cặp electron tự do, mũi tên lưỡng cực và liên kết hydrogen (···).',
            definition: 'Hỗ trợ bật/tắt minh họa liên kết hydrogen liên phân tử (showHydrogenBond: true) cho H2O, NH3, HF.',
            modules: [{ name: 'fastgeneralchemistry/ir', purpose: 'Dựng mô hình phân tử 2D & H-bond.' }],
            relatedApis: [{ name: 'analyzeLewisAndVsepr', targetId: 'fgc-lewis-vsepr', note: 'Dữ liệu Lewis & VSEPR.' }],
            syntax: {
              signature: 'function buildMoleculeGeometryScene(formula: string, options?: { showHydrogenBond?: boolean; theme?: ThemeId }): SceneIR',
              parameters: [
                { name: 'formula', type: 'string', required: true, description: 'Công thức phân tử (vd: "H2O", "CO2", "NH3", "CH4").' },
                { name: 'options.showHydrogenBond', type: 'boolean', required: false, description: 'Hiển thị nét đứt liên kết hydrogen với phân tử lân cận.' },
              ],
              returnType: 'SceneIR',
            },
            exampleCode: `import { buildMoleculeGeometryScene } from 'fastgeneralchemistry/ir';

const scene = buildMoleculeGeometryScene('H2O', { showHydrogenBond: true, theme: 'sgk-vietnam' });
return {
  scene,
  metrics: [
    { label: 'Phân tử', value: 'H2O (chữ V, 104.5°)' },
    { label: 'Liên kết Hydrogen', value: 'Đang hiển thị (δ⁺···δ⁻)' },
  ],
  result: { layers: scene.layers.map((l) => l.label), latexLabels: scene.latexLabels },
};`,
          },
          {
            id: 'fgc-scene-energy',
            groupId: 'graphics-scene',
            name: 'buildEnergyProfileScene',
            title: 'buildEnergyProfileScene(spec, options?)',
            kind: 'function',
            subpath: './ir',
            summary: 'Dựng giản đồ năng lượng phản ứng hóa học tách lớp (đường không xúc tác Ea, đường có xúc tác Ea’, mũi tên ΔrH°₂₉₈).',
            definition: 'Tự động điều chỉnh mức chất đầu – sản phẩm cho phản ứng tỏa nhiệt (ΔH < 0) và thu nhiệt (ΔH > 0).',
            modules: [{ name: 'fastgeneralchemistry/ir', purpose: 'Dựng giản đồ năng lượng phản ứng.' }],
            relatedApis: [{ name: 'computeReactionEnthalpy', targetId: 'fgc-reaction-enthalpy', note: 'Tính ΔrH°₂₉₈.' }],
            syntax: {
              signature: 'function buildEnergyProfileScene(spec: { deltaHKj, eaUncatalyzedKj, eaCatalyzedKj?, title? }, options?): SceneIR',
              parameters: [{ name: 'spec', type: 'object', required: true, description: 'Giá trị ΔrH° và năng lượng hoạt hóa Ea.' }],
              returnType: 'SceneIR',
            },
            exampleCode: `import { buildEnergyProfileScene } from 'fastgeneralchemistry/ir';

const scene = buildEnergyProfileScene(
  {
    title: 'Phân hủy H2O2 (tỏa nhiệt, xúc tác MnO2)',
    reactantsLabel: '2H2O2(aq)',
    productsLabel: '2H2O(l) + O2(g)',
    deltaHKj: -196,
    eaUncatalyzedKj: 75,
    eaCatalyzedKj: 49,
  },
  { theme: 'sgk-vietnam' },
);

return {
  scene,
  metrics: [
    { label: 'ΔrH°₂₉₈', value: '-196 kJ (Tỏa nhiệt)' },
    { label: 'Giảm Ea nhờ xúc tác', value: '75 → 49 kJ/mol' },
  ],
  result: { layers: scene.layers.map((l) => l.id), latexLabels: scene.latexLabels },
};`,
          },
          {
            id: 'fgc-scene-kinetics',
            groupId: 'graphics-scene',
            name: 'buildKineticsEquilibriumScene',
            title: 'buildKineticsEquilibriumScene(spec, options?)',
            kind: 'function',
            subpath: './ir',
            summary: 'Dựng đồ thị động hóa học nồng độ – thời gian tiến tới trạng thái cân bằng hóa học (v_t = v_n).',
            definition: 'Tách rõ lớp trục tọa độ, đường cong chất đầu/sản phẩm, mốc thời gian cân bằng t_cb và chú giải.',
            modules: [{ name: 'fastgeneralchemistry/ir', purpose: 'Dựng đồ thị động học & cân bằng.' }],
            relatedApis: [{ name: 'computeChemicalEquilibrium', targetId: 'fgc-equilibrium', note: 'Tính nồng độ cân bằng ICE.' }],
            syntax: {
              signature: 'function buildKineticsEquilibriumScene(spec: { reactantLabel, productLabel, initialReactantM, equilibriumReactantM, equilibriumProductM }, options?): SceneIR',
              parameters: [{ name: 'spec', type: 'object', required: true, description: 'Nồng độ đầu và cân bằng của chất đầu & sản phẩm.' }],
              returnType: 'SceneIR',
            },
            exampleCode: `import { buildKineticsEquilibriumScene } from 'fastgeneralchemistry/ir';

const scene = buildKineticsEquilibriumScene({
  reactantLabel: 'N2O4',
  productLabel: 'NO2',
  initialReactantM: 1.0,
  equilibriumReactantM: 0.35,
  equilibriumProductM: 1.3,
  rateConstant: 0.32,
});

return {
  scene,
  metrics: [
    { label: '[N2O4] cân bằng', value: '0.35 M' },
    { label: '[NO2] cân bằng', value: '1.30 M' },
  ],
  result: { layers: scene.layers.map((l) => l.label) },
};`,
          },
          {
            id: 'fgc-scene-titration',
            groupId: 'graphics-scene',
            name: 'buildTitrationCurveScene',
            title: 'buildTitrationCurveScene(spec, options?)',
            kind: 'function',
            subpath: './ir',
            summary: 'Dựng đồ thị đường cong chuẩn độ pH theo thể tích dung dịch chuẩn, đánh dấu điểm tương đương, vùng đệm pH = pKa và vùng đổi màu chỉ thị.',
            definition: 'Tích hợp trực tiếp với computeTitrationCurve và xuất nhãn KaTeX chuẩn xác.',
            modules: [{ name: 'fastgeneralchemistry/ir', purpose: 'Dựng đồ thị đường cong chuẩn độ.' }],
            relatedApis: [{ name: 'computeTitrationCurve', targetId: 'fgc-titration', note: 'Tính bộ dữ liệu chuẩn độ.' }],
            syntax: {
              signature: 'function buildTitrationCurveScene(spec, options?): SceneIR',
              parameters: [{ name: 'spec', type: 'object', required: true, description: 'Thông số acid phân tích và base chuẩn độ.' }],
              returnType: 'SceneIR',
            },
            exampleCode: `import { buildTitrationCurveScene } from 'fastgeneralchemistry/ir';

const scene = buildTitrationCurveScene(
  {
    analyteFormula: 'HCl',
    analyteKind: 'strong-acid',
    analyteMolarity: 0.1,
    analyteVolumeMl: 25,
    titrantMolarity: 0.1,
  },
  { theme: 'sgk-vietnam' },
);

return {
  scene,
  metrics: [
    { label: 'Hệ chuẩn độ', value: '25 mL HCl 0.1 M + NaOH 0.1 M' },
    { label: 'Điểm tương đương', value: 'V = 25 mL, pH = 7.00' },
  ],
  result: { layers: scene.layers.map((l) => l.label), latexLabels: scene.latexLabels },
};`,
          },
          {
            id: 'fgc-scene-galvani',
            groupId: 'graphics-scene',
            name: 'buildGalvaniCellScene',
            title: 'buildGalvaniCellScene(spec?, options?)',
            kind: 'function',
            subpath: './ir',
            summary: 'Dựng sơ đồ Pin Galvani 2 bán pin tách 4 layers: cốc điện li, điện cực & cầu muối, mạch ngoài vôn kế & dòng e⁻, bán phản ứng.',
            definition: 'Tự động tính sức điện động theo Nernst và gắn nhãn KaTeX E_pin cho trình chiếu từng bước.',
            modules: [{ name: 'fastgeneralchemistry/ir', purpose: 'Dựng sơ đồ Pin Galvani.' }],
            relatedApis: [{ name: 'computeGalvaniCell', targetId: 'fgc-galvani-cell', note: 'Tính sức điện động pin.' }],
            syntax: {
              signature: 'function buildGalvaniCellScene(spec?: { anodeCouple?, cathodeCouple?, anodeConcentrationM?, cathodeConcentrationM? }, options?): SceneIR',
              parameters: [{ name: 'spec', type: 'object', required: false, description: 'Hai cặp oxi hóa–khử và nồng độ ion.' }],
              returnType: 'SceneIR',
            },
            exampleCode: `import { buildGalvaniCellScene } from 'fastgeneralchemistry/ir';

const scene = buildGalvaniCellScene(
  { anodeCouple: 'Fe2+/Fe', cathodeCouple: 'Ag+/Ag', anodeConcentrationM: 1.0, cathodeConcentrationM: 1.0 },
  { theme: 'sgk-vietnam' },
);

return {
  scene,
  metrics: [
    { label: 'Cặp pin', value: 'Fe – Ag' },
    { label: 'E°_pin', value: '1.24 V' },
    { label: 'Số lớp trình chiếu', value: String(scene.layers.length) },
  ],
  result: { layers: scene.layers.map((l) => l.label), latexLabels: scene.latexLabels },
};`,
          },
          {
            id: 'fgc-scene-electrolysis',
            groupId: 'graphics-scene',
            name: 'buildElectrolyticCellScene',
            title: 'buildElectrolyticCellScene(spec, options?)',
            kind: 'function',
            subpath: './ir',
            summary: 'Dựng sơ đồ bình điện phân / mạ điện với nguồn DC, sự di chuyển cation/anion, bọt khí thoát ra và công thức Faraday.',
            definition: 'Hỗ trợ cả điện phân nóng chảy (Al2O3, NaCl) và điện phân dung dịch (CuSO4, AgNO3, NaCl).',
            modules: [{ name: 'fastgeneralchemistry/ir', purpose: 'Dựng sơ đồ bình điện phân.' }],
            relatedApis: [{ name: 'computeElectrolysis', targetId: 'fgc-electrolysis', note: 'Tính định lượng điện phân Faraday.' }],
            syntax: {
              signature: 'function buildElectrolyticCellScene(spec: { mode, electrolyte, currentA, timeSeconds, electrodeType? }, options?): SceneIR',
              parameters: [{ name: 'spec', type: 'object', required: true, description: 'Thông số bình điện phân.' }],
              returnType: 'SceneIR',
            },
            exampleCode: `import { buildElectrolyticCellScene } from 'fastgeneralchemistry/ir';

const scene = buildElectrolyticCellScene(
  { mode: 'aqueous', electrolyte: 'CuSO4', electrodeType: 'active', currentA: 3.5, timeSeconds: 3600 },
  { theme: 'sgk-vietnam' },
);

return {
  scene,
  metrics: [
    { label: 'Ứng dụng', value: 'Mạ đồng / Tinh luyện đồng (dương cực tan)' },
    { label: 'Dòng điện & thời gian', value: '3.5 A trong 3600 s' },
  ],
  result: { layers: scene.layers.map((l) => l.label), latexLabels: scene.latexLabels },
};`,
          },
        ],
      },
      {
        id: 'graphics-render',
        name: 'Driver Kết xuất SVG & Canvas 2D',
        description: 'SvgDriver, renderSvg (./svg) và CanvasDriver, renderCanvas (./canvas).',
        items: [
          {
            id: 'fgc-svg-driver',
            groupId: 'graphics-render',
            name: 'SvgDriver / renderSvg',
            title: 'SvgDriver & renderSvg(scene, options?)',
            kind: 'driver',
            subpath: './svg',
            summary: 'Driver xuất SceneIR thành chuỗi SVG sạch chuẩn XML (có <g data-layer="...">, không chứa script inline).',
            definition: 'Chạy 100% thuần trên Node.js, Web Worker và trình duyệt mà không cần DOM.',
            modules: [{ name: 'fastgeneralchemistry/svg', purpose: 'Kết xuất vector SVG.' }],
            relatedApis: [{ name: 'CanvasDriver', targetId: 'fgc-canvas-driver', note: 'Driver vẽ lên Canvas 2D.' }],
            syntax: {
              signature: 'function renderSvg(scene: SceneIR, options?: SvgRenderOptions): string',
              parameters: [
                { name: 'scene', type: 'SceneIR', required: true, description: 'Cảnh trung gian SceneIR.' },
                { name: 'options', type: 'SvgRenderOptions', required: false, description: 'Tùy chọn responsive, title, layerIds.' },
              ],
              returnType: 'string',
            },
            exampleCode: `import { buildGalvaniCellScene } from 'fastgeneralchemistry/ir';
import { SvgDriver, renderSvg } from 'fastgeneralchemistry/svg';

const scene = buildGalvaniCellScene({ anodeCouple: 'Zn2+/Zn', cathodeCouple: 'Cu2+/Cu' }, { theme: 'cinema-dark' });
const driver = new SvgDriver({ responsive: true, title: 'Pin Galvani Zn-Cu' });
const svg = driver.render(scene);
const rawLen = renderSvg(scene).length;

return {
  scene,
  svg,
  metrics: [
    { label: 'Độ dài chuỗi SVG', value: String(rawLen), unit: 'chars' },
    { label: 'Chứa data-layer', value: String(svg.includes('data-layer=')) },
    { label: 'An toàn (không script)', value: String(!svg.includes('<script')) },
  ],
  result: { svgLength: svg.length, theme: scene.theme },
};`,
          },
          {
            id: 'fgc-canvas-driver',
            groupId: 'graphics-render',
            name: 'CanvasDriver / renderCanvas',
            title: 'CanvasDriver & renderCanvas(scene, ctx, options?)',
            kind: 'driver',
            subpath: './canvas',
            summary: 'Driver vẽ trực tiếp SceneIR lên Canvas 2D theo hợp đồng cấu trúc Canvas2DLike (không phụ thuộc DOM toàn cục).',
            definition: 'Chuyển sang tab "canvas" ở khung xem trước bên dưới để quan sát kết quả vẽ thật trên phần tử <canvas>.',
            modules: [{ name: 'fastgeneralchemistry/canvas', purpose: 'Kết xuất bitmap Canvas 2D.' }],
            relatedApis: [{ name: 'SvgDriver', targetId: 'fgc-svg-driver', note: 'Driver xuất vector SVG.' }],
            syntax: {
              signature: 'function renderCanvas(scene: SceneIR, ctx: Canvas2DLike, options?: CanvasRenderOptions): void',
              parameters: [
                { name: 'scene', type: 'SceneIR', required: true, description: 'Cảnh SceneIR.' },
                { name: 'ctx', type: 'Canvas2DLike', required: true, description: 'Ngữ cảnh Canvas 2D.' },
              ],
              returnType: 'void',
            },
            exampleCode: `import { buildBohrAtomScene } from 'fastgeneralchemistry/ir';
import { CanvasDriver, renderCanvas } from 'fastgeneralchemistry/canvas';

const scene = buildBohrAtomScene('Fe', { theme: 'blueprint-cad' });
const driver = new CanvasDriver({ pixelRatio: 1 });

let ops = 0;
const counterCtx = {
  fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1, font: '', textAlign: 'left', textBaseline: 'alphabetic',
  save() {}, restore() {}, scale() {}, clearRect() { ops++; }, fillRect() { ops++; }, strokeRect() { ops++; },
  beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, rect() {}, fill() { ops++; }, stroke() { ops++; },
  setLineDash() {}, fillText() { ops++; },
};
driver.render(scene, counterCtx);
renderCanvas(scene, counterCtx);

return {
  scene,
  metrics: [
    { label: 'Số lệnh vẽ Canvas', value: String(ops / 2) },
    { label: 'Theme', value: scene.theme },
    { label: 'Gợi ý', value: 'Mở tab Canvas để xem kết xuất trực tiếp' },
  ],
  result: { drawCallsPerRender: ops / 2, driverKind: driver.kind },
};`,
          },
        ],
      },
      {
        id: 'graphics-tables-exports',
        name: 'Tuần tự hóa JSON, Bảng dữ liệu & Xuất CSV',
        description: 'encodeJson, decodeJson (bảo toàn BigInt & NaN/Infinity), toTable và toCsv (./serialization).',
        items: [
          {
            id: 'fgc-json-serialization',
            groupId: 'graphics-tables-exports',
            name: 'encodeJson / decodeJson',
            title: 'encodeJson(target, pretty?) & decodeJson(json)',
            kind: 'function',
            subpath: './serialization',
            summary: 'Tuần tự hóa dữ liệu kèm phong bì chuẩn schemaVersion 2.0, tự bảo toàn kiểu BigInt (BigRat) và số đặc biệt NaN/Infinity.',
            definition: 'Giải mã kiểm định hợp đồng schemaVersion & package; ném WRONG_KIND hoặc PARSE_ERROR nếu dữ liệu hỏng.',
            modules: [{ name: 'fastgeneralchemistry/serialization', purpose: 'Lưu trữ và truyền tải dữ liệu không mất kiểu.' }],
            relatedApis: [{ name: 'computeOxidationStates', targetId: 'fgc-oxidation-states', note: 'Sinh kết quả chứa BigRat (bigint).' }],
            syntax: {
              signature: 'function encodeJson<T>(target: T, pretty?: boolean): string; function decodeJson<T>(json: string): SerializedEnvelope<T>;',
              parameters: [{ name: 'target', type: 'T', required: true, description: 'Đối tượng cần tuần tự hóa.' }],
              returnType: 'string / SerializedEnvelope<T>',
            },
            exampleCode: `import { computeOxidationStates } from 'fastgeneralchemistry';
import { encodeJson, decodeJson } from 'fastgeneralchemistry/serialization';

const fe3o4 = computeOxidationStates('Fe3O4');
const encoded = encodeJson({ feOxidation: fe3o4.exactStates.Fe, limit: Number.POSITIVE_INFINITY }, true);
const decoded = decodeJson(encoded);

return {
  metrics: [
    { label: 'Package', value: decoded.package },
    { label: 'Schema Version', value: decoded.schemaVersion },
    { label: 'Fe exact num (bigint)', value: \`\${decoded.data.feOxidation.num.toString()}/\${decoded.data.feOxidation.den.toString()}\` },
    { label: 'Infinity bảo toàn', value: String(decoded.data.limit === Number.POSITIVE_INFINITY) },
  ],
  result: { decoded, encodedPreviewLength: encoded.length },
};`,
          },
          {
            id: 'fgc-table-csv',
            groupId: 'graphics-tables-exports',
            name: 'toTable / toCsv',
            title: 'toTable(rows, options?) & toCsv(table)',
            kind: 'function',
            subpath: './serialization',
            summary: 'Đóng gói mảng kết quả hóa học thành TableData bất biến và xuất chuỗi CSV chuẩn RFC 4180.',
            definition: 'Hỗ trợ hiển thị trực tiếp trên tab "table" của JSAtlas và xuất file bảng số liệu thí nghiệm.',
            modules: [{ name: 'fastgeneralchemistry/serialization', purpose: 'Tạo bảng & xuất CSV.' }],
            relatedApis: [{ name: 'listElements', targetId: 'fgc-get-element-data', note: 'Nguồn dữ liệu nguyên tố.' }],
            syntax: {
              signature: 'function toTable(rows, options?): TableData; function toCsv(table: TableData): string;',
              parameters: [{ name: 'rows', type: 'Record<string, primitive>[]', required: true, description: 'Mảng dòng dữ liệu.' }],
              returnType: 'TableData / string',
            },
            exampleCode: `import { listElements } from 'fastgeneralchemistry';
import { toTable, toCsv } from 'fastgeneralchemistry/serialization';

const halogens = listElements({ group: 17 }).map((e) => ({
  Z: e.atomicNumber,
  symbol: e.symbol,
  name: e.nameVi,
  mass: e.atomicMass,
  chi: e.electronegativity,
}));
const table = toTable(halogens, { title: 'Nhóm VIIA — Halogen' });
const csv = toCsv(table);

return {
  table,
  metrics: [
    { label: 'Số dòng', value: String(table.rows.length) },
    { label: 'Độ dài CSV', value: String(csv.length), unit: 'bytes' },
  ],
  result: { csv },
};`,
          },
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // TRỤ CỘT 6: Lỗi, Kiểm định & Chẩn đoán (errors-serialization)
  // --------------------------------------------------------------------------
  {
    id: 'pillar-6-errors',
    scope: 'public',
    name: '6. Lỗi, Kiểm định & Chẩn đoán',
    description: '12 mã ErrorCode chuẩn hóa, lớp FastGeneralChemistryError bất biến và các type guard kiểm định lỗi.',
    groups: [
      {
        id: 'errors-serialization',
        name: 'Hệ thống 12 Mã lỗi & Type Guards (./errors)',
        description: 'FASTGENERALCHEMISTRY_ERROR_CODES, FastGeneralChemistryError, createError, isFastGeneralChemistryError và isFastGeneralChemistryErrorCode.',
        items: [
          {
            id: 'fgc-error-codes',
            groupId: 'errors-serialization',
            name: 'FASTGENERALCHEMISTRY_ERROR_CODES',
            title: '12 ErrorCode Chuẩn',
            kind: 'const',
            subpath: './errors',
            summary: 'Danh sách đúng 12 mã lỗi chuẩn của hệ sinh thái js-compute-packages (INVALID_OPTION .. IO_ERROR).',
            definition: 'Đảm bảo mọi lỗi nghiệp vụ hóa học đều được phân loại thống nhất và có cấu trúc chẩn đoán rõ ràng.',
            modules: [{ name: 'fastgeneralchemistry/errors', purpose: 'Danh mục 12 mã lỗi chuẩn.' }],
            relatedApis: [{ name: 'FastGeneralChemistryError', targetId: 'fgc-error-class', note: 'Lớp lỗi chuẩn.' }],
            syntax: { signature: 'export const FASTGENERALCHEMISTRY_ERROR_CODES: readonly ErrorCode[]', parameters: [] },
            exampleCode: `import { FASTGENERALCHEMISTRY_ERROR_CODES, isFastGeneralChemistryErrorCode } from 'fastgeneralchemistry/errors';
import { toTable } from 'fastgeneralchemistry/serialization';

const rows = FASTGENERALCHEMISTRY_ERROR_CODES.map((code, idx) => ({
  index: idx + 1,
  code,
  valid: isFastGeneralChemistryErrorCode(code),
}));

return {
  metrics: [
    { label: 'Tổng số ErrorCode', value: String(FASTGENERALCHEMISTRY_ERROR_CODES.length) },
    { label: 'Check INVALID_ID', value: String(isFastGeneralChemistryErrorCode('INVALID_ID')) },
  ],
  table: toTable(rows, { title: '12 Mã lỗi chuẩn của fastgeneralchemistry' }),
  result: FASTGENERALCHEMISTRY_ERROR_CODES,
};`,
          },
          {
            id: 'fgc-error-class',
            groupId: 'errors-serialization',
            name: 'FastGeneralChemistryError / createError / isFastGeneralChemistryError',
            title: 'FastGeneralChemistryError & Type Guards',
            kind: 'class',
            subpath: './errors',
            summary: 'Lớp lỗi bất biến có định dạng thông báo "[CODE] operation: message" kèm trường details đã đóng băng.',
            definition: 'Cho phép ứng dụng phía trên bắt đúng lỗi fail-fast từ bất kỳ hàm tính toán hoặc parser nào.',
            modules: [{ name: 'fastgeneralchemistry/errors', purpose: 'Lớp lỗi chuẩn và kiểm tra kiểu lỗi.' }],
            relatedApis: [{ name: 'FASTGENERALCHEMISTRY_ERROR_CODES', targetId: 'fgc-error-codes', note: 'Danh sách 12 mã lỗi.' }],
            syntax: {
              signature: 'class FastGeneralChemistryError extends Error { readonly code: ErrorCode; readonly operation: string; readonly details?: ErrorDetails }',
              parameters: [
                { name: 'code', type: 'ErrorCode', required: true, description: 'Một trong 12 mã lỗi chuẩn.' },
                { name: 'operation', type: 'string', required: true, description: 'Tên hàm phát sinh lỗi.' },
                { name: 'message', type: 'string', required: true, description: 'Mô tả nguyên nhân lỗi.' },
              ],
            },
            exampleCode: `import { getElementData } from 'fastgeneralchemistry';
import { FastGeneralChemistryError, createError, isFastGeneralChemistryError } from 'fastgeneralchemistry/errors';

let caught = null;
try {
  getElementData(999);
} catch (err) {
  if (isFastGeneralChemistryError(err)) {
    caught = { code: err.code, operation: err.operation, message: err.message, details: err.details };
  }
}
const manual = createError('PARSE_ERROR', 'demo', 'Công thức rỗng');

return {
  metrics: [
    { label: 'Bắt lỗi getElementData(999)', value: caught.code },
    { label: 'Operation', value: caught.operation },
    { label: 'Manual instanceof', value: String(manual instanceof FastGeneralChemistryError) },
  ],
  result: { caught, manualMessage: manual.message },
};`,
          },
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // TRỤ CỘT 7: Hợp đồng TypeScript (types-options, types-models-results, types-graphics-theme)
  // --------------------------------------------------------------------------
  {
    id: 'pillar-7-types',
    scope: 'public',
    name: '7. Hợp đồng TypeScript',
    description: 'Toàn bộ interfaces, union types và hợp đồng dữ liệu bất biến xuất qua subpath ./types.',
    groups: [
      {
        id: 'types-options',
        name: 'Kiểu Lõi, Ngữ cảnh & Tùy chọn',
        description: 'Identifier, BaseEntity, Payload, MathValue, BigRat, GlobalSetupOptions và FastGeneralChemistryContext.',
        items: [
          {
            id: 'fgc-type-core',
            groupId: 'types-options',
            name: 'BaseEntity / MathValue / BigRat / GlobalSetupOptions',
            title: 'Hợp đồng kiểu lõi (./types)',
            kind: 'type',
            subpath: './types',
            summary: 'Các kiểu nền tảng dùng chung toàn hệ sinh thái js-compute-packages: thực thể có id, số học hữu tỷ BigRat và cấu hình.',
            definition: 'Đảm bảo strict TypeScript (strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes) ở mọi tầng.',
            modules: [{ name: 'fastgeneralchemistry/types', purpose: 'Hợp đồng kiểu dữ liệu lõi.' }],
            relatedApis: [{ name: 'createContext', targetId: 'fgc-create-context', note: 'Khởi tạo FastGeneralChemistryContext.' }],
            syntax: {
              signature: 'interface BaseEntity<K> { readonly kind: K; readonly id: Identifier } | interface BigRat { readonly num: bigint; readonly den: bigint }',
              parameters: [],
            },
            exampleCode: `import { defaultContext, computeOxidationStates } from 'fastgeneralchemistry';

const ox = computeOxidationStates('Fe3O4');
const bigRatSample = ox.exactStates.Fe;

return {
  metrics: [
    { label: 'Context kind', value: defaultContext.kind },
    { label: 'BigRat Fe (Fe3O4)', value: \`\${bigRatSample.num}/\${bigRatSample.den}\` },
    { label: 'Tương thích strict TS', value: '100% readonly' },
  ],
  result: { context: defaultContext, bigRat: bigRatSample },
};`,
          },
        ],
      },
      {
        id: 'types-models-results',
        name: 'Kiểu Thực thể Hóa học & Kết quả Tính toán',
        description: 'ElementEntity, ElectronConfigEntity, MoleculeEntity, BalancedRedoxResult, ChemicalEquilibriumResult, GalvaniCellResult, ElectrolysisResult.',
        items: [
          {
            id: 'fgc-type-domain',
            groupId: 'types-models-results',
            name: 'ElementEntity / MoleculeEntity / BalancedRedoxResult / GalvaniCellResult',
            title: 'Hợp đồng thực thể & kết quả Hóa học Đại cương',
            kind: 'type',
            subpath: './types',
            summary: 'Tập hợp đầy đủ 8 kiểu Entity và hơn 15 kiểu Payload kết quả tính toán bất biến của hóa học đại cương.',
            definition: 'Mỗi Payload đều gắn trường phân biệt kind (discriminated union) để xử lý an toàn kiểu tại compile-time.',
            modules: [{ name: 'fastgeneralchemistry/types', purpose: 'Kiểu hóa học chuyên ngành.' }],
            relatedApis: [{ name: 'createMolecule', targetId: 'fgc-create-molecule', note: 'Khởi tạo MoleculeEntity.' }],
            syntax: {
              signature: 'type DomainEntity = ElementEntity | ElectronConfigEntity | MoleculeEntity | ChemicalEquationEntity | ReactionThermodynamicsEntity | AqueousSolutionEntity | ElectrochemicalCellEntity | ElectrolyticCellEntity',
              parameters: [],
            },
            exampleCode: `import { createElement, createMolecule, computeGalvaniCell } from 'fastgeneralchemistry';

const el = createElement('el_cu', 'Cu');
const mol = createMolecule('mol_cuso4', 'CuSO4');
const pin = computeGalvaniCell({ preset: 'zn-cu' });

return {
  metrics: [
    { label: 'ElementEntity.kind', value: el.kind },
    { label: 'MoleculeEntity.kind', value: mol.kind },
    { label: 'GalvaniCellResult.kind', value: pin.kind },
  ],
  result: { kinds: [el.kind, mol.kind, pin.kind], allFrozen: [Object.isFrozen(el), Object.isFrozen(mol), Object.isFrozen(pin)] },
};`,
          },
        ],
      },
      {
        id: 'types-graphics-theme',
        name: 'Kiểu Đồ họa SceneIR, Canvas2DLike & ThemeSpec',
        description: 'SceneIR, SceneLayer, ScenePrimitive, Viewport, LatexLabel, ThemeSpec, Canvas2DLike và TableData.',
        items: [
          {
            id: 'fgc-type-scene-theme',
            groupId: 'types-graphics-theme',
            name: 'SceneIR / SceneLayer / ScenePrimitive / ThemeSpec / Canvas2DLike',
            title: 'Hợp đồng đồ họa & giao diện (./types)',
            kind: 'type',
            subpath: './types',
            summary: 'Hợp đồng trung gian giữa lớp Compute – IR – Driver và tầng giao diện @webdocs/scene-renderer.',
            definition: 'Canvas2DLike định nghĩa giao diện cấu trúc thuần TS giúp ./canvas không bao giờ cần import DOM.',
            modules: [{ name: 'fastgeneralchemistry/types', purpose: 'Hợp đồng SceneIR, Theme và Canvas2DLike.' }],
            relatedApis: [{ name: 'createSceneBuilder', targetId: 'fgc-scene-builder', note: 'Khởi tạo SceneIR.' }],
            syntax: {
              signature: 'interface SceneIR { readonly kind: "scene-ir"; readonly version: "2.0"; readonly layers: readonly SceneLayer[]; readonly latexLabels: readonly LatexLabel[] }',
              parameters: [],
            },
            exampleCode: `import { buildMoleculeGeometryScene } from 'fastgeneralchemistry/ir';
import { getTheme } from 'fastgeneralchemistry/themes';

const scene = buildMoleculeGeometryScene('CO2', { theme: 'ams-classic' });
const theme = getTheme(scene.theme);

return {
  scene,
  swatches: [theme],
  metrics: [
    { label: 'SceneIR.version', value: scene.version },
    { label: 'ThemeSpec.id', value: theme.id },
    { label: 'Viewport size', value: \`\${scene.width} × \${scene.height}\` },
  ],
  result: { kind: scene.kind, version: scene.version, theme: theme.id },
};`,
          },
        ],
      },
    ],
  },
];
