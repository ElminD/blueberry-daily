import { useEffect, useRef } from 'react';

/** How often the clock measures elapsed time while a Prompt is open. */
export const CLOCK_INTERVAL_MS = 100;

/** A monotonic time source in milliseconds. */
export type Now = () => number;

const performanceNow: Now = () => performance.now();

interface PromptClockOptions {
  /** The clock only runs while this is true. Each start measures from that moment. */
  running: boolean;
  /** Time left on the Prompt; a single report never exceeds it. */
  remainingMs: number;
  /** Called with the real time that passed since the previous report. */
  onElapsed: (elapsedMs: number) => void;
  /** Time source, injectable for tests. Defaults to `performance.now()`. */
  now?: Now;
  intervalMs?: number;
}

/**
 * Measures real elapsed time while `running` and reports it about every
 * `intervalMs`. It reports measured deltas, not a fixed step, so a throttled
 * interval never makes the clock drift. Leaving the app does not pause it:
 * when the page becomes visible again, the time spent hidden is reported at
 * once (capped at the time left).
 */
export function usePromptClock({
  running,
  remainingMs,
  onElapsed,
  now = performanceNow,
  intervalMs = CLOCK_INTERVAL_MS,
}: PromptClockOptions): void {
  const remainingRef = useRef(remainingMs);
  const onElapsedRef = useRef(onElapsed);
  const nowRef = useRef(now);
  remainingRef.current = remainingMs;
  onElapsedRef.current = onElapsed;
  nowRef.current = now;

  useEffect(() => {
    if (!running) return;
    let last = nowRef.current();

    const report = () => {
      const current = nowRef.current();
      const elapsed = current - last;
      last = current;
      const capped = Math.min(elapsed, remainingRef.current);
      if (capped > 0) onElapsedRef.current(capped);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') report();
    };

    const id = setInterval(report, intervalMs);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [running, intervalMs]);
}
