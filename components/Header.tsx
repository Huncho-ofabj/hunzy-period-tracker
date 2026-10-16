import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { spacing } from '../constants/theme';
import { useTheme } from '../store/ThemeContext';

export function Header({ title, subtitle, action }: { title: string; subtitle?: string; action?: { icon: keyof typeof Feather.glyphMap; onPress: () => void; label: string } }) {
  const { colors, typography } = useTheme();
  return <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg }}>
    <View style={{ flex: 1 }}>
      {subtitle && <Text style={{ ...typography.caption, color: colors.plum, marginBottom: 4 }}>{subtitle.toUpperCase()}</Text>}
      <Text style={typography.title} accessibilityRole="header">{title}</Text>
    </View>
    {action && <Pressable accessibilityRole="button" accessibilityLabel={action.label} onPress={action.onPress} hitSlop={12} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line }}>
      <Feather name={action.icon} size={19} color={colors.plum} />
    </Pressable>}
  </View>;
}

export function BackHeader({ title }: { title: string }) {
  const router = useRouter();
  const { colors, typography } = useTheme();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg }}>
    <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} hitSlop={10}><Feather name="arrow-left" size={23} color={colors.ink} /></Pressable>
    <Text style={typography.heading}>{title}</Text>
  </View>;
}
