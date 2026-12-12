export type FlowLevel = 'spotting' | 'light' | 'medium' | 'heavy' | 'extreme';
export type Mood =
  | 'happy'
  | 'calm'
  | 'neutral'
  | 'sad'
  | 'anxious'
  | 'irritable'
  | 'low'
  | 'energized'
  | 'hopeful'
  | 'overwhelmed'
  | 'content'
  | 'lonely'
  | 'frustrated'
  | 'grateful'
  | 'restless';
export type Symptom =
  | 'cramps'
  | 'headache'
  | 'migraine'
  | 'dizziness'
  | 'bloating'
  | 'fatigue'
  | 'acne'
  | 'tenderness'
  | 'nausea'
  | 'backache'
  | 'appetite'
  | 'discharge'
  | 'other';
export type Goal = 'Understand my cycle' | 'Feel more prepared' | 'Track my wellbeing' | 'Trying to conceive';
export type Appearance = 'light' | 'dark' | 'system';
export interface SymptomEntry {
  symptomId: Symptom;
  severity?: number;
  otherDescription?: string;
}

export interface CycleSettings {
  cycleLength: number;
  periodLength: number;
  lastPeriodStart: string;
  goal?: Goal | null;
}
export interface UserProfile extends CycleSettings { id: string; createdAt: string; }
export interface Period { id: string; startDate: string; endDate?: string; flowByDate?: Record<string, FlowLevel>; isComplete?: boolean; }
export interface DailyLog {
  id?: string;
  date: string;
  period: boolean;
  flow?: FlowLevel;
  cramps: number;
  mood?: Mood;
  symptoms: Symptom[];
  symptomsRecorded?: boolean;
  symptomEntries?: SymptomEntry[];
  energy?: number;
  sleepQuality?: number;
  sleepHours?: number;
  exercise: boolean;
  sex: boolean;
  waterCups?: number;
  weight?: number;
  weightUnit?: 'kg' | 'lb';
  temperature?: number;
  temperatureUnit?: 'c' | 'f';
  medicine?: string;
  ovulationTest?: 'positive' | 'negative' | 'unclear';
  breastSelfExam?: boolean;
  breastChanges?: boolean;
  protectionUsed?: boolean;
  orgasm?: boolean;
  sexCount?: number;
  notes: string;
  createdAt?: string;
  updatedAt: string;
}
export interface Cycle { id: string; startDate: string; endDate?: string; period: Period; }
export type PredictionConfidence = 'insufficient' | 'low' | 'moderate' | 'high';
export type CycleHistoryStatus = 'insufficient' | 'building' | 'regular' | 'irregular';
export interface CycleHistoryAnalysis {
  validPeriodStarts: string[];
  validPeriodLengths: number[];
  cycleLengths: number[];
  meanCycleLength: number | null;
  robustCycleLength: number | null;
  variabilityDays: number | null;
  historyStatus: CycleHistoryStatus;
  confidence: PredictionConfidence;
  excludedPeriodCount: number;
}
export interface Prediction {
  nextPeriodStart: string | null;
  estimatedPeriodEnd: string | null;
  ovulationDate?: string;
  fertileWindowStart?: string;
  fertileWindowEnd?: string;
  cycleLength: number | null;
  source: 'history' | 'settings' | 'unavailable';
  confidence: PredictionConfidence;
  historyStatus: CycleHistoryStatus;
  isOverdue: boolean;
  isEstimate: true;
}
export interface CycleIntelligence {
  history: CycleHistoryAnalysis;
  prediction: Prediction;
}
export interface AppSettings {
  notifications: boolean;
  appearance?: Appearance;
  privacyLock: boolean;
  cycleReminders: boolean;
  dailyWellbeingReminders?: boolean;
  periodReminderLeadDays?: number;
  reminderTime?: string;
  dailyReminderTime?: string;
  nickname?: string;
  loveNotes?: string[];
  loveNoteNotifications?: boolean;
  loveNoteTime?: string;
}
export interface AppData {
  onboarded: boolean;
  profile: UserProfile | null;
  periods: Period[];
  logs: Record<string, DailyLog>;
  settings: AppSettings;
}
