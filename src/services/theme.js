export const VALID_THEME_MODES = new Set(['light', 'dark', 'system']);

export function normalizeThemeMode(value) {
  return VALID_THEME_MODES.has(value) ? value : 'system';
}

export function getSystemPrefersDark() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function resolveEffectiveTheme(mode) {
  const normalized = normalizeThemeMode(mode);
  if (normalized === 'system') {
    return getSystemPrefersDark() ? 'dark' : 'light';
  }
  return normalized;
}

export function applyResolvedThemeToDocument(mode) {
  if (typeof document === 'undefined') return 'light';
  const effective = resolveEffectiveTheme(mode);
  document.documentElement.setAttribute('data-theme', effective);
  document.documentElement.setAttribute('data-theme-mode', normalizeThemeMode(mode));
  return effective;
}
