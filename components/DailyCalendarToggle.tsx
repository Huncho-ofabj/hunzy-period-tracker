import React, { useRef, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { useTheme } from '../store/ThemeContext';

const TOGGLE_WIDTH = 126;
const SEGMENT_WIDTH = (TOGGLE_WIDTH - 2) / 2;

export function DailyCalendarToggle({ onCalendarPress }: { onCalendarPress: () => void }) {
  const { colors, typography } = useTheme();
  const [selected, setSelected] = useState<'daily' | 'calendar'>('daily');
  const position = useRef(new Animated.Value(0)).current;
  const hasNavigated = useRef(false);

  const openCalendar = () => {
    if (hasNavigated.current) return;
    hasNavigated.current = true;
    onCalendarPress();
  };

  const select = (next: 'daily' | 'calendar') => {
    if (next === selected) {
      if (next === 'calendar') openCalendar();
      return;
    }

    setSelected(next);
    Animated.spring(position, {
      toValue: next === 'daily' ? 0 : 1,
      useNativeDriver: true,
      speed: 26,
      bounciness: 3,
    }).start(({ finished }) => {
      if (finished && next === 'calendar') openCalendar();
    });
  };

  const translateX = position.interpolate({
    inputRange: [0, 1],
    outputRange: [3, SEGMENT_WIDTH + 3],
  });

  return <View
    accessibilityRole="radiogroup"
    accessibilityLabel="Home view"
    style={{
      width: TOGGLE_WIDTH,
      height: 38,
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: 19,
      borderWidth: 1,
      borderColor: colors.line,
      backgroundColor: colors.background,
      overflow: 'hidden',
    }}
  >
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        top: 2,
        width: SEGMENT_WIDTH - 2,
        height: 32,
        borderRadius: 16,
        backgroundColor: colors.plum,
        transform: [{ translateX }],
      }}
    />
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel="Daily"
      accessibilityState={{ selected: selected === 'daily' }}
      onPress={() => select('daily')}
      style={{ width: SEGMENT_WIDTH, height: 36, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text style={{ ...typography.caption, color: selected === 'daily' ? colors.surface : colors.ink, fontWeight: '700' }}>
        Daily
      </Text>
    </Pressable>
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel="Calendar"
      accessibilityState={{ selected: selected === 'calendar' }}
      onPress={() => select('calendar')}
      style={{ width: SEGMENT_WIDTH, height: 36, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text style={{ ...typography.caption, color: selected === 'calendar' ? colors.surface : colors.ink, fontWeight: '700' }}>
        Calendar
      </Text>
    </Pressable>
  </View>;
}
