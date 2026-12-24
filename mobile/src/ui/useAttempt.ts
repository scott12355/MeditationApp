import { useState } from 'react';

/** Runs one action at a time and keeps the reason it failed, ready to show. */
export function useAttempt() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  return {
    busy,
    problem,
    setProblem,
    async attempt(work: () => Promise<void>, handle?: (e: any) => boolean) {
      if (busy) return;
      setBusy(true);
      setProblem(null);
      try {
        await work();
      } catch (e: any) {
        if (!handle?.(e)) setProblem(e.message);
      } finally {
        setBusy(false);
      }
    },
  };
}
