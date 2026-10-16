import React from 'react';
import { View } from 'react-native';
import { radius } from '../constants/theme';
import { useTheme } from '../store/ThemeContext';

export function ProgressIndicator({ progress }: { progress: number }) {
  const { colors } = useTheme();
  return <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }} style={{ height: 4, marginTop: 20, borderRadius: radius.pill, backgroundColor: colors.line, overflow: 'hidden' }}>
    <View style={{ height: '100%', width: `${Math.round(progress * 100)}%`, borderRadius: radius.pill, backgroundColor: colors.plum }} />
  </View>;
}
