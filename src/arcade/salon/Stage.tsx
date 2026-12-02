// The pieces every step of the salon shares: the mirror with the client in it and Lemon beside it,
// the request card, the meters and the press-and-hold button.
import { useCallback, useEffect, useMemo, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { PixelImage } from '../../sprites/PixelImage';
import { composeLemon, lemonMotion } from '../../sprites/lemon';
import { cx } from '../../ui/cx';
import { DISCO_BALL, HEART_EMPTY, HEART_FULL, PLANT, SPARKLE, STAR_EMPTY, STAR_FULL, composeStyler } from './art';
import { clientFace, type SalonClient } from './clients';
import { composePortrait, describeHair } from './hair';
import { describeRequest, idealHair, type Attachment, type ClientMood, type Decor, type Hair, type LookRequest } from './rules';

/** Screen pixels per art pixel for the client in the mirror. */
export const PORTRAIT_SCALE = 4;

const MOOD_WORDS: Readonly<Record<ClientMood, string>> = {
  calm: 'calm',
  happy: 'pleased',
  thrilled: 'thrilled',
  shocked: 'shocked',
  unimpressed: 'unimpressed',
};

/** Lemon is the stylist: sitting in her pink hoodie. Composed once, she never changes. */
const LEMON = composeLemon({ pose: 'sit', outfit: 'hoodie' });
const LEMON_MOTION = lemonMotion({ pose: 'sit', outfit: 'hoodie' });

/** The client with (or without) a wig, as one image. */
export function Portrait({
  client,
  mood = 'calm',
  hair,
  scale = PORTRAIT_SCALE,
  label,
}: {
  client: SalonClient;
  mood?: ClientMood;
  hair: Hair | null;
  scale?: number;
  label?: string;
}) {
  const sprite = useMemo(() => composePortrait({ cat: clientFace(client, mood), hair }), [client, mood, hair]);
  return <PixelImage sprite={sprite} scale={scale} label={label ?? `${client.label}, looking ${MOOD_WORDS[mood]}, in ${describeHair(hair)}`} />;
}

/** Where the bulbs sit round the mirror frame: six along the top, four down each side. */
const BULBS: readonly { left: string; top: string }[] = [
  ...Array.from({ length: 6 }, (_, i) => ({ left: `${10 + i * 16}%`, top: '6px' })),
  ...Array.from({ length: 4 }, (_, i) => ({ left: '6px', top: `${24 + i * 20}%` })),
  ...Array.from({ length: 4 }, (_, i) => ({ left: 'calc(100% - 6px)', top: `${24 + i * 20}%` })),
];

interface StageProps {
  client: SalonClient;
  mood?: ClientMood;
  hair: Hair | null;
  decor: readonly Decor[];
  /** Drawn over the client: the spots to scrub, the line to cut to. */
  overlay?: ReactNode;
  /** The attachment on the styler, once Lemon has it out. */
  attachment?: Attachment | null;
  /** The styler is running. */
  busy?: boolean;
  /** Sparkles round the mirror, for a look that landed. */
  sparkle?: boolean;
  /** What Lemon says: the hint for this step. */
  say: string;
}

/** The salon floor: a mirror ringed with bulbs with the client in it, and Lemon with her styler. */
export function Stage({ client, mood = 'calm', hair, decor, overlay, attachment = null, busy = false, sparkle = false, say }: StageProps) {
  const styler = useMemo(() => (attachment ? composeStyler(attachment) : null), [attachment]);
  return (
    <div className="salon-stage">
      {decor.includes('garland') && <div className="salon-garland" aria-hidden="true" />}
      <div className="salon-stage__row">
        <div className={cx('salon-mirror', sparkle && 'salon-mirror--sparkle')}>
          {BULBS.map((spot, i) => (
            <span key={i} className="salon-mirror__bulb" style={spot} aria-hidden="true" />
          ))}
          <div className="salon-mirror__glass">
            <Portrait client={client} mood={mood} hair={hair} />
            {overlay}
            {sparkle && (
              <>
                <span className="salon-sparkle salon-sparkle--a" aria-hidden="true">
                  <PixelImage sprite={SPARKLE} scale={3} decorative />
                </span>
                <span className="salon-sparkle salon-sparkle--b" aria-hidden="true">
                  <PixelImage sprite={SPARKLE} scale={2} decorative />
                </span>
                <span className="salon-sparkle salon-sparkle--c" aria-hidden="true">
                  <PixelImage sprite={SPARKLE} scale={3} decorative />
                </span>
              </>
            )}
          </div>
        </div>
        <div className="salon-stylist">
          <div className="salon-stylist__shelf" aria-hidden="true">
            {decor.includes('disco-ball') && <PixelImage sprite={DISCO_BALL} scale={3} decorative className="salon-disco" />}
            {decor.includes('plant') && <PixelImage sprite={PLANT} scale={3} decorative />}
          </div>
          <div className="salon-stylist__lemon">
            {styler && (
              <span className={cx('salon-styler', busy && 'salon-styler--busy')} aria-hidden="true">
                <PixelImage sprite={styler} scale={3} decorative />
              </span>
            )}
            <PixelImage sprite={LEMON} scale={3} label="Lemon the stylist, in her pink hoodie" motion={LEMON_MOTION} />
          </div>
        </div>
      </div>
      <p className="salon-say" role="status">
        <span className="salon-say__who">Lemon:</span> {say}
      </p>
    </div>
  );
}

/** The look the client asked for: a picture of it on them, and the same in words. */
export function RequestCard({ client, request, compact = false }: { client: SalonClient; request: LookRequest; compact?: boolean }) {
  const ideal = useMemo(() => idealHair(request), [request]);
  const words = describeRequest(request);
  return (
    <section className={cx('bb-frame', 'salon-request', compact && 'salon-request--compact')} aria-label={`${client.name}'s request`}>
      <div className="salon-request__photo">
        <Portrait client={client} mood="happy" hair={ideal} scale={2} label={`The look ${client.name} wants: ${words}`} />
      </div>
      <div className="salon-request__words">
        <span className="salon-request__who">{client.name} wants</span>
        <span className="salon-request__what">{words}</span>
      </div>
    </section>
  );
}

/** A row of pixel stars, some filled. */
export function Stars({ count, of = 5, scale = 3 }: { count: number; of?: number; scale?: number }) {
  return (
    <span className="salon-stars" role="img" aria-label={`${count} out of ${of} stars`}>
      {Array.from({ length: of }, (_, i) => (
        <PixelImage key={i} sprite={i < count ? STAR_FULL : STAR_EMPTY} scale={scale} decorative />
      ))}
    </span>
  );
}

/** The hearts left in this shift. */
export function Hearts({ count, of }: { count: number; of: number }) {
  return (
    <span className="salon-hearts" role="img" aria-label={`${count} of ${of} hearts left`}>
      {Array.from({ length: of }, (_, i) => (
        <PixelImage key={i} sprite={i < count ? HEART_FULL : HEART_EMPTY} scale={3} decorative />
      ))}
    </span>
  );
}

interface MeterProps {
  label: string;
  /** 0 to 1 along the bar. */
  value: number;
  /** The stretch to stop in, 0 to 1. */
  zone?: { start: number; end: number };
  /** Words under the bar, left to right. */
  ends?: readonly [string, string, string];
  tone?: 'heat' | 'water' | 'foam';
}

/** A chunky bar that fills, with the sweet spot marked on it. */
export function Meter({ label, value, zone, ends, tone = 'heat' }: MeterProps) {
  const shown = Math.min(1, Math.max(0, value));
  return (
    <div className={`salon-meter salon-meter--${tone}`}>
      <div
        className="salon-meter__bar"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(shown * 100)}
      >
        {zone && (
          <span
            className="salon-meter__zone"
            style={{ left: `${zone.start * 100}%`, width: `${(Math.min(1, zone.end) - zone.start) * 100}%` }}
          />
        )}
        <span className="salon-meter__fill" style={{ width: `${shown * 100}%` }} />
      </div>
      {ends && (
        <div className="salon-meter__ends" aria-hidden="true">
          <span>{ends[0]}</span>
          <span>{ends[1]}</span>
          <span>{ends[2]}</span>
        </div>
      )}
    </div>
  );
}

interface HoldButtonProps {
  label: string;
  onStart: () => void;
  onEnd: () => void;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * A button that works while it is held down: a finger on the glass, or Space or Enter on a keyboard.
 * It ends when the finger lifts, slides off, or the press is cancelled, and never fires twice for one press.
 */
export function HoldButton({ label, onStart, onEnd, disabled = false, className, children }: HoldButtonProps) {
  const held = useRef(false);
  const end = useRef(onEnd);
  end.current = onEnd;
  const press = useCallback(() => {
    if (held.current || disabled) return;
    held.current = true;
    onStart();
  }, [disabled, onStart]);
  const release = useCallback(() => {
    if (!held.current) return;
    held.current = false;
    end.current();
  }, []);
  // If the button goes away mid-press (the step ends), the press ends with it.
  useEffect(() => release, [release]);

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    // Keep getting this finger's events even if it drifts off the button.
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Not every browser (or test) can capture; the leave handler covers it.
    }
    press();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      press();
    }
  };
  const onKeyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.key === 'Enter') release();
  };
  return (
    <button
      type="button"
      className={cx('bb-frame', 'salon-hold', className)}
      aria-label={label}
      disabled={disabled}
      onPointerDown={onPointerDown}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onBlur={release}
      // A long press must not open the phone's copy or save menu.
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  );
}
