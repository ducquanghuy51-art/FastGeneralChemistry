import { renderCanvas } from 'fastgeneralchemistry/canvas';
import { renderSvg } from 'fastgeneralchemistry/svg';
import { contrastRatio, THEME_IDS } from 'fastgeneralchemistry/themes';
import type { Canvas2DLike, SceneIR, ThemeId } from 'fastgeneralchemistry/types';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { LiveRunOutput } from '../../types/atlas';

export type PreviewTab = 'svg' | 'canvas' | 'metrics' | 'table' | 'swatches' | 'json';

const ALL_TABS: readonly { readonly id: PreviewTab; readonly label: string }[] = [
  { id: 'svg', label: 'SVG' },
  { id: 'canvas', label: 'Canvas' },
  { id: 'metrics', label: 'Metrics' },
  { id: 'table', label: 'Table' },
  { id: 'swatches', label: 'Swatches' },
  { id: 'json', label: 'JSON' },
];

interface JsLiveRunnerProps {
  readonly output: LiveRunOutput | null;
  readonly isRunning: boolean;
}

export function JsLiveRunner({ output, isRunning }: JsLiveRunnerProps) {
  const [activeTab, setActiveTab] = useState<PreviewTab>('svg');
  const [overrideTheme, setOverrideTheme] = useState<ThemeId | 'default'>('default');
  const [hiddenLayers, setHiddenLayers] = useState<Record<string, boolean>>({});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Pick the most informative default tab whenever new execution output arrives
  useEffect(() => {
    if (!output || !output.ok) return;
    setOverrideTheme('default');
    setHiddenLayers({});
    if (output.svg || output.scene) setActiveTab('svg');
    else if (output.swatches && output.swatches.length > 0) setActiveTab('swatches');
    else if (output.table) setActiveTab('table');
    else if (output.metrics && output.metrics.length > 0) setActiveTab('metrics');
    else setActiveTab('json');
  }, [output]);

  const effectiveScene: SceneIR | undefined = useMemo(() => {
    if (!output?.scene) return undefined;
    if (overrideTheme === 'default') return output.scene;
    return { ...output.scene, theme: overrideTheme };
  }, [output?.scene, overrideTheme]);

  const visibleLayerIds: readonly string[] | undefined = useMemo(() => {
    if (!effectiveScene) return undefined;
    const ids = effectiveScene.layers.filter((l) => !hiddenLayers[l.id]).map((l) => l.id);
    return ids;
  }, [effectiveScene, hiddenLayers]);

  const renderedSvg: string | undefined = useMemo(() => {
    if (effectiveScene) {
      return renderSvg(effectiveScene, {
        responsive: true,
        ...(visibleLayerIds !== undefined ? { layerIds: visibleLayerIds } : {}),
      });
    }
    return output?.svg;
  }, [effectiveScene, output?.svg, visibleLayerIds]);

  // Draw SceneIR onto real HTML <canvas> via CanvasDriver / renderCanvas
  useEffect(() => {
    if (activeTab !== 'canvas' || !effectiveScene || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(effectiveScene.width * dpr);
    canvas.height = Math.round(effectiveScene.height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderCanvas(effectiveScene, ctx as unknown as Canvas2DLike, {
      pixelRatio: dpr,
      clear: true,
      ...(visibleLayerIds !== undefined ? { layerIds: visibleLayerIds } : {}),
    });
  }, [activeTab, effectiveScene, visibleLayerIds]);

  const hasContent = (tab: PreviewTab): boolean => {
    if (!output || !output.ok) return false;
    switch (tab) {
      case 'svg':
        return Boolean(renderedSvg);
      case 'canvas':
        return Boolean(effectiveScene);
      case 'metrics':
        return Boolean(output.metrics && output.metrics.length > 0);
      case 'table':
        return Boolean(output.table);
      case 'swatches':
        return Boolean(output.swatches && output.swatches.length > 0);
      case 'json':
        return Boolean(output.json);
    }
  };

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      {/* Segmented 6-Tab Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/80">
        <div role="tablist" aria-label="Chế độ xem kết quả" className="flex flex-wrap items-center gap-1">
          {ALL_TABS.map((t) => {
            const active = activeTab === t.id;
            const available = hasContent(t.id);
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(t.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-sky-800 shadow-xs ring-1 ring-slate-200 dark:bg-slate-800 dark:text-sky-300 dark:ring-slate-700'
                    : available
                      ? 'text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800/70'
                      : 'text-slate-400 hover:text-slate-600 dark:text-slate-600 dark:hover:text-slate-400'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          {effectiveScene && (activeTab === 'svg' || activeTab === 'canvas') && (
            <div className="flex items-center gap-1.5">
              <label htmlFor="scene-theme-select" className="text-[11px]">
                Theme SceneIR:
              </label>
              <select
                id="scene-theme-select"
                value={overrideTheme}
                onChange={(e) => setOverrideTheme(e.target.value as ThemeId | 'default')}
                className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                <option value="default">Mặc định ({output?.scene?.theme})</option>
                {THEME_IDS.map((tid) => (
                  <option key={tid} value={tid}>
                    {tid}
                  </option>
                ))}
              </select>
            </div>
          )}

          {output && (
            <span className="font-mono text-[11px] tabular-nums">
              {output.ok ? `Hoàn tất · ${output.durationMs} ms` : `Lỗi · ${output.durationMs} ms`}
            </span>
          )}
        </div>
      </div>

      {/* Multi-Layer Toggles for SceneIR */}
      {effectiveScene && effectiveScene.layers.length > 1 && (activeTab === 'svg' || activeTab === 'canvas') && (
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-50/50 px-3.5 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/40">
          <span className="font-medium text-slate-500 dark:text-slate-400">Lớp SceneIR:</span>
          {effectiveScene.layers.map((layer) => {
            const visible = !hiddenLayers[layer.id];
            return (
              <label key={layer.id} className="inline-flex cursor-pointer items-center gap-1.5 text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={() =>
                    setHiddenLayers((prev) => ({
                      ...prev,
                      [layer.id]: !prev[layer.id],
                    }))
                  }
                  className="h-3.5 w-3.5 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
                />
                <span>{layer.label ?? layer.id}</span>
              </label>
            );
          })}
        </div>
      )}

      {/* Viewport Panel */}
      <div className="min-h-[260px] p-4">
        {isRunning ? (
          <div className="flex h-56 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
            Đang thực thi mã trong sandbox cô lập...
          </div>
        ) : !output ? (
          <div className="flex h-56 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
            Nhấn &ldquo;Chạy mã&rdquo; để xem kết quả trực tiếp.
          </div>
        ) : !output.ok ? (
          <div className="rounded-md border border-rose-200 bg-rose-50 p-4 font-mono text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
            <div className="font-semibold">Lỗi thực thi sandbox:</div>
            <pre className="mt-1.5 whitespace-pre-wrap">{output.error}</pre>
          </div>
        ) : (
          <>
            {activeTab === 'svg' && (
              renderedSvg ? (
                <div className="space-y-3">
                  <div
                    data-testid="live-svg-preview"
                    className="mx-auto max-w-2xl overflow-hidden rounded-md border border-slate-200 dark:border-slate-800"
                    dangerouslySetInnerHTML={{ __html: renderedSvg }}
                  />
                  {effectiveScene && effectiveScene.latexLabels.length > 0 && (
                    <div className="border-t border-slate-100 pt-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <span className="font-medium text-slate-700 dark:text-slate-300">Nhãn KaTeX trích xuất: </span>
                      <span className="font-mono">
                        {effectiveScene.latexLabels.map((l) => l.latex).join('  ·  ')}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex h-48 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
                  Ví dụ này không xuất đồ họa SVG. Chuyển sang tab Metrics, Table, Swatches hoặc JSON để xem kết quả.
                </div>
              )
            )}

            {activeTab === 'canvas' && (
              effectiveScene ? (
                <div className="flex flex-col items-center gap-2">
                  <canvas
                    ref={canvasRef}
                    data-testid="live-canvas-preview"
                    style={{ width: `${effectiveScene.width}px`, maxWidth: '100%', height: 'auto' }}
                    className="rounded-md border border-slate-200 dark:border-slate-800"
                  />
                  <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    Kết xuất trực tiếp qua fastgeneralchemistry/canvas ({effectiveScene.width}×{effectiveScene.height}px)
                  </div>
                </div>
              ) : (
                <div className="flex h-48 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
                  Ví dụ này không trả về đối tượng SceneIR để vẽ trên Canvas 2D.
                </div>
              )
            )}

            {activeTab === 'metrics' && (
              output.metrics && output.metrics.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {output.metrics.map((m, idx) => (
                    <div
                      key={`${m.label}-${idx}`}
                      className="rounded-md border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60"
                    >
                      <div className="text-xs text-slate-500 dark:text-slate-400">{m.label}</div>
                      <div className="mt-1 flex items-baseline gap-1.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        <span className="break-all">{m.value}</span>
                        {m.unit && (
                          <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">{m.unit}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex h-48 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
                  Không có chỉ số tóm tắt. Xem chi tiết tại tab JSON.
                </div>
              )
            )}

            {activeTab === 'table' && (
              output.table ? (
                <div className="space-y-2">
                  {output.table.title && (
                    <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {output.table.title}
                    </div>
                  )}
                  <div className="overflow-x-auto rounded-md border border-slate-200 dark:border-slate-800">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
                          {output.table.columns.map((col) => (
                            <th
                              key={col.key}
                              className={`px-3 py-2 font-semibold text-slate-700 dark:text-slate-300 ${
                                col.align === 'right' ? 'text-right' : 'text-left'
                              }`}
                            >
                              {col.label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {output.table.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            {output.table!.columns.map((col) => {
                              const cell = row[col.key];
                              const isNum = typeof cell === 'number';
                              return (
                                <td
                                  key={col.key}
                                  className={`px-3 py-2 text-slate-800 dark:text-slate-200 ${
                                    isNum || col.align === 'right' ? 'text-right font-mono tabular-nums' : ''
                                  }`}
                                >
                                  {cell === null || cell === undefined ? '—' : String(cell)}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="flex h-48 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
                  Ví dụ này không trả về cấu trúc TableData.
                </div>
              )
            )}

            {activeTab === 'swatches' && (
              output.swatches && output.swatches.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {output.swatches.map((th) => {
                    const ratio = contrastRatio(th.slots.ink, th.slots.canvas);
                    return (
                      <div
                        key={th.id}
                        className="rounded-md border border-slate-200 p-3 dark:border-slate-800"
                        style={{ backgroundColor: th.slots.canvas, color: th.slots.ink }}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <div className="text-xs font-bold">{th.meta.name}</div>
                          <div className="font-mono text-[11px] tabular-nums opacity-85">
                            {th.id} · {ratio}:1 (WCAG AA)
                          </div>
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {(
                            [
                              ['ink', th.slots.ink],
                              ['primary', th.slots.primary],
                              ['secondary', th.slots.secondary],
                              ['accent', th.slots.accent],
                              ['highlight', th.slots.highlight],
                              ['muted', th.slots.muted],
                            ] as const
                          ).map(([slotName, hex]) => (
                            <div
                              key={slotName}
                              className="flex items-center gap-1 rounded border border-current/15 px-1.5 py-0.5 font-mono text-[10px]"
                            >
                              <span
                                className="inline-block h-2.5 w-2.5 rounded-xs border border-black/15"
                                style={{ backgroundColor: hex }}
                              />
                              <span>{slotName}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex h-48 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
                  Ví dụ này không trả về bảng màu ThemeSpec.
                </div>
              )
            )}

            {activeTab === 'json' && (
              <pre className="max-h-96 overflow-auto rounded-md bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-slate-100">
                {output.json ?? '{}'}
              </pre>
            )}
          </>
        )}
      </div>
    </div>
  );
}
