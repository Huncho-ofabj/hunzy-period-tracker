import React from 'react';
import { Pressable, Text, View, ViewStyle } from 'react-native';
import { colors, radius, typography } from '../constants/theme';

export function CalendarDay({ day, selected, today, period, predicted, future, onPress, style }: { day: number; selected: boolean; today: boolean; period: boolean; predicted: boolean; future: boolean; onPress: () => void; style?: ViewStyle }) {
  const backgroundColor = selected ? colors.plum : period ? colors.rose : predicted ? colors.blush : 'transparent';
  const foreground = selected || period ? colors.surface : colors.ink;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${day}${today ? ', today' : ''}${period ? ', period day' : ''}${predicted ? ', estimated period' : ''}`} accessibilityState={{ selected }} onPress={onPress} style={({ pressed }) => [{
    height: 44, flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, backgroundColor,
    borderWidth: today && !selected && !period ? 1 : 0, borderColor: colors.plum, opacity: pressed ? 0.75 : 1,
  }, style]}>
    <Text style={{ ...typography.small, color: foreground, fontWeight: selected || today ? '700' : '400' }}>{day}</Text>
    {future && predicted && !period && <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: selected ? colors.surface : colors.rose, position: 'absolute', bottom: 4 }} />}
  </Pressable>;
}
