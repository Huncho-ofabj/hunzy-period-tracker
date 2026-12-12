import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Header } from '../../components/Header';
import { Screen } from '../../components/Screen';
import { SectionHeader } from '../../components/SectionHeader';
import { spacing } from '../../constants/theme';
import { useTheme } from '../../store/ThemeContext';

export default function SelfCareScreen() {
  const router = useRouter();
  const { colors, typography } = useTheme();
  return <Screen>
    <Header title="Self care" subtitle="A softer moment for you" />
    <Card style={{ padding: spacing.lg, backgroundColor: colors.blush, borderColor: colors.blush }}>
      <View style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface }}>
        <Feather name="heart" size={22} color={colors.plum} />
      </View>
      <Text style={{ ...typography.heading, marginTop: spacing.md }}>Small care still counts</Text>
      <Text style={{ ...typography.body, color: colors.muted, marginTop: spacing.xs }}>
        You can pause, rest, or ask for support. There is no perfect way to care for yourself.
      </Text>
    </Card>
    <SectionHeader title="A gentle reminder" />
    <Card style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}>
      <Feather name="sun" size={18} color={colors.plum} />
      <Text style={{ ...typography.small, color: colors.muted, flex: 1 }}>
        Take one comfortable breath and notice what would feel kind to your body right now.
      </Text>
    </Card>
    <Button title="Check in with yourself" icon="plus" onPress={() => router.push('/(tabs)/log')} style={{ marginTop: spacing.lg }} />
  </Screen>;
}
