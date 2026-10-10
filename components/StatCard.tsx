import React from 'react';
import { Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../constants/theme';

export function StatCard({ value, label, icon, tint = colors.blush }: { value: string; label: string; icon: string; tint?: string }) {
  return <View style={{ flex: 1, minHeight: 128, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: spacing.md }}>
    <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: tint, marginBottom: spacing.sm }}><Text style={{ fontSize: 17 }}>{icon}</Text></View>
    <Text style={{ fontSize: 26, fontWeight: '600', color: colors.ink }}>{value}</Text>
    <Text style={{ ...typography.caption, marginTop: 3 }}>{label}</Text>
  </View>;
}
