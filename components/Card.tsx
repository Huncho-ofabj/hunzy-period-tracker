import React from 'react';
import { View, ViewProps } from 'react-native';
import { radius, spacing } from '../constants/theme';
import { useTheme } from '../store/ThemeContext';

export function Card({ children, style, ...props }: ViewProps) {
  const { colors } = useTheme();
  return <View {...props} style={[{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.line }, style]}>{children}</View>;
}
