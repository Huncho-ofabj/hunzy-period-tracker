import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BunnyMascot } from '../../components/BunnyMascot';
import { Card } from '../../components/Card';
import { DailyCalendarToggle } from '../../components/DailyCalendarToggle';
import { Glass } from '../../components/Glass';
import { Screen } from '../../components/Screen';
import { radius, spacing } from '../../constants/theme';
import { useApp } from '../../store/AppContext';
import { useTheme } from '../../store/ThemeContext';
import {
  estimateCyclePhase,
  hasReliableCycleEstimate,
  type CyclePhase,
} from '../../utils/cycleIntelligence.ts';
import { addDays, dateFromKey, dateLabel, dayDifference, formatDateInput, parseDateInput } from '../../utils/dates';
import { analyzeWellbeing, dailyWellbeingInsight } from '../../utils/wellbeingAnalysis';

const phaseTips: Record<CyclePhase, string> = {
  menstrual: 'Give yourself permission to take today at your own pace.',
  follicular: 'Choose one small thing you feel curious or ready to try.',
  ovulation: 'Make room for a little connection or joy, if that feels right.',
  luteal: 'Keep one thing simple today and leave room for rest.',
};

const phaseNames: Record<CyclePhase, string> = {
  menstrual: 'Menstrual',
  follicular: 'Follicular',
  ovulation: 'Ovulation',
  luteal: 'Luteal',
};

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

  const profileStart = parseDateInput(profile.lastPeriodStart) ? profile.lastPeriodStart : null;
  const historyStart = cycleIntelligence.history.validPeriodStarts.at(-1) ?? null;
  const cycleStart = historyStart && profileStart
    ? historyStart > profileStart ? historyStart : profileStart
    : historyStart ?? profileStart;
  const cycleDay = cycleStart && cycleStart <= todayKey && parseDateInput(cycleStart)
    ? dayDifference(dateFromKey(cycleStart), today) + 1
    : null;
  const isLoggedPeriodDay = data.logs[todayKey]?.period === true;
  const periodDay = isLoggedPeriodDay && cycleDay !== null ? cycleDay : null;
  const phaseAssessment = estimateCyclePhase(
    cycleIntelligence,
    todayKey,
    cycleStart,
    profile.periodLength,
    isLoggedPeriodDay,
  );
  const prediction = cycleIntelligence.prediction;
  const canShowCountdown = hasReliableCycleEstimate(cycleIntelligence, todayKey);
  const daysUntilPeriod = canShowCountdown && prediction.nextPeriodStart
    ? dayDifference(today, dateFromKey(prediction.nextPeriodStart))
    : null;
  const nextPeriodIsToday = prediction.nextPeriodStart === todayKey
    && cycleIntelligence.history.historyStatus === 'regular'
    && prediction.source === 'history';
  const nextPeriodIsLate = prediction.isOverdue
    || (prediction.nextPeriodStart !== null && prediction.nextPeriodStart < todayKey);
  const countdownTitle = periodDay !== null
    ? `Period day ${periodDay}`
    : daysUntilPeriod !== null
      ? `${daysUntilPeriod} ${daysUntilPeriod === 1 ? 'day' : 'days'} left`
      : nextPeriodIsToday
        ? 'Expected today'
        : 'Not estimated';
  const countdownDetail = periodDay !== null
    ? 'Based on the period day you logged.'
    : daysUntilPeriod !== null
      ? 'Until your next estimated period. Dates can vary.'
      : nextPeriodIsToday
        ? 'Log your period when it starts to refresh your estimate.'
        : phaseAssessment.explanation;
  const fertileDates = hasReliableCycleEstimate(cycleIntelligence, todayKey)
    && prediction.fertileWindowStart
    && prediction.fertileWindowEnd
    ? `${dateLabel(dateFromKey(prediction.fertileWindowStart), { month: 'short', day: 'numeric' })} – ${dateLabel(dateFromKey(prediction.fertileWindowEnd), { month: 'short', day: 'numeric' })}`
    : null;
  const loveNote = data.settings.loveNotes?.find((note) => note.trim())
    ?? 'Your saved note will appear here.';
  const weekStart = addDays(today, -((today.getDay() + 6) % 7));
  const weekDates = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const dailyInsight = dailyWellbeingInsight(data.logs[todayKey], wellbeingAnalysis);
  const nickname = data.settings.nickname?.trim();
  const phaseTitle = phaseAssessment.phase
    ? phaseNames[phaseAssessment.phase]
    : 'Phase not estimated';
  const phaseTip = phaseAssessment.phase
    ? phaseTips[phaseAssessment.phase]
    : 'Choose one gentle thing that feels supportive to you today.';
  const logToday = () => router.push({ pathname: '/(tabs)/log', params: { date: todayKey } });

  return <Screen>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ ...typography.brand, fontSize: 20, lineHeight: 24 }}>HUNZY</Text>
        <Text numberOfLines={1} style={{ ...typography.caption, color: colors.muted }}>
          {nickname ? `Good to see you, ${nickname}` : 'Your day, your rhythm'}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <HomeIconButton
          icon="settings"
          label="Open profile and settings"
          onPress={() => router.push('/(tabs)/profile')}
        />
        <DailyCalendarToggle onCalendarPress={() => router.push('/(tabs)/calendar')} />
        <HomeIconButton
          icon="bell"
          label="Notification settings"
          onPress={() => router.push('/(tabs)/profile')}
        />
      </View>
    </View>

    <Glass style={{ marginBottom: spacing.md }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {weekDates.map((date) => {
          const dateKey = formatDateInput(date);
          const selected = dateKey === todayKey;
          return <View
            key={dateKey}
            accessibilityLabel={`${dateLabel(date, { weekday: 'long', month: 'long', day: 'numeric' })}${selected ? ', today' : ''}`}
            style={{
              minWidth: 34,
              minHeight: 60,
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radius.md,
              backgroundColor: selected ? colors.plum : 'transparent',
            }}
          >
            <Text style={{ ...typography.caption, color: selected ? colors.surface : colors.muted, fontWeight: selected ? '700' : '500' }}>
              {dateLabel(date, { weekday: 'short' })}
            </Text>
            <Text style={{ ...typography.label, color: selected ? colors.surface : colors.ink, marginTop: 3 }}>
              {dateLabel(date, { day: 'numeric' })}
            </Text>
          </View>;
        })}
      </View>
    </Glass>

    <Glass style={{ marginBottom: spacing.md, backgroundColor: colors.blush, borderColor: colors.rose }}>
      <Text style={{ ...typography.eyebrow, color: colors.plumDark }}>YOUR CYCLE, TODAY</Text>
      <Text accessibilityRole="header" style={{ ...typography.display, fontSize: 42, lineHeight: 50, color: colors.plumDark, fontWeight: '800', marginTop: spacing.xs }}>
        {countdownTitle}
      </Text>
      <Text style={{ ...typography.small, color: colors.ink, marginTop: spacing.xs }}>{countdownDetail}</Text>
    </Glass>

    <Glass style={{ marginBottom: spacing.md, backgroundColor: colors.elevated }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ ...typography.caption, color: colors.plum, fontWeight: '700' }}>
            {dateLabel(today, { weekday: 'long', month: 'long', day: 'numeric' })}
          </Text>
          <Text accessibilityRole="header" style={{ ...typography.display, fontSize: 32, lineHeight: 38, fontWeight: '800', marginTop: spacing.xs }}>
            {phaseTitle}
          </Text>
          <Text style={{ ...typography.label, color: colors.plumDark, marginTop: spacing.xs }}>
            {cycleDay !== null && cycleDay > 0 ? `Cycle day ${cycleDay}` : 'Cycle day not available'}
          </Text>
          <Text style={{ ...typography.caption, color: colors.plum, marginTop: spacing.xs }}>
            {phaseAssessment.estimated ? 'Estimated phase' : phaseAssessment.phase ? 'Logged today' : 'Your cycle at a glance'}
          </Text>
        </View>
        <BunnyMascot size={68} />
      </View>
      <Text style={{ ...typography.small, color: colors.muted, marginTop: spacing.xs }}>
        {phaseAssessment.explanation}
      </Text>
      <View style={{ height: 1, backgroundColor: colors.line, marginVertical: spacing.sm }} />
      <Text style={{ ...typography.caption, color: colors.muted }}>{loveNote}</Text>
    </Glass>

    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Edit period for today"
      onPress={logToday}
      style={({ pressed }) => ({
        alignSelf: 'flex-start',
        minHeight: 42,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        paddingHorizontal: spacing.md,
        borderRadius: radius.pill,
        backgroundColor: pressed ? colors.plumDark : colors.plum,
        marginBottom: spacing.md,
      })}
    >
      <Feather name="edit-2" size={15} color={colors.surface} />
      <Text style={{ ...typography.label, color: colors.surface }}>Edit period</Text>
    </Pressable>

    <Text style={{ ...typography.heading, marginBottom: spacing.sm }}>Cycle & care</Text>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.lg, paddingBottom: spacing.xs }}
      style={{ marginHorizontal: -spacing.lg, paddingHorizontal: spacing.lg, marginBottom: spacing.md }}
    >
      <Glass style={{ width: 184, minHeight: 194, backgroundColor: colors.blush, borderColor: colors.rose }}>
        <Text style={{ ...typography.label, color: colors.plumDark }}>Cycle day</Text>
        <View style={{ alignItems: 'center', marginTop: spacing.md }}>
          <View style={{ width: 82, height: 82, borderRadius: 41, borderWidth: 7, borderColor: colors.rose, backgroundColor: colors.elevated, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ ...typography.heading, fontSize: 27, lineHeight: 32, color: colors.plumDark }}>
              {cycleDay !== null && cycleDay > 0 ? cycleDay : '—'}
            </Text>
          </View>
          <Text style={{ ...typography.caption, marginTop: spacing.xs }}>
            {periodDay !== null ? 'period day' : 'of your cycle'}
          </Text>
        </View>
      </Glass>

      <Glass style={{ width: 212, minHeight: 194, backgroundColor: colors.elevated }}>
        <Text style={{ ...typography.label, color: colors.plum }}>Fertile window</Text>
        {fertileDates ? <>
          <Text style={{ ...typography.heading, marginTop: spacing.md }}>{fertileDates}</Text>
          <Text style={{ ...typography.caption, marginTop: spacing.sm }}>An estimate only; it cannot confirm ovulation.</Text>
        </> : <>
          <Text style={{ ...typography.heading, marginTop: spacing.md }}>Not estimated</Text>
          <Text style={{ ...typography.caption, marginTop: spacing.sm }}>
            {cycleIntelligence.history.historyStatus === 'irregular'
              ? 'Your cycles vary, so dates are hidden.'
              : nextPeriodIsLate
                ? 'Your estimate has passed; log a period to refresh it.'
                : 'More regular logged periods are needed.'}
          </Text>
        </>}
      </Glass>

      <Glass style={{ width: 212, minHeight: 194, backgroundColor: colors.lavender }}>
        <Text style={{ ...typography.label, color: colors.plum }}>A gentle tip</Text>
        <Text style={{ ...typography.heading, marginTop: spacing.md }}>{phaseTip}</Text>
        <Text style={{ ...typography.caption, marginTop: spacing.sm }}>
          {phaseAssessment.phase ? `For your ${phaseNames[phaseAssessment.phase].toLowerCase()} phase.` : 'A small reminder for today.'}
        </Text>
      </Glass>
    </ScrollView>

    <Text style={{ ...typography.heading, marginBottom: spacing.sm }}>From your own logs</Text>
    <Card style={{ backgroundColor: colors.blush, borderColor: colors.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
          <Feather name="heart" size={19} color={colors.plum} />
        </View>
        <Text style={{ ...typography.small, color: colors.ink, flex: 1 }}>{dailyInsight}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/(tabs)/insights')}
        style={{ alignSelf: 'flex-start', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.sm }}
      >
        <Text style={{ ...typography.label, color: colors.plumDark }}>View insights</Text>
        <Feather name="arrow-right" size={16} color={colors.plumDark} />
      </Pressable>
    </Card>
  </Screen>;
}

function HomeIconButton({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    hitSlop={8}
    style={({ pressed }) => ({
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: pressed ? colors.blush : colors.elevated,
      borderWidth: 1,
      borderColor: colors.line,
    })}
  >
    <Feather name={icon} size={19} color={colors.plum} />
  </Pressable>;
}
