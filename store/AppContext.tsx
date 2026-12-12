import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';
import type { AppData, AppSettings, CycleIntelligence, DailyLog, Goal, UserProfile } from '../types';
import { cycleRepository } from '../services/repository';
import { rebuildPeriodsFromLogs, removeDailyLog, validateDailyLog, type DailyLogInput } from '../services/dailyLogs';
import { dateFromKey, formatDateInput, parseDateInput } from '../utils/dates';
import { buildCycleIntelligence } from '../utils/cycleIntelligence.ts';
import { syncLocalReminders } from '../services/notifications';
import { createTypography, darkColors, lightColors } from '../constants/theme';
import { ThemeContext } from './ThemeContext';
import { mergeAppearancePreference, resolveThemeMode } from '../utils/themePreference';

const emptyData: AppData = {
  onboarded: false,
  profile: null,
  periods: [],
  logs: {},
  settings: { notifications: false, appearance: 'system', privacyLock: false, cycleReminders: false, nickname: '', loveNotes: [], loveNoteNotifications: false, loveNoteTime: '20:00' },
};

interface AppContextValue {
  data: AppData;
  cycleIntelligence: CycleIntelligence;
  ready: boolean;
  reminderPermissionGranted: boolean | null;
  reminderSyncError: string | null;
  saveOnboarding: (settings: { cycleLength: number; periodLength: number; lastPeriodStart: string; goal: Goal | null }) => Promise<void>;
  saveLog: (log: DailyLogInput) => Promise<void>;
  deleteLog: (date: string) => Promise<void>;
  updateSettings: (settings: Partial<AppSettings>) => Promise<void>;
  updateCycleSettings: (settings: Partial<Pick<UserProfile, 'cycleLength' | 'periodLength'>>) => Promise<void>;
  reset: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: React.PropsWithChildren) {
  const systemColorScheme = useColorScheme();
  const [data, setData] = useState<AppData>(emptyData);
  const [ready, setReady] = useState(false);
  const [reminderPermissionGranted, setReminderPermissionGranted] = useState<boolean | null>(null);
  const [reminderSyncError, setReminderSyncError] = useState<string | null>(null);
  const todayKey = formatDateInput(new Date());
  const cycleIntelligence = useMemo(
    () => buildCycleIntelligence(data.periods, data.profile, dateFromKey(todayKey)),
    [data.periods, data.profile, todayKey],
  );
  const theme = useMemo(() => {
    const mode = resolveThemeMode(data.settings.appearance, systemColorScheme);
    const colors = mode === 'dark' ? darkColors : lightColors;
    return { mode, colors, typography: createTypography(colors) };
  }, [data.settings.appearance, systemColorScheme]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    Appearance.setColorScheme(data.settings.appearance === 'light' || data.settings.appearance === 'dark'
      ? data.settings.appearance
      : 'unspecified');
  }, [data.settings.appearance]);

  useEffect(() => {
    let active = true;
    cycleRepository.load().then((saved) => {
      if (active && saved) {
        setData({
          ...saved,
          settings: {
            ...saved.settings,
            appearance: saved.settings?.appearance ?? 'system',
            nickname: saved.settings?.nickname ?? '',
            loveNotes: Array.isArray(saved.settings?.loveNotes) ? saved.settings.loveNotes : [],
            loveNoteNotifications: saved.settings?.loveNoteNotifications ?? false,
            loveNoteTime: saved.settings?.loveNoteTime ?? '20:00',
          },
        });
      }
    }).catch((error: unknown) => {
      console.error('Unable to load local cycle data', error);
    }).finally(() => {
      if (active) setReady(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    setReminderSyncError(null);
    syncLocalReminders(data.settings, cycleIntelligence.prediction).then((result) => {
      if (active) setReminderPermissionGranted(result.permissionGranted);
    }).catch((error: unknown) => {
      console.error('Unable to synchronize local reminders', error);
      if (active) setReminderSyncError('Reminders could not be updated. Please check your settings and try again.');
    });
    return () => { active = false; };
  }, [ready, data.settings, cycleIntelligence.prediction]);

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
    const period = { id: `period-${lastPeriodStart}`, startDate: lastPeriodStart, endDate: lastPeriodStart };
    const firstLog: DailyLog = {
      date: lastPeriodStart, period: true, flow: 'medium', cramps: 0, symptoms: [], symptomsRecorded: false, exercise: false, sex: false, notes: '', updatedAt: new Date().toISOString(),
    };
    await persist({ ...emptyData, onboarded: true, profile, periods: [period], logs: { [lastPeriodStart]: firstLog }, settings: data.settings });
  }, [data.settings, persist]);

  const saveLog = useCallback(async (log: DailyLogInput) => {
    const savedLog = validateDailyLog(log, data.logs[log.date]);
    const logs = { ...data.logs, [savedLog.date]: savedLog };
    const periods = rebuildPeriodsFromLogs(logs);
    const latestCycleStart = periods.at(-1)?.startDate;
    const removedLatestPeriod = data.logs[log.date]?.period && !savedLog.period;
    const profile = data.profile && (latestCycleStart || removedLatestPeriod)
      ? { ...data.profile, lastPeriodStart: latestCycleStart ?? '' }
      : data.profile;
    const next = { ...data, logs, periods, profile };
    await persist(next);
  }, [data, persist]);

  const deleteLog = useCallback(async (date: string) => {
    const logs = removeDailyLog(data.logs, date);
    if (logs === data.logs) return;
    const periods = rebuildPeriodsFromLogs(logs);
    const latestCycleStart = periods.at(-1)?.startDate;
    const profile = data.profile && (latestCycleStart || data.logs[date].period)
      ? { ...data.profile, lastPeriodStart: latestCycleStart ?? '' }
      : data.profile;
    await persist({ ...data, logs, periods, profile });
  }, [data, persist]);

  const updateSettings = useCallback((settings: Partial<AppSettings>) => {
    const mergedSettings = { ...data.settings, ...settings };
    const nextSettings = settings.appearance === undefined
      ? mergedSettings
      : mergeAppearancePreference(mergedSettings, settings.appearance);
    return persist({ ...data, settings: nextSettings });
  }, [data, persist]);
  const updateCycleSettings = useCallback((settings: Partial<Pick<UserProfile, 'cycleLength' | 'periodLength'>>) => {
    if (!data.profile) return Promise.resolve();
    return persist({ ...data, profile: { ...data.profile, ...settings } });
  }, [data, persist]);
  const reset = useCallback(async () => {
    await cycleRepository.clear();
    setData(emptyData);
  }, []);

  const value = useMemo(() => ({ data, cycleIntelligence, ready, reminderPermissionGranted, reminderSyncError, saveOnboarding, saveLog, deleteLog, updateSettings, updateCycleSettings, reset }), [data, cycleIntelligence, ready, reminderPermissionGranted, reminderSyncError, saveOnboarding, saveLog, deleteLog, updateSettings, updateCycleSettings, reset]);
  return <ThemeContext.Provider value={theme}><AppContext.Provider value={value}>{children}</AppContext.Provider></ThemeContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
