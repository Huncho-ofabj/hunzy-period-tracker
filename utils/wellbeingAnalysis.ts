import type { DailyLog, Mood, Symptom, SymptomEntry } from '../types';
import { formatDateInput, parseDateInput } from './dates.ts';
import { MOOD_CATALOGUE, SYMPTOM_CATALOGUE } from '../services/dailyLogs.ts';

export type AnalysisRange = 30 | 90 | 'all';

export interface SymptomPattern {
  symptomId: Symptom;
  label: string;
  frequencyDays: number;
  observationDays: number;
  frequencyPercent: number;
  averageSeverity: number | null;
  severityCount: number;
  earlierSeverityAverage: number | null;
  recentSeverityAverage: number | null;
}

export interface WellbeingAnalysis {
  range: AnalysisRange;
  checkInCount: number;
  symptomObservationDays: number;
  symptoms: SymptomPattern[];
  moods: Array<{ mood: Mood; label: string; count: number }>;
  energyAverage: number | null;
  energyCount: number;
  sleepQualityAverage: number | null;
  sleepQualityCount: number;
  sleepHoursAverage: number | null;
  sleepHoursCount: number;
}

export interface CyclePhaseAssociation {
  symptomId: Symptom;
  label: string;
  periodDaysWithSymptom: number;
  trackedPeriodDays: number;
  otherDaysWithSymptom: number;
  trackedOtherDays: number;
  periodCycles: number;
  otherCycles: number;
}

const average = (values: number[]): number | null =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;

const validRating = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5;

const knownSymptomIds = new Set<string>(SYMPTOM_CATALOGUE.map(({ id }) => id));
const hasRecordedSymptoms = (log: DailyLog): boolean =>
  log.symptomsRecorded === true
  || (Array.isArray(log.symptoms) && log.symptoms.some((id) => knownSymptomIds.has(id)));

const validSymptomEntry = (entry: SymptomEntry): boolean =>
  SYMPTOM_CATALOGUE.some(({ id }) => id === entry.symptomId)
  && (entry.severity === undefined || validRating(entry.severity));

export function analyzeWellbeing(
  logs: Record<string, DailyLog>,
  range: AnalysisRange,
  asOfDate: Date = new Date(),
): WellbeingAnalysis {
  const today = formatDateInput(asOfDate);
  const earliestDate = range === 'all' ? null : formatDateInput(
    new Date(asOfDate.getFullYear(), asOfDate.getMonth(), asOfDate.getDate() - range + 1),
  );
  const records = Object.entries(logs)
    .filter(([key, log]) => Boolean(log)
      && typeof log.date === 'string'
      && parseDateInput(key) !== null
      && key === log.date
      && key <= today
      && (earliestDate === null || key >= earliestDate))
    .map(([, log]) => log)
    .sort((a, b) => a.date.localeCompare(b.date));

  const symptomObservationDays = records.filter((log) =>
    hasRecordedSymptoms(log),
  ).length;
  const symptoms = SYMPTOM_CATALOGUE.flatMap(({ id, label }) => {
    const symptomRecords = records.filter((log) => Array.isArray(log.symptoms) && log.symptoms.includes(id));
    if (symptomRecords.length === 0) return [];
    const severities = symptomRecords.flatMap((log) => {
      const entries = Array.isArray(log.symptomEntries) ? log.symptomEntries : [];
      const entry = entries.find((item) => item?.symptomId === id);
      return entry && validSymptomEntry(entry) && entry.severity !== undefined
        ? [{ date: log.date, value: entry.severity }]
        : [];
    });
    const middle = Math.floor(severities.length / 2);
    const earlierSeverityAverage = severities.length >= 4
      ? average(severities.slice(0, middle).map(({ value }) => value))
      : null;
    const recentSeverityAverage = severities.length >= 4
      ? average(severities.slice(middle).map(({ value }) => value))
      : null;
    return [{
      symptomId: id,
      label,
      frequencyDays: symptomRecords.length,
      observationDays: symptomObservationDays,
      frequencyPercent: symptomObservationDays
        ? Math.round((symptomRecords.length / symptomObservationDays) * 100)
        : 0,
      averageSeverity: average(severities.map(({ value }) => value)),
      severityCount: severities.length,
      earlierSeverityAverage,
      recentSeverityAverage,
    }];
  }).sort((a, b) => b.frequencyDays - a.frequencyDays || a.label.localeCompare(b.label));

  const moods = MOOD_CATALOGUE.flatMap(({ id, label }) => {
    const count = records.filter((log) => log.mood === id).length;
    return count > 0 ? [{ mood: id, label, count }] : [];
  }).sort((a, b) => b.count - a.count);

  const energyValues = records.map(({ energy }) => energy).filter(validRating);
  const sleepQualityValues = records.map(({ sleepQuality }) => sleepQuality).filter(validRating);
  const sleepHoursValues = records
    .map(({ sleepHours }) => sleepHours)
    .filter((hours): hours is number =>
      typeof hours === 'number' && Number.isFinite(hours) && hours >= 0 && hours <= 24,
    );

  return {
    range,
    checkInCount: records.length,
    symptomObservationDays,
    symptoms,
    moods,
    energyAverage: average(energyValues),
    energyCount: energyValues.length,
    sleepQualityAverage: average(sleepQualityValues),
    sleepQualityCount: sleepQualityValues.length,
    sleepHoursAverage: average(sleepHoursValues),
    sleepHoursCount: sleepHoursValues.length,
  };
}

export function analyzeCyclePhaseAssociations(
  logs: Record<string, DailyLog>,
  periodStarts: readonly string[],
  range: AnalysisRange,
  asOfDate: Date = new Date(),
): CyclePhaseAssociation[] {
  const today = formatDateInput(asOfDate);
  const earliestDate = range === 'all' ? null : formatDateInput(
    new Date(asOfDate.getFullYear(), asOfDate.getMonth(), asOfDate.getDate() - range + 1),
  );
  const starts = [...new Set(periodStarts)]
    .filter((start) => parseDateInput(start) !== null && start <= today)
    .sort();
  if (starts.length < 3) return [];

  const tracked = Object.entries(logs).flatMap(([key, log]) => {
    if (
      !log
      || parseDateInput(key) === null
      || key !== log.date
      || key > today
      || (earliestDate !== null && key < earliestDate)
      || !hasRecordedSymptoms(log)
    ) return [];

    let cycleIndex = -1;
    for (let index = 0; index < starts.length && starts[index] <= key; index += 1) {
      cycleIndex = index;
    }
    if (cycleIndex < 0) return [];
    return [{
      cycleIndex,
      isPeriod: log.period === true,
      symptoms: new Set(Array.isArray(log.symptoms) ? log.symptoms : []),
    }];
  });

  const observedCycles = (isPeriod: boolean) => new Set(
    tracked.filter((day) => day.isPeriod === isPeriod).map((day) => day.cycleIndex),
  ).size;
  const periodCycles = observedCycles(true);
  const otherCycles = observedCycles(false);
  if (periodCycles < 2 || otherCycles < 2) return [];

  const periodDays = tracked.filter((day) => day.isPeriod);
  const otherDays = tracked.filter((day) => !day.isPeriod);
  return SYMPTOM_CATALOGUE.flatMap(({ id, label }) => {
    const periodDaysWithSymptom = periodDays.filter((day) => day.symptoms.has(id)).length;
    const otherDaysWithSymptom = otherDays.filter((day) => day.symptoms.has(id)).length;
    return periodDays.length >= 3
      && otherDays.length >= 3
      && (periodDaysWithSymptom > 0 || otherDaysWithSymptom > 0)
      ? [{
        symptomId: id,
        label,
        periodDaysWithSymptom,
        trackedPeriodDays: periodDays.length,
        otherDaysWithSymptom,
        trackedOtherDays: otherDays.length,
        periodCycles,
        otherCycles,
      }]
      : [];
  }).sort((a, b) =>
    (b.periodDaysWithSymptom / b.trackedPeriodDays)
    - (a.periodDaysWithSymptom / a.trackedPeriodDays),
  );
}

export function dailyWellbeingInsight(
  todayLog: DailyLog | undefined,
  analysis: WellbeingAnalysis,
): string {
  if (todayLog) {
    const todaySymptoms = Array.isArray(todayLog.symptoms) ? todayLog.symptoms : [];
    if (todayLog.symptomsRecorded === true && todaySymptoms.length === 0) {
      return 'You marked no symptoms for today. Your optional check-in stays private on this device.';
    }
    if (todaySymptoms.length > 0) {
      const labels = todaySymptoms
        .map((id) => SYMPTOM_CATALOGUE.find((item) => item.id === id)?.label ?? id)
        .slice(0, 2)
        .join(' and ');
      return `Today you recorded ${labels}${todaySymptoms.length > 2 ? ' and other symptoms' : ''}. This is a note from your check-in, not a medical conclusion.`;
    }
    return 'Your check-in is saved. You can leave any optional wellbeing details blank.';
  }

  const leadingSymptom = analysis.symptoms[0];
  if (leadingSymptom && leadingSymptom.observationDays >= 3) {
    return `${leadingSymptom.label} was recorded on ${leadingSymptom.frequencyDays} of ${leadingSymptom.observationDays} days when symptoms were recorded in this period. This is a log summary, not a diagnosis.`;
  }
  if (analysis.checkInCount < 3) {
    return 'A few check-ins can help you review your own notes over time. There is not enough history yet to summarize a personal pattern.';
  }
  return 'Your check-ins are saved locally. Personal patterns are only summarized when there are enough recorded observations.';
}
