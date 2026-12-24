export type Reminder = { on: boolean; hour: number; minute: number };

/** Works out the starting reminder from whatever the old app left scheduled. */
export const firstReminder = (old: { usedOldApp: boolean; pending: { hour: number; minute: number } | null }): Reminder =>
  old.usedOldApp && old.pending ? { on: true, ...old.pending } : { on: false, hour: 19, minute: 30 };
