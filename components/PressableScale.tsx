import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Animated, Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';

interface Props extends PressableProps {
  children: React.ReactNode;
  scale?: number;
  haptic?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function PressableScale({ children, scale = 0.97, haptic = true, style, onPress, ...props }: Props) {
  const [scaleValue] = useState(() => new Animated.Value(1));

  const animateTo = (value: number) => {
    Animated.spring(scaleValue, {
      toValue: value,
      useNativeDriver: true,
      speed: 28,
      bounciness: 4,
    }).start();
  };

  return (
    <Pressable
      {...props}
      onPress={(event) => {
        if (haptic) void Haptics.selectionAsync();
        onPress?.(event);
      }}
      onPressIn={(event) => {
        animateTo(scale);
        props.onPressIn?.(event);
      }}
      onPressOut={(event) => {
        animateTo(1);
        props.onPressOut?.(event);
      }}
      style={style}
    >
      <Animated.View style={{ transform: [{ scale: scaleValue }] }}>
        {children}
      </Animated.View>
    </Pressable>
  );
}
