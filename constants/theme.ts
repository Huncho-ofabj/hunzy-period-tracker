export const colors = {
  background: '#FBF8F5',
  surface: '#FFFFFF',
  ink: '#302B32',
  muted: '#837B84',
  plum: '#704D67',
  plumDark: '#55374E',
  blush: '#F3E6E8',
  rose: '#C77F83',
  sage: '#DCE8DF',
  sageDark: '#547160',
  lavender: '#E9E5F1',
  line: '#EEE8E7',
  amber: '#D5A26A',
  danger: '#A54E56',
  overlay: 'rgba(48,43,50,0.42)',
};

export const spacing = { xs: 6, sm: 10, md: 16, lg: 22, xl: 28, xxl: 40 } as const;
export const radius = { sm: 12, md: 18, lg: 26, pill: 999 } as const;
export const typography = {
  brand: { fontSize: 30, lineHeight: 36, fontWeight: '700' as const, letterSpacing: -1.2 },
  display: { fontSize: 38, lineHeight: 44, fontWeight: '600' as const, letterSpacing: -1.3, color: colors.ink },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '600' as const, letterSpacing: -0.7, color: colors.ink },
  heading: { fontSize: 19, lineHeight: 25, fontWeight: '600' as const, color: colors.ink },
  body: { fontSize: 16, lineHeight: 24, color: colors.ink },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' as const, color: colors.ink },
  small: { fontSize: 14, lineHeight: 20, color: colors.ink },
  caption: { fontSize: 12, lineHeight: 17, color: colors.muted },
  eyebrow: { fontSize: 11, lineHeight: 16, fontWeight: '700' as const, letterSpacing: 1.4 },
  tabLabel: { fontSize: 11, lineHeight: 14, fontWeight: '500' as const },
} as const;
