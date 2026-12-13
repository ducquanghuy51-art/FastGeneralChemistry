// ============================================================================
// fastgeneralchemistry — SceneIR Builder & Multi-Layer Chemistry Diagrams (./ir)
// ============================================================================

import { computeElectronConfiguration } from '../compute/atomic.js';
import { analyzeLewisAndVsepr } from '../compute/bonding.js';
import { computeElectrolysis, computeGalvaniCell } from '../compute/electrochemistry.js';
import { computeTitrationCurve } from '../compute/kinetics-equilibrium.js';
import { getElementData } from '../core/periodic-data.js';
import { FastGeneralChemistryError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import { resolveTheme } from '../themes/index.js';
import type {
  Bounds2D,
  HitTestResult,
  LatexLabel,
  Point2D,
  SceneBuilderOptions,
  SceneIR,
  SceneLayer,
  ScenePrimitive,
  ThemeId,
  Viewport,
  ViewportPadding,
} from '../types/index.js';

const DEFAULT_PADDING: ViewportPadding = { top: 36, right: 28, bottom: 44, left: 54 };

// ============================================================================
// Core Viewport, Ticks, Axes, Legend, HitTest & Latex Utilities
// ============================================================================

export function fitViewport(
  bounds: Bounds2D,
  options: {
    readonly width?: number | undefined;
    readonly height?: number | undefined;
    readonly padding?: Partial<ViewportPadding> | undefined;
  } = {},
): Viewport {
  const op = 'fitViewport';
  const width = options.width ?? 600;
  const height = options.height ?? 360;
  const padding: ViewportPadding = {
    top: options.padding?.top ?? DEFAULT_PADDING.top,
    right: options.padding?.right ?? DEFAULT_PADDING.right,
    bottom: options.padding?.bottom ?? DEFAULT_PADDING.bottom,
    left: options.padding?.left ?? DEFAULT_PADDING.left,
  };

  const dx = bounds.x[1] - bounds.x[0];
  const dy = bounds.y[1] - bounds.y[0];
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || dx <= 0 || dy <= 0) {
    throw new FastGeneralChemistryError('INVALID_INPUT', op, 'Viewport bounds must satisfy x[1] > x[0] and y[1] > y[0].');
  }

  const innerW = Math.max(10, width - padding.left - padding.right);
  const innerH = Math.max(10, height - padding.top - padding.bottom);

  return deepFreeze({
    width,
    height,
    bounds: {
      x: [bounds.x[0], bounds.x[1]] as const,
      y: [bounds.y[0], bounds.y[1]] as const,
    },
    padding,
    scaleX: innerW / dx,
    scaleY: innerH / dy,
  });
}

export function toViewportPoint(point: Point2D, viewport: Viewport): Point2D {
  const px = viewport.padding.left + (point[0] - viewport.bounds.x[0]) * viewport.scaleX;
  const py = viewport.height - viewport.padding.bottom - (point[1] - viewport.bounds.y[0]) * viewport.scaleY;
  return deepFreeze([Number(px.toFixed(2)), Number(py.toFixed(2))] as const);
}

export function niceTicks(min: number, max: number, maxTicks = 6): readonly number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) {
    return deepFreeze([min]);
  }
  const range = max - min;
  const roughStep = range / Math.max(2, maxTicks - 1);
  const exponent = Math.floor(Math.log10(roughStep));
  const fraction = roughStep / Math.pow(10, exponent);
  let niceFraction: number;
  if (fraction <= 1.2) niceFraction = 1;
  else if (fraction <= 2.5) niceFraction = 2;
  else if (fraction <= 5.5) niceFraction = 5;
  else niceFraction = 10;

  const step = niceFraction * Math.pow(10, exponent);
  const start = Math.ceil(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 1e-6; v += step) {
    const clean = Math.abs(v) < 1e-10 ? 0 : Number(v.toFixed(6));
    ticks.push(clean);
    if (ticks.length > 40) break;
  }
  return deepFreeze(ticks);
}

export function axesLayer(
  viewport: Viewport,
  themeId: ThemeId = 'sgk-vietnam',
  options: {
    readonly grid?: boolean | undefined;
    readonly xLabel?: string | undefined;
    readonly yLabel?: string | undefined;
    readonly xTicks?: readonly number[] | undefined;
    readonly yTicks?: readonly number[] | undefined;
  } = {},
): SceneLayer {
  const theme = resolveTheme(themeId);
  const primitives: ScenePrimitive[] = [];
  const xMin = viewport.bounds.x[0];
  const xMax = viewport.bounds.x[1];
  const yMin = viewport.bounds.y[0];
  const yMax = viewport.bounds.y[1];

  const xTicks = options.xTicks ?? niceTicks(xMin, xMax, 6);
  const yTicks = options.yTicks ?? niceTicks(yMin, yMax, 6);

  if (options.grid !== false) {
    for (let i = 0; i < xTicks.length; i += 1) {
      const tx = xTicks[i]!;
      primitives.push({
        kind: 'line',
        id: `grid_x_${i}`,
        from: [tx, yMin],
        to: [tx, yMax],
        stroke: theme.slots.grid,
        width: 1,
      });
    }
    for (let i = 0; i < yTicks.length; i += 1) {
      const ty = yTicks[i]!;
      primitives.push({
        kind: 'line',
        id: `grid_y_${i}`,
        from: [xMin, ty],
        to: [xMax, ty],
        stroke: theme.slots.grid,
        width: 1,
      });
    }
  }

  // Axes with arrows
  primitives.push(
    {
      kind: 'line',
      id: 'axis_x',
      from: [xMin, yMin],
      to: [xMax, yMin],
      stroke: theme.slots.axis,
      width: 1.6,
      arrowEnd: true,
    },
    {
      kind: 'line',
      id: 'axis_y',
      from: [xMin, yMin],
      to: [xMin, yMax],
      stroke: theme.slots.axis,
      width: 1.6,
      arrowEnd: true,
    },
  );

  // Tick labels
  const yOffset = (yMax - yMin) * 0.06;
  const xOffset = (xMax - xMin) * 0.025;
  for (let i = 0; i < xTicks.length; i += 1) {
    const tx = xTicks[i]!;
    primitives.push({
      kind: 'text',
      id: `tick_x_${i}`,
      at: [tx, yMin - yOffset],
      text: String(tx),
      color: theme.slots.muted,
      fontSize: 11,
      anchor: 'middle',
      fontFamily: 'mono',
    });
  }
  for (let i = 0; i < yTicks.length; i += 1) {
    const ty = yTicks[i]!;
    primitives.push({
      kind: 'text',
      id: `tick_y_${i}`,
      at: [xMin - xOffset, ty],
      text: String(ty),
      color: theme.slots.muted,
      fontSize: 11,
      anchor: 'end',
      baseline: 'middle',
      fontFamily: 'mono',
    });
  }

  if (options.xLabel) {
    primitives.push({
      kind: 'text',
      id: 'axis_x_label',
      at: [0.5 * (xMin + xMax), yMin - yOffset * 2.1],
      text: options.xLabel,
      color: theme.slots.ink,
      fontSize: 12,
      fontWeight: 'semibold',
      anchor: 'middle',
    });
  }
  if (options.yLabel) {
    primitives.push({
      kind: 'text',
      id: 'axis_y_label',
      at: [xMin + (xMax - xMin) * 0.02, yMax + yOffset * 0.55],
      text: options.yLabel,
      color: theme.slots.ink,
      fontSize: 12,
      fontWeight: 'semibold',
      anchor: 'start',
    });
  }

  return deepFreeze({
    id: 'axes',
    label: 'Hệ trục tọa độ & lưới',
    visible: true,
    primitives,
  });
}

export function legendLayer(
  items: readonly { readonly label: string; readonly color: string; readonly dash?: readonly number[] | undefined }[],
  viewport: Viewport,
  themeId: ThemeId = 'sgk-vietnam',
  options: { readonly xFraction?: number | undefined; readonly yFraction?: number | undefined } = {},
): SceneLayer {
  const theme = resolveTheme(themeId);
  const dx = viewport.bounds.x[1] - viewport.bounds.x[0];
  const dy = viewport.bounds.y[1] - viewport.bounds.y[0];
  const startX = viewport.bounds.x[0] + dx * (options.xFraction ?? 0.68);
  const startY = viewport.bounds.y[0] + dy * (options.yFraction ?? 0.92);
  const rowStep = dy * 0.085;
  const lineLen = dx * 0.065;

  const primitives: ScenePrimitive[] = [];
  items.forEach((item, idx) => {
    const y = startY - idx * rowStep;
    primitives.push(
      {
        kind: 'line',
        id: `legend_line_${idx}`,
        from: [startX, y],
        to: [startX + lineLen, y],
        stroke: item.color,
        width: 2.5,
        ...(item.dash !== undefined ? { dash: item.dash } : {}),
      },
      {
        kind: 'text',
        id: `legend_text_${idx}`,
        at: [startX + lineLen + dx * 0.02, y],
        text: item.label,
        color: theme.slots.ink,
        fontSize: 11,
        anchor: 'start',
        baseline: 'middle',
      },
    );
  });

  return deepFreeze({
    id: 'legend',
    label: 'Chú giải',
    visible: true,
    primitives,
  });
}

export function getSceneLatexLabels(scene: SceneIR): readonly LatexLabel[] {
  return scene.latexLabels;
}

export function hitTestScene(
  scene: SceneIR,
  px: number,
  py: number,
  tolerancePx = 12,
): readonly HitTestResult[] {
  const hits: HitTestResult[] = [];
  const vp = scene.viewport;

  const distPointToSeg = (x: number, y: number, x1: number, y1: number, x2: number, y2: number): number => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(x - x1, y - y1);
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / lenSq));
    return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
  };

  for (const layer of scene.layers) {
    if (layer.visible === false) continue;
    for (const p of layer.primitives) {
      let d = Number.POSITIVE_INFINITY;
      if (p.kind === 'circle') {
        const [cx, cy] = toViewportPoint(p.center, vp);
        const rPx = p.radius * ((vp.scaleX + vp.scaleY) * 0.5);
        d = Math.abs(Math.hypot(px - cx, py - cy) - rPx);
        if (Math.hypot(px - cx, py - cy) <= rPx) d = Math.min(d, 0);
      } else if (p.kind === 'line') {
        const [x1, y1] = toViewportPoint(p.from, vp);
        const [x2, y2] = toViewportPoint(p.to, vp);
        d = distPointToSeg(px, py, x1, y1, x2, y2);
      } else if (p.kind === 'polyline' && p.points.length >= 2) {
        for (let i = 0; i < p.points.length - 1; i += 1) {
          const [x1, y1] = toViewportPoint(p.points[i]!, vp);
          const [x2, y2] = toViewportPoint(p.points[i + 1]!, vp);
          d = Math.min(d, distPointToSeg(px, py, x1, y1, x2, y2));
        }
      } else if (p.kind === 'rect') {
        const [x1, y1] = toViewportPoint([p.x, p.y + p.height], vp);
        const [x2, y2] = toViewportPoint([p.x + p.width, p.y], vp);
        const inside = px >= Math.min(x1, x2) && px <= Math.max(x1, x2) && py >= Math.min(y1, y2) && py <= Math.max(y1, y2);
        d = inside ? 0 : Math.min(Math.abs(px - x1), Math.abs(px - x2), Math.abs(py - y1), Math.abs(py - y2));
      } else if (p.kind === 'text') {
        const [tx, ty] = toViewportPoint(p.at, vp);
        d = Math.hypot(px - tx, py - ty);
      }
      if (d <= tolerancePx) {
        hits.push({
          layerId: layer.id,
          primitiveId: p.id,
          kind: p.kind,
          distance: Number(d.toFixed(2)),
        });
      }
    }
  }

  hits.sort((a, b) => a.distance - b.distance);
  return deepFreeze(hits);
}

// ============================================================================
// Fluent SceneBuilder & buildScene
// ============================================================================

export interface SceneBuilder {
  setViewport(bounds: Bounds2D, padding?: Partial<ViewportPadding>): SceneBuilder;
  addLayer(layer: SceneLayer): SceneBuilder;
  addLine(prim: Omit<Extract<ScenePrimitive, { kind: 'line' }>, 'kind'>): SceneBuilder;
  addPolyline(prim: Omit<Extract<ScenePrimitive, { kind: 'polyline' }>, 'kind'>): SceneBuilder;
  addCircle(prim: Omit<Extract<ScenePrimitive, { kind: 'circle' }>, 'kind'>): SceneBuilder;
  addRect(prim: Omit<Extract<ScenePrimitive, { kind: 'rect' }>, 'kind'>): SceneBuilder;
  addArc(prim: Omit<Extract<ScenePrimitive, { kind: 'arc' }>, 'kind'>): SceneBuilder;
  addText(prim: Omit<Extract<ScenePrimitive, { kind: 'text' }>, 'kind'>): SceneBuilder;
  build(): SceneIR;
}

export function createSceneBuilder(options: SceneBuilderOptions = {}): SceneBuilder {
  const width = options.width ?? 600;
  const height = options.height ?? 360;
  const themeId: ThemeId = options.theme ?? 'sgk-vietnam';
  resolveTheme(themeId); // validate theme fail-fast

  let bounds: Bounds2D = options.bounds ?? { x: [0, 100], y: [0, 60] };
  let padding: Partial<ViewportPadding> | undefined = options.padding;
  const customLayers: SceneLayer[] = [];
  const defaultPrimitives: ScenePrimitive[] = [];

  const builder: SceneBuilder = {
    setViewport(newBounds, newPadding) {
      bounds = newBounds;
      if (newPadding !== undefined) padding = newPadding;
      return builder;
    },
    addLayer(layer) {
      customLayers.push(layer);
      return builder;
    },
    addLine(prim) {
      defaultPrimitives.push({ kind: 'line', ...prim });
      return builder;
    },
    addPolyline(prim) {
      defaultPrimitives.push({ kind: 'polyline', ...prim });
      return builder;
    },
    addCircle(prim) {
      defaultPrimitives.push({ kind: 'circle', ...prim });
      return builder;
    },
    addRect(prim) {
      defaultPrimitives.push({ kind: 'rect', ...prim });
      return builder;
    },
    addArc(prim) {
      defaultPrimitives.push({ kind: 'arc', ...prim });
      return builder;
    },
    addText(prim) {
      defaultPrimitives.push({ kind: 'text', ...prim });
      return builder;
    },
    build() {
      const vp = fitViewport(bounds, { width, height, padding });
      const finalLayers: SceneLayer[] = [];
      if (options.showAxes) {
        finalLayers.push(axesLayer(vp, themeId, { grid: options.grid ?? true }));
      }
      for (const layer of customLayers) {
        finalLayers.push(layer);
      }
      if (defaultPrimitives.length > 0) {
        finalLayers.push({
          id: 'main',
          label: 'Đối tượng chính',
          visible: true,
          primitives: defaultPrimitives,
        });
      }

      const latexLabels: LatexLabel[] = [];
      for (const layer of finalLayers) {
        for (const p of layer.primitives) {
          if (p.kind === 'text' && p.latex) {
            latexLabels.push({
              id: p.id,
              at: p.at,
              text: p.text,
              latex: p.latex,
              anchor: p.anchor,
              fontSize: p.fontSize,
              color: p.color,
            });
          }
        }
      }

      return deepFreeze({
        kind: 'scene-ir',
        version: '2.0',
        width,
        height,
        theme: themeId,
        viewport: vp,
        layers: finalLayers,
        latexLabels,
        ...(options.meta !== undefined ? { meta: options.meta } : {}),
      });
    },
  };

  return builder;
}

export function buildScene(
  layers: readonly SceneLayer[],
  options: SceneBuilderOptions = {},
): SceneIR {
  const b = createSceneBuilder(options);
  for (const layer of layers) {
    b.addLayer(layer);
  }
  return b.build();
}

// ============================================================================
// Specialized General Chemistry SceneIR Builders (Multi-Layer)
// ============================================================================

/** 1. Bohr Electron Shell Model SceneIR */
export function buildBohrAtomScene(
  atomicNumberOrSymbol: number | string,
  options: { readonly charge?: number | undefined; readonly theme?: ThemeId | undefined; readonly width?: number | undefined; readonly height?: number | undefined } = {},
): SceneIR {
  const themeId = options.theme ?? 'sgk-vietnam';
  const theme = resolveTheme(themeId);
  const el = getElementData(atomicNumberOrSymbol);
  const cfg = computeElectronConfiguration(el.atomicNumber, options.charge ?? 0);

  const width = options.width ?? 560;
  const height = options.height ?? 360;
  const cx = 50;
  const cy = 50;
  const numShells = Math.max(1, cfg.shells.length);
  const maxR = 40;
  const minR = 13;
  const stepR = numShells > 1 ? (maxR - minR) / (numShells - 1) : 14;

  const nucleusLayer: SceneLayer = {
    id: 'nucleus',
    label: 'Hạt nhân nguyên tử',
    visible: true,
    primitives: [
      {
        kind: 'circle',
        id: 'nuc_circle',
        center: [cx, cy],
        radius: 7.5,
        fill: theme.slots.accent,
        stroke: theme.slots.ink,
        width: 1.5,
      },
      {
        kind: 'text',
        id: 'nuc_label',
        at: [cx, cy],
        text: `+${el.atomicNumber}`,
        latex: `+${el.atomicNumber}`,
        color: theme.slots.canvas,
        fontSize: 13,
        fontWeight: 'bold',
        anchor: 'middle',
        baseline: 'middle',
      },
    ],
  };

  const shellPrims: ScenePrimitive[] = [];
  const electronPrims: ScenePrimitive[] = [];

  cfg.shellLabels.forEach((sh, idx) => {
    const r = minR + idx * stepR;
    shellPrims.push(
      {
        kind: 'circle',
        id: `shell_${sh.shell}`,
        center: [cx, cy],
        radius: r,
        stroke: theme.slots.muted,
        width: 1.3,
        dash: idx === cfg.shellLabels.length - 1 ? undefined : [4, 3],
      },
      {
        kind: 'text',
        id: `shell_lbl_${sh.shell}`,
        at: [cx + r + 2.2, cy + 2.2],
        text: `${sh.shell}(${sh.electrons})`,
        color: theme.slots.muted,
        fontSize: 10,
        fontFamily: 'mono',
        anchor: 'start',
      },
    );

    const count = sh.electrons;
    for (let k = 0; k < count; k += 1) {
      const angle = (Math.PI / 2) - (2 * Math.PI * k) / count;
      const ex = cx + r * Math.cos(angle);
      const ey = cy + r * Math.sin(angle);
      const isOuter = idx === cfg.shellLabels.length - 1;
      electronPrims.push({
        kind: 'circle',
        id: `e_${sh.n}_${k}`,
        center: [ex, ey],
        radius: isOuter ? 2.1 : 1.7,
        fill: isOuter ? theme.slots.primary : theme.slots.secondary,
        stroke: theme.slots.canvas,
        width: 0.8,
      });
    }
  });

  const infoLayer: SceneLayer = {
    id: 'annotations',
    label: 'Thông số cấu hình electron',
    visible: true,
    primitives: [
      {
        kind: 'text',
        id: 'atom_title',
        at: [108, 86],
        text: `${el.symbol} (Z = ${el.atomicNumber}) — ${el.nameVi}`,
        latex: `_{${el.atomicNumber}}\\mathrm{${el.symbol}}`,
        color: theme.slots.ink,
        fontSize: 15,
        fontWeight: 'bold',
        anchor: 'start',
      },
      {
        kind: 'text',
        id: 'atom_cfg',
        at: [108, 73],
        text: `Cấu hình: ${cfg.condensedNotation}`,
        latex: `\\text{Cấu hình: } ${cfg.condensedNotation}`,
        color: theme.slots.primary,
        fontSize: 12,
        fontFamily: 'mono',
        anchor: 'start',
      },
      {
        kind: 'text',
        id: 'atom_shells',
        at: [108, 60],
        text: `Phân bố lớp: ${cfg.shells.join(' / ')}`,
        color: theme.slots.ink,
        fontSize: 12,
        anchor: 'start',
      },
      {
        kind: 'text',
        id: 'atom_valence',
        at: [108, 48],
        text: `e lớp ngoài cùng: ${cfg.outermostElectrons} · e độc thân: ${cfg.unpairedElectrons}`,
        color: theme.slots.secondary,
        fontSize: 12,
        anchor: 'start',
      },
      {
        kind: 'text',
        id: 'atom_pos',
        at: [108, 36],
        text: `Chu kỳ ${el.period} · Nhóm ${el.groupLabel} · Họ ${el.block}`,
        color: theme.slots.muted,
        fontSize: 12,
        anchor: 'start',
      },
      {
        kind: 'text',
        id: 'atom_mag',
        at: [108, 24],
        text: cfg.magneticProperty === 'paramagnetic' ? 'Từ tính: Thuận từ (có e độc thân)' : 'Từ tính: Nghịch từ (đã ghép đôi)',
        color: theme.slots.muted,
        fontSize: 11,
        anchor: 'start',
      },
    ],
  };

  return createSceneBuilder({
    width,
    height,
    theme: themeId,
    bounds: { x: [0, 195], y: [0, 100] },
    padding: { top: 14, right: 14, bottom: 14, left: 14 },
    meta: { diagram: 'bohr-atom', symbol: el.symbol, atomicNumber: el.atomicNumber },
  })
    .addLayer({ id: 'shells', label: 'Các lớp vỏ electron', visible: true, primitives: shellPrims })
    .addLayer(nucleusLayer)
    .addLayer({ id: 'electrons', label: 'Electron trên các lớp', visible: true, primitives: electronPrims })
    .addLayer(infoLayer)
    .build();
}

/** 2. Orbital Box & Spin Arrow Diagram SceneIR */
export function buildOrbitalBoxScene(
  atomicNumberOrSymbol: number | string,
  options: { readonly charge?: number | undefined; readonly theme?: ThemeId | undefined; readonly width?: number | undefined; readonly height?: number | undefined } = {},
): SceneIR {
  const themeId = options.theme ?? 'sgk-vietnam';
  const theme = resolveTheme(themeId);
  const el = getElementData(atomicNumberOrSymbol);
  const cfg = computeElectronConfiguration(el.atomicNumber, options.charge ?? 0);

  // Show up to the last 6 subshells so boxes remain crisp & readable
  const displaySubs = cfg.subshells.slice(-6);
  const boxSize = 11;
  const groupGap = 8;

  const totalUnits = displaySubs.reduce((acc, s) => acc + s.orbitals.length * boxSize + groupGap, 0) + 12;
  const maxX = Math.max(130, totalUnits);

  const boxPrims: ScenePrimitive[] = [];
  const spinPrims: ScenePrimitive[] = [];
  const labelPrims: ScenePrimitive[] = [
    {
      kind: 'text',
      id: 'orb_title',
      at: [8, 86],
      text: `Sơ đồ ô lượng tử: ${el.symbol}${options.charge ? ` (${options.charge > 0 ? `+${options.charge}` : options.charge})` : ''} — ${cfg.condensedNotation}`,
      latex: `\\mathrm{${el.symbol}}: ${cfg.condensedNotation}`,
      color: theme.slots.ink,
      fontSize: 14,
      fontWeight: 'bold',
      anchor: 'start',
    },
    {
      kind: 'text',
      id: 'orb_summary',
      at: [8, 14],
      text: `Số electron độc thân: ${cfg.unpairedElectrons} · Nguyên lý Pauli & Quy tắc Hund${cfg.isException ? ' (Ngoại lệ bền bán bão hòa/bão hòa d)' : ''}`,
      color: theme.slots.muted,
      fontSize: 11,
      anchor: 'start',
    },
  ];

  let cursorX = 8;
  const baseY = 42;

  displaySubs.forEach((sub, sIdx) => {
    const startX = cursorX;
    sub.orbitals.forEach((spins, oIdx) => {
      const bx = cursorX;
      boxPrims.push({
        kind: 'rect',
        id: `box_${sub.subshell}_${oIdx}`,
        x: bx,
        y: baseY,
        width: boxSize,
        height: boxSize,
        rx: 1,
        stroke: theme.slots.axis,
        fill: theme.slots.canvas,
        strokeWidth: 1.4,
      });

      if (spins.includes('up')) {
        spinPrims.push({
          kind: 'line',
          id: `spin_up_${sub.subshell}_${oIdx}`,
          from: [bx + boxSize * 0.34, baseY + 2],
          to: [bx + boxSize * 0.34, baseY + boxSize - 2],
          stroke: theme.slots.primary,
          width: 1.8,
          arrowEnd: true,
        });
      }
      if (spins.includes('down')) {
        spinPrims.push({
          kind: 'line',
          id: `spin_dn_${sub.subshell}_${oIdx}`,
          from: [bx + boxSize * 0.68, baseY + boxSize - 2],
          to: [bx + boxSize * 0.68, baseY + 2],
          stroke: theme.slots.accent,
          width: 1.8,
          arrowEnd: true,
        });
      }
      cursorX += boxSize;
    });

    const midX = 0.5 * (startX + cursorX);
    labelPrims.push({
      kind: 'text',
      id: `sub_lbl_${sIdx}`,
      at: [midX, baseY - 7],
      text: `${sub.subshell} (${sub.electrons}e)`,
      latex: `${sub.subshell}^{${sub.electrons}}`,
      color: theme.slots.ink,
      fontSize: 11,
      fontWeight: 'semibold',
      fontFamily: 'mono',
      anchor: 'middle',
    });

    cursorX += groupGap;
  });

  return createSceneBuilder({
    width: options.width ?? 600,
    height: options.height ?? 260,
    theme: themeId,
    bounds: { x: [0, maxX], y: [0, 100] },
    padding: { top: 12, right: 12, bottom: 12, left: 12 },
    meta: { diagram: 'orbital-box', symbol: el.symbol },
  })
    .addLayer({ id: 'orbital-boxes', label: 'Các ô lượng tử (AO)', visible: true, primitives: boxPrims })
    .addLayer({ id: 'electron-spins', label: 'Mũi tên spin (Pauli & Hund)', visible: true, primitives: spinPrims })
    .addLayer({ id: 'annotations', label: 'Nhãn phân lớp & nhận xét', visible: true, primitives: labelPrims })
    .build();
}

/** 3. 2D Molecular Geometry, Dipole & Hydrogen Bond SceneIR */
export function buildMoleculeGeometryScene(
  formula: string,
  options: { readonly showHydrogenBond?: boolean | undefined; readonly theme?: ThemeId | undefined; readonly width?: number | undefined; readonly height?: number | undefined } = {},
): SceneIR {
  const themeId = options.theme ?? 'sgk-vietnam';
  const theme = resolveTheme(themeId);
  const vsepr = analyzeLewisAndVsepr(formula);

  const cx = options.showHydrogenBond ? 44 : 68;
  const cy = 50;
  const bondLen = 23;

  // Compute ligand positions based on VSEPR geometry
  const n = vsepr.surroundingAtoms.length;
  const anglesDeg: number[] = [];
  if (vsepr.molecularGeometry === 'linear') {
    anglesDeg.push(...(n === 1 ? [0] : [180, 0]));
  } else if (vsepr.molecularGeometry === 'bent') {
    const half = vsepr.idealBondAngleDeg / 2;
    anglesDeg.push(-90 - half, -90 + half);
  } else if (vsepr.molecularGeometry === 'trigonal-planar') {
    anglesDeg.push(90, 210, 330);
  } else if (vsepr.molecularGeometry === 'trigonal-pyramidal') {
    anglesDeg.push(210, 270, 330);
  } else if (vsepr.molecularGeometry === 'tetrahedral') {
    anglesDeg.push(90, 210, 330, 30);
  } else {
    for (let i = 0; i < n; i += 1) {
      anglesDeg.push(90 + (360 * i) / n);
    }
  }

  const bondPrims: ScenePrimitive[] = [];
  const atomPrims: ScenePrimitive[] = [];
  const interactionPrims: ScenePrimitive[] = [];

  const ligandCoords: Point2D[] = [];

  vsepr.surroundingAtoms.forEach((lig, idx) => {
    const rad = ((anglesDeg[idx] ?? 0) * Math.PI) / 180;
    const lx = cx + bondLen * Math.cos(rad);
    const ly = cy + bondLen * Math.sin(rad);
    ligandCoords.push([lx, ly]);

    const order = vsepr.bondOrders[idx] ?? 1;
    const nx = -Math.sin(rad);
    const ny = Math.cos(rad);

    if (order === 1) {
      bondPrims.push({
        kind: 'line',
        id: `bond_${idx}`,
        from: [cx, cy],
        to: [lx, ly],
        stroke: theme.slots.ink,
        width: 2.2,
      });
    } else if (order === 2) {
      for (const s of [-1.4, 1.4]) {
        bondPrims.push({
          kind: 'line',
          id: `bond_${idx}_${s > 0 ? 'a' : 'b'}`,
          from: [cx + nx * s, cy + ny * s],
          to: [lx + nx * s, ly + ny * s],
          stroke: theme.slots.ink,
          width: 1.8,
        });
      }
    } else {
      for (const s of [-2.2, 0, 2.2]) {
        bondPrims.push({
          kind: 'line',
          id: `bond_${idx}_${s}`,
          from: [cx + nx * s, cy + ny * s],
          to: [lx + nx * s, ly + ny * s],
          stroke: theme.slots.ink,
          width: 1.6,
        });
      }
    }

    atomPrims.push(
      {
        kind: 'circle',
        id: `lig_circle_${idx}`,
        center: [lx, ly],
        radius: 6.2,
        fill: theme.slots.secondary,
        stroke: theme.slots.ink,
        width: 1.4,
      },
      {
        kind: 'text',
        id: `lig_lbl_${idx}`,
        at: [lx, ly],
        text: lig,
        color: theme.slots.canvas,
        fontSize: 12,
        fontWeight: 'bold',
        anchor: 'middle',
        baseline: 'middle',
      },
    );
  });

  // Central atom
  atomPrims.push(
    {
      kind: 'circle',
      id: 'central_circle',
      center: [cx, cy],
      radius: 8,
      fill: theme.slots.primary,
      stroke: theme.slots.ink,
      width: 1.6,
    },
    {
      kind: 'text',
      id: 'central_lbl',
      at: [cx, cy],
      text: vsepr.centralAtom,
      color: theme.slots.canvas,
      fontSize: 14,
      fontWeight: 'bold',
      anchor: 'middle',
      baseline: 'middle',
    },
  );

  // Lone pairs on central atom
  for (let lp = 0; lp < vsepr.lonePairsOnCentral; lp += 1) {
    const lpAngle = ((65 + lp * 50) * Math.PI) / 180;
    const px = cx + 11.5 * Math.cos(lpAngle);
    const py = cy + 11.5 * Math.sin(lpAngle);
    interactionPrims.push(
      {
        kind: 'circle',
        id: `lp_${lp}_a`,
        center: [px - 1.3, py],
        radius: 1.1,
        fill: theme.slots.accent,
      },
      {
        kind: 'circle',
        id: `lp_${lp}_b`,
        center: [px + 1.3, py],
        radius: 1.1,
        fill: theme.slots.accent,
      },
    );
  }

  // Optional intermolecular Hydrogen Bond visualization
  if (options.showHydrogenBond && ligandCoords.length > 0) {
    const anchorLig = ligandCoords[ligandCoords.length - 1]!;
    const cx2 = cx + 64;
    const cy2 = cy;
    interactionPrims.push(
      {
        kind: 'line',
        id: 'h_bond_dash',
        from: [anchorLig[0] + 6, anchorLig[1]],
        to: [cx2 - 8, cy2],
        stroke: theme.slots.accent,
        width: 2.2,
        dash: [4, 4],
      },
      {
        kind: 'text',
        id: 'h_bond_lbl',
        at: [0.5 * (anchorLig[0] + cx2), 0.5 * (anchorLig[1] + cy2) + 8],
        text: 'Liên kết hydrogen (···)',
        latex: '\\text{H}\\cdots\\text{' + vsepr.centralAtom + '}',
        color: theme.slots.accent,
        fontSize: 11,
        fontWeight: 'semibold',
        anchor: 'middle',
      },
      {
        kind: 'circle',
        id: 'mol2_center',
        center: [cx2, cy2],
        radius: 7.5,
        fill: theme.slots.primary,
        stroke: theme.slots.ink,
        width: 1.4,
      },
      {
        kind: 'text',
        id: 'mol2_lbl',
        at: [cx2, cy2],
        text: vsepr.centralAtom,
        color: theme.slots.canvas,
        fontSize: 13,
        fontWeight: 'bold',
        anchor: 'middle',
        baseline: 'middle',
      },
      {
        kind: 'text',
        id: 'dipole_neg',
        at: [cx, cy + 16],
        text: 'δ⁻',
        color: theme.slots.accent,
        fontSize: 11,
        fontWeight: 'bold',
        anchor: 'middle',
      },
      {
        kind: 'text',
        id: 'dipole_pos',
        at: [anchorLig[0], anchorLig[1] - 11],
        text: 'δ⁺',
        color: theme.slots.primary,
        fontSize: 11,
        fontWeight: 'bold',
        anchor: 'middle',
      },
    );
  } else if (vsepr.isPolar) {
    interactionPrims.push(
      {
        kind: 'line',
        id: 'net_dipole',
        from: [cx, cy - 28],
        to: [cx, cy + 28],
        stroke: theme.slots.accent,
        width: 1.6,
        dash: [3, 3],
        arrowEnd: true,
      },
      {
        kind: 'text',
        id: 'net_dipole_lbl',
        at: [cx + 4, cy + 28],
        text: 'μ ≠ 0 (Phân cực)',
        latex: '\\vec{\\mu} \\neq \\vec{0}',
        color: theme.slots.accent,
        fontSize: 11,
        anchor: 'start',
      },
    );
  }

  const infoX = options.showHydrogenBond ? 124 : 112;
  const infoLayer: SceneLayer = {
    id: 'annotations',
    label: 'Thông số VSEPR & lai hóa',
    visible: true,
    primitives: [
      {
        kind: 'text',
        id: 'mol_title',
        at: [infoX, 84],
        text: `${vsepr.formula} (${vsepr.axNotation})`,
        latex: `\\mathrm{${vsepr.formula}}\\;(${vsepr.axNotation})`,
        color: theme.slots.ink,
        fontSize: 15,
        fontWeight: 'bold',
        anchor: 'start',
      },
      {
        kind: 'text',
        id: 'mol_geom',
        at: [infoX, 70],
        text: `Hình học: ${vsepr.molecularGeometry}`,
        color: theme.slots.primary,
        fontSize: 12,
        anchor: 'start',
      },
      {
        kind: 'text',
        id: 'mol_hyb',
        at: [infoX, 57],
        text: `Lai hóa: ${vsepr.hybridization} · Góc ≈ ${vsepr.idealBondAngleDeg}°`,
        latex: `\\text{Lai hóa } ${vsepr.hybridization},\\; \\angle \\approx ${vsepr.idealBondAngleDeg}^\\circ`,
        color: theme.slots.ink,
        fontSize: 12,
        anchor: 'start',
      },
      {
        kind: 'text',
        id: 'mol_pol',
        at: [infoX, 44],
        text: `Phân cực: ${vsepr.isPolar ? 'Phân tử phân cực' : 'Không phân cực'}`,
        color: theme.slots.secondary,
        fontSize: 12,
        anchor: 'start',
      },
      {
        kind: 'text',
        id: 'mol_lewis',
        at: [infoX, 31],
        text: `Lewis: ${vsepr.lewisAscii}`,
        color: theme.slots.muted,
        fontSize: 11,
        fontFamily: 'mono',
        anchor: 'start',
      },
    ],
  };

  return createSceneBuilder({
    width: options.width ?? 600,
    height: options.height ?? 320,
    theme: themeId,
    bounds: { x: [0, 195], y: [0, 100] },
    padding: { top: 12, right: 12, bottom: 12, left: 12 },
    meta: { diagram: 'molecule-geometry', formula: vsepr.formula },
  })
    .addLayer({ id: 'bonds', label: 'Liên kết cộng hóa trị', visible: true, primitives: bondPrims })
    .addLayer({ id: 'atoms', label: 'Nguyên tử', visible: true, primitives: atomPrims })
    .addLayer({ id: 'interactions', label: 'Cặp e tự do / Lưỡng cực / H-bond', visible: true, primitives: interactionPrims })
    .addLayer(infoLayer)
    .build();
}

/** 4. Reaction Energy Profile (Exothermic / Endothermic + Catalyst Ea) */
export function buildEnergyProfileScene(
  spec: {
    readonly title?: string | undefined;
    readonly reactantsLabel?: string | undefined;
    readonly productsLabel?: string | undefined;
    readonly deltaHKj: number;
    readonly eaUncatalyzedKj: number;
    readonly eaCatalyzedKj?: number | undefined;
  },
  options: { readonly theme?: ThemeId | undefined; readonly width?: number | undefined; readonly height?: number | undefined } = {},
): SceneIR {
  const themeId = options.theme ?? 'sgk-vietnam';
  const theme = resolveTheme(themeId);
  const width = options.width ?? 600;
  const height = options.height ?? 340;

  const rLevel = spec.deltaHKj < 0 ? 55 : 25;
  const pLevel = Math.max(12, Math.min(82, rLevel + (spec.deltaHKj / Math.max(Math.abs(spec.deltaHKj), 100)) * 32));
  const peakUncat = Math.min(92, Math.max(rLevel, pLevel) + 28);
  const peakCat =
    spec.eaCatalyzedKj !== undefined
      ? Math.max(rLevel, pLevel) + 28 * Math.min(0.85, Math.max(0.35, spec.eaCatalyzedKj / spec.eaUncatalyzedKj))
      : null;

  const sampleCurve = (peakY: number): Point2D[] => {
    const pts: Point2D[] = [];
    for (let i = 0; i <= 60; i += 1) {
      const t = i / 60; // 0..1
      const x = 6 + t * 88;
      let y: number;
      if (t < 0.2) {
        y = rLevel;
      } else if (t > 0.8) {
        y = pLevel;
      } else {
        const u = (t - 0.2) / 0.6; // 0..1
        const bell = Math.sin(Math.PI * u);
        const baseline = rLevel + (pLevel - rLevel) * (0.5 - 0.5 * Math.cos(Math.PI * u));
        const extra = (peakY - 0.5 * (rLevel + pLevel)) * Math.pow(bell, 1.8);
        y = baseline + extra;
      }
      pts.push([Number(x.toFixed(2)), Number(y.toFixed(2))]);
    }
    return pts;
  };

  const vp = fitViewport({ x: [0, 100], y: [0, 105] }, { width, height });

  const uncatLayer: SceneLayer = {
    id: 'uncatalyzed',
    label: 'Đường cong không xúc tác',
    visible: true,
    primitives: [
      {
        kind: 'polyline',
        id: 'curve_uncat',
        points: sampleCurve(peakUncat),
        stroke: theme.slots.primary,
        width: 2.6,
      },
      {
        kind: 'line',
        id: 'ea_uncat_arrow',
        from: [48, rLevel],
        to: [48, peakUncat],
        stroke: theme.slots.primary,
        width: 1.5,
        arrowEnd: true,
      },
      {
        kind: 'text',
        id: 'ea_uncat_lbl',
        at: [46, 0.5 * (rLevel + peakUncat) + 3],
        text: `Ea = ${spec.eaUncatalyzedKj} kJ`,
        latex: `E_a = ${spec.eaUncatalyzedKj}\\,\\text{kJ/mol}`,
        color: theme.slots.primary,
        fontSize: 11,
        fontWeight: 'semibold',
        anchor: 'end',
      },
    ],
  };

  const layers: SceneLayer[] = [
    axesLayer(vp, themeId, {
      grid: true,
      xLabel: 'Tiến trình phản ứng',
      yLabel: 'Năng lượng (H)',
      xTicks: [20, 50, 80],
      yTicks: [20, 40, 60, 80, 100],
    }),
    uncatLayer,
  ];

  if (peakCat !== null && spec.eaCatalyzedKj !== undefined) {
    layers.push({
      id: 'catalyzed',
      label: 'Đường cong có chất xúc tác',
      visible: true,
      primitives: [
        {
          kind: 'polyline',
          id: 'curve_cat',
          points: sampleCurve(peakCat),
          stroke: theme.slots.secondary,
          width: 2.2,
          dash: [6, 4],
        },
        {
          kind: 'line',
          id: 'ea_cat_arrow',
          from: [55, rLevel],
          to: [55, peakCat],
          stroke: theme.slots.secondary,
          width: 1.4,
          arrowEnd: true,
        },
        {
          kind: 'text',
          id: 'ea_cat_lbl',
          at: [57, 0.5 * (rLevel + peakCat)],
          text: `Ea(xt) = ${spec.eaCatalyzedKj} kJ`,
          latex: `E_a' = ${spec.eaCatalyzedKj}\\,\\text{kJ/mol}`,
          color: theme.slots.secondary,
          fontSize: 11,
          anchor: 'start',
        },
      ],
    });
  }

  const sign = spec.deltaHKj < 0 ? 'Tỏa nhiệt' : spec.deltaHKj > 0 ? 'Thu nhiệt' : 'Đẳng nhiệt';
  layers.push({
    id: 'enthalpy-annotations',
    label: 'Biến thiên enthalpy ΔrH°₂₉₈',
    visible: true,
    primitives: [
      {
        kind: 'line',
        id: 'ref_reactants',
        from: [22, rLevel],
        to: [82, rLevel],
        stroke: theme.slots.muted,
        width: 1,
        dash: [3, 3],
      },
      {
        kind: 'line',
        id: 'delta_h_arrow',
        from: [76, rLevel],
        to: [76, pLevel],
        stroke: theme.slots.accent,
        width: 2,
        arrowEnd: true,
      },
      {
        kind: 'text',
        id: 'delta_h_lbl',
        at: [78, 0.5 * (rLevel + pLevel)],
        text: `ΔrH° = ${spec.deltaHKj > 0 ? '+' : ''}${spec.deltaHKj} kJ`,
        latex: `\\Delta_r H^\\circ_{298} = ${spec.deltaHKj > 0 ? '+' : ''}${spec.deltaHKj}\\,\\text{kJ}`,
        color: theme.slots.accent,
        fontSize: 12,
        fontWeight: 'bold',
        anchor: 'start',
        baseline: 'middle',
      },
      {
        kind: 'text',
        id: 'reactants_lbl',
        at: [14, rLevel + 5],
        text: spec.reactantsLabel ?? 'Chất đầu',
        color: theme.slots.ink,
        fontSize: 11,
        fontWeight: 'semibold',
        anchor: 'middle',
      },
      {
        kind: 'text',
        id: 'products_lbl',
        at: [86, pLevel + 5],
        text: spec.productsLabel ?? 'Sản phẩm',
        color: theme.slots.ink,
        fontSize: 11,
        fontWeight: 'semibold',
        anchor: 'middle',
      },
      {
        kind: 'text',
        id: 'profile_title',
        at: [50, 99],
        text: spec.title ?? `Giản đồ năng lượng phản ứng (${sign})`,
        color: theme.slots.ink,
        fontSize: 13,
        fontWeight: 'bold',
        anchor: 'middle',
      },
    ],
  });

  return buildScene(layers, {
    width,
    height,
    theme: themeId,
    bounds: vp.bounds,
    meta: { diagram: 'energy-profile', deltaHKj: spec.deltaHKj },
  });
}

/** 5. Kinetics Concentration-Time Curves Reaching Equilibrium */
export function buildKineticsEquilibriumScene(
  spec: {
    readonly reactantLabel: string;
    readonly productLabel: string;
    readonly initialReactantM: number;
    readonly equilibriumReactantM: number;
    readonly equilibriumProductM: number;
    readonly rateConstant?: number | undefined;
    readonly maxTime?: number | undefined;
  },
  options: { readonly theme?: ThemeId | undefined; readonly width?: number | undefined; readonly height?: number | undefined } = {},
): SceneIR {
  const themeId = options.theme ?? 'sgk-vietnam';
  const theme = resolveTheme(themeId);
  const width = options.width ?? 600;
  const height = options.height ?? 340;

  const k = spec.rateConstant ?? 0.35;
  const maxT = spec.maxTime ?? 20;
  const maxC = Math.max(spec.initialReactantM, spec.equilibriumProductM) * 1.18;

  const rPts: Point2D[] = [];
  const pPts: Point2D[] = [];
  for (let i = 0; i <= 60; i += 1) {
    const t = (i / 60) * maxT;
    const decay = Math.exp(-k * t);
    const cR = spec.equilibriumReactantM + (spec.initialReactantM - spec.equilibriumReactantM) * decay;
    const cP = spec.equilibriumProductM * (1 - decay);
    rPts.push([Number(t.toFixed(2)), Number(cR.toFixed(4))]);
    pPts.push([Number(t.toFixed(2)), Number(cP.toFixed(4))]);
  }

  const tEq = Math.min(maxT * 0.72, 3.8 / k);
  const vp = fitViewport({ x: [0, maxT], y: [0, Number(maxC.toFixed(2))] }, { width, height });

  const curvesLayer: SceneLayer = {
    id: 'concentration-curves',
    label: 'Đường cong nồng độ theo thời gian',
    visible: true,
    primitives: [
      { kind: 'polyline', id: 'reactant_curve', points: rPts, stroke: theme.slots.primary, width: 2.5 },
      { kind: 'polyline', id: 'product_curve', points: pPts, stroke: theme.slots.accent, width: 2.5 },
    ],
  };

  const eqMarkerLayer: SceneLayer = {
    id: 'equilibrium-marker',
    label: 'Thời điểm đạt cân bằng hóa học',
    visible: true,
    primitives: [
      {
        kind: 'line',
        id: 't_eq_line',
        from: [tEq, 0],
        to: [tEq, maxC * 0.94],
        stroke: theme.slots.secondary,
        width: 1.5,
        dash: [5, 4],
      },
      {
        kind: 'text',
        id: 't_eq_lbl',
        at: [tEq + maxT * 0.02, maxC * 0.88],
        text: 'Trạng thái cân bằng (v_t = v_n)',
        latex: 't_{\\text{cb}}: v_t = v_n',
        color: theme.slots.secondary,
        fontSize: 11,
        fontWeight: 'semibold',
        anchor: 'start',
      },
    ],
  };

  return buildScene(
    [
      axesLayer(vp, themeId, { grid: true, xLabel: 'Thời gian t (s)', yLabel: 'Nồng độ [C] (M)' }),
      curvesLayer,
      eqMarkerLayer,
      legendLayer(
        [
          { label: `[${spec.reactantLabel}] (chất đầu)`, color: theme.slots.primary },
          { label: `[${spec.productLabel}] (sản phẩm)`, color: theme.slots.accent },
        ],
        vp,
        themeId,
        { xFraction: 0.56, yFraction: 0.92 },
      ),
    ],
    { width, height, theme: themeId, bounds: vp.bounds, meta: { diagram: 'kinetics-equilibrium' } },
  );
}

/** 6. Acid-Base Titration Curve SceneIR */
export function buildTitrationCurveScene(
  spec: {
    readonly analyteFormula: string;
    readonly analyteKind: 'strong-acid' | 'weak-acid';
    readonly analyteMolarity: number;
    readonly analyteVolumeMl: number;
    readonly ka?: number | undefined;
    readonly titrantFormula?: string | undefined;
    readonly titrantMolarity: number;
  },
  options: { readonly theme?: ThemeId | undefined; readonly width?: number | undefined; readonly height?: number | undefined } = {},
): SceneIR {
  const themeId = options.theme ?? 'sgk-vietnam';
  const theme = resolveTheme(themeId);
  const width = options.width ?? 600;
  const height = options.height ?? 350;

  const curve = computeTitrationCurve(spec);
  const maxV = curve.points[curve.points.length - 1]?.volumeAddedMl ?? 50;
  const vp = fitViewport({ x: [0, maxV], y: [0, 14] }, { width, height });

  const pts: Point2D[] = curve.points.map((p) => [p.volumeAddedMl, p.pH]);

  const indicatorBand: SceneLayer = {
    id: 'indicator-zone',
    label: 'Vùng đổi màu chỉ thị (Phenolphthalein)',
    visible: true,
    primitives: [
      {
        kind: 'rect',
        id: 'phen_band',
        x: 0,
        y: 8.2,
        width: maxV,
        height: 1.8,
        fill: theme.slots.highlight,
        opacity: 0.14,
      },
      {
        kind: 'text',
        id: 'phen_lbl',
        at: [maxV * 0.03, 9.45],
        text: 'Vùng đổi màu Phenolphthalein (8.2–10.0)',
        color: theme.slots.highlight,
        fontSize: 10,
        anchor: 'start',
        baseline: 'middle',
      },
    ],
  };

  const curveLayer: SceneLayer = {
    id: 'titration-curve',
    label: 'Đường cong chuẩn độ pH',
    visible: true,
    primitives: [
      {
        kind: 'polyline',
        id: 'ph_polyline',
        points: pts,
        stroke: theme.slots.primary,
        width: 2.6,
      },
    ],
  };

  const eqPrimitives: ScenePrimitive[] = [
    {
      kind: 'line',
      id: 'eq_v_line',
      from: [curve.equivalenceVolumeMl, 0],
      to: [curve.equivalenceVolumeMl, curve.equivalencePh],
      stroke: theme.slots.accent,
      width: 1.4,
      dash: [4, 3],
    },
    {
      kind: 'line',
      id: 'eq_ph_line',
      from: [0, curve.equivalencePh],
      to: [curve.equivalenceVolumeMl, curve.equivalencePh],
      stroke: theme.slots.accent,
      width: 1.4,
      dash: [4, 3],
    },
    {
      kind: 'circle',
      id: 'eq_dot',
      center: [curve.equivalenceVolumeMl, curve.equivalencePh],
      radius: 0.45,
      fill: theme.slots.accent,
      stroke: theme.slots.canvas,
      width: 1.5,
    },
    {
      kind: 'text',
      id: 'eq_lbl',
      at: [curve.equivalenceVolumeMl + maxV * 0.03, curve.equivalencePh - 0.6],
      text: `Điểm tương đương (${curve.equivalenceVolumeMl} mL, pH = ${curve.equivalencePh})`,
      latex: `V_{\\text{td}} = ${curve.equivalenceVolumeMl}\\,\\text{mL},\\; \\mathrm{pH} = ${curve.equivalencePh}`,
      color: theme.slots.accent,
      fontSize: 11,
      fontWeight: 'bold',
      anchor: 'start',
    },
  ];

  if (curve.halfEquivalencePh !== null) {
    eqPrimitives.push(
      {
        kind: 'circle',
        id: 'half_eq_dot',
        center: [curve.halfEquivalenceVolumeMl, curve.halfEquivalencePh],
        radius: 0.4,
        fill: theme.slots.secondary,
      },
      {
        kind: 'text',
        id: 'half_eq_lbl',
        at: [curve.halfEquivalenceVolumeMl, curve.halfEquivalencePh + 1.1],
        text: `V/2: pH = pKa = ${curve.halfEquivalencePh}`,
        latex: `\\mathrm{pH} = \\mathrm{p}K_a = ${curve.halfEquivalencePh}`,
        color: theme.slots.secondary,
        fontSize: 10,
        anchor: 'middle',
      },
    );
  }

  return buildScene(
    [
      axesLayer(vp, themeId, {
        grid: true,
        xLabel: `Thể tích ${curve.titrant} thêm vào (mL)`,
        yLabel: 'pH',
        yTicks: [0, 2, 4, 6, 7, 8, 10, 12, 14],
      }),
      indicatorBand,
      curveLayer,
      { id: 'equivalence', label: 'Điểm tương đương & vùng đệm', visible: true, primitives: eqPrimitives },
    ],
    { width, height, theme: themeId, bounds: vp.bounds, meta: { diagram: 'titration-curve', analyte: curve.analyte } },
  );
}

/** 7. Galvani Electrochemical Cell Diagram SceneIR */
export function buildGalvaniCellScene(
  spec: {
    readonly anodeCouple?: string | undefined;
    readonly cathodeCouple?: string | undefined;
    readonly anodeConcentrationM?: number | undefined;
    readonly cathodeConcentrationM?: number | undefined;
  } = {},
  options: { readonly theme?: ThemeId | undefined; readonly width?: number | undefined; readonly height?: number | undefined } = {},
): SceneIR {
  const themeId = options.theme ?? 'sgk-vietnam';
  const theme = resolveTheme(themeId);
  const cell = computeGalvaniCell({
    anodeCouple: spec.anodeCouple ?? 'Zn2+/Zn',
    cathodeCouple: spec.cathodeCouple ?? 'Cu2+/Cu',
    anodeConcentrationM: spec.anodeConcentrationM ?? 1.0,
    cathodeConcentrationM: spec.cathodeConcentrationM ?? 1.0,
  });

  const anodeMetal = cell.anodeCouple.split('/')[1] ?? 'Anode';
  const anodeIon = cell.anodeCouple.split('/')[0] ?? 'M+';
  const cathodeMetal = cell.cathodeCouple.split('/')[1] ?? 'Cathode';
  const cathodeIon = cell.cathodeCouple.split('/')[0] ?? 'N+';

  const vesselsLayer: SceneLayer = {
    id: 'beakers',
    label: 'Hai cốc bán pin & dung dịch điện li',
    visible: true,
    primitives: [
      // Left beaker solution
      { kind: 'rect', id: 'sol_left', x: 16, y: 18, width: 52, height: 34, fill: theme.slots.primary, opacity: 0.16 },
      // Left beaker walls
      { kind: 'polyline', id: 'beaker_left', points: [[16, 62], [16, 18], [68, 18], [68, 62]], stroke: theme.slots.ink, width: 2 },
      // Right beaker solution
      { kind: 'rect', id: 'sol_right', x: 122, y: 18, width: 52, height: 34, fill: theme.slots.secondary, opacity: 0.18 },
      // Right beaker walls
      { kind: 'polyline', id: 'beaker_right', points: [[122, 62], [122, 18], [174, 18], [174, 62]], stroke: theme.slots.ink, width: 2 },
      { kind: 'text', id: 'sol_l_lbl', at: [42, 24], text: `dd ${anodeIon}`, color: theme.slots.primary, fontSize: 11, fontWeight: 'semibold', anchor: 'middle' },
      { kind: 'text', id: 'sol_r_lbl', at: [148, 24], text: `dd ${cathodeIon}`, color: theme.slots.secondary, fontSize: 11, fontWeight: 'semibold', anchor: 'middle' },
    ],
  };

  const electrodesLayer: SceneLayer = {
    id: 'electrodes-bridge',
    label: 'Điện cực & cầu muối',
    visible: true,
    primitives: [
      // Anode bar (-)
      { kind: 'rect', id: 'anode_bar', x: 28, y: 30, width: 9, height: 42, rx: 1, fill: theme.slots.muted, stroke: theme.slots.ink, strokeWidth: 1.4 },
      // Cathode bar (+)
      { kind: 'rect', id: 'cathode_bar', x: 153, y: 30, width: 9, height: 42, rx: 1, fill: theme.slots.accent, stroke: theme.slots.ink, strokeWidth: 1.4 },
      // Salt bridge inverted U
      { kind: 'polyline', id: 'salt_bridge_outer', points: [[56, 36], [56, 68], [134, 68], [134, 36]], stroke: theme.slots.axis, width: 7, opacity: 0.35 },
      { kind: 'polyline', id: 'salt_bridge_inner', points: [[56, 36], [56, 68], [134, 68], [134, 36]], stroke: theme.slots.ink, width: 1.5, dash: [4, 3] },
      { kind: 'text', id: 'bridge_lbl', at: [95, 62], text: 'Cầu muối (KCl / KNO₃)', color: theme.slots.muted, fontSize: 10, anchor: 'middle' },
      { kind: 'text', id: 'anode_lbl', at: [32.5, 76], text: `(-) Anot ${anodeMetal}`, color: theme.slots.ink, fontSize: 11, fontWeight: 'bold', anchor: 'middle' },
      { kind: 'text', id: 'cathode_lbl', at: [157.5, 76], text: `(+) Catot ${cathodeMetal}`, color: theme.slots.ink, fontSize: 11, fontWeight: 'bold', anchor: 'middle' },
    ],
  };

  const circuitLayer: SceneLayer = {
    id: 'external-circuit',
    label: 'Mạch ngoài, vôn kế & chiều dòng electron',
    visible: true,
    primitives: [
      { kind: 'polyline', id: 'wire_left', points: [[32.5, 72], [32.5, 88], [84, 88]], stroke: theme.slots.ink, width: 1.8 },
      { kind: 'polyline', id: 'wire_right', points: [[106, 88], [157.5, 88], [157.5, 72]], stroke: theme.slots.ink, width: 1.8 },
      { kind: 'circle', id: 'voltmeter', center: [95, 88], radius: 10, fill: theme.slots.canvas, stroke: theme.slots.primary, width: 2 },
      {
        kind: 'text',
        id: 'volt_val',
        at: [95, 88],
        text: `${cell.eCellVolt.toFixed(2)}V`,
        latex: `E_{\\text{pin}} = ${cell.eCellVolt.toFixed(2)}\\,\\text{V}`,
        color: theme.slots.primary,
        fontSize: 11,
        fontWeight: 'bold',
        fontFamily: 'mono',
        anchor: 'middle',
        baseline: 'middle',
      },
      // Electron flow arrow
      { kind: 'line', id: 'e_flow_arrow', from: [46, 94], to: [78, 94], stroke: theme.slots.accent, width: 2, arrowEnd: true },
      { kind: 'text', id: 'e_flow_lbl', at: [62, 98], text: 'Dòng e⁻', latex: 'e^-', color: theme.slots.accent, fontSize: 11, fontWeight: 'bold', anchor: 'middle' },
    ],
  };

  const reactionLayer: SceneLayer = {
    id: 'reactions',
    label: 'Bán phản ứng & ký hiệu pin',
    visible: true,
    primitives: [
      { kind: 'text', id: 'rxn_anode', at: [42, 11], text: cell.anodeReaction, color: theme.slots.primary, fontSize: 10.5, fontFamily: 'mono', anchor: 'middle' },
      { kind: 'text', id: 'rxn_cathode', at: [148, 11], text: cell.cathodeReaction, color: theme.slots.secondary, fontSize: 10.5, fontFamily: 'mono', anchor: 'middle' },
      {
        kind: 'text',
        id: 'cell_overall',
        at: [95, 4],
        text: `Phản ứng: ${cell.overallReaction}  |  E°_pin = ${cell.e0CellVolt.toFixed(2)} V`,
        latex: `E^\\circ_{\\text{pin}} = ${cell.e0CellVolt.toFixed(2)}\\,\\text{V}`,
        color: theme.slots.ink,
        fontSize: 11,
        fontWeight: 'semibold',
        anchor: 'middle',
      },
    ],
  };

  return createSceneBuilder({
    width: options.width ?? 620,
    height: options.height ?? 350,
    theme: themeId,
    bounds: { x: [0, 190], y: [0, 106] },
    padding: { top: 10, right: 12, bottom: 10, left: 12 },
    meta: { diagram: 'galvani-cell', e0CellVolt: cell.e0CellVolt },
  })
    .addLayer(vesselsLayer)
    .addLayer(electrodesLayer)
    .addLayer(circuitLayer)
    .addLayer(reactionLayer)
    .build();
}

/** 8. Electrolytic Cell / Electroplating Diagram SceneIR */
export function buildElectrolyticCellScene(
  spec: {
    readonly mode: 'molten' | 'aqueous';
    readonly electrolyte: string;
    readonly currentA: number;
    readonly timeSeconds: number;
    readonly electrodeType?: 'inert' | 'active' | undefined;
  },
  options: { readonly theme?: ThemeId | undefined; readonly width?: number | undefined; readonly height?: number | undefined } = {},
): SceneIR {
  const themeId = options.theme ?? 'sgk-vietnam';
  const theme = resolveTheme(themeId);
  const res = computeElectrolysis(spec);

  const tankLayer: SceneLayer = {
    id: 'tank',
    label: 'Bình điện phân & nguồn điện một chiều (DC)',
    visible: true,
    primitives: [
      { kind: 'rect', id: 'electrolyte_fill', x: 30, y: 18, width: 130, height: 42, fill: theme.slots.primary, opacity: 0.14 },
      { kind: 'polyline', id: 'tank_walls', points: [[30, 68], [30, 18], [160, 18], [160, 68]], stroke: theme.slots.ink, width: 2.2 },
      // DC source at top
      { kind: 'rect', id: 'dc_box', x: 76, y: 84, width: 38, height: 14, rx: 3, fill: theme.slots.canvas, stroke: theme.slots.primary, strokeWidth: 1.8 },
      { kind: 'text', id: 'dc_lbl', at: [95, 91], text: `DC (${spec.currentA}A)`, color: theme.slots.primary, fontSize: 11, fontWeight: 'bold', fontFamily: 'mono', anchor: 'middle', baseline: 'middle' },
      { kind: 'polyline', id: 'wire_cat', points: [[76, 91], [56, 91], [56, 72]], stroke: theme.slots.ink, width: 1.8 },
      { kind: 'polyline', id: 'wire_ano', points: [[114, 91], [134, 91], [134, 72]], stroke: theme.slots.ink, width: 1.8 },
      { kind: 'text', id: 'sign_minus', at: [68, 95], text: '(-)', color: theme.slots.primary, fontSize: 11, fontWeight: 'bold', anchor: 'middle' },
      { kind: 'text', id: 'sign_plus', at: [122, 95], text: '(+)', color: theme.slots.accent, fontSize: 11, fontWeight: 'bold', anchor: 'middle' },
    ],
  };

  const electrodesPrims: ScenePrimitive[] = [
    // Cathode (-)
    { kind: 'rect', id: 'cathode_plate', x: 51, y: 28, width: 10, height: 44, rx: 1, fill: theme.slots.primary, stroke: theme.slots.ink, strokeWidth: 1.4 },
    // Anode (+)
    { kind: 'rect', id: 'anode_plate', x: 129, y: 28, width: 10, height: 44, rx: 1, fill: theme.slots.accent, stroke: theme.slots.ink, strokeWidth: 1.4 },
    { kind: 'text', id: 'cat_title', at: [56, 77], text: '(-) Catot (khử)', color: theme.slots.primary, fontSize: 11, fontWeight: 'bold', anchor: 'middle' },
    { kind: 'text', id: 'ano_title', at: [134, 77], text: '(+) Anot (oxi hóa)', color: theme.slots.accent, fontSize: 11, fontWeight: 'bold', anchor: 'middle' },
    // Ion migration arrows
    { kind: 'line', id: 'cation_mig', from: [88, 44], to: [65, 44], stroke: theme.slots.primary, width: 1.8, arrowEnd: true },
    { kind: 'text', id: 'cation_lbl', at: [77, 49], text: 'Cation (+)', color: theme.slots.primary, fontSize: 10, anchor: 'middle' },
    { kind: 'line', id: 'anion_mig', from: [102, 34], to: [125, 34], stroke: theme.slots.accent, width: 1.8, arrowEnd: true },
    { kind: 'text', id: 'anion_lbl', at: [113, 39], text: 'Anion (-)', color: theme.slots.accent, fontSize: 10, anchor: 'middle' },
  ];

  // Add gas bubbles at anode or cathode if gas evolves
  if (res.gasAtAnode) {
    electrodesPrims.push(
      { kind: 'circle', id: 'bub_a1', center: [143, 45], radius: 2, stroke: theme.slots.accent, width: 1.2 },
      { kind: 'circle', id: 'bub_a2', center: [146, 54], radius: 2.5, stroke: theme.slots.accent, width: 1.2 },
      { kind: 'text', id: 'bub_a_lbl', at: [152, 54], text: `${res.gasAtAnode.formula}↑`, color: theme.slots.accent, fontSize: 11, fontWeight: 'bold', anchor: 'start' },
    );
  }
  if (res.gasAtCathode) {
    electrodesPrims.push(
      { kind: 'circle', id: 'bub_c1', center: [46, 45], radius: 2, stroke: theme.slots.primary, width: 1.2 },
      { kind: 'circle', id: 'bub_c2', center: [43, 54], radius: 2.5, stroke: theme.slots.primary, width: 1.2 },
      { kind: 'text', id: 'bub_c_lbl', at: [38, 54], text: `${res.gasAtCathode.formula}↑`, color: theme.slots.primary, fontSize: 11, fontWeight: 'bold', anchor: 'end' },
    );
  }

  const summaryLayer: SceneLayer = {
    id: 'faraday-summary',
    label: 'Kết quả định luật Faraday',
    visible: true,
    primitives: [
      {
        kind: 'text',
        id: 'el_title',
        at: [95, 22],
        text: `${spec.mode === 'molten' ? 'Điện phân nóng chảy' : 'Điện phân dung dịch'} ${spec.electrolyte}`,
        color: theme.slots.ink,
        fontSize: 11,
        fontWeight: 'semibold',
        anchor: 'middle',
      },
      {
        kind: 'text',
        id: 'faraday_m',
        at: [95, 10],
        text: res.metalDepositedFormula
          ? `m(${res.metalDepositedFormula}) = ${res.metalMassGrams.toFixed(3)} g  ·  n(e) = ${res.faradayMolesElectrons.toFixed(4)} mol`
          : `n(e) = ${res.faradayMolesElectrons.toFixed(4)} mol  ·  Q = ${res.chargeCoulombs} C`,
        latex: res.metalDepositedFormula
          ? `m_{\\mathrm{${res.metalDepositedFormula}}} = \\frac{A\\cdot I\\cdot t}{n\\cdot F} = ${res.metalMassGrams.toFixed(3)}\\,\\text{g}`
          : `n_e = \\frac{I\\cdot t}{F} = ${res.faradayMolesElectrons.toFixed(4)}\\,\\text{mol}`,
        color: theme.slots.primary,
        fontSize: 11.5,
        fontWeight: 'bold',
        anchor: 'middle',
      },
      {
        kind: 'text',
        id: 'faraday_eq',
        at: [95, 3],
        text: res.overallEquation,
        color: theme.slots.muted,
        fontSize: 10.5,
        anchor: 'middle',
      },
    ],
  };

  return createSceneBuilder({
    width: options.width ?? 620,
    height: options.height ?? 350,
    theme: themeId,
    bounds: { x: [0, 190], y: [0, 104] },
    padding: { top: 8, right: 10, bottom: 8, left: 10 },
    meta: { diagram: 'electrolytic-cell', electrolyte: spec.electrolyte },
  })
    .addLayer(tankLayer)
    .addLayer({ id: 'electrodes-ions', label: 'Điện cực, di chuyển ion & bọt khí', visible: true, primitives: electrodesPrims })
    .addLayer(summaryLayer)
    .build();
}
