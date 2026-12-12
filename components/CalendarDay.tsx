import React from 'react';
import { Pressable, Text, View, ViewStyle } from 'react-native';
import { radius } from '../constants/theme';
import { useTheme } from '../store/ThemeContext';

export function CalendarDay({ day, selected, today, period, predicted, fertile, future, cycleDay, onPress, style }: { day: number; selected: boolean; today: boolean; period: boolean; predicted: boolean; fertile?: boolean; future: boolean; cycleDay?: number; onPress: () => void; style?: ViewStyle }) {
  const { colors, typography } = useTheme();
  const backgroundColor = selected ? colors.plum : period ? colors.rose : predicted ? colors.blush : fertile ? colors.sage : 'transparent';
  const foreground = selected || period ? colors.surface : colors.ink;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${day}${today ? ', today' : ''}${cycleDay ? `, cycle day ${cycleDay}` : ''}${period ? ', period day' : ''}${predicted ? ', estimated period' : ''}${fertile ? ', approximate fertile window' : ''}`} accessibilityState={{ selected }} onPress={onPress} style={({ pressed }) => [{
    height: 52, flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, backgroundColor,
    borderWidth: today && !selected && !period ? 1 : 0, borderColor: colors.plum, opacity: pressed ? 0.75 : 1,
  }, style]}>
    <Text style={{ ...typography.small, color: foreground, fontWeight: selected || today ? '700' : '400', lineHeight: 19 }}>{day}</Text>
    {cycleDay !== undefined && <Text style={{ fontSize: 9, lineHeight: 12, color: selected || period ? colors.surface : colors.muted }}>{cycleDay}</Text>}
    {future && predicted && !period && <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: selected ? colors.surface : colors.rose, position: 'absolute', bottom: 4 }} />}
  </Pressable>;
}
