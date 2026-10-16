import React from 'react';
import { Switch, Text, View } from 'react-native';
import { spacing } from '../constants/theme';
import { useTheme } from '../store/ThemeContext';

export function Toggle({ title, description, value, onValueChange }: { title: string; description?: string; value: boolean; onValueChange: (value: boolean) => void }) {
  const { colors, typography } = useTheme();
  return <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.md, gap: spacing.md }}>
    <View style={{ flex: 1 }}>
      <Text style={typography.label}>{title}</Text>
      {description && <Text style={{ ...typography.caption, marginTop: 3 }}>{description}</Text>}
    </View>
    <Switch value={value} onValueChange={onValueChange} trackColor={{ false: colors.line, true: colors.plum }} thumbColor={colors.surface} accessibilityLabel={title} />
  </View>;
}
