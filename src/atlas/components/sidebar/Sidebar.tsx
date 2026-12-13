import { ChevronDown, ChevronRight, Home, Search, X } from 'lucide-react';
import type { JsLibrary, JsMajorGroup } from '../../types/atlas';
import { LibrarySwitcher } from './LibrarySwitcher';

interface SidebarProps {
  readonly libraries: readonly JsLibrary[];
  readonly activeLibrary: JsLibrary;
  readonly filteredMajorGroups: readonly JsMajorGroup[];
  readonly selectedApiId: string | null;
  readonly searchQuery: string;
  readonly expandedPillars: Readonly<Record<string, boolean>>;
  readonly onSelectLibrary: (id: string) => void;
  readonly onSelectApi: (id: string | null) => void;
  readonly onSearchChange: (q: string) => void;
  readonly onTogglePillar: (pillarId: string) => void;
  readonly onCloseMobile?: () => void;
}

const KIND_LETTER: Readonly<Record<string, string>> = {
  function: 'fn',
  class: 'cls',
  const: 'val',
  type: 'ts',
  driver: 'drv',
};

export function Sidebar({
  libraries,
  activeLibrary,
  filteredMajorGroups,
  selectedApiId,
  searchQuery,
  expandedPillars,
  onSelectLibrary,
  onSelectApi,
  onSearchChange,
  onTogglePillar,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (id: string | null) => {
    onSelectApi(id);
    onCloseMobile?.();
  };

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <LibrarySwitcher
        libraries={libraries}
        activeLibrary={activeLibrary}
        onSelectLibrary={onSelectLibrary}
        onGoOverview={() => handleSelect(null)}
      />

      {/* Instant Search */}
      <div className="border-b border-slate-200 p-3 dark:border-slate-800">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <label htmlFor="atlas-api-search" className="sr-only">
            Tìm kiếm API trong fastgeneralchemistry
          </label>
          <input
            id="atlas-api-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm API, subpath, loại..."
            className="h-9 w-full rounded-md border border-slate-200 bg-slate-50 pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-950"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => handleSelect(null)}
          className={`mt-2 flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
            selectedApiId === null
              ? 'bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
          }`}
        >
          <Home className="h-3.5 w-3.5 shrink-0" />
          <span>Tổng quan gói & Kiểm định MWE</span>
        </button>
      </div>

      {/* 7 MAJOR_PILLARS Navigation Tree */}
      <nav aria-label="Danh mục 7 trụ cột API" className="flex-1 overflow-y-auto px-2 py-3">
        {filteredMajorGroups.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Không tìm thấy API khớp với &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredMajorGroups.map((major) => {
              const isOpen = searchQuery.trim().length > 0 || (expandedPillars[major.id] ?? true);
              const majorItemCount = major.groups.reduce((acc, g) => acc + g.items.length, 0);

              return (
                <div key={major.id}>
                  <button
                    type="button"
                    onClick={() => onTogglePillar(major.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-1.5 rounded-md px-2 py-1.5 text-left text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      {isOpen ? (
                        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      )}
                      <span className="truncate">{major.name}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] font-normal tabular-nums text-slate-400 dark:text-slate-500">
                      {majorItemCount}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="mt-1 space-y-2 pl-3">
                      {major.groups.map((grp) => (
                        <div key={grp.id}>
                          <div className="px-2 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {grp.name}
                          </div>
                          <ul className="space-y-0.5">
                            {grp.items.map((item) => {
                              const active = selectedApiId === item.id;
                              return (
                                <li key={item.id}>
                                  <button
                                    type="button"
                                    onClick={() => handleSelect(item.id)}
                                    className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors ${
                                      active
                                        ? 'bg-sky-50 font-semibold text-sky-800 dark:bg-sky-950/70 dark:text-sky-300'
                                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900'
                                    }`}
                                  >
                                    <span className="truncate font-mono text-[11.5px]">{item.name}</span>
                                    <span className="shrink-0 font-mono text-[10px] text-slate-400 dark:text-slate-500">
                                      {KIND_LETTER[item.kind] ?? item.kind}
                                    </span>
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </nav>
    </aside>
  );
}
