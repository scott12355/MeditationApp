import type { Reminder } from '../state/reminder';

/** The browser preview has no scheduled notifications. */
export const allowNotifications = async () => true;
export const notificationsAllowed = async () => true;
export const pendingOldReminder = async (): Promise<{ hour: number; minute: number } | null> => null;
export const scheduleDaily = async (_r: Reminder) => {};
export const remindAboutSession = async () => {};
export const cancelSessionReminder = async () => {};
