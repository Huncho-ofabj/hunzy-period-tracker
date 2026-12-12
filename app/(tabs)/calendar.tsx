import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { CalendarDay } from '../../components/CalendarDay';
import { Card } from '../../components/Card';
import { Header } from '../../components/Header';
import { Screen } from '../../components/Screen';
import { radius, spacing } from '../../constants/theme';
import { useApp } from '../../store/AppContext';
import { useTheme } from '../../store/ThemeContext';
import { dateFromKey, dateLabel, dayDifference, formatDateInput } from '../../utils/dates';

const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function CalendarScreen() {
  const router = useRouter();
  const { data, cycleIntelligence } = useApp();
  const { colors, typography } = useTheme();
  const today = new Date();
  const todayKey = formatDateInput(today);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(todayKey);
  const profile = data.profile;
  const cells = useMemo(() => {
    const firstDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return Array.from({ length: Math.ceil((firstDay + count) / 7) * 7 }, (_, index) => {
      const day = index - firstDay + 1;
      return day > 0 && day <= count ? day : null;
    });
  }, [month]);
  const selectedDate = dateFromKey(selected);
  const selectedLog = data.logs[selected];
  const prediction = cycleIntelligence.prediction;
  const estimatedStart = prediction.nextPeriodStart ?? '';
  const estimatedEnd = prediction.estimatedPeriodEnd ?? '';
  const cycleStarts = [...new Set([
    ...cycleIntelligence.history.validPeriodStarts,
    ...(profile?.lastPeriodStart && profile.lastPeriodStart <= todayKey ? [profile.lastPeriodStart] : []),
    ...(prediction.nextPeriodStart && prediction.nextPeriodStart > todayKey ? [prediction.nextPeriodStart] : []),
  ])].sort();
  const selectedCycleStart = cycleStarts.filter((start) => start <= selected).at(-1);
  const cycleDayNumber = selectedCycleStart
    ? dayDifference(dateFromKey(selectedCycleStart), selectedDate) + 1
    : 0;
  const cycleDay = cycleDayNumber > 0 && cycleDayNumber <= 60 ? cycleDayNumber : 0;
  const monthTitle = dateLabel(month, { month: 'long', year: 'numeric' });
  const arrowStyle = { width: 38, height: 38, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: 19, backgroundColor: colors.surface };

  const isPeriod = (key: string) => Boolean(data.logs[key]?.period) || data.periods.some((period) => key >= period.startDate && (!period.endDate || key <= period.endDate));
  const isEstimate = (key: string) => profile !== null
    && prediction.historyStatus !== 'irregular'
    && estimatedStart !== ''
    && estimatedEnd !== ''
    && key > todayKey
    && key >= estimatedStart
    && key <= estimatedEnd;
  const isFertile = (key: string) => prediction.fertileWindowStart !== undefined
    && prediction.fertileWindowEnd !== undefined
    && key >= prediction.fertileWindowStart
    && key <= prediction.fertileWindowEnd;

  return <Screen>
    <Header title="Your calendar" subtitle="A view of your cycle" />
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} hitSlop={10} style={arrowStyle}><Feather name="chevron-left" size={20} color={colors.ink} /></Pressable>
        <Text style={typography.heading}>{monthTitle}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} hitSlop={10} style={arrowStyle}><Feather name="chevron-right" size={20} color={colors.ink} /></Pressable>
      </View>
      <View style={{ flexDirection: 'row' }}>{weekdays.map((day, index) => <Text key={`${day}-${index}`} style={{ flex: 1, textAlign: 'center', ...typography.caption, marginBottom: spacing.xs }}>{day}</Text>)}</View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map((day, index) => {
          if (!day) return <View key={`empty-${index}`} style={{ width: '14.285%', height: 44 }} />;
          const date = new Date(month.getFullYear(), month.getMonth(), day);
          const key = formatDateInput(date);
          const future = key > todayKey;
          const cycleStart = cycleStarts.filter((start) => start <= key).at(-1);
          const cycleNumber = cycleStart ? dayDifference(dateFromKey(cycleStart), date) + 1 : undefined;
          const cycleDayNumber = cycleNumber !== undefined && cycleNumber <= 60 ? cycleNumber : undefined;
          return <View key={key} style={{ width: '14.285%', padding: 1 }}>
            <CalendarDay day={day} selected={selected === key} today={key === todayKey} period={isPeriod(key)} predicted={isEstimate(key)} fertile={isFertile(key)} future={future} cycleDay={cycleDayNumber} onPress={() => setSelected(key)} />
          </View>;
        })}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.lg, flexWrap: 'wrap', marginTop: spacing.md }}>
        <Legend color={colors.rose} label="Period" />
        <Legend color={colors.blush} label="Estimate" />
        {prediction.fertileWindowStart && <Legend color={colors.sage} label="Approx. fertile window" />}
        <Legend color={colors.plum} label="Selected" />
      </View>
    </Card>
    <Card style={{ marginTop: spacing.md, padding: spacing.lg }}>
      <Text style={{ ...typography.eyebrow, color: colors.plum }}>{selected === todayKey ? 'TODAY' : dateLabel(selectedDate, { weekday: 'long' }).toUpperCase()}</Text>
      <Text style={{ ...typography.heading, marginTop: spacing.xs }}>{dateLabel(selectedDate, { month: 'long', day: 'numeric' })}</Text>
      <Text style={{ ...typography.small, color: colors.muted, marginTop: spacing.xs }}>{selectedLog?.period ? `Period${selectedLog.flow ? ` · ${selectedLog.flow} flow` : ''}` : isPeriod(selected) ? 'Period day' : isEstimate(selected) ? 'Estimated period day' : isFertile(selected) ? (selected === prediction.ovulationDate ? 'Approximate ovulation day' : 'Approximate fertile-window day') : profile && cycleDay > 0 ? `Cycle day ${cycleDay}` : 'No cycle details for this day'}</Text>
      {selectedLog?.symptoms.length ? <Text style={{ ...typography.caption, marginTop: spacing.sm }}>Symptoms: {selectedLog.symptoms.join(', ')}</Text> : null}
      <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/(tabs)/log', params: { date: selected } })} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md, minHeight: 44 }}>
        <Feather name={selectedLog ? 'edit-2' : 'plus'} size={16} color={colors.plum} />
        <Text style={{ ...typography.label, color: colors.plum }}>{selectedLog ? 'Edit this day’s log' : 'Log this day'}</Text>
      </Pressable>
    </Card>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md, paddingHorizontal: spacing.xs }}>
      <Feather name="info" size={15} color={colors.muted} />
      <Text style={{ ...typography.caption, flex: 1 }}>
        {prediction.historyStatus === 'irregular'
          ? 'Your recent cycles vary, so calendar estimates are hidden. Calendar-based timing cannot confirm ovulation or prevent pregnancy.'
          : prediction.fertileWindowStart
            ? 'Dates are approximate calendar estimates, not confirmation of ovulation or a way to prevent pregnancy.'
            : 'Period dates are estimates. More recorded cycles are needed before an approximate fertile window can be shown.'}
      </Text>
    </View>
  </Screen>;
}

function Legend({ color, label }: { color: string; label: string }) {
  const { typography } = useTheme();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 10, height: 10, borderRadius: radius.pill, backgroundColor: color }} /><Text style={typography.caption}>{label}</Text></View>;
}
