import { useEffect, useRef } from 'react';
import type { Now } from '../usePromptClock';

/** How often the quiet Sudoku clock measures. Nothing on screen depends on it. */
export const ELAPSED_INTERVAL_MS = 1000;

const performanceNow: Now = () => performance.now();

interface ElapsedClockOptions {
  running: boolean;
  /** Called with the real time that passed since the previous report. */
  onElapsed: (elapsedMs: number) => void;
  /** Called when the page is hidden (app switched away or closed), after the last report. */
  onHidden?: () => void;
  now?: Now;
}

/**
 * Counts time only while the page is visible: time with the app in the
 * background or closed is never added, so a Sudoku left overnight does not
 * show a 9-hour solve.
 */
export function useElapsedClock({ running, onElapsed, onHidden, now = performanceNow }: ElapsedClockOptions): void {
  const onElapsedRef = useRef(onElapsed);
  const onHiddenRef = useRef(onHidden);
  const nowRef = useRef(now);
  onElapsedRef.current = onElapsed;
  onHiddenRef.current = onHidden;
  nowRef.current = now;

  useEffect(() => {
    if (!running) return;
    let last: number | null = document.visibilityState === 'hidden' ? null : nowRef.current();

    const report = () => {
      if (last === null) return;
      const current = nowRef.current();
      const elapsed = current - last;
      last = current;
      if (elapsed > 0) onElapsedRef.current(elapsed);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        report();
        last = null;
        onHiddenRef.current?.();
      } else if (last === null) {
        last = nowRef.current();
      }
    };
    const onPageHide = () => {
      report();
      onHiddenRef.current?.();
    };

    const id = setInterval(report, ELAPSED_INTERVAL_MS);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      report();
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [running]);
}
