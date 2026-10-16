import type { Appearance, AppSettings } from '../types';

export type ResolvedTheme = 'light' | 'dark';

export function resolveThemeMode(
  preference: Appearance | undefined,
  systemColorScheme: 'light' | 'dark' | 'unspecified' | null | undefined,
): ResolvedTheme {
  if (preference === 'light' || preference === 'dark') return preference;
  return systemColorScheme === 'dark' ? 'dark' : 'light';
}

export function mergeAppearancePreference(
  settings: AppSettings,
  appearance: Appearance,
): AppSettings {
  return { ...settings, appearance };
}
