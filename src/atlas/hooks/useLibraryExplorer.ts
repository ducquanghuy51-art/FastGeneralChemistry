import { useMemo, useState } from 'react';
import { flattenLibraryApis, LIBRARIES } from '../data/libraries';
import type { JsApiItem, JsLibrary, JsMajorGroup } from '../types/atlas';

export function useLibraryExplorer() {
  const [selectedLibraryId, setSelectedLibraryId] = useState<string>(LIBRARIES[0]!.id);
  const [selectedApiId, setSelectedApiId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedPillars, setExpandedPillars] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const mg of LIBRARIES[0]!.majorGroups) {
      init[mg.id] = true;
    }
    return init;
  });

  const activeLibrary: JsLibrary = useMemo(
    () => LIBRARIES.find((l) => l.id === selectedLibraryId) ?? LIBRARIES[0]!,
    [selectedLibraryId],
  );

  const allApis: readonly JsApiItem[] = useMemo(() => flattenLibraryApis(activeLibrary), [activeLibrary]);

  const selectedApi: JsApiItem | null = useMemo(
    () => (selectedApiId ? allApis.find((a) => a.id === selectedApiId) ?? null : null),
    [allApis, selectedApiId],
  );

  const filteredMajorGroups: readonly JsMajorGroup[] = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeLibrary.majorGroups;

    const out: JsMajorGroup[] = [];
    for (const major of activeLibrary.majorGroups) {
      const matchedGroups = major.groups
        .map((grp) => ({
          ...grp,
          items: grp.items.filter(
            (item) =>
              item.name.toLowerCase().includes(q) ||
              item.title.toLowerCase().includes(q) ||
              item.summary.toLowerCase().includes(q) ||
              item.subpath.toLowerCase().includes(q) ||
              item.kind.toLowerCase().includes(q),
          ),
        }))
        .filter((grp) => grp.items.length > 0);

      if (matchedGroups.length > 0) {
        out.push({ ...major, groups: matchedGroups });
      }
    }
    return out;
  }, [activeLibrary, searchQuery]);

  const togglePillar = (pillarId: string) => {
    setExpandedPillars((prev) => ({ ...prev, [pillarId]: !prev[pillarId] }));
  };

  const selectLibrary = (libId: string) => {
    setSelectedLibraryId(libId);
    setSelectedApiId(null);
    setSearchQuery('');
  };

  return {
    libraries: LIBRARIES,
    activeLibrary,
    allApis,
    selectedApi,
    selectedApiId,
    setSelectedApiId,
    searchQuery,
    setSearchQuery,
    expandedPillars,
    togglePillar,
    selectLibrary,
    filteredMajorGroups,
  };
}
