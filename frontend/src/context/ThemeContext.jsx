import { createContext, useCallback, useContext, useEffect, useState } from 'react';

/**
 * Theme system — light / dark with persistence + system-preference fallback.
 *
 * The active theme is reflected on <html data-theme="light|dark">, which all
 * CSS variables key off. An inline script in index.html sets the same attribute
 * before first paint to avoid a flash of the wrong theme; this provider keeps
 * React state in sync and persists the choice to localStorage.
 */

const ThemeContext = createContext(null);
const STORAGE_KEY = 'theme';

function getInitialTheme() {
  if (typeof window === 'undefined') return 'light';
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    /* localStorage may be unavailable (private mode, etc.) */
  }
  // Default to light for new visitors (a saved choice above always wins).
  return 'light';
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* ignore persistence failures */
    }
  }, [theme]);

  const toggle = useCallback(
    () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
    []
  );

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

/** Access the theme API. Must be used within a ThemeProvider. */
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
