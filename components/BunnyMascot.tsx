import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '../store/ThemeContext';

export function BunnyMascot({ size = 88 }: { size?: number }) {
  const { colors } = useTheme();
  const earWidth = size * 0.18;
  const earHeight = size * 0.42;
  return (
    <View accessibilityLabel="HUNZY bunny mascot" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'flex-end' }}>
      <View style={{ position: 'absolute', top: 0, left: size * 0.21, width: earWidth, height: earHeight, borderRadius: earWidth, backgroundColor: colors.blush, transform: [{ rotate: '-8deg' }], borderWidth: 1, borderColor: colors.line }} />
      <View style={{ position: 'absolute', top: 0, right: size * 0.21, width: earWidth, height: earHeight, borderRadius: earWidth, backgroundColor: colors.blush, transform: [{ rotate: '8deg' }], borderWidth: 1, borderColor: colors.line }} />
      <View style={{ width: size * 0.72, height: size * 0.62, borderRadius: size * 0.31, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.rose, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', width: size * 0.28, justifyContent: 'space-between', marginBottom: size * 0.04 }}>
          <View style={{ width: size * 0.055, height: size * 0.055, borderRadius: size * 0.03, backgroundColor: colors.ink }} />
          <View style={{ width: size * 0.055, height: size * 0.055, borderRadius: size * 0.03, backgroundColor: colors.ink }} />
        </View>
        <Text style={{ color: colors.rose, fontSize: size * 0.13, fontWeight: '700' }}>3</Text>
      </View>
    </View>
  );
}
