// ============================================================================
// fastgeneralchemistry — 12 Standard WCAG AA Themes (./themes)
// ============================================================================

import { FastGeneralChemistryError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import type { ThemeId, ThemeSpec } from '../types/index.js';

export const THEME_IDS: readonly ThemeId[] = deepFreeze([
  'sgk-vietnam',
  'nordic-textbook',
  'ams-classic',
  'swiss-editorial',
  'architect-sketch',
  'manuscript-parchment',
  'exam-universal',
  'blueprint-cad',
  'chalkboard-atelier',
  'cinema-dark',
  'obsidian-glass',
  'risograph-studio',
] as const);

const THEME_ID_SET = new Set<string>(THEME_IDS);

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && THEME_ID_SET.has(value);
}

function parseHexRgb(hex: string): readonly [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean) && !/^[0-9a-fA-F]{3}$/.test(clean)) {
    throw new FastGeneralChemistryError(
      'INVALID_INPUT',
      'contrastRatio',
      `Invalid hex color "${hex}". Expected #RGB or #RRGGBB.`,
      { field: 'hex', expected: '#RRGGBB', received: hex },
    );
  }
  const full =
    clean.length === 3
      ? `${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`
      : clean;
  const r = Number.parseInt(full.slice(0, 2), 16);
  const g = Number.parseInt(full.slice(2, 4), 16);
  const b = Number.parseInt(full.slice(4, 6), 16);
  return [r, g, b] as const;
}

function linearizeChannel(channel255: number): number {
  const s = channel255 / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex);
  return 0.2126 * linearizeChannel(r) + 0.7152 * linearizeChannel(g) + 0.0722 * linearizeChannel(b);
}

export function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = relativeLuminance(foregroundHex);
  const l2 = relativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(3));
}

export function isWcagAA(foregroundHex: string, backgroundHex: string, largeText = false): boolean {
  const ratio = contrastRatio(foregroundHex, backgroundHex);
  return ratio >= (largeText ? 3.0 : 4.5);
}

const RAW_THEMES: Record<ThemeId, ThemeSpec> = {
  'sgk-vietnam': {
    id: 'sgk-vietnam',
    meta: {
      name: 'SGK Việt Nam',
      mode: 'light',
      printSafe: true,
      colorblindSafe: true,
      category: 'textbook',
    },
    showBackground: true,
    slots: {
      canvas: '#FFFFFF',
      grid: '#E2E8F0',
      axis: '#334155',
      ink: '#0F172A',
      primary: '#0369A1',
      secondary: '#0F766E',
      accent: '#C2410C',
      highlight: '#B45309',
      muted: '#475569',
      series: ['#0369A1', '#C2410C', '#0F766E', '#6D28D9', '#B45309', '#BE123C'],
    },
  },
  'nordic-textbook': {
    id: 'nordic-textbook',
    meta: {
      name: 'Nordic Textbook',
      mode: 'light',
      printSafe: true,
      colorblindSafe: true,
      category: 'textbook',
    },
    showBackground: true,
    slots: {
      canvas: '#F8FAFC',
      grid: '#DCE4EE',
      axis: '#3B4D61',
      ink: '#1E293B',
      primary: '#1D4ED8',
      secondary: '#0D9488',
      accent: '#D97706',
      highlight: '#7C3AED',
      muted: '#475569',
      series: ['#1D4ED8', '#0D9488', '#D97706', '#7C3AED', '#DC2626', '#0284C7'],
    },
  },
  'ams-classic': {
    id: 'ams-classic',
    meta: {
      name: 'AMS Classic',
      mode: 'light',
      printSafe: true,
      colorblindSafe: true,
      category: 'editorial',
    },
    showBackground: true,
    slots: {
      canvas: '#FFFFFF',
      grid: '#E5E7EB',
      axis: '#1F2937',
      ink: '#111827',
      primary: '#1E3A8A',
      secondary: '#065F46',
      accent: '#991B1B',
      highlight: '#92400E',
      muted: '#4B5563',
      series: ['#1E3A8A', '#991B1B', '#065F46', '#5B21B6', '#92400E', '#155E75'],
    },
  },
  'swiss-editorial': {
    id: 'swiss-editorial',
    meta: {
      name: 'Swiss Editorial',
      mode: 'light',
      printSafe: true,
      colorblindSafe: true,
      category: 'editorial',
    },
    showBackground: true,
    slots: {
      canvas: '#FAFAFA',
      grid: '#E4E4E7',
      axis: '#27272A',
      ink: '#09090B',
      primary: '#DC2626',
      secondary: '#1D4ED8',
      accent: '#047857',
      highlight: '#CA8A04',
      muted: '#52525B',
      series: ['#DC2626', '#1D4ED8', '#047857', '#CA8A04', '#7E22CE', '#0E7490'],
    },
  },
  'architect-sketch': {
    id: 'architect-sketch',
    meta: {
      name: 'Architect Sketch',
      mode: 'light',
      printSafe: true,
      colorblindSafe: true,
      category: 'technical',
    },
    showBackground: true,
    slots: {
      canvas: '#F5F5F4',
      grid: '#D6D3D1',
      axis: '#44403C',
      ink: '#1C1917',
      primary: '#0F766E',
      secondary: '#1D4ED8',
      accent: '#B45309',
      highlight: '#BE123C',
      muted: '#57534E',
      series: ['#0F766E', '#B45309', '#1D4ED8', '#BE123C', '#4D7C0F', '#6D28D9'],
    },
  },
  'manuscript-parchment': {
    id: 'manuscript-parchment',
    meta: {
      name: 'Manuscript Parchment',
      mode: 'light',
      printSafe: true,
      colorblindSafe: true,
      category: 'editorial',
    },
    showBackground: true,
    slots: {
      canvas: '#FBF7EE',
      grid: '#E6DCC8',
      axis: '#4A3F35',
      ink: '#241C15',
      primary: '#8B2635',
      secondary: '#1E555C',
      accent: '#A16207',
      highlight: '#4C1D95',
      muted: '#5C4F43',
      series: ['#8B2635', '#1E555C', '#A16207', '#4C1D95', '#166534', '#9A3412'],
    },
  },
  'exam-universal': {
    id: 'exam-universal',
    meta: {
      name: 'Exam Universal (High-Contrast Print)',
      mode: 'light',
      printSafe: true,
      colorblindSafe: true,
      category: 'textbook',
    },
    showBackground: true,
    slots: {
      canvas: '#FFFFFF',
      grid: '#D4D4D8',
      axis: '#18181B',
      ink: '#000000',
      primary: '#18181B',
      secondary: '#3F3F46',
      accent: '#27272A',
      highlight: '#52525B',
      muted: '#52525B',
      series: ['#000000', '#3F3F46', '#1D4ED8', '#B91C1C', '#047857', '#71717A'],
    },
  },
  'blueprint-cad': {
    id: 'blueprint-cad',
    meta: {
      name: 'Blueprint CAD',
      mode: 'dark',
      printSafe: false,
      colorblindSafe: true,
      category: 'technical',
    },
    showBackground: true,
    slots: {
      canvas: '#0A1E3D',
      grid: '#1A3B6E',
      axis: '#93C5FD',
      ink: '#F0F9FF',
      primary: '#38BDF8',
      secondary: '#34D399',
      accent: '#FBBF24',
      highlight: '#FB7185',
      muted: '#93C5FD',
      series: ['#38BDF8', '#FBBF24', '#34D399', '#FB7185', '#C084FC', '#F97316'],
    },
  },
  'chalkboard-atelier': {
    id: 'chalkboard-atelier',
    meta: {
      name: 'Chalkboard Atelier',
      mode: 'dark',
      printSafe: false,
      colorblindSafe: true,
      category: 'textbook',
    },
    showBackground: true,
    slots: {
      canvas: '#14261E',
      grid: '#244034',
      axis: '#A7F3D0',
      ink: '#F7FEE7',
      primary: '#FDE047',
      secondary: '#67E8F9',
      accent: '#FDA4AF',
      highlight: '#86EFAC',
      muted: '#CBD5E1',
      series: ['#FDE047', '#67E8F9', '#FDA4AF', '#86EFAC', '#FDBA74', '#D8B4FE'],
    },
  },
  'cinema-dark': {
    id: 'cinema-dark',
    meta: {
      name: 'Cinema Dark',
      mode: 'dark',
      printSafe: false,
      colorblindSafe: true,
      category: 'cinema',
    },
    showBackground: true,
    slots: {
      canvas: '#0B0F19',
      grid: '#1E293B',
      axis: '#94A3B8',
      ink: '#F8FAFC',
      primary: '#38BDF8',
      secondary: '#2DD4BF',
      accent: '#F59E0B',
      highlight: '#F472B6',
      muted: '#94A3B8',
      series: ['#38BDF8', '#F59E0B', '#2DD4BF', '#F472B6', '#A78BFA', '#FB7185'],
    },
  },
  'obsidian-glass': {
    id: 'obsidian-glass',
    meta: {
      name: 'Obsidian Glass',
      mode: 'dark',
      printSafe: false,
      colorblindSafe: true,
      category: 'technical',
    },
    showBackground: true,
    slots: {
      canvas: '#09090B',
      grid: '#27272A',
      axis: '#A1A1AA',
      ink: '#FAFAFA',
      primary: '#60A5FA',
      secondary: '#4ADE80',
      accent: '#FB923C',
      highlight: '#E879F9',
      muted: '#A1A1AA',
      series: ['#60A5FA', '#4ADE80', '#FB923C', '#E879F9', '#22D3EE', '#FACC15'],
    },
  },
  'risograph-studio': {
    id: 'risograph-studio',
    meta: {
      name: 'Risograph Studio',
      mode: 'dark',
      printSafe: false,
      colorblindSafe: true,
      category: 'cinema',
    },
    showBackground: true,
    slots: {
      canvas: '#161626',
      grid: '#2C2C4A',
      axis: '#C4B5FD',
      ink: '#FAF5FF',
      primary: '#FF6B9D',
      secondary: '#38E8C6',
      accent: '#FFD166',
      highlight: '#70A1FF',
      muted: '#BDB8D7',
      series: ['#FF6B9D', '#38E8C6', '#FFD166', '#70A1FF', '#FF9F68', '#C084FC'],
    },
  },
};

export const THEMES: Readonly<Record<ThemeId, ThemeSpec>> = deepFreeze(RAW_THEMES);

export function getTheme(id: ThemeId): ThemeSpec {
  if (!isThemeId(id)) {
    throw new FastGeneralChemistryError(
      'NOT_FOUND',
      'getTheme',
      `Unknown theme "${String(id)}".`,
      { field: 'id', expected: THEME_IDS.join(' | '), received: id },
    );
  }
  return THEMES[id];
}

export function resolveTheme(id?: ThemeId | string | undefined): ThemeSpec {
  if (id === undefined) {
    return THEMES['sgk-vietnam'];
  }
  if (!isThemeId(id)) {
    throw new FastGeneralChemistryError(
      'INVALID_OPTION',
      'resolveTheme',
      `Unknown theme "${String(id)}".`,
      { field: 'theme', expected: THEME_IDS.join(' | '), received: id },
    );
  }
  return THEMES[id];
}

export function listThemes(): readonly ThemeSpec[] {
  return deepFreeze(THEME_IDS.map((id) => THEMES[id]));
}
