import type { ResolvedTheme, ThemeMode } from '../types';

export function resolveTheme(theme: ThemeMode = 'light'): ResolvedTheme {
  if (theme !== 'system') return theme;
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(root: HTMLElement, theme: ThemeMode): ResolvedTheme {
  const resolved = resolveTheme(theme);
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
  return resolved;
}

export function watchSystemTheme(callback: (theme: ResolvedTheme) => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => undefined;
  const query = window.matchMedia('(prefers-color-scheme: dark)');
  const handler = () => callback(query.matches ? 'dark' : 'light');
  query.addEventListener('change', handler);
  return () => query.removeEventListener('change', handler);
}
