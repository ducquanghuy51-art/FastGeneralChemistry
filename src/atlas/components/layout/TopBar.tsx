import { CheckCircle2, Menu, Moon, Play, Sun } from 'lucide-react';
import type { AtlasThemeMode } from '../../hooks/useTheme';
import type { JsApiItem, JsLibrary, MweBatchReport } from '../../types/atlas';

interface TopBarProps {
  readonly library: JsLibrary;
  readonly selectedApi: JsApiItem | null;
  readonly onGoOverview: () => void;
  readonly themeMode: AtlasThemeMode;
  readonly onToggleTheme: () => void;
  readonly onRunAllMwe: () => void;
  readonly isRunningAll: boolean;
  readonly batchProgress: { readonly done: number; readonly total: number } | null;
  readonly batchReport: MweBatchReport | null;
  readonly onOpenMobileMenu: () => void;
}

export function TopBar({
  library,
  selectedApi,
  onGoOverview,
  themeMode,
  onToggleTheme,
  onRunAllMwe,
  isRunningAll,
  batchProgress,
  batchReport,
  onOpenMobileMenu,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-950/95 lg:px-6">
      {/* Left: Mobile menu trigger + Breadcrumb trail */}
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Mở danh mục API"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-sky-600 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900 lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
          <button
            type="button"
            onClick={onGoOverview}
            className="whitespace-nowrap font-semibold text-slate-900 transition-colors hover:text-sky-700 dark:text-slate-100 dark:hover:text-sky-400"
          >
            JSAtlas
          </button>
          <span className="text-slate-400 dark:text-slate-600" aria-hidden="true">
            /
          </span>
          <button
            type="button"
            onClick={onGoOverview}
            className="whitespace-nowrap font-mono text-xs font-medium text-slate-600 transition-colors hover:text-sky-700 dark:text-slate-400 dark:hover:text-sky-400"
          >
            {library.packageName}
          </button>
          {selectedApi && (
            <>
              <span className="hidden text-slate-400 dark:text-slate-600 sm:inline" aria-hidden="true">
                /
              </span>
              <span className="hidden truncate font-mono text-xs font-medium text-sky-700 dark:text-sky-400 sm:inline">
                {selectedApi.name}
              </span>
            </>
          )}
        </nav>
      </div>

      {/* Right: Primary MWE Self-Test Action + Theme Toggle */}
      <div className="flex shrink-0 items-center gap-2.5">
        {batchReport && !isRunningAll && (
          <button
            type="button"
            onClick={onGoOverview}
            className="hidden items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-300 dark:hover:text-white md:inline-flex whitespace-nowrap"
          >
            <CheckCircle2
              className={`h-3.5 w-3.5 ${
                batchReport.failed === 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            />
            <span className="font-mono tabular-nums">
              {batchReport.passed}/{batchReport.total} đạt · {batchReport.failed} lỗi
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onRunAllMwe}
          disabled={isRunningAll}
          className="inline-flex h-9 items-center gap-2 rounded-md bg-sky-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-sky-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:bg-sky-600 dark:hover:bg-sky-500 whitespace-nowrap shrink-0"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>
            {isRunningAll && batchProgress
              ? `Đang kiểm định (${batchProgress.done}/${batchProgress.total})`
              : 'Chạy kiểm định tất cả MWE'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={themeMode === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-sky-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {themeMode === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
