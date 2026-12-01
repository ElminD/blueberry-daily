import { cx } from './cx';
import './TimerBar.css';

type TimerBarProps = {
  /** Time left, from 0 (out) to 1 (full). Values outside the range are clamped. */
  fraction: number;
  /** Number of pixel segments in the bar. */
  segments?: number;
  /** At or below this fraction the bar turns to its "nearly out" color. */
  lowAt?: number;
  /** Accessible name. */
  label?: string;
  /** Optional readable value, such as "12 seconds left". */
  valueText?: string;
  className?: string;
};

/** A segmented pixel bar showing how much time is left. Presentational only. */
export function TimerBar({
  fraction,
  segments = 15,
  lowAt = 0.25,
  label = 'Time left',
  valueText,
  className,
}: TimerBarProps) {
  const clamped = Number.isFinite(fraction) ? Math.min(1, Math.max(0, fraction)) : 0;
  const filled = Math.ceil(clamped * segments - 1e-9);
  const low = clamped > 0 && clamped <= lowAt;
  const percent = Math.round(clamped * 100);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={valueText}
      className={cx('bb-frame', 'bb-timer', low && 'bb-timer--low', clamped === 0 && 'bb-timer--out', className)}
    >
      <div className="bb-timer__track">
        {Array.from({ length: segments }, (_, i) => (
          <span key={i} className={cx('bb-timer__seg', i < filled && 'bb-timer__seg--on')} />
        ))}
      </div>
    </div>
  );
}
