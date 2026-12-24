import * as Notifications from 'expo-notifications';

import type { Reminder } from '../state/reminder';

// The same names as the old app, so ours replace what it left scheduled.
const DAILY = 'meditation_reminder';
const SESSION = 'session_reminder';
const SESSION_DELAY_SECONDS = 240;

const bodies = [
  'Take a moment to find peace and clarity. Your meditation is a check-in away.',
  'Breathe deeply and let go of the day. Lucen is here to guide you.',
  'Centre your mind and focus on your breath.',
  'Remember to take a break. Lucen will make a session just for you.',
  'Find your calm amidst the chaos. Open Lucen and begin.',
];

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function allowNotifications() {
  const now = await Notifications.getPermissionsAsync();
  if (now.granted) return true;
  return now.canAskAgain ? (await Notifications.requestPermissionsAsync()).granted : false;
}

export const notificationsAllowed = async () => (await Notifications.getPermissionsAsync()).granted;

/** The time the old app's reminder was set for, if it was on. */
export async function pendingOldReminder() {
  const found = (await Notifications.getAllScheduledNotificationsAsync()).find((n) => n.identifier === DAILY);
  const trigger = found?.trigger as any;
  const at = trigger?.dateComponents ?? trigger;
  return typeof at?.hour === 'number' ? { hour: at.hour as number, minute: (at.minute ?? 0) as number } : null;
}

export async function scheduleDaily(r: Reminder) {
  if (!r.on) return Notifications.cancelScheduledNotificationAsync(DAILY);
  await Notifications.scheduleNotificationAsync({
    identifier: DAILY,
    content: { title: 'Time to meditate', body: bodies[Math.floor(Math.random() * bodies.length)] },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: r.hour, minute: r.minute },
  });
}

/** Making a meditation takes a few minutes, so call people back in case they left. */
export async function remindAboutSession() {
  if (!(await allowNotifications())) return;
  await Notifications.scheduleNotificationAsync({
    identifier: SESSION,
    content: { title: 'Your meditation', body: 'Come back to listen to your meditation session.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: SESSION_DELAY_SECONDS },
  });
}
export const cancelSessionReminder = () => Notifications.cancelScheduledNotificationAsync(SESSION);
