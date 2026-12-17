// Round 4: a paw taps an even beat four times and stops. She keeps the beat going with four taps.
// Her taps are timed with performance.now() in the pointer-down handler, not at render time, and only
// the gaps between her taps are scored, so a steady delay does not cost her anything.
import { useEffect, useRef, useState } from 'react';
import { blip, unlockAudio } from './audio';
import { addTap, gapsOf, relativeTaps } from './rules';
import type { RoundProps } from './shared';

const LEAD_MS = 700;
const PAW_DOWN_MS = 170;
export const BEATS = 4;

// A paw print in a 40 by 40 box: a wide heel pad with stepped corners and four toe beans, each
// with its own outline and a little gap, so it reads as a paw and not one block.
const PAW_SHAPES: readonly [number, number, number, number][] = [
  [12, 23, 16, 13],
  [10, 26, 20, 7],
  [2, 14, 5, 7],
  [12, 5, 5, 8],
  [23, 5, 5, 8],
  [33, 14, 5, 7],
];

function Paw({ down }: { down: boolean }) {
  return (
    <svg viewBox="0 0 40 40" className="g-senses-paw" aria-hidden shapeRendering="crispEdges">
      <g transform={down ? 'translate(0 2)' : undefined}>
        {PAW_SHAPES.map(([x, y, w, h], k) => (
          <rect key={`o${k}`} x={x - 2} y={y - 2} width={w + 4} height={h + 4} fill="#1f2f4f" />
        ))}
        {PAW_SHAPES.map(([x, y, w, h], k) => (
          <rect key={`f${k}`} x={x} y={y} width={w} height={h} fill={down ? '#c2476b' : '#f6bccb'} />
        ))}
      </g>
    </svg>
  );
}

export function BeatRound({ puzzle, step, watch, answer, onSubmit }: RoundProps) {
  const interval = puzzle.beat.interval;
  const [demoDone, setDemoDone] = useState(false);
  const [pawDown, setPawDown] = useState(false);
  const [beatsHeard, setBeatsHeard] = useState(0);
  const [tapCount, setTapCount] = useState(0);
  const taps = useRef<number[]>([]);
  const submitted = useRef(false);

  const demo = step === 'shown' && watch && !demoDone;
  useEffect(() => {
    if (!(step === 'shown' && watch)) return;
    const timers: number[] = [];
    // Sound is scheduled on the audio clock from here; the lights run on timers beside it.
    unlockAudio();
    for (let i = 0; i < BEATS; i++) {
      const at = LEAD_MS + i * interval;
      blip(at / 1000, i === 0 ? 880 : 660);
      timers.push(
        window.setTimeout(() => {
          setPawDown(true);
          setBeatsHeard(i + 1);
        }, at),
        window.setTimeout(() => setPawDown(false), at + PAW_DOWN_MS),
      );
    }
    timers.push(window.setTimeout(() => setDemoDone(true), LEAD_MS + (BEATS - 1) * interval + 350));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [step, watch, interval]);

  const tapping = step === 'shown' && !demo;
  const reveal = step === 'reveal';

  const tap = (stamp?: number) => {
    if (!tapping || submitted.current) return;
    // The event's own time is when the finger came down, before any busy frame; it shares
    // performance.now()'s clock in Safari 15.4. Anything odd falls back to now.
    const at = performance.now();
    const now = typeof stamp === 'number' && stamp > 0 && Math.abs(at - stamp) < 1000 ? stamp : at;
    unlockAudio();
    blip(0, 660);
    taps.current = addTap(taps.current, now, interval);
    setTapCount(taps.current.length);
    setPawDown(true);
    window.setTimeout(() => setPawDown(false), PAW_DOWN_MS);
    if (taps.current.length >= BEATS) {
      submitted.current = true;
      onSubmit(relativeTaps(taps.current));
    }
  };

  let say = '';
  if (step === 'ready') say = 'A paw taps four even beats, then stops. Keep the beat going with four taps.';
  else if (demo) say = beatsHeard === 0 ? 'Get ready...' : `Beat ${beatsHeard}`;
  else if (step === 'shown')
    say = watch
      ? tapCount === 0
        ? 'Your turn. Tap the pad four times, same beat.'
        : `Tap ${tapCount} of ${BEATS}`
      : 'You missed the beat. Tap four times anyway.';

  const filled = demo ? beatsHeard : tapping ? tapCount : 0;
  const gaps = reveal && answer ? gapsOf(answer) : [];
  // Wide enough for her longest gap, so a slow tap still shows its real length.
  const barScale = Math.max(interval * 1.6, ...gaps.map((g) => g * 1.15));

  return (
    <>
      <div className="g-senses-field g-senses-field--beat">
        {!reveal ? (
          <>
            <button
              type="button"
              className="g-senses-pad"
              aria-label="Tap the pad to keep the beat"
              disabled={!tapping}
              onPointerDown={(e) => {
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                tap(e.timeStamp);
              }}
              onClick={(e) => {
                // A keyboard press arrives as a click with no pointer, so it counts once, not twice.
                if (e.detail === 0) tap();
              }}
            >
              <Paw down={pawDown} />
            </button>
            <div className="g-senses-beats" aria-hidden>
              {Array.from({ length: BEATS }, (_, i) => (
                <span key={i} className={i < filled ? 'g-senses-beat g-senses-beat--on' : 'g-senses-beat'}>
                  {i + 1}
                </span>
              ))}
            </div>
          </>
        ) : (
          <div
            className="g-senses-gaps"
            role="img"
            aria-label={`Your gaps in milliseconds: ${gaps.map((g) => Math.round(g)).join(', ')}. The paw's gap: ${interval}.`}
          >
            <p className="g-senses-gaps__title">Your gaps between taps</p>
            <div className="g-senses-gaps__plot">
              {gaps.map((g, i) => (
                <div key={i} className="g-senses-gaps__bar" style={{ width: `${Math.min(100, (g / barScale) * 100)}%` }}>
                  {Math.round(g)} ms
                </div>
              ))}
              <div className="g-senses-gaps__paw" style={{ left: `${(interval / barScale) * 100}%` }} />
            </div>
            <p className="g-senses-gaps__paw-label" style={{ paddingRight: `${100 - (interval / barScale) * 100}%` }}>
              The paw: {interval} ms
            </p>
          </div>
        )}
      </div>
      {!reveal && (
        <p className="g-senses-say" role="status" aria-live="polite">
          {say}
        </p>
      )}
      {step === 'ready' && <p className="g-senses-key">No sound needed: watch the paw. A long pause starts your taps over.</p>}
      {reveal && <p className="g-senses-key">Green line: the paw's beat. Only your gaps count, not when you started.</p>}
    </>
  );
}
