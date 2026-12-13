// ============================================================================
// JSAtlas — Promise + Timeout Worker Runner & Batch MWE Self-Test Runner
// ============================================================================

import type { JsApiItem, LiveRunOutput, MweBatchReport, MweCheckEntry } from '../types/atlas';
import { executeSnippet, type WorkerResponse } from './sandboxWorker';

let workerInstance: Worker | null = null;
let workerFailed = false;
let reqCounter = 0;
const pending = new Map<number, { resolve: (res: LiveRunOutput) => void; timer: ReturnType<typeof setTimeout> }>();

function getWorker(): Worker | null {
  if (workerFailed || typeof Worker === 'undefined') return null;
  if (workerInstance) return workerInstance;

  try {
    const w = new Worker(new URL('./sandboxWorker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (ev: MessageEvent<WorkerResponse>) => {
      const entry = pending.get(ev.data.id);
      if (entry) {
        clearTimeout(entry.timer);
        pending.delete(ev.data.id);
        entry.resolve(ev.data.output);
      }
    };
    w.onerror = () => {
      workerFailed = true;
      workerInstance?.terminate();
      workerInstance = null;
    };
    workerInstance = w;
    return w;
  } catch {
    workerFailed = true;
    return null;
  }
}

export async function runCodeInSandbox(code: string, timeoutMs = 4000): Promise<LiveRunOutput> {
  const worker = getWorker();
  if (!worker) {
    return executeSnippet(code);
  }

  return new Promise<LiveRunOutput>((resolve) => {
    const id = ++reqCounter;
    const timer = setTimeout(() => {
      pending.delete(id);
      // Fallback to direct execution if worker timed out during cold startup
      void executeSnippet(code).then(resolve);
    }, timeoutMs);

    pending.set(id, { resolve, timer });
    try {
      worker.postMessage({ id, code });
    } catch {
      clearTimeout(timer);
      pending.delete(id);
      void executeSnippet(code).then(resolve);
    }
  });
}

export async function runAllMweSuite(
  items: readonly JsApiItem[],
  onProgress?: (completed: number, total: number) => void,
): Promise<MweBatchReport> {
  const startAll = performance.now();
  const entries: MweCheckEntry[] = [];
  let passed = 0;
  let failed = 0;

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i]!;
    const out = await runCodeInSandbox(item.exampleCode, 4000);
    if (out.ok) {
      passed += 1;
    } else {
      failed += 1;
    }
    entries.push({
      apiId: item.id,
      apiName: item.name,
      subpath: item.subpath,
      ok: out.ok,
      durationMs: out.durationMs,
      ...(out.error !== undefined ? { error: out.error } : {}),
      hasSvg: Boolean(out.svg),
      hasScene: Boolean(out.scene),
    });
    onProgress?.(i + 1, items.length);
  }

  return {
    total: items.length,
    passed,
    failed,
    totalDurationMs: Number((performance.now() - startAll).toFixed(1)),
    entries,
  };
}
