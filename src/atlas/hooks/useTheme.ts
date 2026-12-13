import { useEffect, useState } from 'react';

export type AtlasThemeMode = 'light' | 'dark';

export function useTheme(): {
  mode: AtlasThemeMode;
  toggleMode: () => void;
  setMode: (m: AtlasThemeMode) => void;
} {
  const [mode, setMode] = useState<AtlasThemeMode>(() => {
    if (typeof window === 'undefined') return 'light';
    const saved = window.localStorage.getItem('jsatlas-theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('jsatlas-theme', mode);
    } catch {
      // Ignore storage quota / iframe restrictions
    }
  }, [mode]);

  return {
    mode,
    setMode,
    toggleMode: () => setMode((prev) => (prev === 'light' ? 'dark' : 'light')),
  };
}
