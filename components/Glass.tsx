import React from 'react';
import { BlurView } from 'expo-blur';
import { StyleProp, ViewProps, ViewStyle } from 'react-native';
import { useTheme } from '../store/ThemeContext';
import { radius, spacing } from '../constants/theme';

interface Props extends ViewProps {
  intensity?: number;
  style?: StyleProp<ViewStyle>;
}

export function Glass({ children, intensity = 38, style, ...props }: Props) {
  const { mode, colors } = useTheme();
  return (
    <BlurView
      {...props}
      tint={mode === 'dark' ? 'dark' : 'light'}
      intensity={intensity}
      style={[
        {
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: mode === 'dark' ? 'rgba(255,255,255,0.10)' : 'rgba(214,36,110,0.14)',
          backgroundColor: mode === 'dark' ? 'rgba(43,23,33,0.72)' : 'rgba(255,255,255,0.72)',
          padding: spacing.md,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {children}
    </BlurView>
  );
}
