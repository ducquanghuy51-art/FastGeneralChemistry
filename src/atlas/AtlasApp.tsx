import { X } from 'lucide-react';
import { useCallback, useState } from 'react';
import { ApiDetail } from './components/detail/ApiDetail';
import { TopBar } from './components/layout/TopBar';
import { LibraryOverview } from './components/overview/LibraryOverview';
import { Sidebar } from './components/sidebar/Sidebar';
import { useLibraryExplorer } from './hooks/useLibraryExplorer';
import { useTheme } from './hooks/useTheme';
import { runAllMweSuite } from './runtime/workerRunner';
import type { MweBatchReport } from './types/atlas';

export function AtlasApp() {
  const { mode, toggleMode } = useTheme();
  const explorer = useLibraryExplorer();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isRunningAll, setIsRunningAll] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{ done: number; total: number } | null>(null);
  const [batchReport, setBatchReport] = useState<MweBatchReport | null>(null);

  const handleRunAllMwe = useCallback(async () => {
    setIsRunningAll(true);
    setBatchProgress({ done: 0, total: explorer.allApis.length });
    // Navigate to Overview so the full batch verification table is immediately visible
    explorer.setSelectedApiId(null);
    const report = await runAllMweSuite(explorer.allApis, (done, total) => {
      setBatchProgress({ done, total });
    });
    setBatchReport(report);
    setIsRunningAll(false);
  }, [explorer]);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <div className="hidden h-full lg:block">
        <Sidebar
          libraries={explorer.libraries}
          activeLibrary={explorer.activeLibrary}
          filteredMajorGroups={explorer.filteredMajorGroups}
          selectedApiId={explorer.selectedApiId}
          searchQuery={explorer.searchQuery}
          expandedPillars={explorer.expandedPillars}
          onSelectLibrary={explorer.selectLibrary}
          onSelectApi={explorer.setSelectedApiId}
          onSearchChange={explorer.setSearchQuery}
          onTogglePillar={explorer.togglePillar}
        />
      </div>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <button
            type="button"
            aria-label="Đóng danh mục"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          />
          <div className="relative z-10 flex h-full max-w-[85vw]">
            <Sidebar
              libraries={explorer.libraries}
              activeLibrary={explorer.activeLibrary}
              filteredMajorGroups={explorer.filteredMajorGroups}
              selectedApiId={explorer.selectedApiId}
              searchQuery={explorer.searchQuery}
              expandedPillars={explorer.expandedPillars}
              onSelectLibrary={explorer.selectLibrary}
              onSelectApi={explorer.setSelectedApiId}
              onSearchChange={explorer.setSearchQuery}
              onTogglePillar={explorer.togglePillar}
              onCloseMobile={() => setMobileMenuOpen(false)}
            />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Đóng menu"
              className="ml-2 mt-2 inline-flex h-9 w-9 items-center justify-center rounded-md bg-white text-slate-800 shadow dark:bg-slate-900 dark:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar
          library={explorer.activeLibrary}
          selectedApi={explorer.selectedApi}
          onGoOverview={() => explorer.setSelectedApiId(null)}
          themeMode={mode}
          onToggleTheme={toggleMode}
          onRunAllMwe={() => void handleRunAllMwe()}
          isRunningAll={isRunningAll}
          batchProgress={batchProgress}
          batchReport={batchReport}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 overflow-y-auto">
          {explorer.selectedApi ? (
            <ApiDetail api={explorer.selectedApi} onSelectApi={explorer.setSelectedApiId} />
          ) : (
            <LibraryOverview
              library={explorer.activeLibrary}
              totalApis={explorer.allApis.length}
              onSelectApi={(id) => explorer.setSelectedApiId(id)}
              onRunAllMwe={() => void handleRunAllMwe()}
              isRunningAll={isRunningAll}
              batchProgress={batchProgress}
              batchReport={batchReport}
            />
          )}
        </main>
      </div>
    </div>
  );
}
