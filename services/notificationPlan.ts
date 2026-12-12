import type { AppSettings, Prediction } from '../types';
import { addDays, formatDateInput, parseDateInput } from '../utils/dates.ts';

export type ReminderPlan =
  | { kind: 'period'; signature: string; date: Date }
  | { kind: 'daily'; signature: string; hour: number; minute: number }
  | { kind: 'love-note'; signature: string; hour: number; minute: number; text: string };

export interface ScheduledReminder {
  identifier: string;
  signature: string;
}

export interface ReminderChanges {
  toCancel: string[];
  toSchedule: ReminderPlan[];
}

export function isValidReminderTime(value: string): boolean {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  return match !== null;
}

function hashNote(note: string): string {
  let hash = 2166136261;
  for (let index = 0; index < note.length; index += 1) {
    hash = Math.imul(hash ^ note.charCodeAt(index), 16777619);
  }
  return (hash >>> 0).toString(36);
}

function localDateAtTime(dateKey: string, time: string): Date | null {
  const date = parseDateInput(dateKey);
  if (!date || !isValidReminderTime(time)) return null;
  const [hour, minute] = time.split(':').map(Number);
  date.setHours(hour, minute, 0, 0);
  return date;
}

export function buildReminderPlan(
  settings: AppSettings,
  prediction: Prediction,
  now: Date = new Date(),
): ReminderPlan[] {
  const plans: ReminderPlan[] = [];

  if (settings.notifications && settings.cycleReminders
    && prediction.source === 'history'
    && (prediction.confidence === 'moderate' || prediction.confidence === 'high')
    && prediction.historyStatus !== 'irregular'
    && prediction.historyStatus !== 'insufficient'
    && !prediction.isOverdue
    && prediction.nextPeriodStart) {
    const leadDays = settings.periodReminderLeadDays ?? 2;
    const reminderDate = parseDateInput(prediction.nextPeriodStart);
    if (reminderDate && Number.isInteger(leadDays) && leadDays >= 1 && leadDays <= 7) {
      const reminderDay = formatDateInput(addDays(reminderDate, -leadDays));
      const date = localDateAtTime(reminderDay, settings.reminderTime ?? '09:00');
      if (date && date.getTime() > now.getTime()) {
        plans.push({
          kind: 'period',
          date,
          signature: `period:${reminderDay}:${settings.reminderTime ?? '09:00'}:${prediction.nextPeriodStart}`,
        });
      }
    }
  }

  if (settings.notifications && settings.dailyWellbeingReminders === true) {
    const time = settings.dailyReminderTime ?? '20:00';
    if (isValidReminderTime(time)) {
      const [hour, minute] = time.split(':').map(Number);
      plans.push({ kind: 'daily', hour, minute, signature: `daily:${time}` });
    }
  }

  const loveNote = settings.loveNotes?.find((note) => note.trim());
  const loveNoteTime = settings.loveNoteTime ?? '20:00';
  if (settings.notifications && settings.loveNoteNotifications === true
    && loveNote && isValidReminderTime(loveNoteTime)) {
    const [hour, minute] = loveNoteTime.split(':').map(Number);
    plans.push({
      kind: 'love-note',
      hour,
      minute,
      text: loveNote,
      signature: `love-note:${loveNoteTime}:${hashNote(loveNote)}`,
    });
  }

  return plans;
}

export function planReminderChanges(
  existing: ScheduledReminder[],
  desired: ReminderPlan[],
): ReminderChanges {
  const toSchedule: ReminderPlan[] = [];
  const retainedIdentifiers = new Set<string>();
  for (const plan of desired) {
    const matching = existing.filter((item) => item.signature === plan.signature);
    if (matching.length > 0) {
      retainedIdentifiers.add(matching[0].identifier);
    } else {
      toSchedule.push(plan);
    }
  }
  return {
    toCancel: existing
      .filter((item) => !retainedIdentifiers.has(item.identifier))
      .map((item) => item.identifier),
    toSchedule,
  };
}
