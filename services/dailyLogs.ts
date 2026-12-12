import type { DailyLog, Mood, Period, Symptom, SymptomEntry } from '../types';
import { addDays, dayDifference, formatDateInput, parseDateInput } from '../utils/dates.ts';

export const SYMPTOM_CATALOGUE: ReadonlyArray<{ id: Symptom; label: string }> = [
  { id: 'cramps', label: 'Cramps or pelvic pain' },
  { id: 'headache', label: 'Headache' },
  { id: 'migraine', label: 'Migraine' },
  { id: 'dizziness', label: 'Dizziness' },
  { id: 'bloating', label: 'Bloating' },
  { id: 'fatigue', label: 'Fatigue' },
  { id: 'acne', label: 'Acne or skin changes' },
  { id: 'tenderness', label: 'Breast tenderness' },
  { id: 'nausea', label: 'Nausea' },
  { id: 'backache', label: 'Back pain' },
  { id: 'appetite', label: 'Appetite changes' },
  { id: 'discharge', label: 'Vaginal discharge changes' },
  { id: 'other', label: 'Other' },
];

export const MOOD_CATALOGUE: ReadonlyArray<{ id: Mood; label: string; icon: string }> = [
  { id: 'happy', label: 'Happy', icon: '☀' },
  { id: 'calm', label: 'Calm', icon: '☁' },
  { id: 'neutral', label: 'Neutral', icon: '○' },
  { id: 'sad', label: 'Sad', icon: '☂' },
  { id: 'anxious', label: 'Anxious', icon: '〰' },
  { id: 'irritable', label: 'Irritable', icon: '◌' },
  { id: 'low', label: 'Low', icon: '◡' },
  { id: 'energized', label: 'Energized', icon: '✦' },
  { id: 'hopeful', label: 'Hopeful', icon: '♡' },
  { id: 'overwhelmed', label: 'Overwhelmed', icon: '≋' },
  { id: 'content', label: 'Content', icon: '☼' },
  { id: 'lonely', label: 'Lonely', icon: '◌' },
  { id: 'frustrated', label: 'Frustrated', icon: '!' },
  { id: 'grateful', label: 'Grateful', icon: '✧' },
  { id: 'restless', label: 'Restless', icon: '↝' },
];

const symptomIds = new Set<string>(SYMPTOM_CATALOGUE.map(({ id }) => id));
const moodIds = new Set<string>(MOOD_CATALOGUE.map(({ id }) => id));
const flowIds = new Set<string>(['spotting', 'light', 'medium', 'heavy', 'extreme']);
const ovulationTestResults = new Set<string>(['positive', 'negative', 'unclear']);
const isRating = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5;
const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

export type DailyLogInput = Omit<DailyLog, 'id' | 'createdAt' | 'updatedAt'>;

export function normalizeDailyLogs(logs: Record<string, DailyLog>): Record<string, DailyLog> {
  return Object.fromEntries(Object.entries(logs).map(([date, log]) => {
    const symptoms = Array.isArray(log.symptoms) ? log.symptoms : [];
    return [date, {
      ...log,
      symptoms,
      symptomsRecorded: typeof log.symptomsRecorded === 'boolean'
        ? log.symptomsRecorded
        : symptoms.length > 0,
    }];
  }));
}

export function validateDailyLog(
  input: DailyLogInput,
  existing?: DailyLog,
  now: Date = new Date(),
): DailyLog {
  if (!parseDateInput(input.date)) throw new RangeError('Check-in date must be a valid YYYY-MM-DD date.');
  if (input.date > formatDateInput(now)) throw new RangeError('Check-in date cannot be in the future.');
  if (typeof input.period !== 'boolean') throw new TypeError('Period status must be selected.');
  if (input.flow !== undefined && !flowIds.has(input.flow)) {
    throw new RangeError('Choose a flow level from the available options.');
  }
  if (!Number.isInteger(input.cramps) || input.cramps < 0 || input.cramps > 3) {
    throw new RangeError('Cramps rating must be between 0 and 3.');
  }
  if (input.sleepHours !== undefined && (
    !Number.isFinite(input.sleepHours) || input.sleepHours < 0 || input.sleepHours > 24
  )) {
    throw new RangeError('Sleep hours must be between 0 and 24.');
  }
  if (input.energy !== undefined && !isRating(input.energy)) {
    throw new RangeError('Energy rating must be between 1 and 5.');
  }
  if (input.sleepQuality !== undefined && !isRating(input.sleepQuality)) {
    throw new RangeError('Sleep quality must be between 1 and 5.');
  }
  if (input.mood !== undefined && !moodIds.has(input.mood)) {
    throw new RangeError('Choose a mood from the available options.');
  }
  if (input.waterCups !== undefined && (
    !Number.isInteger(input.waterCups) || input.waterCups < 0 || input.waterCups > 30
  )) {
    throw new RangeError('Water amount must be between 0 and 30 glasses.');
  }
  if (input.weight !== undefined && (
    !isFiniteNumber(input.weight) || input.weight <= 0 || input.weight > 500
    || (input.weightUnit !== 'kg' && input.weightUnit !== 'lb')
  )) {
    throw new RangeError('Enter a valid weight and choose kg or lb.');
  }
  if (input.temperature !== undefined && (
    !isFiniteNumber(input.temperature)
    || (input.temperatureUnit === 'c' && (input.temperature < 30 || input.temperature > 45))
    || (input.temperatureUnit === 'f' && (input.temperature < 86 || input.temperature > 113))
    || (input.temperatureUnit !== 'c' && input.temperatureUnit !== 'f')
  )) {
    throw new RangeError('Enter a valid temperature and choose °C or °F.');
  }
  if (input.medicine !== undefined && (
    typeof input.medicine !== 'string' || input.medicine.length > 500
  )) {
    throw new RangeError('Medicine details must be 500 characters or fewer.');
  }
  if (input.ovulationTest !== undefined && !ovulationTestResults.has(input.ovulationTest)) {
    throw new RangeError('Choose an ovulation test result from the available options.');
  }
  if (input.breastSelfExam !== undefined && typeof input.breastSelfExam !== 'boolean') {
    throw new TypeError('Breast self-exam status must be yes or no.');
  }
  if (input.breastChanges !== undefined && (
    typeof input.breastChanges !== 'boolean' || input.breastSelfExam !== true
  )) {
    throw new RangeError('Record breast changes only with a self-exam.');
  }
  if (input.sexCount !== undefined && (
    !Number.isInteger(input.sexCount) || input.sexCount < 1 || input.sexCount > 99
  )) {
    throw new RangeError('Sexual activity count must be between 1 and 99.');
  }
  for (const [field, value] of [
    ['protection', input.protectionUsed],
    ['orgasm', input.orgasm],
  ] as const) {
    if (value !== undefined && typeof value !== 'boolean') {
      throw new TypeError(`${field} detail must be yes or no.`);
    }
  }
  if (input.notes.length > 2000) throw new RangeError('Personal notes must be 2,000 characters or fewer.');

  const symptoms = [...new Set(input.symptoms)];
  if (symptoms.some((symptom) => !symptomIds.has(symptom))) {
    throw new RangeError('Choose symptoms from the available list.');
  }

  const symptomEntries = input.symptomEntries ?? [];
  const seenDetails = new Set<string>();
  const validatedEntries: SymptomEntry[] = symptomEntries.map((entry) => {
    if (!symptomIds.has(entry.symptomId) || seenDetails.has(entry.symptomId)) {
      throw new RangeError('Symptom details must have unique, known symptom identifiers.');
    }
    if (!symptoms.includes(entry.symptomId)) {
      throw new RangeError('Symptom details must match selected symptoms.');
    }
    if (entry.severity !== undefined && !isRating(entry.severity)) {
      throw new RangeError('Symptom severity must be between 1 and 5.');
    }
    if (entry.otherDescription !== undefined && entry.otherDescription.length > 100) {
      throw new RangeError('Other symptom description must be 100 characters or fewer.');
    }
    if (entry.symptomId === 'other' && !entry.otherDescription?.trim()) {
      throw new RangeError('Describe the other symptom before saving.');
    }
    seenDetails.add(entry.symptomId);
    return {
      symptomId: entry.symptomId,
      ...(entry.severity === undefined ? {} : { severity: entry.severity }),
      ...(entry.otherDescription?.trim()
        ? { otherDescription: entry.otherDescription.trim() }
        : {}),
    };
  });

  if (symptoms.includes('other') && !symptomEntries.some((entry) => entry.symptomId === 'other')) {
    throw new RangeError('Describe the other symptom before saving.');
  }

  const nowIso = now.toISOString();
  const existingSexDetails = input.sex ? {
    protectionUsed: 'protectionUsed' in input ? input.protectionUsed : existing?.protectionUsed,
    orgasm: 'orgasm' in input ? input.orgasm : existing?.orgasm,
    sexCount: 'sexCount' in input ? input.sexCount : existing?.sexCount,
  } : {
    protectionUsed: undefined,
    orgasm: undefined,
    sexCount: undefined,
  };
  return {
    ...existing,
    ...input,
    id: existing?.id ?? `daily-${input.date}`,
    symptoms,
    symptomsRecorded: input.symptomsRecorded ?? symptoms.length > 0,
    symptomEntries: validatedEntries,
    ...existingSexDetails,
    ...(input.weight === undefined ? { weightUnit: undefined } : {}),
    ...(input.temperature === undefined ? { temperatureUnit: undefined } : {}),
    createdAt: existing?.createdAt ?? nowIso,
    updatedAt: nowIso,
  };
}

export function rebuildPeriodsFromLogs(logs: Record<string, DailyLog>): Period[] {
  const periodLogs = Object.values(logs)
    .filter((log) => log.period && parseDateInput(log.date) && formatDateInput(parseDateInput(log.date)!) === log.date)
    .sort((a, b) => a.date.localeCompare(b.date));
  const periods: Period[] = [];

  for (const log of periodLogs) {
    const current = periods.at(-1);
    if (current?.endDate && dayDifference(parseDateInput(current.endDate)!, parseDateInput(log.date)!) === 1) {
      current.endDate = log.date;
      current.flowByDate = {
        ...current.flowByDate,
        ...(log.flow ? { [log.date]: log.flow } : {}),
      };
    } else if (current?.startDate !== log.date) {
      periods.push({
        id: `period-${log.date}`,
        startDate: log.date,
        endDate: log.date,
        flowByDate: log.flow ? { [log.date]: log.flow } : {},
      });
    }
  }

  for (const period of periods) {
    if (!period.endDate) continue;
    const nextDate = formatDateInput(addDays(parseDateInput(period.endDate)!, 1));
    const followingLog = logs[nextDate];
    period.isComplete = Boolean(followingLog && !followingLog.period);
  }

  return periods;
}

export function removeDailyLog(
  logs: Record<string, DailyLog>,
  date: string,
): Record<string, DailyLog> {
  if (!parseDateInput(date)) throw new RangeError('Check-in date must be a valid YYYY-MM-DD date.');
  if (!(date in logs)) return logs;
  const remaining = { ...logs };
  delete remaining[date];
  return remaining;
}
