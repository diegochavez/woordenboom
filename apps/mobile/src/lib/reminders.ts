import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { ProgressSummary } from '@/lib/progress';

export type ReminderSettings = { enabled: boolean; hour: number };
export const reminderHours = [8, 12, 19, 21] as const;
const defaults: ReminderSettings = { enabled: false, hour: 19 };
const key = (userId: string) => `woordenboom.reminder.${userId}`;
let scheduleGeneration = 0;
let scheduleOperation: Promise<void> = Promise.resolve();

function queueSchedule(operation: () => Promise<void>) {
  const result = scheduleOperation.then(operation);
  scheduleOperation = result.catch(() => {});
  return result;
}

export async function loadReminderSettings(userId: string): Promise<ReminderSettings> {
  const raw = Platform.OS === 'web' ? (typeof localStorage === 'undefined' ? null : localStorage.getItem(key(userId))) : await SecureStore.getItemAsync(key(userId));
  if (!raw) return defaults;
  try {
    const value = JSON.parse(raw) as ReminderSettings;
    if (typeof value.enabled === 'boolean' && reminderHours.some((hour) => hour === value.hour)) return value;
  } catch { /* Ignore old or damaged device preferences. */ }
  return defaults;
}

export async function saveReminderSettings(userId: string, settings: ReminderSettings) {
  const raw = JSON.stringify(settings);
  if (Platform.OS === 'web') localStorage.setItem(key(userId), raw);
  else await SecureStore.setItemAsync(key(userId), raw);
}

export function nextReminderDate(summary: Pick<ProgressSummary, 'dueWords' | 'nextReviewAt'>, hour: number, now = new Date()) {
  if (summary.dueWords === 0 && !summary.nextReviewAt) return null;
  const earliest = summary.dueWords > 0 ? now.getTime() : new Date(summary.nextReviewAt!).getTime();
  if (!Number.isFinite(earliest)) return null;
  const candidate = new Date(now);
  candidate.setHours(hour, 0, 0, 0);
  while (candidate.getTime() <= now.getTime() + 60_000 || candidate.getTime() < earliest) {
    candidate.setDate(candidate.getDate() + 1);
  }
  return candidate;
}

async function cancelScheduled() {
  const Notifications = await import('expo-notifications');
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(scheduled.filter((item) => item.content.data?.kind === 'review-reminder')
    .map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier)));
}

export async function cancelReviewReminders() {
  scheduleGeneration += 1;
  if (Platform.OS !== 'web') await queueSchedule(cancelScheduled);
}

export async function requestReminderPermission() {
  if (Platform.OS === 'web') return false;
  const Notifications = await import('expo-notifications');
  const current = await Notifications.getPermissionsAsync();
  return current.granted || (await Notifications.requestPermissionsAsync()).granted;
}

export async function syncReviewReminder(userId: string, summary: ProgressSummary) {
  if (Platform.OS === 'web') return;
  const generation = ++scheduleGeneration;
  const settings = await loadReminderSettings(userId);
  if (generation !== scheduleGeneration) return;
  await queueSchedule(async () => {
    if (generation !== scheduleGeneration) return;
    const Notifications = await import('expo-notifications');
    const permissions = await Notifications.getPermissionsAsync();
    const date = settings.enabled && permissions.granted ? nextReminderDate(summary, settings.hour) : null;
    await cancelScheduled();
    if (generation !== scheduleGeneration || !date) return;
    await Notifications.scheduleNotificationAsync({
      content: { title: 'A little Dutch, when you’re ready', body: 'You have words ready to review.', data: { kind: 'review-reminder' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
    });
  });
}
