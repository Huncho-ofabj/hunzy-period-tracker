import React from 'react';
import { View, ViewProps } from 'react-native';
import { colors, radius, spacing } from '../constants/theme';

export function Card({ children, style, ...props }: ViewProps) {
  return <View {...props} style={[{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.line }, style]}>{children}</View>;
}
