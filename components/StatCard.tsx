import React from 'react';
import { Text, View } from 'react-native';
import { radius, spacing } from '../constants/theme';
import { useTheme } from '../store/ThemeContext';

export function StatCard({ value, label, icon, tint }: { value: string; label: string; icon: string; tint?: string }) {
  const { colors, typography } = useTheme();
  const iconTint = tint ?? colors.blush;
  return <View style={{ flex: 1, minHeight: 128, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: spacing.md }}>
    <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: iconTint, marginBottom: spacing.sm }}><Text style={{ fontSize: 17 }}>{icon}</Text></View>
    <Text style={{ fontSize: 26, fontWeight: '600', color: colors.ink }}>{value}</Text>
    <Text style={{ ...typography.caption, marginTop: 3 }}>{label}</Text>
  </View>;
}
