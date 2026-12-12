import React from 'react';
import { BlurTargetView, BlurView } from 'expo-blur';
import { Platform, StyleProp, StyleSheet, View, ViewProps, ViewStyle } from 'react-native';
import { useRef } from 'react';
import { useTheme } from '../store/ThemeContext';
import { radius, spacing } from '../constants/theme';

interface Props extends ViewProps {
  intensity?: number;
  style?: StyleProp<ViewStyle>;
}

export function Glass({ children, intensity = 38, style, ...props }: Props) {
  const { mode, colors } = useTheme();
  const blurTarget = useRef<View | null>(null);
  return (
    <View
      {...props}
      style={[
        {
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: mode === 'dark' ? 'rgba(255,255,255,0.10)' : 'rgba(214,36,110,0.14)',
          backgroundColor: mode === 'dark' ? 'rgba(43,23,33,0.54)' : 'rgba(255,255,255,0.54)',
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <BlurTargetView ref={blurTarget} pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]} />
        <View style={{ position: 'absolute', top: -30, right: -24, width: 110, height: 110, borderRadius: 55, backgroundColor: colors.blush, opacity: 0.8 }} />
      </BlurTargetView>
      <BlurView
        pointerEvents="none"
        blurTarget={blurTarget}
        blurMethod={Platform.OS === 'android' ? 'dimezisBlurViewSdk31Plus' : undefined}
        tint={mode === 'dark' ? 'dark' : 'light'}
        intensity={intensity}
        style={StyleSheet.absoluteFill}
      />
      <View style={{ padding: spacing.md }}>{children}</View>
    </View>
  );
}
