export type FlowLevel = 'spotting' | 'light' | 'medium' | 'heavy';
export type Mood = 'calm' | 'happy' | 'low' | 'anxious' | 'irritable' | 'energized';
export type Symptom = 'cramps' | 'headache' | 'bloating' | 'fatigue' | 'tenderness' | 'acne' | 'backache';
export type Goal = 'Understand my cycle' | 'Feel more prepared' | 'Track my wellbeing' | 'Trying to conceive';
export type Appearance = 'light' | 'dark' | 'system';

export interface CycleSettings {
  cycleLength: number;
  periodLength: number;
  lastPeriodStart: string;
  goal?: Goal | null;
}
export interface UserProfile extends CycleSettings { id: string; createdAt: string; }
export interface Period { id: string; startDate: string; endDate?: string; flowByDate?: Record<string, FlowLevel>; isComplete?: boolean; }
export interface DailyLog {
  date: string;
  period: boolean;
  flow?: FlowLevel;
  cramps: number;
  mood?: Mood;
  symptoms: Symptom[];
  sleepHours?: number;
  exercise: boolean;
  sex: boolean;
  notes: string;
  updatedAt: string;
}
export interface Cycle { id: string; startDate: string; endDate?: string; period: Period; }
export interface Prediction { nextPeriodStart: string; fertileWindowStart?: string; fertileWindowEnd?: string; isEstimate: true; }
export interface AppSettings {
  notifications: boolean;
  appearance: Appearance;
  privacyLock: boolean;
  cycleReminders: boolean;
}
export interface AppData {
  onboarded: boolean;
  profile: UserProfile | null;
  periods: Period[];
  logs: Record<string, DailyLog>;
  settings: AppSettings;
}
