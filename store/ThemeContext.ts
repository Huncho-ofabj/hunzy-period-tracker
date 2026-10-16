import { createContext, useContext } from 'react';
import type { ThemeColors } from '../constants/theme';

export interface AppTheme {
  mode: 'light' | 'dark';
  colors: ThemeColors;
  typography: ReturnType<typeof import('../constants/theme').createTypography>;
}

export const ThemeContext = createContext<AppTheme | null>(null);

export function useTheme(): AppTheme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used inside AppProvider');
  return theme;
}
