import { useCallback, useState } from 'react';

// The app's four looks. The choice is saved under the same key the earlier version used, so it carries over.
export type ThemeId = 'liquid-glass' | 'glassmorphism' | 'neomorphism' | 'default';
const STORAGE_KEY = 'app-theme';

export const THEMES: { id: ThemeId; name: string; description: string }[] = [
  { id: 'liquid-glass', name: 'Liquid Glass', description: 'Dark glass over slowly moving color' },
  { id: 'glassmorphism', name: 'Glass', description: 'Frosted panels on a blue gradient' },
  { id: 'neomorphism', name: 'Soft UI', description: 'Soft shadows on light grey' },
  { id: 'default', name: 'Standard', description: 'Clean, light and simple' },
];

const isTheme = (value: unknown): value is ThemeId => THEMES.some(t => t.id === value);

function readTheme(): ThemeId {
  const current = document.documentElement.getAttribute('data-theme');
  if (isTheme(current)) return current;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isTheme(saved)) return saved;
  } catch {
    // Storage can be blocked; use the default.
  }
  return 'liquid-glass';
}

/** The current theme and a way to change it. index.html applies the saved one before first paint. */
export function useTheme() {
  const [theme, setThemeState] = useState<ThemeId>(readTheme);
  const setTheme = useCallback((next: ThemeId) => {
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not saved, but still applied for this visit.
    }
    setThemeState(next);
  }, []);
  return { theme, setTheme };
}
