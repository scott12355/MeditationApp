export type Reminder = { on: boolean; hour: number; minute: number };

/** Works out the starting reminder from whatever the old app left scheduled. */
export const firstReminder = (old: { usedOldApp: boolean; pending: { hour: number; minute: number } | null }): Reminder =>
  old.usedOldApp && old.pending ? { on: true, ...old.pending } : { on: false, hour: 19, minute: 30 };

type Phone = { saved: Reminder | null; usedOldApp: boolean; pending: () => Promise<{ hour: number; minute: number } | null>; allowed: () => Promise<boolean> };

/** The reminder as the phone has it. iOS can be slow to answer, so nothing on screen should wait for this. */
export async function checkReminder({ saved, usedOldApp, pending, allowed }: Phone): Promise<Reminder> {
  const r = saved ?? firstReminder({ usedOldApp, pending: usedOldApp ? await pending().catch(() => null) : null });
  return r.on && !(await allowed().catch(() => false)) ? { ...r, on: false } : r;
}
