import type { CycleHistoryAnalysis, CycleIntelligence, Period, Prediction, UserProfile } from '../types/index.ts';
import { addDays, dayDifference, formatDateInput, parseDateInput } from './dates.ts';

export const CYCLE_METHODOLOGY = {
  minimumCycleLengthDays: 15,
  maximumCycleLengthDays: 60,
  minimumPeriodLengthDays: 1,
  maximumPeriodLengthDays: 14,
  irregularVariabilityThresholdDays: 8,
  outlierMinimumObservations: 3,
  outlierMinimumDeviationDays: 7,
  outlierMadMultiplier: 3,
  lutealPhaseDays: 14,
  fertileWindowDaysBeforeOvulation: 5,
  fertileWindowDaysAfterOvulation: 1,
} as const;

export interface CyclePredictionMethodology {
  lutealPhaseDays: number;
  fertileWindowDaysBeforeOvulation: number;
  fertileWindowDaysAfterOvulation: number;
}

export type CyclePhase = 'menstrual' | 'follicular' | 'ovulation' | 'luteal';

export type CyclePhaseAssessment =
  | { phase: 'menstrual'; estimated: false; explanation: string }
  | { phase: Exclude<CyclePhase, 'menstrual'>; estimated: true; explanation: string }
  | {
    phase: null;
    estimated: false;
    reason: 'insufficient-history' | 'irregular-history' | 'late' | 'period-due' | 'cycle-data' | 'period-not-logged';
    explanation: string;
  };

const isDateKey = (value: unknown): value is string =>
  typeof value === 'string' && parseDateInput(value) !== null;

export function hasReliableCycleEstimate(
  intelligence: CycleIntelligence,
  dateKey: string,
): boolean {
  if (!isDateKey(dateKey)) throw new RangeError('Cycle estimate date must be a valid YYYY-MM-DD date.');
  const { prediction, history } = intelligence;
  return history.historyStatus === 'regular'
    && prediction.source === 'history'
    && prediction.nextPeriodStart !== null
    && isDateKey(prediction.nextPeriodStart)
    && prediction.nextPeriodStart > dateKey
    && !prediction.isOverdue;
}

export function estimateCyclePhase(
  intelligence: CycleIntelligence,
  dateKey: string,
  cycleStartDate: string | null,
  periodLength: number | null,
  isLoggedPeriodDay: boolean,
): CyclePhaseAssessment {
  if (!isDateKey(dateKey)) throw new RangeError('Cycle phase date must be a valid YYYY-MM-DD date.');
  if (isLoggedPeriodDay) {
    return {
      phase: 'menstrual',
      estimated: false,
      explanation: 'Based on your logged period day.',
    };
  }

  if (intelligence.history.historyStatus === 'irregular') {
    return {
      phase: null,
      estimated: false,
      reason: 'irregular-history',
      explanation: 'Your cycles vary, so phase estimates are hidden. More logged periods can help show a pattern.',
    };
  }
  if (
    intelligence.prediction.isOverdue
    || (intelligence.prediction.nextPeriodStart !== null
      && intelligence.prediction.nextPeriodStart < dateKey)
  ) {
    return {
      phase: null,
      estimated: false,
      reason: 'late',
      explanation: 'This estimate has passed. Log your period if it has started to refresh your cycle.',
    };
  }
  if (intelligence.prediction.nextPeriodStart === dateKey) {
    return {
      phase: null,
      estimated: false,
      reason: 'period-due',
      explanation: 'Your period is estimated for today. Log it when it starts to refresh your cycle.',
    };
  }
  if (!hasReliableCycleEstimate(intelligence, dateKey)) {
    return {
      phase: null,
      estimated: false,
      reason: 'insufficient-history',
      explanation: 'More logged periods are needed to estimate your phase.',
    };
  }
  if (
    !isDateKey(cycleStartDate)
    || cycleStartDate > dateKey
    || !Number.isInteger(periodLength)
    || periodLength === null
    || periodLength < CYCLE_METHODOLOGY.minimumPeriodLengthDays
    || periodLength > CYCLE_METHODOLOGY.maximumPeriodLengthDays
  ) {
    return {
      phase: null,
      estimated: false,
      reason: 'cycle-data',
      explanation: 'A logged period start and typical period length are needed to estimate your phase.',
    };
  }

  const estimatedPeriodEnd = formatDateInput(addDays(
    parseDateInput(cycleStartDate)!,
    periodLength - 1,
  ));
  if (dateKey <= estimatedPeriodEnd) {
    return {
      phase: null,
      estimated: false,
      reason: 'period-not-logged',
      explanation: 'Log period days to identify today’s phase.',
    };
  }

  const { fertileWindowStart, fertileWindowEnd } = intelligence.prediction;
  if (
    !fertileWindowStart
    || !fertileWindowEnd
    || !isDateKey(fertileWindowStart)
    || !isDateKey(fertileWindowEnd)
  ) {
    return {
      phase: null,
      estimated: false,
      reason: 'insufficient-history',
      explanation: 'More logged periods are needed to estimate your phase.',
    };
  }

  if (dateKey < fertileWindowStart) {
    return {
      phase: 'follicular',
      estimated: true,
      explanation: 'Estimated after your period and before your fertile window.',
    };
  }
  if (dateKey <= fertileWindowEnd) {
    return {
      phase: 'ovulation',
      estimated: true,
      explanation: 'Estimated around your fertile window; timing can vary.',
    };
  }
  return {
    phase: 'luteal',
    estimated: true,
    explanation: 'Estimated after ovulation until your next expected period.',
  };
}

const median = (values: number[]): number | null => {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
};

function removeStatisticalOutliers(values: number[]): number[] {
  if (values.length < CYCLE_METHODOLOGY.outlierMinimumObservations) return values;

  const center = median(values);
  if (center === null) return values;
  const mad = median(values.map((value) => Math.abs(value - center))) ?? 0;
  const threshold = Math.max(
    CYCLE_METHODOLOGY.outlierMinimumDeviationDays,
    CYCLE_METHODOLOGY.outlierMadMultiplier * mad,
  );
  const retained = values.filter((value) => Math.abs(value - center) <= threshold);
  return retained.length > 0 ? retained : values;
}

export function analyzeCycleHistory(
  periods: readonly Period[],
  asOfDate: Date = new Date(),
): CycleHistoryAnalysis {
  const asOfKey = formatDateInput(asOfDate);
  const excluded = new Set<number>();
  const byStartDate = new Map<string, number[]>();

  periods.forEach((period, index) => {
    if (!period || !isDateKey(period.startDate) || period.startDate > asOfKey) {
      excluded.add(index);
      return;
    }
    if (period.endDate !== undefined && (
      !isDateKey(period.endDate)
      || period.endDate < period.startDate
      || period.endDate > asOfKey
    )) {
      excluded.add(index);
      return;
    }
    const indexes = byStartDate.get(period.startDate) ?? [];
    indexes.push(index);
    byStartDate.set(period.startDate, indexes);
  });

  for (const indexes of byStartDate.values()) {
    if (indexes.length > 1) indexes.forEach((index) => excluded.add(index));
  }

  const candidates = periods
    .map((period, index) => ({ period, index }))
    .filter(({ index }) => !excluded.has(index))
    .sort((a, b) => a.period.startDate.localeCompare(b.period.startDate));

  for (let index = 0; index < candidates.length - 1; index += 1) {
    const current = candidates[index];
    const next = candidates[index + 1];
    if (current.period.endDate && current.period.endDate >= next.period.startDate) {
      excluded.add(current.index);
      excluded.add(next.index);
    }
  }

  const validPeriods = candidates
    .filter(({ index }) => !excluded.has(index))
    .map(({ period }) => period);
  const validPeriodStarts = validPeriods.map((period) => period.startDate);
  const cycleLengths: number[] = [];

  for (let index = 1; index < validPeriods.length; index += 1) {
    const length = dayDifference(
      parseDateInput(validPeriods[index - 1].startDate)!,
      parseDateInput(validPeriods[index].startDate)!,
    );
    if (
      length >= CYCLE_METHODOLOGY.minimumCycleLengthDays
      && length <= CYCLE_METHODOLOGY.maximumCycleLengthDays
    ) {
      cycleLengths.push(length);
    }
  }

  const validPeriodLengths = validPeriods.flatMap((period) => {
    if (!period.endDate || !period.isComplete) return [];
    const length = dayDifference(
      parseDateInput(period.startDate)!,
      parseDateInput(period.endDate)!,
    ) + 1;
    return length >= CYCLE_METHODOLOGY.minimumPeriodLengthDays
      && length <= CYCLE_METHODOLOGY.maximumPeriodLengthDays
      ? [length]
      : [];
  });

  const minLength = cycleLengths.length ? Math.min(...cycleLengths) : null;
  const maxLength = cycleLengths.length ? Math.max(...cycleLengths) : null;
  const variabilityDays = minLength === null || maxLength === null
    ? null
    : maxLength - minLength;
  const isIrregular = cycleLengths.length >= 2
    && variabilityDays !== null
    && variabilityDays >= CYCLE_METHODOLOGY.irregularVariabilityThresholdDays;
  const historyStatus = cycleLengths.length === 0
    ? 'insufficient'
    : cycleLengths.length === 1
      ? 'building'
      : isIrregular ? 'irregular' : 'regular';
  const confidence = cycleLengths.length === 0
    ? 'insufficient'
    : isIrregular || cycleLengths.length === 1
      ? 'low'
      : cycleLengths.length === 2 ? 'moderate' : 'high';
  const meanCycleLength = cycleLengths.length
    ? cycleLengths.reduce((sum, length) => sum + length, 0) / cycleLengths.length
    : null;

  return {
    validPeriodStarts,
    validPeriodLengths,
    cycleLengths,
    meanCycleLength,
    robustCycleLength: median(removeStatisticalOutliers(cycleLengths)),
    variabilityDays,
    historyStatus,
    confidence,
    excludedPeriodCount: excluded.size,
  };
}

export function buildCycleIntelligence(
  periods: readonly Period[],
  profile: Pick<UserProfile, 'cycleLength' | 'periodLength' | 'lastPeriodStart'> | null,
  asOfDate: Date = new Date(),
  methodology: CyclePredictionMethodology = CYCLE_METHODOLOGY,
): CycleIntelligence {
  if (
    !Number.isInteger(methodology.lutealPhaseDays)
    || methodology.lutealPhaseDays < 1
    || !Number.isInteger(methodology.fertileWindowDaysBeforeOvulation)
    || methodology.fertileWindowDaysBeforeOvulation < 0
    || !Number.isInteger(methodology.fertileWindowDaysAfterOvulation)
    || methodology.fertileWindowDaysAfterOvulation < 0
  ) {
    throw new RangeError('Cycle prediction methodology values must be valid whole days.');
  }
  const history = analyzeCycleHistory(periods, asOfDate);
  const asOfKey = formatDateInput(asOfDate);
  const profileStartIsValid = profile !== null
    && isDateKey(profile.lastPeriodStart)
    && profile.lastPeriodStart <= asOfKey;
  const latestHistoryStart = history.validPeriodStarts.at(-1);
  const latestPeriodStart = profileStartIsValid
    ? latestHistoryStart && latestHistoryStart > profile.lastPeriodStart
      ? latestHistoryStart
      : profile.lastPeriodStart
    : latestHistoryStart ?? null;
  const historyCycleLength = history.robustCycleLength === null
    ? null
    : Math.round(history.robustCycleLength);
  const settingsCycleLength = profile
    && Number.isInteger(profile.cycleLength)
    && profile.cycleLength >= CYCLE_METHODOLOGY.minimumCycleLengthDays
    && profile.cycleLength <= CYCLE_METHODOLOGY.maximumCycleLengthDays
    ? profile.cycleLength
    : null;
  const cycleLength = historyCycleLength ?? settingsCycleLength;
  const source: Prediction['source'] = cycleLength === null || latestPeriodStart === null
    ? 'unavailable'
    : historyCycleLength === null ? 'settings' : 'history';
  const nextPeriodStart = cycleLength !== null && latestPeriodStart !== null
    ? formatDateInput(addDays(parseDateInput(latestPeriodStart)!, cycleLength))
    : null;
  const isOverdue = nextPeriodStart !== null && nextPeriodStart < asOfKey;
  const periodLength = profile
    && Number.isInteger(profile.periodLength)
    && profile.periodLength >= CYCLE_METHODOLOGY.minimumPeriodLengthDays
    && profile.periodLength <= CYCLE_METHODOLOGY.maximumPeriodLengthDays
    ? profile.periodLength
    : null;
  const estimatedPeriodEnd = nextPeriodStart !== null && periodLength !== null
    ? formatDateInput(addDays(parseDateInput(nextPeriodStart)!, periodLength - 1))
    : null;
  const canEstimateFertility = nextPeriodStart !== null
    && nextPeriodStart > asOfKey
    && history.historyStatus === 'regular'
    && source === 'history';
  const ovulationDate = canEstimateFertility
    ? formatDateInput(addDays(
      parseDateInput(nextPeriodStart)!,
      -methodology.lutealPhaseDays,
    ))
    : undefined;
  const fertileWindowStart = ovulationDate
    ? formatDateInput(addDays(
      parseDateInput(ovulationDate)!,
      -methodology.fertileWindowDaysBeforeOvulation,
    ))
    : undefined;
  const fertileWindowEnd = ovulationDate
    ? formatDateInput(addDays(
      parseDateInput(ovulationDate)!,
      methodology.fertileWindowDaysAfterOvulation,
    ))
    : undefined;

  return {
    history,
    prediction: {
      nextPeriodStart,
      estimatedPeriodEnd,
      ovulationDate,
      fertileWindowStart,
      fertileWindowEnd,
      cycleLength,
      source,
      confidence: history.confidence,
      historyStatus: history.historyStatus,
      isOverdue,
      isEstimate: true,
    },
  };
}
