import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import {
  analyzeCycleHistory,
  buildCycleIntelligence,
  estimateCyclePhase,
} from '../utils/cycleIntelligence.ts';
import { addDays, formatDateInput, parseDateInput } from '../utils/dates.ts';

const asOfDate = (key) => parseDateInput(key);
const period = (startDate, endDate, isComplete = false) => ({
  id: `period-${startDate}`,
  startDate,
  endDate,
  isComplete,
});
const profile = (lastPeriodStart, cycleLength = 28, periodLength = 5) => ({
  id: 'local-profile',
  createdAt: '2024-01-01T00:00:00.000Z',
  lastPeriodStart,
  cycleLength,
  periodLength,
});
const startsFromIntervals = (firstStart, intervals) => {
  const starts = [firstStart];
  for (const interval of intervals) {
    starts.push(formatDateInput(addDays(parseDateInput(starts.at(-1)), interval)));
  }
  return starts.map((date) => period(date));
};

test('measures consecutive valid cycle lengths and the arithmetic average', () => {
  const result = analyzeCycleHistory([
    period('2025-01-01'),
    period('2025-01-29'),
    period('2025-02-28'),
  ], asOfDate('2025-03-01'));

  assert.deepEqual(result.cycleLengths, [28, 30]);
  assert.equal(result.meanCycleLength, 29);
  assert.equal(result.robustCycleLength, 29);
  assert.equal(result.variabilityDays, 2);
});

test('handles leap days and year boundaries as date-only cycle lengths', () => {
  const result = analyzeCycleHistory([
    period('2024-12-20'),
    period('2025-01-17'),
    period('2025-02-14'),
  ], asOfDate('2025-03-01'));

  assert.deepEqual(result.cycleLengths, [28, 28]);
  assert.deepEqual([
    formatDateInput(parseDateInput('2024-02-29')),
    formatDateInput(addDays(parseDateInput('2024-02-29'), 1)),
  ], ['2024-02-29', '2024-03-01']);
});

test('date-only day differences remain stable across DST in multiple time zones', () => {
  const datesModule = pathToFileURL(resolve(dirname(fileURLToPath(import.meta.url)), '../utils/dates.ts')).href;
  const script = `import { dayDifference, parseDateInput } from '${datesModule}'; console.log(dayDifference(parseDateInput('2024-03-09'), parseDateInput('2024-04-06')));`;

  for (const timezone of ['America/Los_Angeles', 'Pacific/Auckland']) {
    const output = execFileSync(process.execPath, [
      '--experimental-strip-types',
      '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON',
      '--input-type=module',
      '-e',
      script,
    ], { env: { ...process.env, TZ: timezone }, encoding: 'utf8' });
    assert.equal(output.trim(), '28');
  }
});

test('sorts out-of-order entries, excludes duplicate and malformed dates', () => {
  const result = analyzeCycleHistory([
    period('2025-02-26'),
    period('2025-01-01'),
    period('2025-01-01'),
    period('2025-01-29'),
    period('2025-02-30'),
    period('2025-03-29', '2025-03-01'),
  ], asOfDate('2025-04-01'));

  assert.deepEqual(result.validPeriodStarts, ['2025-01-29', '2025-02-26']);
  assert.deepEqual(result.cycleLengths, [28]);
  assert.equal(result.excludedPeriodCount, 4);
});

test('excludes contradictory overlapping periods and out-of-range cycle intervals', () => {
  const result = analyzeCycleHistory([
    period('2025-01-01', '2025-01-06'),
    period('2025-01-05', '2025-01-09'),
    period('2025-01-15'),
    period('2025-02-12'),
    period('2025-06-01'),
  ], asOfDate('2025-06-15'));

  assert.deepEqual(result.validPeriodStarts, ['2025-01-15', '2025-02-12', '2025-06-01']);
  assert.deepEqual(result.cycleLengths, [28]);
  assert.equal(result.excludedPeriodCount, 2);
});

test('reports insufficient history and uses settings without inventing cycle observations', () => {
  const starts = [period('2025-05-01')];
  const intelligence = buildCycleIntelligence(starts, profile('2025-05-01', 30), asOfDate('2025-05-05'));

  assert.equal(intelligence.history.cycleLengths.length, 0);
  assert.equal(intelligence.history.historyStatus, 'insufficient');
  assert.equal(intelligence.prediction.source, 'settings');
  assert.equal(intelligence.prediction.confidence, 'insufficient');
  assert.equal(intelligence.prediction.nextPeriodStart, '2025-05-31');
  assert.equal(intelligence.prediction.isOverdue, false);
  assert.equal(intelligence.prediction.fertileWindowStart, undefined);
});

test('classifies consistent history and derives the approximate fertile window', () => {
  const history = startsFromIntervals('2025-01-01', [28, 28, 28]);
  const result = buildCycleIntelligence(history, profile('2025-03-26'), asOfDate('2025-04-01'));

  assert.equal(result.history.historyStatus, 'regular');
  assert.equal(result.history.confidence, 'high');
  assert.equal(result.prediction.source, 'history');
  assert.equal(result.prediction.nextPeriodStart, '2025-04-23');
  assert.equal(result.prediction.isOverdue, false);
  assert.equal(result.prediction.ovulationDate, '2025-04-09');
  assert.equal(result.prediction.fertileWindowStart, '2025-04-04');
  assert.equal(result.prediction.fertileWindowEnd, '2025-04-10');
});

test('estimates cycle phases from regular history and recognizes a logged period day', () => {
  const history = startsFromIntervals('2025-01-01', [28, 28, 28]);
  const intelligence = buildCycleIntelligence(
    history,
    profile('2025-03-26'),
    asOfDate('2025-04-01'),
  );
  const phaseAt = (date, isPeriodDay = false) => estimateCyclePhase(
    intelligence,
    date,
    '2025-03-26',
    5,
    isPeriodDay,
  );

  assert.equal(phaseAt('2025-04-02', true).phase, 'menstrual');
  assert.equal(phaseAt('2025-04-02', true).estimated, false);
  assert.equal(phaseAt('2025-04-03').phase, 'follicular');
  assert.equal(phaseAt('2025-04-07').phase, 'ovulation');
  assert.equal(phaseAt('2025-04-11').phase, 'luteal');
  assert.equal(phaseAt('2025-04-23').phase, null);
  assert.equal(phaseAt('2025-04-23').reason, 'period-due');
});

test('withholds estimated phases for insufficient, irregular, and late cycles', () => {
  const insufficient = buildCycleIntelligence(
    [period('2025-03-26')],
    profile('2025-03-26'),
    asOfDate('2025-04-01'),
  );
  const irregular = buildCycleIntelligence(
    startsFromIntervals('2025-01-01', [28, 38, 28]),
    profile('2025-04-05'),
    asOfDate('2025-04-10'),
  );
  const late = buildCycleIntelligence(
    [period('2025-01-01')],
    profile('2025-01-01'),
    asOfDate('2025-02-15'),
  );
  const assess = (intelligence, date) => estimateCyclePhase(
    intelligence,
    date,
    '2025-03-26',
    5,
    false,
  );

  assert.equal(assess(insufficient, '2025-04-01').phase, null);
  assert.equal(assess(insufficient, '2025-04-01').reason, 'insufficient-history');
  assert.equal(assess(irregular, '2025-04-10').phase, null);
  assert.equal(assess(irregular, '2025-04-10').reason, 'irregular-history');
  assert.equal(assess(late, '2025-02-15').phase, null);
  assert.equal(assess(late, '2025-02-15').reason, 'late');
});

test('marks an estimate as passed without silently rolling it forward', () => {
  const result = buildCycleIntelligence(
    [period('2025-01-01')],
    profile('2025-01-01', 28),
    asOfDate('2025-02-15'),
  );

  assert.equal(result.prediction.nextPeriodStart, '2025-01-29');
  assert.equal(result.prediction.isOverdue, true);
  assert.equal(result.prediction.fertileWindowStart, undefined);
});

test('allows the calendar-method offsets to be configured', () => {
  const history = startsFromIntervals('2025-01-01', [28, 28, 28]);
  const result = buildCycleIntelligence(
    history,
    profile('2025-03-26'),
    asOfDate('2025-04-01'),
    {
      lutealPhaseDays: 12,
      fertileWindowDaysBeforeOvulation: 4,
      fertileWindowDaysAfterOvulation: 2,
    },
  );

  assert.equal(result.prediction.ovulationDate, '2025-04-11');
  assert.equal(result.prediction.fertileWindowStart, '2025-04-07');
  assert.equal(result.prediction.fertileWindowEnd, '2025-04-13');
  assert.throws(
    () => buildCycleIntelligence(history, profile('2025-03-26'), asOfDate('2025-04-01'), {
      lutealPhaseDays: 0,
      fertileWindowDaysBeforeOvulation: 4,
      fertileWindowDaysAfterOvulation: 2,
    }),
    RangeError,
  );
});

test('detects irregular history and withholds fertile-window estimates', () => {
  const history = startsFromIntervals('2025-01-01', [28, 38, 28]);
  const result = buildCycleIntelligence(history, profile('2025-04-05'), asOfDate('2025-04-10'));

  assert.equal(result.history.historyStatus, 'irregular');
  assert.equal(result.prediction.confidence, 'low');
  assert.equal(result.prediction.fertileWindowStart, undefined);
});

test('uses the robust median when a valid cycle interval is an outlier', () => {
  const history = startsFromIntervals('2024-12-01', [28, 28, 55, 28]);
  const result = buildCycleIntelligence(history, profile('2025-03-19'), asOfDate('2025-05-01'));

  assert.deepEqual(result.history.cycleLengths, [28, 28, 55, 28]);
  assert.equal(result.history.meanCycleLength, 34.75);
  assert.equal(result.history.robustCycleLength, 28);
  assert.equal(result.history.historyStatus, 'irregular');
  assert.equal(result.prediction.cycleLength, 28);
  assert.equal(result.prediction.confidence, 'low');
});

test('recalculates when a period start is added or corrected', () => {
  const existing = startsFromIntervals('2025-01-01', [28, 28]);
  const initial = buildCycleIntelligence(existing, profile('2025-02-26'), asOfDate('2025-04-01'));
  const withNewPeriod = [...existing, period('2025-03-26')];
  const added = buildCycleIntelligence(withNewPeriod, profile('2025-03-26'), asOfDate('2025-04-01'));
  const corrected = buildCycleIntelligence(
    [...existing, period('2025-03-27')],
    profile('2025-03-27'),
    asOfDate('2025-04-01'),
  );

  assert.equal(initial.prediction.nextPeriodStart, '2025-03-26');
  assert.equal(added.prediction.nextPeriodStart, '2025-04-23');
  assert.equal(corrected.prediction.nextPeriodStart, '2025-04-24');
});

test('validates completed period duration independently from cycle duration', () => {
  const result = analyzeCycleHistory([
    period('2025-01-01', '2025-01-05', true),
    period('2025-01-29', '2025-01-34', true),
  ], asOfDate('2025-02-01'));

  assert.deepEqual(result.validPeriodLengths, [5]);
  assert.equal(result.excludedPeriodCount, 1);
});
