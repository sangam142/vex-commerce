export type Theme = 'dark' | 'light';

const KEY = 'vex_theme';
const listeners = new Set<(t: Theme) => void>();

export function getTheme(): Theme {
  const stored = localStorage.getItem(KEY);
  return stored === 'light' ? 'light' : 'dark';
}

/** Reflects the theme onto <html data-theme> so the CSS variables/overrides apply. */
export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

/** Call once, as early as possible, to avoid a flash of the wrong theme. */
export function applyStoredTheme(): void {
  applyTheme(getTheme());
}

export function setTheme(theme: Theme): void {
  localStorage.setItem(KEY, theme);
  applyTheme(theme);
  listeners.forEach((fn) => fn(theme));
}

export function toggleTheme(): Theme {
  const next: Theme = getTheme() === 'dark' ? 'light' : 'dark';
  setTheme(next);
  return next;
}

export function onThemeChange(fn: (t: Theme) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
