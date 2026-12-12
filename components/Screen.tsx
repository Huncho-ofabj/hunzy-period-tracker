import React from 'react';
import { ScrollView, StyleProp, useWindowDimensions, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { appContentMaxWidth, spacing, wideLayoutBreakpoint } from '../constants/theme';
import { useTheme } from '../store/ThemeContext';

interface Props extends React.PropsWithChildren {
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

export function Screen({ children, scroll = true, style, contentContainerStyle }: Props) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const isWide = width > wideLayoutBreakpoint;
  const scrollStyle = {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    ...(isWide
      ? {
        width: '100%' as const,
        maxWidth: appContentMaxWidth,
        alignSelf: 'center' as const,
      }
      : {}),
  };
  const centeredContentStyle = isWide
    ? {
      width: '100%' as const,
      maxWidth: appContentMaxWidth,
      alignSelf: 'center' as const,
    }
    : {};

  return <SafeAreaView style={[{ flex: 1, backgroundColor: colors.background }, style]} edges={['top']}>
    {scroll
      ? <ScrollView contentContainerStyle={[scrollStyle, contentContainerStyle]} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      : <View style={[{ flex: 1 }, centeredContentStyle, contentContainerStyle]}>{children}</View>}
  </SafeAreaView>;
}
