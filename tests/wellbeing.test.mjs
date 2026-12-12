import assert from 'node:assert/strict';
import test from 'node:test';
import {
  rebuildPeriodsFromLogs,
  normalizeDailyLogs,
  removeDailyLog,
  validateDailyLog,
} from '../services/dailyLogs.ts';
import { formatDateInput, parseDateInput } from '../utils/dates.ts';
import {
  analyzeCyclePhaseAssociations,
  analyzeWellbeing,
  dailyWellbeingInsight,
} from '../utils/wellbeingAnalysis.ts';

const asOfDate = (date) => parseDateInput(date);
const record = (date, overrides = {}) => ({
  id: `daily-${date}`,
  date,
  period: false,
  cramps: 0,
  symptoms: [],
  symptomsRecorded: false,
  exercise: false,
  sex: false,
  notes: '',
  createdAt: `${date}T12:00:00.000Z`,
  updatedAt: `${date}T12:00:00.000Z`,
  ...overrides,
});

test('creates one stable record per date and preserves original fields and creation time on edit', () => {
  const oldRecord = record('2025-01-31', {
    period: true,
    flow: 'medium',
    mood: 'calm',
    notes: 'Keep this note',
  });
  const saved = validateDailyLog({
    date: oldRecord.date,
    period: oldRecord.period,
    flow: oldRecord.flow,
    cramps: 0,
    symptoms: ['cramps'],
    symptomsRecorded: true,
    symptomEntries: [{ symptomId: 'cramps', severity: 4 }],
    exercise: false,
    sex: false,
    notes: oldRecord.notes,
  }, oldRecord, asOfDate('2025-02-01'));

  assert.equal(saved.id, oldRecord.id);
  assert.equal(saved.createdAt, oldRecord.createdAt);
  assert.equal(saved.updatedAt, asOfDate('2025-02-01').toISOString());
  assert.equal(saved.period, true);
  assert.equal(saved.flow, 'medium');
  assert.equal(saved.mood, 'calm');
  assert.equal(saved.notes, 'Keep this note');

  const created = validateDailyLog({
    date: '2025-02-01',
    period: false,
    cramps: 0,
    symptoms: [],
    exercise: false,
    sex: false,
    notes: '',
  }, undefined, asOfDate('2025-02-01'));
  assert.equal(created.id, 'daily-2025-02-01');
  assert.equal(created.symptomsRecorded, false);
  assert.equal(created.createdAt, created.updatedAt);
});

test('validates symptom and wellbeing rating ranges and custom symptom descriptions', () => {
  const validInput = {
    date: '2024-02-29',
    period: false,
    cramps: 0,
    symptoms: ['other'],
    symptomEntries: [{ symptomId: 'other', severity: 2, otherDescription: 'Tender skin' }],
    energy: 3,
    sleepQuality: 4,
    sleepHours: 7.5,
    exercise: false,
    sex: false,
    notes: '',
  };
  assert.equal(validateDailyLog(validInput, undefined, asOfDate('2024-03-01')).symptomEntries[0].otherDescription, 'Tender skin');
  assert.throws(() => validateDailyLog({ ...validInput, symptomEntries: [{ symptomId: 'other', severity: 0, otherDescription: 'Tender skin' }] }), RangeError);
  assert.throws(() => validateDailyLog({ ...validInput, energy: 6 }), RangeError);
  assert.throws(() => validateDailyLog({ ...validInput, symptoms: ['other'], symptomEntries: [{ symptomId: 'other' }] }), RangeError);
  assert.throws(() => validateDailyLog({ ...validInput, date: '2024-02-30' }), RangeError);
});

test('validates extended daily trackers while retaining optional and private entries', () => {
  const saved = validateDailyLog({
    date: '2025-03-01',
    period: true,
    flow: 'extreme',
    cramps: 0,
    mood: 'hopeful',
    symptoms: ['migraine', 'dizziness'],
    symptomsRecorded: true,
    exercise: false,
    sex: true,
    waterCups: 8,
    weight: 62.5,
    weightUnit: 'kg',
    temperature: 98.6,
    temperatureUnit: 'f',
    medicine: 'Medication note',
    ovulationTest: 'positive',
    breastSelfExam: true,
    breastChanges: true,
    protectionUsed: false,
    orgasm: true,
    sexCount: 2,
    notes: '',
  });

  assert.equal(saved.flow, 'extreme');
  assert.equal(saved.mood, 'hopeful');
  assert.deepEqual(saved.symptoms, ['migraine', 'dizziness']);
  assert.equal(saved.waterCups, 8);
  assert.equal(saved.weight, 62.5);
  assert.equal(saved.temperatureUnit, 'f');
  assert.equal(saved.ovulationTest, 'positive');
  assert.equal(saved.breastChanges, true);
  assert.equal(saved.protectionUsed, false);
  assert.equal(saved.orgasm, true);
  assert.equal(saved.sexCount, 2);
});

test('rejects invalid tracker values and clears sex details when activity is not selected', () => {
  const input = {
    date: '2025-03-01',
    period: false,
    cramps: 0,
    symptoms: [],
    exercise: false,
    sex: true,
    notes: '',
  };
  assert.throws(() => validateDailyLog({ ...input, waterCups: 31 }), RangeError);
  assert.throws(() => validateDailyLog({ ...input, weight: 60 }), RangeError);
  assert.throws(() => validateDailyLog({ ...input, temperature: 98.6, temperatureUnit: 'c' }), RangeError);
  assert.throws(() => validateDailyLog({ ...input, ovulationTest: 'maybe' }), RangeError);
  assert.throws(() => validateDailyLog({ ...input, breastChanges: true }), RangeError);
  assert.throws(() => validateDailyLog({ ...input, sexCount: 100 }), RangeError);

  const prior = record('2025-03-01', { sex: true, protectionUsed: true, orgasm: true, sexCount: 3 });
  const saved = validateDailyLog({ ...input, sex: false }, prior);
  assert.equal(saved.sex, false);
  assert.equal(saved.protectionUsed, undefined);
  assert.equal(saved.orgasm, undefined);
  assert.equal(saved.sexCount, undefined);
});

test('distinguishes explicitly symptom-free days from unrecorded symptoms', () => {
  const explicitNoSymptoms = validateDailyLog({
    date: '2025-03-01',
    period: false,
    cramps: 0,
    symptoms: [],
    symptomsRecorded: true,
    exercise: false,
    sex: false,
    notes: '',
  });
  const unrecorded = validateDailyLog({
    date: '2025-03-02',
    period: false,
    cramps: 0,
    symptoms: [],
    exercise: false,
    sex: false,
    notes: '',
  });
  const analysis = analyzeWellbeing({
    [explicitNoSymptoms.date]: explicitNoSymptoms,
    [unrecorded.date]: unrecorded,
  }, 'all', asOfDate('2025-03-02'));

  assert.equal(explicitNoSymptoms.symptomsRecorded, true);
  assert.equal(unrecorded.symptomsRecorded, false);
  assert.equal(analysis.symptomObservationDays, 1);
});

test('continues to analyze legacy daily records without newly optional fields', () => {
  const legacy = {
    date: '2025-01-01',
    period: false,
    cramps: 1,
    mood: 'happy',
    symptoms: ['headache'],
    sleepHours: 7,
    exercise: false,
    sex: false,
    notes: 'Legacy note',
    updatedAt: '2025-01-01T12:00:00.000Z',
  };
  const result = analyzeWellbeing({ [legacy.date]: legacy }, 'all', asOfDate('2025-01-02'));
  const headache = result.symptoms.find((item) => item.symptomId === 'headache');

  assert.equal(result.checkInCount, 1);
  assert.equal(result.symptomObservationDays, 1);
  assert.equal(headache.frequencyDays, 1);
  assert.equal(headache.averageSeverity, null);
  assert.equal(result.moods[0].mood, 'happy');
  assert.equal(result.sleepHoursAverage, 7);
  assert.equal(legacy.notes, 'Legacy note');
  assert.equal('energy' in legacy, false);
  assert.equal('symptomEntries' in legacy, false);
});

test('normalizes legacy saved logs without discarding existing details', () => {
  const normalized = normalizeDailyLogs({
    '2025-01-01': {
      date: '2025-01-01',
      period: false,
      cramps: 1,
      mood: 'happy',
      symptoms: ['headache'],
      exercise: false,
      sex: false,
      notes: 'Keep this note',
      updatedAt: '2025-01-01T12:00:00.000Z',
    },
    '2025-01-02': {
      date: '2025-01-02',
      period: false,
      cramps: 0,
      exercise: false,
      sex: false,
      notes: '',
      updatedAt: '2025-01-02T12:00:00.000Z',
    },
  });

  assert.deepEqual(normalized['2025-01-01'].symptoms, ['headache']);
  assert.equal(normalized['2025-01-01'].symptomsRecorded, true);
  assert.equal(normalized['2025-01-01'].notes, 'Keep this note');
  assert.deepEqual(normalized['2025-01-02'].symptoms, []);
  assert.equal(normalized['2025-01-02'].symptomsRecorded, false);
});

test('rejects future check-in dates while allowing today', () => {
  const now = asOfDate('2025-03-01');
  const input = {
    date: '2025-03-01',
    period: false,
    cramps: 0,
    symptoms: [],
    exercise: false,
    sex: false,
    notes: '',
  };

  assert.equal(validateDailyLog(input, undefined, now).date, '2025-03-01');
  assert.throws(
    () => validateDailyLog({ ...input, date: '2025-03-02' }, undefined, now),
    /cannot be in the future/i,
  );
});

test('preserves and rebuilds period history when a single-day log is deleted', () => {
  const logs = {
    '2024-12-31': record('2024-12-31', { period: true, flow: 'light' }),
    '2025-01-01': record('2025-01-01', { period: true, flow: 'medium' }),
    '2025-01-02': record('2025-01-02'),
    '2025-01-03': record('2025-01-03', { notes: 'Keep this check-in' }),
  };
  const periods = rebuildPeriodsFromLogs(logs);
  assert.equal(periods.length, 1);
  assert.equal(periods[0].startDate, '2024-12-31');
  assert.equal(periods[0].endDate, '2025-01-01');
  assert.equal(periods[0].isComplete, true);

  const remaining = removeDailyLog(logs, '2025-01-03');
  assert.equal(remaining['2025-01-03'], undefined);
  assert.equal(logs['2025-01-03'].notes, 'Keep this check-in');
  assert.equal(rebuildPeriodsFromLogs(remaining)[0].startDate, '2024-12-31');
  assert.equal(removeDailyLog(logs, '2025-02-01'), logs);
  assert.throws(() => removeDailyLog(logs, '2025-02-30'), RangeError);
  assert.equal(formatDateInput(parseDateInput('2024-12-31')), '2024-12-31');
});

test('calculates symptom frequency, severity, trends and wellbeing means using recorded observations', () => {
  const logs = {
    '2025-02-01': record('2025-02-01', {
      symptoms: ['headache'],
      symptomsRecorded: true,
      symptomEntries: [{ symptomId: 'headache', severity: 5 }],
    }),
    '2025-03-01': record('2025-03-01', {
      symptoms: ['cramps'],
      symptomsRecorded: true,
      symptomEntries: [{ symptomId: 'cramps', severity: 1 }],
      mood: 'calm',
      energy: 2,
      sleepQuality: 3,
      sleepHours: 6,
    }),
    '2025-03-02': record('2025-03-02', {
      symptomsRecorded: true,
      mood: 'calm',
      energy: 3,
      sleepQuality: 4,
      sleepHours: 8,
    }),
    '2025-03-03': record('2025-03-03', {
      symptoms: ['cramps'],
      symptomsRecorded: true,
      symptomEntries: [{ symptomId: 'cramps', severity: 2 }],
      mood: 'sad',
      energy: 4,
      sleepQuality: 3,
      sleepHours: 7,
    }),
    '2025-03-04': record('2025-03-04', {
      symptoms: ['cramps'],
      symptomsRecorded: true,
      symptomEntries: [{ symptomId: 'cramps', severity: 4 }],
      mood: 'sad',
      energy: 5,
      sleepQuality: 2,
      sleepHours: 9,
    }),
    '2025-03-05': record('2025-03-05', {
      symptoms: ['cramps'],
      symptomsRecorded: true,
      symptomEntries: [{ symptomId: 'cramps', severity: 5 }],
      energy: 1,
      sleepQuality: 5,
      sleepHours: 5,
    }),
    '2025-04-01': record('2025-04-01', { symptoms: ['nausea'], symptomsRecorded: true }),
  };
  const result = analyzeWellbeing(logs, 90, asOfDate('2025-03-31'));
  const cramps = result.symptoms.find((item) => item.symptomId === 'cramps');

  assert.equal(result.checkInCount, 6);
  assert.equal(result.symptomObservationDays, 6);
  assert.equal(cramps.frequencyDays, 4);
  assert.equal(cramps.observationDays, 6);
  assert.equal(cramps.frequencyPercent, 67);
  assert.equal(cramps.averageSeverity, 3);
  assert.equal(cramps.severityCount, 4);
  assert.equal(cramps.earlierSeverityAverage, 1.5);
  assert.equal(cramps.recentSeverityAverage, 4.5);
  assert.equal(result.moods.find((item) => item.mood === 'calm').count, 2);
  assert.equal(result.moods.find((item) => item.mood === 'sad').count, 2);
  assert.equal(result.energyAverage, 3);
  assert.equal(result.sleepQualityAverage, 3.4);
  assert.equal(result.sleepHoursAverage, 7);
  assert.equal(analyzeWellbeing(logs, 'all', asOfDate('2025-03-31')).checkInCount, 6);
});

test('handles sparse history and returns only descriptive, non-diagnostic daily notes', () => {
  const sparse = analyzeWellbeing({}, 90, asOfDate('2025-03-31'));
  assert.equal(sparse.checkInCount, 0);
  assert.equal(sparse.energyAverage, null);
  assert.match(dailyWellbeingInsight(undefined, sparse), /not enough history/i);

  const noSymptoms = record('2025-03-31', { symptomsRecorded: true });
  assert.match(dailyWellbeingInsight(noSymptoms, sparse), /marked no symptoms/i);
  const log = record('2025-03-31', {
    symptoms: ['cramps'],
    symptomsRecorded: true,
    symptomEntries: [{ symptomId: 'cramps', severity: 4 }],
  });
  assert.match(dailyWellbeingInsight(log, sparse), /Today you recorded Cramps or pelvic pain/);
});

test('reports cycle associations only with repeated period and non-period observations', () => {
  const logs = {
    '2025-01-01': record('2025-01-01', { period: true, symptoms: ['cramps'], symptomsRecorded: true }),
    '2025-01-03': record('2025-01-03', { period: true, symptoms: ['cramps'], symptomsRecorded: true }),
    '2025-01-10': record('2025-01-10', { symptoms: [], symptomsRecorded: true }),
    '2025-01-20': record('2025-01-20', { symptoms: ['headache'], symptomsRecorded: true }),
    '2025-01-29': record('2025-01-29', { period: true, symptoms: ['cramps'], symptomsRecorded: true }),
    '2025-01-31': record('2025-01-31', { period: true, symptoms: ['cramps'], symptomsRecorded: true }),
    '2025-02-07': record('2025-02-07', { symptoms: ['cramps'], symptomsRecorded: true }),
    '2025-02-15': record('2025-02-15', { symptoms: [], symptomsRecorded: true }),
    '2025-02-26': record('2025-02-26', { period: true, symptoms: ['cramps'], symptomsRecorded: true }),
    '2025-02-28': record('2025-02-28', { period: true, symptoms: ['cramps'], symptomsRecorded: true }),
    '2025-03-05': record('2025-03-05', { symptoms: [], symptomsRecorded: true }),
    '2025-03-10': record('2025-03-10', { symptoms: [], symptomsRecorded: true }),
  };
  const result = analyzeCyclePhaseAssociations(
    logs,
    ['2025-01-01', '2025-01-29', '2025-02-26'],
    'all',
    asOfDate('2025-03-15'),
  );

  const cramps = result.find((item) => item.symptomId === 'cramps');
  assert.equal(cramps.periodDaysWithSymptom, 6);
  assert.equal(cramps.trackedPeriodDays, 6);
  assert.equal(cramps.otherDaysWithSymptom, 1);
  assert.equal(cramps.trackedOtherDays, 6);
  assert.equal(cramps.periodCycles, 3);
  assert.equal(cramps.otherCycles, 3);
  assert.deepEqual(
    analyzeCyclePhaseAssociations(logs, ['2025-01-01', '2025-01-29'], 'all', asOfDate('2025-03-15')),
    [],
  );
});
