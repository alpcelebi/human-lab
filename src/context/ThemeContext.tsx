import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type ColorSchemePreference = 'light dark' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'human_lab_color_scheme';

interface ThemeContextValue {
  scheme: ColorSchemePreference;
  resolvedTheme: ResolvedTheme;
  setScheme: (next: ColorSchemePreference) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredScheme(): ColorSchemePreference {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'light dark') {
      return raw;
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return 'light dark';
}

function getSystemDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function applyMetaColorScheme(scheme: ColorSchemePreference): void {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = scheme;
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [scheme, setSchemeState] = useState<ColorSchemePreference>(() => readStoredScheme());
  const [systemDark, setSystemDark] = useState<boolean>(() => getSystemDark());

  useEffect(() => {
    applyMetaColorScheme(scheme);
  }, [scheme]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => {
      setSystemDark(e.matches);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        const next = e.newValue;
        if (next === 'light' || next === 'dark' || next === 'light dark') {
          setSchemeState(next);
        } else {
          setSchemeState('light dark');
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const resolvedTheme: ResolvedTheme = useMemo(() => {
    if (scheme === 'light') return 'light';
    if (scheme === 'dark') return 'dark';
    return systemDark ? 'dark' : 'light';
  }, [scheme, systemDark]);

  const setScheme = useCallback((next: ColorSchemePreference) => {
    setSchemeState(next);
    try {
      if (next === 'light dark') {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, next);
      }
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    const target: ResolvedTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
    const systemPreference: ResolvedTheme = systemDark ? 'dark' : 'light';
    if (target === systemPreference) {
      setScheme('light dark');
    } else {
      setScheme(target);
    }
  }, [resolvedTheme, systemDark, setScheme]);

  const value = useMemo(
    () => ({ scheme, resolvedTheme, setScheme, toggleTheme }),
    [scheme, resolvedTheme, setScheme, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
