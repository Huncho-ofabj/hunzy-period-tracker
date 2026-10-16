import { Feather } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Pressable, Text, ViewStyle } from 'react-native';
import { radius, spacing } from '../constants/theme';
import { useTheme } from '../store/ThemeContext';

interface Props {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  icon?: keyof typeof Feather.glyphMap;
  style?: ViewStyle;
}

export function Button({ title, onPress, variant = 'primary', disabled, loading, icon, style }: Props) {
  const { colors, typography } = useTheme();
  const backgroundColor = variant === 'primary' ? colors.plum : variant === 'danger' ? colors.danger : variant === 'secondary' ? colors.blush : 'transparent';
  const textColor = variant === 'primary' || variant === 'danger' ? colors.surface : colors.plumDark;
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: disabled || loading }} disabled={disabled || loading} onPress={onPress} style={({ pressed }) => [{
    minHeight: 54, paddingHorizontal: spacing.lg, borderRadius: radius.pill, backgroundColor,
    borderWidth: variant === 'secondary' ? 1 : 0, borderColor: colors.line,
    opacity: disabled ? 0.5 : pressed ? 0.82 : 1, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: spacing.sm,
  }, style]}>
    {loading ? <ActivityIndicator color={textColor} /> : <>{icon && <Feather name={icon} size={17} color={textColor} />}<Text style={{ ...typography.label, color: textColor }}>{title}</Text></>}
  </Pressable>;
}
