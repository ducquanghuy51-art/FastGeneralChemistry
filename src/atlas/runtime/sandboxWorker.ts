// ============================================================================
// JSAtlas — Isolated Sandbox Web Worker (src/atlas/runtime/sandboxWorker.ts)
// ============================================================================

import type { SceneIR, TableData, ThemeSpec } from 'fastgeneralchemistry/types';
import type { LiveRunOutput, MetricEntry } from '../types/atlas';
import { MODULE_LOADERS, safeJsonStringify, transformImports } from './moduleRegistry';

export interface WorkerRequest {
  readonly id: number;
  readonly code: string;
}

export interface WorkerResponse {
  readonly id: number;
  readonly output: LiveRunOutput;
}

function isSceneIr(val: unknown): val is SceneIR {
  return typeof val === 'object' && val !== null && (val as Record<string, unknown>)['kind'] === 'scene-ir';
}

function isTableData(val: unknown): val is TableData {
  return typeof val === 'object' && val !== null && (val as Record<string, unknown>)['kind'] === 'table';
}

function isThemeSpec(val: unknown): val is ThemeSpec {
  return (
    typeof val === 'object' &&
    val !== null &&
    typeof (val as Record<string, unknown>)['id'] === 'string' &&
    typeof (val as Record<string, unknown>)['slots'] === 'object' &&
    typeof (val as Record<string, unknown>)['meta'] === 'object'
  );
}

function autoExtractMetrics(val: unknown): MetricEntry[] {
  if (val === null || typeof val !== 'object') return [];
  const rec = val as Record<string, unknown>;
  const metrics: MetricEntry[] = [];
  for (const [k, v] of Object.entries(rec)) {
    if (k === 'kind' || k === 'id' || k === 'svg' || k === 'scene' || k === 'table' || k === 'swatches') continue;
    if (typeof v === 'number' || typeof v === 'boolean') {
      metrics.push({ label: k, value: String(v) });
    } else if (typeof v === 'string' && v.length <= 72) {
      metrics.push({ label: k, value: v });
    } else if (typeof v === 'object' && v !== null && 'display' in (v as Record<string, unknown>)) {
      const mv = v as { display?: unknown; unit?: unknown };
      metrics.push({
        label: k,
        value: String(mv.display ?? ''),
        ...(typeof mv.unit === 'string' ? { unit: mv.unit } : {}),
      });
    }
    if (metrics.length >= 12) break;
  }
  return metrics;
}

export async function executeSnippet(rawCode: string): Promise<LiveRunOutput> {
  const start = performance.now();
  const logs: string[] = [];

  try {
    const { code, specifiers } = transformImports(rawCode);
    const loadedModules: Record<string, Record<string, unknown>> = {};

    for (const spec of specifiers) {
      const loader = MODULE_LOADERS[spec];
      if (!loader) {
        throw new Error(`Module "${spec}" is not registered in JSAtlas sandbox.`);
      }
      loadedModules[spec] = await loader();
    }

    const sandboxConsole = {
      log: (...args: unknown[]) => logs.push(args.map((a) => (typeof a === 'string' ? a : safeJsonStringify(a, 0))).join(' ')),
      warn: (...args: unknown[]) => logs.push(`[warn] ${args.map(String).join(' ')}`),
      error: (...args: unknown[]) => logs.push(`[error] ${args.map(String).join(' ')}`),
    };

    // Execute body in isolated AsyncFunction
    const AsyncFn = Object.getPrototypeOf(async function () {}).constructor as new (
      ...args: string[]
    ) => (__modules: Record<string, Record<string, unknown>>, console: typeof sandboxConsole) => Promise<unknown>;

    const fn = new AsyncFn('__modules', 'console', `"use strict";\n${code}`);
    const returned = await fn(loadedModules, sandboxConsole);

    let svg: string | undefined;
    let scene: SceneIR | undefined;
    let table: TableData | undefined;
    let swatches: readonly ThemeSpec[] | undefined;
    let metrics: readonly MetricEntry[] | undefined;

    if (typeof returned === 'string' && returned.trim().startsWith('<svg')) {
      svg = returned;
    } else if (isSceneIr(returned)) {
      scene = returned;
      const svgMod = (await MODULE_LOADERS['fastgeneralchemistry/svg']!()) as {
        renderSvg: (s: SceneIR) => string;
      };
      svg = svgMod.renderSvg(returned);
    } else if (isTableData(returned)) {
      table = returned;
    } else if (isThemeSpec(returned)) {
      swatches = [returned];
    } else if (Array.isArray(returned) && returned.length > 0 && isThemeSpec(returned[0])) {
      swatches = returned as ThemeSpec[];
    } else if (returned !== null && typeof returned === 'object') {
      const obj = returned as Record<string, unknown>;
      if (typeof obj['svg'] === 'string') svg = obj['svg'];
      if (isSceneIr(obj['scene'])) {
        scene = obj['scene'];
        if (!svg) {
          const svgMod = (await MODULE_LOADERS['fastgeneralchemistry/svg']!()) as {
            renderSvg: (s: SceneIR) => string;
          };
          svg = svgMod.renderSvg(scene);
        }
      }
      if (isTableData(obj['table'])) table = obj['table'];
      if (Array.isArray(obj['swatches']) && obj['swatches'].every(isThemeSpec)) {
        swatches = obj['swatches'] as ThemeSpec[];
      } else if (isThemeSpec(obj['theme'])) {
        swatches = [obj['theme']];
      }
      if (Array.isArray(obj['metrics'])) {
        metrics = obj['metrics'] as MetricEntry[];
      } else {
        const extracted = autoExtractMetrics(obj['result'] ?? obj);
        if (extracted.length > 0) metrics = extracted;
      }
    }

    const durationMs = Number((performance.now() - start).toFixed(2));
    return {
      ok: true,
      durationMs,
      ...(svg !== undefined ? { svg } : {}),
      ...(scene !== undefined ? { scene } : {}),
      ...(metrics !== undefined ? { metrics } : {}),
      ...(table !== undefined ? { table } : {}),
      ...(swatches !== undefined ? { swatches } : {}),
      json: safeJsonStringify(returned ?? { logs }, 2),
      logs,
    };
  } catch (err) {
    const durationMs = Number((performance.now() - start).toFixed(2));
    return {
      ok: false,
      durationMs,
      error: err instanceof Error ? err.message : String(err),
      logs,
    };
  }
}

// Attach worker message handler only when running inside a DedicatedWorkerGlobalScope
const globalScope = globalThis as unknown as {
  postMessage?: (msg: WorkerResponse) => void;
  addEventListener?: (type: string, listener: (ev: MessageEvent<WorkerRequest>) => void) => void;
  document?: unknown;
};

if (typeof globalScope.document === 'undefined' && typeof globalScope.addEventListener === 'function') {
  globalScope.addEventListener('message', async (ev: MessageEvent<WorkerRequest>) => {
    const { id, code } = ev.data;
    const output = await executeSnippet(code);
    globalScope.postMessage?.({ id, output });
  });
}
