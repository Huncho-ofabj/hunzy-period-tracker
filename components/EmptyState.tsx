import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Text, View } from 'react-native';
import { colors, spacing, typography } from '../constants/theme';

export function EmptyState({ title, description, icon = 'wind' }: { title: string; description: string; icon?: keyof typeof Feather.glyphMap }) {
  return <View style={{ alignItems: 'center', padding: spacing.xl }}>
    <Feather name={icon} size={27} color={colors.plum} />
    <Text style={{ ...typography.label, marginTop: spacing.md }}>{title}</Text>
    <Text style={{ ...typography.small, color: colors.muted, textAlign: 'center', marginTop: spacing.xs }}>{description}</Text>
  </View>;
}
