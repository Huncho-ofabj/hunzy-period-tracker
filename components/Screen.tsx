import React from 'react';
import { ScrollView, StyleProp, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { spacing } from '../constants/theme';
import { useTheme } from '../store/ThemeContext';

interface Props extends React.PropsWithChildren {
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

export function Screen({ children, scroll = true, style, contentContainerStyle }: Props) {
  const { colors } = useTheme();
  return <SafeAreaView style={[{ flex: 1, backgroundColor: colors.background }, style]} edges={['top']}>
    {scroll
      ? <ScrollView contentContainerStyle={[{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl }, contentContainerStyle]} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      : <View style={[{ flex: 1 }, contentContainerStyle]}>{children}</View>}
  </SafeAreaView>;
}
