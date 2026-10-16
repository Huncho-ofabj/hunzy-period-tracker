import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { Header } from '../../components/Header';
import { Screen } from '../../components/Screen';
import { SectionHeader } from '../../components/SectionHeader';
import { StatCard } from '../../components/StatCard';
import { radius, spacing } from '../../constants/theme';
import { useApp } from '../../store/AppContext';
import { useTheme } from '../../store/ThemeContext';
import { formatDateInput, dateFromKey, dateLabel, dayDifference, parseDateInput } from '../../utils/dates';
import { MOOD_CATALOGUE, SYMPTOM_CATALOGUE } from '../../services/dailyLogs';
import { analyzeCyclePhaseAssociations, analyzeWellbeing, type AnalysisRange } from '../../utils/wellbeingAnalysis';

export default function InsightsScreen() {
  const router = useRouter();
  const { data, cycleIntelligence } = useApp();
  const { colors, typography } = useTheme();
  const profile = data.profile;
  const { history, prediction } = cycleIntelligence;
  const periods = data.periods
    .filter((period) => history.validPeriodStarts.includes(period.startDate))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const actualAverage = history.meanCycleLength === null ? null : Math.round(history.meanCycleLength);
  const periodLengths = history.validPeriodLengths;
  const actualPeriodAverage = periodLengths.length ? Math.round(periodLengths.reduce((sum, length) => sum + length, 0) / periodLengths.length) : null;
  const [analysisRange, setAnalysisRange] = useState<AnalysisRange>(90);
  const wellbeing = useMemo(
    () => analyzeWellbeing(data.logs, analysisRange),
    [data.logs, analysisRange],
  );
  const cycleAssociations = useMemo(
    () => analyzeCyclePhaseAssociations(data.logs, history.validPeriodStarts, analysisRange),
    [data.logs, history.validPeriodStarts, analysisRange],
  );
  const today = formatDateInput(new Date());
  const recentCheckIns = Object.values(data.logs)
    .filter((log) => parseDateInput(log.date) !== null && log.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 10);

  return <Screen>
    <Header title="Your insights" subtitle="Small observations, over time" />
    <View style={{ flexDirection: 'row', gap: spacing.sm }}>
      <StatCard value={actualAverage ? `${actualAverage} days` : `${profile?.cycleLength ?? '—'} days`} label={actualAverage ? 'Average cycle' : 'Typical cycle setting'} icon="◷" />
      <StatCard value={actualPeriodAverage ? `${actualPeriodAverage} days` : `${profile?.periodLength ?? '—'} days`} label={actualPeriodAverage ? 'Average period' : 'Typical period setting'} icon="◌" tint={colors.lavender} />
    </View>
    <Text style={{ ...typography.caption, marginTop: spacing.sm }}>
      {history.variabilityDays === null
        ? 'A personal cycle average appears after at least one valid interval between recorded period starts.'
        : `Recorded cycle lengths currently span ${history.variabilityDays} day${history.variabilityDays === 1 ? '' : 's'} from shortest to longest.`}
    </Text>

    <SectionHeader title="Your next estimate" />
    <Card>
    <Text style={typography.heading}>
      {prediction.nextPeriodStart
        ? `${prediction.isOverdue ? 'Previous estimate: ' : 'Around '}${dateLabel(dateFromKey(prediction.nextPeriodStart), { month: 'long', day: 'numeric' })}`
        : 'Add a valid period date to begin'}
    </Text>
    <Text style={{ ...typography.small, color: colors.muted, marginTop: spacing.xs }}>
      {prediction.isOverdue
        ? 'This estimate has passed. If a period began since, log its start to refresh future estimates.'
        : prediction.historyStatus === 'irregular'
        ? 'Your recent cycle lengths vary by 8 or more days. This estimate is low confidence and calendar fertile-window estimates are withheld.'
        : prediction.source === 'history'
          ? `Uses a robust ${prediction.cycleLength}-day cycle estimate from your recorded history (${prediction.confidence} confidence).`
          : 'Uses your typical cycle setting while your personal history is still building (low confidence).'}
    </Text>
    {prediction.fertileWindowStart && prediction.fertileWindowEnd ? <>
      <Text style={{ ...typography.label, marginTop: spacing.md, color: colors.sageDark }}>
        Approximate fertile window
      </Text>
      <Text style={{ ...typography.small, color: colors.sageDark, marginTop: spacing.xs }}>
        {dateLabel(dateFromKey(prediction.fertileWindowStart), { month: 'short', day: 'numeric' })}
        {' – '}
        {dateLabel(dateFromKey(prediction.fertileWindowEnd), { month: 'short', day: 'numeric' })}
        {prediction.ovulationDate ? ` · estimated ovulation ${dateLabel(dateFromKey(prediction.ovulationDate), { month: 'short', day: 'numeric' })}` : ''}
      </Text>
      <Text style={{ ...typography.caption, marginTop: spacing.sm }}>
        Calendar-based estimates are approximate. They cannot confirm ovulation or prevent pregnancy.
      </Text>
    </> : null}
    </Card>

    <SectionHeader title="Your wellbeing patterns" detail={`${wellbeing.checkInCount} check-ins`} />
    <View style={{ flexDirection: 'row', gap: spacing.xs }}>
      <RangeButton label="30 days" selected={analysisRange === 30} onPress={() => setAnalysisRange(30)} />
      <RangeButton label="90 days" selected={analysisRange === 90} onPress={() => setAnalysisRange(90)} />
      <RangeButton label="All history" selected={analysisRange === 'all'} onPress={() => setAnalysisRange('all')} />
    </View>
    <Card style={{ marginTop: spacing.sm }}>
      <Text style={typography.label}>Symptoms recorded</Text>
      <Text style={{ ...typography.caption, marginTop: spacing.xs }}>
        Logged on {wellbeing.symptomObservationDays} days when symptoms were explicitly recorded. Unrecorded days are not counted as symptom-free.
      </Text>
      {wellbeing.symptoms.length ? wellbeing.symptoms.slice(0, 5).map((item) => (
        <View key={item.symptomId} style={{ paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.line }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm }}>
            <Text style={{ ...typography.small, flex: 1 }}>{item.label}</Text>
            <Text style={{ ...typography.label, color: colors.plum }}>{item.frequencyDays}/{item.observationDays}</Text>
          </View>
          <Text style={{ ...typography.caption, marginTop: 2 }}>
            {item.averageSeverity === null
              ? 'No severity ratings recorded'
              : `Average severity ${item.averageSeverity.toFixed(1)} / 5 · ${item.severityCount} rating${item.severityCount === 1 ? '' : 's'}`}
            {item.earlierSeverityAverage !== null && item.recentSeverityAverage !== null
              ? ` · recent ${item.recentSeverityAverage > item.earlierSeverityAverage ? 'higher' : item.recentSeverityAverage < item.earlierSeverityAverage ? 'lower' : 'similar'} than earlier ratings`
              : ''}
          </Text>
        </View>
      )) : <Text style={{ ...typography.small, color: colors.muted, marginTop: spacing.md }}>
        {wellbeing.symptomObservationDays
          ? 'No symptoms were selected on days where symptoms were recorded.'
          : 'Record symptoms or explicitly mark a symptom-free day to build a personal summary.'}
      </Text>}
    </Card>

    <Card style={{ marginTop: spacing.sm }}>
      <Text style={typography.label}>Mood & wellbeing</Text>
      {wellbeing.moods.length
        ? wellbeing.moods.map((item) => (
          <View key={item.mood} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: spacing.sm }}>
            <Text style={typography.small}>{item.label}</Text>
            <Text style={{ ...typography.label, color: colors.plum }}>{item.count} {item.count === 1 ? 'day' : 'days'}</Text>
          </View>
        ))
        : <Text style={{ ...typography.small, color: colors.muted, marginTop: spacing.sm }}>No mood entries in this date range.</Text>}
      <View style={{ height: 1, backgroundColor: colors.line, marginVertical: spacing.md }} />
      <WellbeingAverage label="Energy" value={wellbeing.energyAverage} count={wellbeing.energyCount} suffix="/ 5" />
      <WellbeingAverage label="Sleep quality" value={wellbeing.sleepQualityAverage} count={wellbeing.sleepQualityCount} suffix="/ 5" />
      <WellbeingAverage label="Sleep duration" value={wellbeing.sleepHoursAverage} count={wellbeing.sleepHoursCount} suffix="hours" />
    </Card>

    <SectionHeader title="Observed cycle associations" />
    <Card>
      {cycleAssociations.length
        ? cycleAssociations.slice(0, 3).map((item) => (
          <View key={item.symptomId} style={{ paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.line }}>
            <Text style={typography.label}>{item.label}</Text>
            <Text style={{ ...typography.caption, marginTop: spacing.xs }}>
              Period days: {item.periodDaysWithSymptom}/{item.trackedPeriodDays} symptom-tracked days across {item.periodCycles} cycles
              {' · '}
              Other tracked days: {item.otherDaysWithSymptom}/{item.trackedOtherDays} across {item.otherCycles} cycles
            </Text>
          </View>
        ))
        : <Text style={{ ...typography.small, color: colors.muted }}>
          Log symptoms on both period and non-period days across at least two cycles to compare your observations.
        </Text>}
      <Text style={{ ...typography.caption, marginTop: spacing.sm }}>
        These are associations in your own recorded logs, not evidence of cause or a medical finding.
      </Text>
    </Card>

    <SectionHeader title="Recent check-ins" detail="Select a date to review or edit" />
    <Card>
      {recentCheckIns.length
        ? recentCheckIns.map((log) => {
          const summary = [
            log.mood ? MOOD_CATALOGUE.find((mood) => mood.id === log.mood)?.label : null,
            ...log.symptoms.slice(0, 2).map((id) => id === 'other'
              ? log.symptomEntries?.find((entry) => entry.symptomId === id)?.otherDescription ?? 'Other'
              : SYMPTOM_CATALOGUE.find((item) => item.id === id)?.label ?? id),
            log.symptoms.length > 2 ? `+${log.symptoms.length - 2} more` : null,
            log.period ? 'Period' : null,
          ].filter((item): item is string => Boolean(item));
          return <Pressable
            key={log.date}
            accessibilityRole="button"
            accessibilityLabel={`Review check-in for ${dateLabel(dateFromKey(log.date), { month: 'long', day: 'numeric', year: 'numeric' })}`}
            onPress={() => router.push({ pathname: '/(tabs)/log', params: { date: log.date } })}
            style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.line }}
          >
            <View style={{ flex: 1 }}>
              <Text style={typography.label}>{dateLabel(dateFromKey(log.date), { weekday: 'short', month: 'short', day: 'numeric' })}</Text>
              <Text numberOfLines={1} style={typography.caption}>{summary.length ? summary.join(' · ') : log.symptomsRecorded ? 'No symptoms recorded' : 'Check-in saved'}</Text>
            </View>
            <Feather name="chevron-right" size={18} color={colors.muted} />
          </Pressable>;
        })
        : <EmptyState title="No check-ins yet" description="Your saved daily records will appear here. You can also log a previous date from the Log tab." icon="edit-3" />}
    </Card>

    <SectionHeader title="Cycle history" detail={`${periods.length} ${periods.length === 1 ? 'period' : 'periods'} logged`} />
    <Card>
      {periods.length ? periods.slice().reverse().map((period) => (
        <View key={period.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.line, gap: spacing.md }}>
          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colors.blush, alignItems: 'center', justifyContent: 'center' }}><Feather name="droplet" size={15} color={colors.rose} /></View>
          <View style={{ flex: 1 }}>
            <Text style={typography.label}>{dateLabel(dateFromKey(period.startDate), { month: 'long', day: 'numeric' })}</Text>
            <Text style={typography.caption}>{period.endDate && period.isComplete ? `${dayDifference(dateFromKey(period.startDate), dateFromKey(period.endDate)) + 1} days` : 'End date not logged'}</Text>
          </View>
        </View>
      )) : <EmptyState title="Your story starts here" description="Log your period and check in over time to build a personal cycle history." icon="calendar" />}
    </Card>

    <SectionHeader title="Cycle patterns" />
    <Card style={{ minHeight: 175, justifyContent: 'center' }}>
      <EmptyState
        title={history.historyStatus === 'irregular' ? 'Your dates show some variation' : 'Your trends will take shape'}
        description={history.historyStatus === 'irregular'
          ? `The observed range is ${history.variabilityDays} days. Predictions are kept cautious; this is not a diagnosis.`
          : history.cycleLengths.length < 2
            ? 'More recorded cycles are needed to assess consistency. Current estimates are based on limited information.'
            : `Your robust personal estimate is ${history.robustCycleLength} days. Recent history is ${history.historyStatus}.`}
        icon="trending-up"
      />
    </Card>

    {history.excludedPeriodCount > 0 && <Text style={{ ...typography.caption, marginTop: spacing.sm }}>
      {history.excludedPeriodCount} invalid, duplicate, future, or overlapping period record{history.excludedPeriodCount === 1 ? ' was' : 's were'} left out of cycle analysis. Saved dates were not changed.
    </Text>}

    <SectionHeader title="A note to keep in mind" />
    <Card style={{ flexDirection: 'row', gap: spacing.md, backgroundColor: colors.lavender, borderColor: colors.lavender }}>
      <Feather name="book-open" size={19} color={colors.plum} />
      <View style={{ flex: 1 }}>
        <Text style={typography.label}>Cycles aren't always identical</Text>
        <Text style={{ ...typography.small, color: colors.muted, marginTop: 5 }}>Stress, sleep, health and many other things can shape how you feel. Calendar estimates use a 14-day luteal-phase assumption and cannot confirm ovulation, prevent pregnancy, or diagnose a condition.</Text>
      </View>
    </Card>
    <View style={{ height: spacing.md }} />
  </Screen>;
}

function RangeButton({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const { colors, typography } = useTheme();
  return <Pressable
    accessibilityRole="radio"
    accessibilityState={{ selected }}
    onPress={onPress}
    style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, backgroundColor: selected ? colors.plum : colors.surface, borderWidth: 1, borderColor: selected ? colors.plum : colors.line }}
  >
    <Text style={{ ...typography.caption, color: selected ? colors.surface : colors.ink }}>{label}</Text>
  </Pressable>;
}

function WellbeingAverage({ label, value, count, suffix }: { label: string; value: number | null; count: number; suffix: string }) {
  const { typography } = useTheme();
  return <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs }}>
    <Text style={typography.small}>{label}</Text>
    <Text style={typography.caption}>{value === null ? 'Not enough entries' : `${value.toFixed(1)} ${suffix} · ${count} ${count === 1 ? 'entry' : 'entries'}`}</Text>
  </View>;
}
