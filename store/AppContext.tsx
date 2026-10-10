import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppData, AppSettings, DailyLog, Goal, UserProfile } from '../types';
import { cycleRepository } from '../services/repository';
import { dateFromKey, dayDifference } from '../utils/dates';

const emptyData: AppData = {
  onboarded: false,
  profile: null,
  periods: [],
  logs: {},
  settings: { notifications: false, appearance: 'light', privacyLock: false, cycleReminders: false },
};

interface AppContextValue {
  data: AppData;
  ready: boolean;
  saveOnboarding: (settings: { cycleLength: number; periodLength: number; lastPeriodStart: string; goal: Goal | null }) => Promise<void>;
  saveLog: (log: Omit<DailyLog, 'updatedAt'>) => Promise<void>;
  updateSettings: (settings: Partial<AppSettings>) => Promise<void>;
  updateCycleSettings: (settings: Partial<Pick<UserProfile, 'cycleLength' | 'periodLength'>>) => Promise<void>;
  reset: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: React.PropsWithChildren) {
  const [data, setData] = useState<AppData>(emptyData);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    cycleRepository.load().then((saved) => {
      if (active && saved) setData(saved);
    }).catch((error: unknown) => {
      console.error('Unable to load local cycle data', error);
    }).finally(() => {
      if (active) setReady(true);
    });
    return () => { active = false; };
  }, []);

  const persist = useCallback(async (next: AppData) => {
    await cycleRepository.save(next);
    setData(next);
  }, []);

  const saveOnboarding = useCallback(async ({ cycleLength, periodLength, lastPeriodStart, goal }: { cycleLength: number; periodLength: number; lastPeriodStart: string; goal: Goal | null }) => {
    const profile: UserProfile = {
      id: 'local-profile',
      createdAt: new Date().toISOString(),
      cycleLength,
      periodLength,
      lastPeriodStart,
      goal,
    };
    const date = new Date(`${lastPeriodStart}T00:00:00`);
    const period = { id: `period-${lastPeriodStart}`, startDate: lastPeriodStart, endDate: lastPeriodStart };
    const firstLog: DailyLog = {
      date: lastPeriodStart, period: true, flow: 'medium', cramps: 0, symptoms: [], exercise: false, sex: false, notes: '', updatedAt: new Date().toISOString(),
    };
    await persist({ ...emptyData, onboarded: true, profile, periods: [period], logs: { [lastPeriodStart]: firstLog }, settings: data.settings });
  }, [data.settings, persist]);

  const saveLog = useCallback(async (log: Omit<DailyLog, 'updatedAt'>) => {
    const logs = { ...data.logs, [log.date]: { ...log, updatedAt: new Date().toISOString() } };
    const periodDates = Object.values(logs).filter((entry) => entry.period).sort((a, b) => a.date.localeCompare(b.date));
    const periods: AppData['periods'] = [];
    for (const entry of periodDates) {
      const previous = periods[periods.length - 1];
      if (previous?.endDate && dayDifference(dateFromKey(previous.endDate), dateFromKey(entry.date)) === 1) {
        previous.endDate = entry.date;
        previous.flowByDate = { ...previous.flowByDate, ...(entry.flow ? { [entry.date]: entry.flow } : {}) };
      } else {
        periods.push({ id: `period-${entry.date}`, startDate: entry.date, endDate: entry.date, flowByDate: entry.flow ? { [entry.date]: entry.flow } : {} });
      }
    }
    for (const period of periods) {
      if (!period.endDate) continue;
      const followingDay = new Date(dateFromKey(period.endDate));
      followingDay.setDate(followingDay.getDate() + 1);
      const nextLog = logs[`${followingDay.getFullYear()}-${String(followingDay.getMonth() + 1).padStart(2, '0')}-${String(followingDay.getDate()).padStart(2, '0')}`];
      period.isComplete = Boolean(nextLog && !nextLog.period);
    }
    const latestCycleStart = periods[periods.length - 1]?.startDate;
    const profile = data.profile && latestCycleStart ? { ...data.profile, lastPeriodStart: latestCycleStart } : data.profile;
    const next = { ...data, logs, periods, profile };
    await persist(next);
  }, [data, persist]);

  const updateSettings = useCallback((settings: Partial<AppSettings>) => persist({ ...data, settings: { ...data.settings, ...settings } }), [data, persist]);
  const updateCycleSettings = useCallback((settings: Partial<Pick<UserProfile, 'cycleLength' | 'periodLength'>>) => {
    if (!data.profile) return Promise.resolve();
    return persist({ ...data, profile: { ...data.profile, ...settings } });
  }, [data, persist]);
  const reset = useCallback(async () => {
    await cycleRepository.clear();
    setData(emptyData);
  }, []);

  const value = useMemo(() => ({ data, ready, saveOnboarding, saveLog, updateSettings, updateCycleSettings, reset }), [data, ready, saveOnboarding, saveLog, updateSettings, updateCycleSettings, reset]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
