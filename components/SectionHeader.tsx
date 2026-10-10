import React from 'react';
import { Text, View } from 'react-native';
import { colors, spacing, typography } from '../constants/theme';

export function SectionHeader({ title, detail }: { title: string; detail?: string }) {
  return <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: spacing.lg, marginBottom: spacing.sm }}>
    <Text style={typography.heading}>{title}</Text>
    {detail && <Text style={{ ...typography.caption, color: colors.muted }}>{detail}</Text>}
  </View>;
}
