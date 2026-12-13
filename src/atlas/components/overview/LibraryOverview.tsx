import { buildGalvaniCellScene, buildTitrationCurveScene } from 'fastgeneralchemistry/ir';
import { renderSvg } from 'fastgeneralchemistry/svg';
import { ArrowRight, CheckCircle2, Play, XCircle } from 'lucide-react';
import { useMemo } from 'react';
import type { JsLibrary, MweBatchReport } from '../../types/atlas';

interface LibraryOverviewProps {
  readonly library: JsLibrary;
  readonly totalApis: number;
  readonly onSelectApi: (id: string) => void;
  readonly onRunAllMwe: () => void;
  readonly isRunningAll: boolean;
  readonly batchProgress: { readonly done: number; readonly total: number } | null;
  readonly batchReport: MweBatchReport | null;
}

const SUBPATHS = [
  '.',
  './ir',
  './svg',
  './canvas',
  './themes',
  './errors',
  './serialization',
  './types',
] as const;

export function LibraryOverview({
  library,
  totalApis,
  onSelectApi,
  onRunAllMwe,
  isRunningAll,
  batchProgress,
  batchReport,
}: LibraryOverviewProps) {
  const showcaseSvgs = useMemo(() => {
    const galvani = buildGalvaniCellScene(
      { anodeCouple: 'Zn2+/Zn', cathodeCouple: 'Cu2+/Cu' },
      { theme: 'sgk-vietnam', width: 580, height: 320 },
    );
    const titration = buildTitrationCurveScene(
      {
        analyteFormula: 'CH3COOH',
        analyteKind: 'weak-acid',
        analyteMolarity: 0.1,
        analyteVolumeMl: 25,
        titrantMolarity: 0.1,
      },
      { theme: 'sgk-vietnam', width: 580, height: 320 },
    );
    return {
      galvani: renderSvg(galvani, { responsive: true }),
      titration: renderSvg(titration, { responsive: true }),
    };
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-6 lg:px-8 lg:py-8">
      {/* Header & Summary */}
      <section className="space-y-4 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-500 dark:text-slate-400">
          <span>{library.packageName}</span>
          <span aria-hidden="true">·</span>
          <span>v{library.version}</span>
          <span aria-hidden="true">·</span>
          <span>Pure TypeScript ESM</span>
          <span aria-hidden="true">·</span>
          <span>Zero Runtime Dependencies</span>
        </div>

        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-3xl space-y-2">
            <h1 className="text-balance text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
              Thư viện tính toán thuần Hóa học Đại cương &amp; SceneIR
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {library.description}
            </p>
          </div>

          <button
            type="button"
            onClick={onRunAllMwe}
            disabled={isRunningAll}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-sky-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-sky-800 disabled:opacity-60 dark:bg-sky-600 dark:hover:bg-sky-500 whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>
              {isRunningAll && batchProgress
                ? `Đang chạy kiểm định (${batchProgress.done}/${batchProgress.total})`
                : 'Chạy kiểm định tất cả MWE'}
            </span>
          </button>
        </div>

        {/* 4-column quantitative KPI strip */}
        <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
          <div className="rounded-md border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500 dark:text-slate-400">Độ phủ kho MWE</div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {totalApis} / {totalApis}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">7 Trụ cột chuẩn guide-003</div>
          </div>
          <div className="rounded-md border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500 dark:text-slate-400">Subpath Exports</div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {SUBPATHS.length}
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
              . · ./ir · ./svg · ./canvas · ...
            </div>
          </div>
          <div className="rounded-md border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500 dark:text-slate-400">Dữ liệu Nguyên tố</div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
              118
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Z = 1..118 · 12 ErrorCodes</div>
          </div>
          <div className="rounded-md border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500 dark:text-slate-400">Theme WCAG AA</div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
              12
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Tương phản ink/canvas ≥ 4.5</div>
          </div>
        </div>
      </section>

      {/* Batch MWE Verification Results Panel */}
      {batchReport && (
        <section
          aria-label="Kết quả kiểm định MWE"
          data-testid="mwe-batch-report"
          className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <div className="flex items-center gap-2">
              {batchReport.failed === 0 ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              )}
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Báo cáo kiểm định toàn bộ MWE trên trình duyệt
              </h2>
            </div>

            <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                {batchReport.passed}/{batchReport.total} passed
              </span>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <span
                className={
                  batchReport.failed === 0
                    ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                    : 'font-semibold text-rose-600 dark:text-rose-400'
                }
              >
                {batchReport.failed} failed
              </span>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <span className="text-slate-500 dark:text-slate-400">{batchReport.totalDurationMs} ms</span>
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
                <tr>
                  <th className="px-4 py-2 font-semibold text-slate-700 dark:text-slate-300">API</th>
                  <th className="whitespace-nowrap px-4 py-2 font-semibold text-slate-700 dark:text-slate-300">Subpath</th>
                  <th className="whitespace-nowrap px-4 py-2 font-semibold text-slate-700 dark:text-slate-300">Đầu ra đồ họa</th>
                  <th className="whitespace-nowrap px-4 py-2 text-right font-semibold text-slate-700 dark:text-slate-300">Thời gian</th>
                  <th className="whitespace-nowrap px-4 py-2 text-right font-semibold text-slate-700 dark:text-slate-300">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {batchReport.entries.map((entry) => (
                  <tr key={entry.apiId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2">
                      <button
                        type="button"
                        onClick={() => onSelectApi(entry.apiId)}
                        className="font-mono font-medium text-sky-700 hover:underline dark:text-sky-400"
                      >
                        {entry.apiName}
                      </button>
                      {entry.error && (
                        <div className="mt-0.5 font-mono text-[11px] text-rose-600 dark:text-rose-400">
                          {entry.error}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2 font-mono text-slate-500 dark:text-slate-400">{entry.subpath}</td>
                    <td className="whitespace-nowrap px-4 py-2 text-slate-600 dark:text-slate-400">
                      {entry.hasScene ? 'SceneIR + SVG + Canvas' : entry.hasSvg ? 'SVG' : 'Metrics / Table / JSON'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {entry.durationMs} ms
                    </td>
                    <td className="whitespace-nowrap px-4 py-2 text-right font-medium">
                      {entry.ok ? (
                        <span className="text-emerald-700 dark:text-emerald-400">Đạt</span>
                      ) : (
                        <span className="text-rose-600 dark:text-rose-400">Lỗi</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Live Visual SceneIR Showcase */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Minh họa trực tiếp SceneIR đa lớp (fastgeneralchemistry/ir + /svg)
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Nhấn vào sơ đồ để mở sandbox chỉnh sửa
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <button
            type="button"
            onClick={() => onSelectApi('fgc-scene-galvani')}
            className="group overflow-hidden rounded-lg border border-slate-200 bg-white text-left transition-colors hover:border-sky-500 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-sky-500"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
              <div>
                <div className="text-xs font-semibold text-slate-900 group-hover:text-sky-700 dark:text-slate-100 dark:group-hover:text-sky-400">
                  Sơ đồ Pin Galvani Zn–Cu (4 lớp trình chiếu)
                </div>
                <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  buildGalvaniCellScene · ./ir
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-sky-600" />
            </div>
            <div className="p-3" dangerouslySetInnerHTML={{ __html: showcaseSvgs.galvani }} />
          </button>

          <button
            type="button"
            onClick={() => onSelectApi('fgc-titration')}
            className="group overflow-hidden rounded-lg border border-slate-200 bg-white text-left transition-colors hover:border-sky-500 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-sky-500"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
              <div>
                <div className="text-xs font-semibold text-slate-900 group-hover:text-sky-700 dark:text-slate-100 dark:group-hover:text-sky-400">
                  Đường cong chuẩn độ CH3COOH 0.1 M bằng NaOH 0.1 M
                </div>
                <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  buildTitrationCurveScene · ./ir
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-sky-600" />
            </div>
            <div className="p-3" dangerouslySetInnerHTML={{ __html: showcaseSvgs.titration }} />
          </button>
        </div>
      </section>

      {/* 7 MAJOR_PILLARS Directory */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Danh mục 7 Trụ cột API (MAJOR_PILLARS)
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {library.majorGroups.map((major) => {
            const items = major.groups.flatMap((g) => g.items);
            return (
              <div
                key={major.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{major.name}</h3>
                    <span className="shrink-0 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {items.length} mục
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {major.description}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                  {items.slice(0, 6).map((api) => (
                    <button
                      key={api.id}
                      type="button"
                      onClick={() => onSelectApi(api.id)}
                      className="font-mono text-[11.5px] font-medium text-sky-700 hover:underline dark:text-sky-400"
                    >
                      {api.name.split(' / ')[0]}
                    </button>
                  ))}
                  {items.length > 6 && (
                    <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                      +{items.length - 6} khác
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
