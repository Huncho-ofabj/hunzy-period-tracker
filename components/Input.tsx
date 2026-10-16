import React from 'react';
import { Text, TextInput, TextInputProps, View } from 'react-native';
import { radius, spacing } from '../constants/theme';
import { useTheme } from '../store/ThemeContext';

export function Input({ label, multiline, style, ...props }: TextInputProps & { label: string }) {
  const { colors, typography } = useTheme();
  return <View style={{ marginBottom: spacing.md }}>
    <Text style={{ ...typography.label, marginBottom: spacing.xs }}>{label}</Text>
    <TextInput {...props} accessibilityLabel={label} multiline={multiline} placeholderTextColor={colors.muted} style={[{
      ...typography.body, minHeight: multiline ? 104 : 52, paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
      borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.surface,
      textAlignVertical: multiline ? 'top' : 'center',
    }, style]} />
  </View>;
}
