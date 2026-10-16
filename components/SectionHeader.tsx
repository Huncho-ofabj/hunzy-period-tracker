import React from 'react';
import { Text, View } from 'react-native';
import { spacing } from '../constants/theme';
import { useTheme } from '../store/ThemeContext';

export function SectionHeader({ title, detail }: { title: string; detail?: string }) {
  const { colors, typography } = useTheme();
  return <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: spacing.lg, marginBottom: spacing.sm }}>
    <Text style={typography.heading}>{title}</Text>
    {detail && <Text style={{ ...typography.caption, color: colors.muted }}>{detail}</Text>}
  </View>;
}
