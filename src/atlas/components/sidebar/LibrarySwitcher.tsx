import { FlaskConical } from 'lucide-react';
import type { JsLibrary } from '../../types/atlas';

interface LibrarySwitcherProps {
  readonly libraries: readonly JsLibrary[];
  readonly activeLibrary: JsLibrary;
  readonly onSelectLibrary: (id: string) => void;
  readonly onGoOverview: () => void;
}

export function LibrarySwitcher({
  libraries,
  activeLibrary,
  onSelectLibrary,
  onGoOverview,
}: LibrarySwitcherProps) {
  return (
    <div className="border-b border-slate-200 p-3.5 dark:border-slate-800">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onGoOverview}
          className="flex min-w-0 items-center gap-2 text-left group"
        >
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sky-700 text-white dark:bg-sky-600">
            <FlaskConical className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold tracking-tight text-slate-900 group-hover:text-sky-700 dark:text-slate-100 dark:group-hover:text-sky-400">
              {activeLibrary.name}
            </div>
            <div className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
              v{activeLibrary.version} · {activeLibrary.itemCount ?? 0} mục API
            </div>
          </div>
        </button>
      </div>

      {libraries.length > 1 && (
        <div className="mt-2.5">
          <label htmlFor="atlas-library-select" className="sr-only">
            Chọn gói thư viện
          </label>
          <select
            id="atlas-library-select"
            value={activeLibrary.id}
            onChange={(e) => onSelectLibrary(e.target.value)}
            className="w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-mono text-slate-800 focus:border-sky-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {libraries.map((lib) => (
              <option key={lib.id} value={lib.id}>
                {lib.packageName} (v{lib.version})
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
