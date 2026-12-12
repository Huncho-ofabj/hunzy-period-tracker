import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Header } from '../../components/Header';
import { Screen } from '../../components/Screen';
import { SectionHeader } from '../../components/SectionHeader';
import { spacing } from '../../constants/theme';
import { useApp } from '../../store/AppContext';
import { useTheme } from '../../store/ThemeContext';
import { dateFromKey, dateLabel, dayDifference, formatDateInput, parseDateInput } from '../../utils/dates';
import { SYMPTOM_CATALOGUE } from '../../services/dailyLogs';
import { analyzeWellbeing, dailyWellbeingInsight } from '../../utils/wellbeingAnalysis';
import { BunnyMascot } from '../../components/BunnyMascot';
import { Glass } from '../../components/Glass';

export default function HomeScreen() {
  const router = useRouter();
  const { data, cycleIntelligence } = useApp();
  const { colors, typography } = useTheme();
  const profile = data.profile;
  const today = new Date();
  const todayKey = formatDateInput(today);
  const wellbeingAnalysis = useMemo(
    () => analyzeWellbeing(data.logs, 30, today),
    [data.logs, todayKey],
  );
  if (!profile) return null;

  const latestStart = cycleIntelligence.history.validPeriodStarts.at(-1)
    ?? (parseDateInput(profile.lastPeriodStart) ? profile.lastPeriodStart : null);
  const cycleDay = latestStart
    ? dayDifference(dateFromKey(latestStart), today) + 1
    : null;
  const nextPeriod = cycleIntelligence.prediction.nextPeriodStart
    ? dateFromKey(cycleIntelligence.prediction.nextPeriodStart)
    : null;
  const latestLog = data.logs[todayKey];
  const recentSymptoms = latestLog?.symptoms ?? [];
  const dailyInsight = dailyWellbeingInsight(latestLog, wellbeingAnalysis);
  const logToday = () => router.push({ pathname: '/(tabs)/log', params: { date: todayKey } });
  const nickname = data.settings.nickname?.trim();
  const loveNotes = data.settings.loveNotes ?? [];

  return <Screen>
    <Header title={nickname ? `Good to see you, ${nickname}` : 'Good to see you'} subtitle={dateLabel(today, { weekday: 'long', month: 'long', day: 'numeric' })} action={{ icon: 'settings', label: 'Open profile', onPress: () => router.push('/(tabs)/profile') }} />

    <Glass style={{ flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg }}>
      <BunnyMascot size={76} />
      <View style={{ flex: 1, marginLeft: spacing.md }}>
        <Text style={typography.heading}>{nickname ? `Hi, ${nickname}` : 'Hi, bunny'}</Text>
        <Text style={{ ...typography.small, color: colors.muted, marginTop: 4 }}>
          {loveNotes.find((note) => note.trim()) ?? 'A little kindness for your day.'}
        </Text>
      </View>
    </Glass>

    <Card style={{ padding: spacing.lg, backgroundColor: colors.blush, borderColor: colors.blush }}>
      <Text style={{ ...typography.eyebrow, color: colors.plum }}>YOUR CYCLE</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing.md }}>
        <View style={{ width: 114, height: 114, borderRadius: 57, backgroundColor: colors.elevated, alignItems: 'center', justifyContent: 'center', borderWidth: 8, borderColor: colors.line }}>
          <Text style={{ fontSize: 36, fontWeight: '600', color: colors.plumDark }}>{cycleDay === null ? '—' : Math.max(1, cycleDay)}</Text>
          <Text style={typography.caption}>cycle day</Text>
        </View>
        <View style={{ flex: 1, marginLeft: spacing.lg }}>
          <Text style={{ ...typography.heading, fontSize: 21 }}>A moment for you</Text>
          <Text style={{ ...typography.small, color: colors.muted, marginTop: spacing.xs }}>Every cycle is different. Check in with yourself today.</Text>
        </View>
      </View>
      <View style={{ height: 1, backgroundColor: colors.line, marginVertical: spacing.md }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Feather name="calendar" size={17} color={colors.plum} />
        <Text style={{ ...typography.small, flex: 1 }}>{cycleIntelligence.prediction.isOverdue ? 'Previous estimate' : 'Estimated next period'}</Text>
        <Text style={{ ...typography.label, color: colors.plumDark }}>{nextPeriod ? dateLabel(nextPeriod, { month: 'short', day: 'numeric' }) : 'Not available'}</Text>
      </View>
      <Text style={{ ...typography.caption, marginTop: spacing.xs }}>
        {cycleIntelligence.prediction.isOverdue
          ? 'This estimate has passed. If your period began since, log its start to refresh your cycle estimate.'
          : cycleIntelligence.prediction.historyStatus === 'irregular'
          ? 'Your recorded cycles vary, so this date is especially uncertain.'
          : cycleIntelligence.prediction.source === 'history'
            ? `An estimate from ${cycleIntelligence.history.cycleLengths.length} recorded cycle${cycleIntelligence.history.cycleLengths.length === 1 ? '' : 's'}; it is not a guaranteed date.`
            : 'An early estimate from your typical cycle setting; it is not a guaranteed date.'}
      </Text>
    </Card>

    <Button title={latestLog ? 'Update today’s log' : 'Log how you feel'} icon="plus" onPress={logToday} style={{ marginTop: spacing.md }} />

    <SectionHeader title="Today, at a glance" detail={latestLog ? 'Your check-in' : 'A fresh start'} />
    <Card>
      {latestLog ? <View style={{ gap: spacing.sm }}>
        <SummaryRow label="Mood" value={latestLog.mood ?? 'Not noted'} />
        <SummaryRow
          label="Symptoms"
          value={latestLog.symptoms.length
            ? latestLog.symptoms.map((id) => {
              const item = SYMPTOM_CATALOGUE.find((symptom) => symptom.id === id);
              const detail = latestLog.symptomEntries?.find((entry) => entry.symptomId === id);
              return id === 'other' && detail?.otherDescription
                ? detail.otherDescription
                : item?.label ?? id;
            }).join(', ')
            : latestLog.symptomsRecorded
              ? 'None recorded'
              : 'Not recorded'}
        />
        <SummaryRow label="Period" value={latestLog.period ? `Logged${latestLog.flow ? ` · ${latestLog.flow} flow` : ''}` : 'Not logged'} />
      </View> : <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' }}><Feather name="heart" size={19} color={colors.sageDark} /></View>
        <Text style={{ ...typography.small, color: colors.muted, flex: 1 }}>Your day is yours. Add a quick check-in whenever you’re ready.</Text>
      </View>}
      {recentSymptoms.length > 0 && <Text style={{ ...typography.caption, color: colors.plum, marginTop: spacing.md }}>Thanks for checking in with yourself.</Text>}
    </Card>

    <SectionHeader title="A note from your check-ins" detail="Past 30 days" />
    <Card style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, backgroundColor: colors.lavender }}>
      <Feather name="book-open" size={20} color={colors.plum} />
      <View style={{ flex: 1 }}>
        <Text style={typography.label}>A personal summary</Text>
        <Text style={{ ...typography.small, color: colors.muted, marginTop: 4 }}>{dailyInsight}</Text>
      </View>
    </Card>
    <Text style={{ ...typography.caption, marginTop: spacing.xs }}>These notes summarize what you logged. They do not explain causes or diagnose health conditions.</Text>
    <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/calendar')} style={{ paddingVertical: spacing.lg, alignItems: 'center' }}>
      <Text style={{ ...typography.label, color: colors.plum }}>View your calendar  →</Text>
    </Pressable>
  </Screen>;
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  const { typography } = useTheme();
  return <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}>
    <Text style={{ ...typography.caption, width: 72 }}>{label}</Text>
    <Text style={{ ...typography.small, flex: 1 }}>{value}</Text>
  </View>;
}
