import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Modal, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { appContentMaxWidth, radius, spacing, wideLayoutBreakpoint } from '../constants/theme';
import { useTheme } from '../store/ThemeContext';

export function BottomSheet({ visible, title, onClose, children }: React.PropsWithChildren<{ visible: boolean; title: string; onClose: () => void }>) {
  const { colors, typography } = useTheme();
  const { width } = useWindowDimensions();
  const sheetWidthStyle = width > wideLayoutBreakpoint
    ? { width: '100%' as const, maxWidth: appContentMaxWidth, alignSelf: 'center' as const }
    : {};
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close sheet" onPress={onClose} style={{ flex: 1 }} />
      <View style={[{ backgroundColor: colors.background, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.lg, paddingBottom: spacing.xxl }, sheetWidthStyle]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg }}>
          <Text style={typography.heading}>{title}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={12}><Feather name="x" size={22} color={colors.ink} /></Pressable>
        </View>
        {children}
      </View>
    </View>
  </Modal>;
}
