import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { AppSettings, Prediction } from '../types';
import { buildReminderPlan, planReminderChanges, type ScheduledReminder } from './notificationPlan';

const CHANNEL_ID = 'luma-reminders';
const APP_TAG = 'lumaReminderKind';
let reconciliationQueue: Promise<void> = Promise.resolve();

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (current.status !== 'undetermined') return false;
  await ensureAndroidChannel();
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export interface ReminderSyncResult {
  permissionGranted: boolean | null;
  scheduledCount: number;
}

export function syncLocalReminders(
  settings: AppSettings,
  prediction: Prediction,
  now: Date = new Date(),
): Promise<ReminderSyncResult> {
  const result = reconciliationQueue.then(() => reconcileLocalReminders(settings, prediction, now));
  reconciliationQueue = result.then(() => undefined, () => undefined);
  return result;
}

async function reconcileLocalReminders(
  settings: AppSettings,
  prediction: Prediction,
  now: Date,
): Promise<ReminderSyncResult> {
  const desired = buildReminderPlan(settings, prediction, now);
  if (Platform.OS === 'web') return { permissionGranted: false, scheduledCount: 0 };

  const permission = await Notifications.getPermissionsAsync();
  if (desired.length > 0 && !permission.granted) {
    await cancelOwnedNotifications();
    return { permissionGranted: false, scheduledCount: 0 };
  }

  if (desired.length > 0) await ensureAndroidChannel();
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const owned: ScheduledReminder[] = scheduled.flatMap((notification) => {
    const data = notification.content.data;
    if (!data || typeof data !== 'object' || !(APP_TAG in data)) return [];
    const kind = data[APP_TAG];
    const signature = data.lumaReminderSignature;
    if ((kind !== 'period' && kind !== 'daily') || typeof signature !== 'string') return [];
    return [{ identifier: notification.identifier, signature }];
  });
  const changes = planReminderChanges(owned, desired);

  for (const plan of changes.toSchedule) {
    const common = {
      content: {
        title: plan.kind === 'period' ? 'Your period may be approaching' : 'A moment for your wellbeing',
        body: plan.kind === 'period'
          ? 'Your cycle estimate suggests your period may be coming soon. Dates are estimates, not guarantees.'
          : 'Take a moment to check in with how you are feeling today.',
        data: { [APP_TAG]: plan.kind, lumaReminderSignature: plan.signature },
        sound: false,
      },
    };
    if (plan.kind === 'period') {
      await Notifications.scheduleNotificationAsync({
        ...common,
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: plan.date, channelId: CHANNEL_ID },
      });
    } else {
      await Notifications.scheduleNotificationAsync({
        ...common,
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: plan.hour, minute: plan.minute, channelId: CHANNEL_ID },
      });
    }
  }

  for (const identifier of changes.toCancel) {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  }
  return { permissionGranted: desired.length > 0 ? permission.granted : null, scheduledCount: desired.length };
}

async function cancelOwnedNotifications(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const owned = scheduled.filter((notification) => {
    const kind = notification.content.data?.[APP_TAG];
    return kind === 'period' || kind === 'daily';
  });
  for (const notification of owned) {
    await Notifications.cancelScheduledNotificationAsync(notification.identifier);
  }
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'HUNZY reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: null,
  });
}
