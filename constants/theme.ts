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
  background: '#FFFFFF',
  surface: '#F7F2EE',
  elevated: '#FFFFFF',
  ink: '#382820',
  muted: '#75665F',
  plum: '#815743',
  plumDark: '#684431',
  blush: '#F5B8CC',
  rose: '#A84F6C',
  sage: '#DCE9DF',
  sageDark: '#3F654F',
  lavender: '#F1E9EF',
  line: '#E8DED7',
  amber: '#95621D',
  danger: '#A23D45',
  overlay: 'rgba(35, 25, 20, 0.48)',
};

export const darkColors: ThemeColors = {
  background: '#171311',
  surface: '#241D19',
  elevated: '#30251F',
  ink: '#FFF7F2',
  muted: '#C1AEA3',
  plum: '#D0A58C',
  plumDark: '#E0B89F',
  blush: '#583A43',
  rose: '#F0A9C2',
  sage: '#304337',
  sageDark: '#B0D0B8',
  lavender: '#3B3039',
  line: '#44352D',
  amber: '#F0C27A',
  danger: '#FF9A9D',
  overlay: 'rgba(0, 0, 0, 0.68)',
};

export const spacing = { xs: 6, sm: 10, md: 16, lg: 22, xl: 28, xxl: 40 } as const;
export const radius = { sm: 12, md: 18, lg: 26, pill: 999 } as const;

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
