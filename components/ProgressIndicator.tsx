import React from 'react';
import { View } from 'react-native';
import { colors, radius } from '../constants/theme';

export function ProgressIndicator({ progress }: { progress: number }) {
  return <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }} style={{ height: 4, marginTop: 20, borderRadius: radius.pill, backgroundColor: colors.line, overflow: 'hidden' }}>
    <View style={{ height: '100%', width: `${Math.round(progress * 100)}%`, borderRadius: radius.pill, backgroundColor: colors.plum }} />
  </View>;
}
