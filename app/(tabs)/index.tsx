import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Header } from '../../components/Header';
import { Screen } from '../../components/Screen';
import { SectionHeader } from '../../components/SectionHeader';
import { colors, radius, spacing, typography } from '../../constants/theme';
import { useApp } from '../../store/AppContext';
import { addDays, dateFromKey, dateLabel, dayDifference, formatDateInput } from '../../utils/dates';

export default function HomeScreen() {
  const router = useRouter();
  const { data } = useApp();
  const profile = data.profile;
  if (!profile) return null;

  const today = new Date();
  const todayKey = formatDateInput(today);
  const cycleDay = dayDifference(dateFromKey(profile.lastPeriodStart), today) + 1;
  const nextPeriod = addDays(dateFromKey(profile.lastPeriodStart), profile.cycleLength);
  const latestLog = data.logs[todayKey];
  const recentSymptoms = latestLog?.symptoms ?? [];
  const logToday = () => router.push({ pathname: '/(tabs)/log', params: { date: todayKey } });

  return <Screen>
    <Header title="Good to see you" subtitle={dateLabel(today, { weekday: 'long', month: 'long', day: 'numeric' })} action={{ icon: 'user', label: 'Open profile', onPress: () => router.push('/(tabs)/profile') }} />

    <Card style={{ padding: spacing.lg, backgroundColor: colors.blush, borderColor: colors.blush }}>
      <Text style={{ ...typography.eyebrow, color: colors.plum }}>YOUR CYCLE</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing.md }}>
        <View style={{ width: 114, height: 114, borderRadius: 57, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 8, borderColor: '#E5CFD6' }}>
          <Text style={{ fontSize: 36, fontWeight: '600', color: colors.plumDark }}>{Math.max(1, cycleDay)}</Text>
          <Text style={typography.caption}>cycle day</Text>
        </View>
        <View style={{ flex: 1, marginLeft: spacing.lg }}>
          <Text style={{ ...typography.heading, fontSize: 21 }}>A moment for you</Text>
          <Text style={{ ...typography.small, color: colors.muted, marginTop: spacing.xs }}>Every cycle is different. Check in with yourself today.</Text>
        </View>
      </View>
      <View style={{ height: 1, backgroundColor: '#E6D5D8', marginVertical: spacing.md }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Feather name="calendar" size={17} color={colors.plum} />
        <Text style={{ ...typography.small, flex: 1 }}>Estimated next period</Text>
        <Text style={{ ...typography.label, color: colors.plumDark }}>{dateLabel(nextPeriod, { month: 'short', day: 'numeric' })}</Text>
      </View>
      <Text style={{ ...typography.caption, marginTop: spacing.xs }}>A simple estimate based on your typical cycle length.</Text>
    </Card>

    <Button title={latestLog ? 'Update today’s log' : 'Log how you feel'} icon="plus" onPress={logToday} style={{ marginTop: spacing.md }} />

    <SectionHeader title="Today, at a glance" detail={latestLog ? 'Your check-in' : 'A fresh start'} />
    <Card>
      {latestLog ? <View style={{ gap: spacing.sm }}>
        <SummaryRow label="Mood" value={latestLog.mood ?? 'Not noted'} />
        <SummaryRow label="Symptoms" value={latestLog.symptoms.length ? latestLog.symptoms.map((value) => value.replace(/^./, (letter) => letter.toUpperCase())).join(', ') : 'None noted'} />
        <SummaryRow label="Period" value={latestLog.period ? `Logged${latestLog.flow ? ` · ${latestLog.flow} flow` : ''}` : 'Not logged'} />
      </View> : <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' }}><Feather name="heart" size={19} color={colors.sageDark} /></View>
        <Text style={{ ...typography.small, color: colors.muted, flex: 1 }}>Your day is yours. Add a quick check-in whenever you’re ready.</Text>
      </View>}
      {recentSymptoms.length > 0 && <Text style={{ ...typography.caption, color: colors.plum, marginTop: spacing.md }}>Thanks for checking in with yourself.</Text>}
    </Card>

    <SectionHeader title="A gentle reminder" />
    <Card style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, backgroundColor: '#F0EEE8' }}>
      <Feather name="feather" size={20} color={colors.sageDark} />
      <View style={{ flex: 1 }}>
        <Text style={typography.label}>Your patterns take time</Text>
        <Text style={{ ...typography.small, color: colors.muted, marginTop: 4 }}>A few small check-ins can help you notice what feels typical for you.</Text>
      </View>
    </Card>
    <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/calendar')} style={{ paddingVertical: spacing.lg, alignItems: 'center' }}>
      <Text style={{ ...typography.label, color: colors.plum }}>View your calendar  →</Text>
    </Pressable>
  </Screen>;
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}>
    <Text style={{ ...typography.caption, width: 72 }}>{label}</Text>
    <Text style={{ ...typography.small, flex: 1 }}>{value}</Text>
  </View>;
}
