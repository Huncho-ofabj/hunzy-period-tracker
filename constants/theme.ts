export interface ThemeColors {
  background: string;
  surface: string;
  elevated: string;
  ink: string;
  muted: string;
  plum: string;
  plumDark: string;
  blush: string;
  rose: string;
  sage: string;
  sageDark: string;
  lavender: string;
  line: string;
  amber: string;
  danger: string;
  overlay: string;
}

export const lightColors: ThemeColors = {
  background: '#FFF7FA',
  surface: '#FFFFFF',
  elevated: '#FFFFFF',
  ink: '#3A1D2A',
  muted: '#795D69',
  plum: '#D6246E',
  plumDark: '#A81750',
  blush: '#FFE2EE',
  rose: '#E84A86',
  sage: '#DCE9DF',
  sageDark: '#3F654F',
  lavender: '#F6E8F0',
  line: '#F2CCD9',
  amber: '#95621D',
  danger: '#A23D45',
  overlay: 'rgba(58, 29, 42, 0.48)',
};

export const darkColors: ThemeColors = {
  background: '#1B1016',
  surface: '#2B1721',
  elevated: '#38202B',
  ink: '#FFF7FA',
  muted: '#DFC2CE',
  plum: '#FF5C9E',
  plumDark: '#FF85B6',
  blush: '#4A2435',
  rose: '#FF85B6',
  sage: '#304337',
  sageDark: '#B0D0B8',
  lavender: '#432338',
  line: '#60384A',
  amber: '#F0C27A',
  danger: '#FF9A9D',
  overlay: 'rgba(0, 0, 0, 0.68)',
};

export const spacing = { xs: 6, sm: 10, md: 16, lg: 22, xl: 28, xxl: 40 } as const;
export const radius = { sm: 12, md: 18, lg: 26, pill: 999 } as const;
export const wideLayoutBreakpoint = 600;
export const appContentMaxWidth = 480;

export function createTypography(colors: ThemeColors) {
  return {
    brand: { fontSize: 30, lineHeight: 36, fontWeight: '700' as const, letterSpacing: -1.2, color: colors.plum },
    display: { fontSize: 38, lineHeight: 44, fontWeight: '600' as const, letterSpacing: -1.3, color: colors.ink },
    title: { fontSize: 28, lineHeight: 34, fontWeight: '600' as const, letterSpacing: -0.7, color: colors.ink },
    heading: { fontSize: 19, lineHeight: 25, fontWeight: '600' as const, color: colors.ink },
    body: { fontSize: 16, lineHeight: 24, color: colors.ink },
    label: { fontSize: 14, lineHeight: 20, fontWeight: '600' as const, color: colors.ink },
    small: { fontSize: 14, lineHeight: 20, color: colors.ink },
    caption: { fontSize: 12, lineHeight: 17, color: colors.muted },
    eyebrow: { fontSize: 11, lineHeight: 16, fontWeight: '700' as const, letterSpacing: 1.4 },
    tabLabel: { fontSize: 11, lineHeight: 14, fontWeight: '500' as const },
  };
}
