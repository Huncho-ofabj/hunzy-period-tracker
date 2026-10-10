import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Text, View } from 'react-native';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { Header } from '../../components/Header';
import { Screen } from '../../components/Screen';
import { SectionHeader } from '../../components/SectionHeader';
import { StatCard } from '../../components/StatCard';
import { colors, radius, spacing, typography } from '../../constants/theme';
import { useApp } from '../../store/AppContext';
import { dateFromKey, dateLabel, dayDifference } from '../../utils/dates';

export default function InsightsScreen() {
  const { data } = useApp();
  const profile = data.profile;
  const periods = [...data.periods].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const completeLengths = periods.slice(1).map((period, index) => dayDifference(dateFromKey(periods[index].startDate), dateFromKey(period.startDate)));
  const actualAverage = completeLengths.length ? Math.round(completeLengths.reduce((sum, length) => sum + length, 0) / completeLengths.length) : null;
  const periodLengths = periods.filter((period) => period.endDate && period.isComplete).map((period) => dayDifference(dateFromKey(period.startDate), dateFromKey(period.endDate!)) + 1);
  const actualPeriodAverage = periodLengths.length ? Math.round(periodLengths.reduce((sum, length) => sum + length, 0) / periodLengths.length) : null;

  return <Screen>
    <Header title="Your insights" subtitle="Small observations, over time" />
    <View style={{ flexDirection: 'row', gap: spacing.sm }}>
      <StatCard value={actualAverage ? `${actualAverage} days` : `${profile?.cycleLength ?? '—'} days`} label={actualAverage ? 'Average cycle' : 'Typical cycle setting'} icon="◷" />
      <StatCard value={actualPeriodAverage ? `${actualPeriodAverage} days` : `${profile?.periodLength ?? '—'} days`} label={actualPeriodAverage ? 'Average period' : 'Typical period setting'} icon="◌" tint={colors.lavender} />
    </View>
    <Text style={{ ...typography.caption, marginTop: spacing.sm }}>Your settings are shown until enough logged cycles are available for a personal average.</Text>

    <SectionHeader title="Cycle history" detail={`${periods.length} ${periods.length === 1 ? 'period' : 'periods'} logged`} />
    <Card>
      {periods.length ? periods.slice().reverse().map((period) => (
        <View key={period.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.line, gap: spacing.md }}>
          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colors.blush, alignItems: 'center', justifyContent: 'center' }}><Feather name="droplet" size={15} color={colors.rose} /></View>
          <View style={{ flex: 1 }}>
            <Text style={typography.label}>{dateLabel(dateFromKey(period.startDate), { month: 'long', day: 'numeric' })}</Text>
            <Text style={typography.caption}>{period.endDate ? `${dayDifference(dateFromKey(period.startDate), dateFromKey(period.endDate)) + 1} days` : 'End date not logged'}</Text>
          </View>
        </View>
      )) : <EmptyState title="Your story starts here" description="Log your period and check in over time to build a personal cycle history." icon="calendar" />}
    </Card>

    <SectionHeader title="Cycle patterns" />
    <Card style={{ minHeight: 175, justifyContent: 'center' }}>
      <EmptyState title="Your trends will take shape" description="After tracking a few cycles, this space will help you see how your cycle changes over time." icon="trending-up" />
    </Card>

    <SectionHeader title="A note to keep in mind" />
    <Card style={{ flexDirection: 'row', gap: spacing.md, backgroundColor: colors.lavender, borderColor: colors.lavender }}>
      <Feather name="book-open" size={19} color={colors.plum} />
      <View style={{ flex: 1 }}>
        <Text style={typography.label}>Cycles aren't always identical</Text>
        <Text style={{ ...typography.small, color: colors.muted, marginTop: 5 }}>Stress, sleep, health and many other things can shape how you feel. Your own notes matter more than an average.</Text>
      </View>
    </Card>
    <View style={{ height: spacing.md }} />
  </Screen>;
}
