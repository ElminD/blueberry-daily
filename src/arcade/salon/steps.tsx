// The three things Lemon does to a wig: wash it, trim it, style it. Each step owns its own little
// state while it is played and hands back the hair (and a score) when she is done. The scoring and
// the hair rules live in rules.ts; these only turn touches into calls to them.
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { PixelImage } from '../../sprites/PixelImage';
import { Button } from '../../ui';
import { cx } from '../../ui/cx';
import { SCISSORS, composeStyler } from './art';
import type { SalonClient } from './clients';
import { BANGS_TOP, LENGTH_TOP } from './hair';
import { HoldButton, Meter, PORTRAIT_SCALE, Stage } from './Stage';
import {
  ATTACHMENTS,
  ATTACHMENT_LABEL,
  ATTACHMENT_NAME,
  ATTACHMENT_STYLE,
  DRY_MAX,
  DRY_PARCHED,
  DRY_READY,
  LENGTH_ROWS,
  RINSE_MAX,
  RINSE_SOAKED,
  TARGET_BANGS,
  attachmentFor,
  heatOutcome,
  requestStyles,
  scoreWash,
  snip,
  styleSection,
  trimVerdict,
  type Attachment,
  type ClientMood,
  type Decor,
  type Finish,
  type Hair,
  type HairStyle,
  type HeatOutcome,
  type Job,
  type TrimVerdict,
} from './rules';

interface StepProps {
  client: SalonClient;
  job: Job;
  hair: Hair;
  decor: readonly Decor[];
}

/** Runs `tick` on a steady beat while something is held. Stops by itself when the step goes away. */
function useBeat(tick: () => void, ms: number): { start: () => void; stop: () => void } {
  const timer = useRef<number | null>(null);
  const latest = useRef(tick);
  latest.current = tick;
  const stop = useCallback(() => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
  }, []);
  const start = useCallback(() => {
    stop();
    timer.current = window.setInterval(() => latest.current(), ms);
  }, [ms, stop]);
  useEffect(() => stop, [stop]);
  return { start, stop };
}

/** A short buzz on phones that have one. Never an error where there is none. */
function buzz(ms: number): void {
  try {
    navigator.vibrate?.(ms);
  } catch {
    // No buzzer, no problem.
  }
}

// ---------------------------------------------------------------------------------------------
// Wash

const SCRUB_SPOTS = ['left side', 'top', 'right side'] as const;
/** Finger travel, in screen pixels, to work one spot up to a full lather. */
const SCRUB_PIXELS = 420;
/** What one tap (or key press) adds, for anyone who cannot rub. */
const SCRUB_TAP = 0.12;
/** Milliseconds of water to get the suds out. */
const RINSE_MS = 2200;
const RINSE_TICK = 40;

export function WashStep({ client, job, hair, decor, onDone }: StepProps & { onDone: (score: number) => void }) {
  const [lather, setLather] = useState<readonly number[]>([0, 0, 0]);
  const [rinse, setRinse] = useState<number | null>(null);
  const [rinsing, setRinsing] = useState(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const scrubbing = rinse === null;

  const addLather = useCallback((spot: number, amount: number) => {
    setLather((now) => now.map((l, i) => (i === spot ? Math.min(1, l + amount) : l)));
  }, []);

  // Later in a shift the lather dries out, so she has to keep every spot going.
  const decay = job.difficulty.latherDecay;
  useEffect(() => {
    if (!scrubbing || decay <= 0) return;
    const timer = window.setInterval(() => setLather((now) => now.map((l) => Math.max(0, l - decay * 0.25))), 250);
    return () => window.clearInterval(timer);
  }, [scrubbing, decay]);

  const onScrubMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!scrubbing) return;
    const box = e.currentTarget.getBoundingClientRect();
    const previous = last.current;
    last.current = { x: e.clientX, y: e.clientY };
    if (!previous || box.width === 0) return;
    const moved = Math.hypot(e.clientX - previous.x, e.clientY - previous.y);
    const spot = Math.min(2, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * 3)));
    addLather(spot, moved / SCRUB_PIXELS);
  };
  const endScrub = () => {
    last.current = null;
  };

  const water = useBeat(() => setRinse((r) => Math.min(RINSE_MAX, (r ?? 0) + RINSE_TICK / RINSE_MS)), RINSE_TICK);
  const foam = lather.reduce((sum, l) => sum + l, 0) / lather.length;
  const rinsed = rinse ?? 0;
  const clean = rinsed >= 1;
  const soaked = rinsed > RINSE_SOAKED;

  const shown: Hair = useMemo(() => {
    const finish: Finish = clean ? 'wet' : 'raw';
    return {
      ...hair,
      sections: hair.sections.map((s) => ({ ...s, finish })),
      // Quantized so the picture is only redrawn when a blob of foam comes or goes.
      lather: Math.round(foam * (1 - Math.min(1, rinsed)) * 14) / 14,
    };
  }, [hair, foam, rinsed, clean]);

  let say: string;
  if (scrubbing) say = foam >= 0.95 ? 'So foamy! Time to rinse.' : 'Rub the wig to lather it up. Get all three spots.';
  else if (soaked) say = `Too much water! ${client.name} is soaked.`;
  else if (clean) say = 'Squeaky clean. Towel time!';
  else say = rinsed > 0 ? 'Still sudsy. Keep rinsing.' : 'Hold the button to rinse out the suds.';
  const mood: ClientMood = soaked ? 'shocked' : 'calm';

  return (
    <>
      <Stage
        client={client}
        mood={mood}
        hair={shown}
        decor={decor}
        say={say}
        overlay={
          scrubbing ? (
            <div
              className="salon-scrub"
              onPointerDown={(e) => (last.current = { x: e.clientX, y: e.clientY })}
              onPointerMove={onScrubMove}
              onPointerUp={endScrub}
              onPointerCancel={endScrub}
              onPointerLeave={endScrub}
            >
              {SCRUB_SPOTS.map((spot, i) => (
                <button
                  key={spot}
                  type="button"
                  className="salon-scrub__spot"
                  aria-label={`Scrub the ${spot}: ${Math.round(lather[i]! * 100)} percent lathered`}
                  onClick={() => addLather(i, SCRUB_TAP)}
                />
              ))}
            </div>
          ) : (
            rinsing && <div className="salon-water" aria-hidden="true" />
          )
        }
      />
      <div className="salon-controls">
        {scrubbing ? (
          <>
            <div className="salon-lather">
              {SCRUB_SPOTS.map((spot, i) => (
                <div key={spot} className="salon-lather__spot">
                  <span className="salon-lather__name">{spot === 'top' ? 'Top' : spot === 'left side' ? 'Left' : 'Right'}</span>
                  <Meter label={`Lather on the ${spot}`} value={lather[i]!} tone="foam" />
                </div>
              ))}
            </div>
            <Button block onClick={() => setRinse(0)}>
              Rinse
            </Button>
          </>
        ) : (
          <>
            <Meter
              label="Rinse"
              value={rinsed / RINSE_MAX}
              zone={{ start: 1 / RINSE_MAX, end: RINSE_SOAKED / RINSE_MAX }}
              ends={['sudsy', 'clean', 'soaked']}
              tone="water"
            />
            <HoldButton
              label="Hold to rinse"
              className="salon-hold--wide"
              onStart={() => {
                setRinsing(true);
                water.start();
              }}
              onEnd={() => {
                setRinsing(false);
                water.stop();
              }}
            >
              Hold to rinse
            </HoldButton>
            <Button block variant="secondary" disabled={rinsed === 0} onClick={() => onDone(scoreWash(lather, rinsed))}>
              Towel off
            </Button>
          </>
        )}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Trim

/** Names for the locks, left to right, by how many there are. */
export function sectionNames(count: number): string[] {
  if (count === 2) return ['Left', 'Right'];
  const half = count / 2;
  return Array.from({ length: count }, (_, i) => (i < half ? `L${i + 1}` : `R${i - half + 1}`));
}

const VERDICT_WORD: Readonly<Record<TrimVerdict, string>> = { long: 'long', right: 'good', short: 'oops' };
const VERDICT_SPOKEN: Readonly<Record<TrimVerdict, string>> = { long: 'too long', right: 'just right', short: 'too short' };

const SHORT_QUIPS = [
  'Oops. A little breezy.',
  'It will grow back! (It is a wig. It will not.)',
  'Bold. Very bold.',
  'We will call it "edgy".',
] as const;

export function TrimStep({ client, job, hair, decor, onDone }: StepProps & { onDone: (hair: Hair) => void }) {
  const [lengths, setLengths] = useState<readonly number[]>(() => hair.sections.map((s) => s.length));
  const [bangs, setBangs] = useState<number | null>(hair.bangs);
  const cutting = useRef<number | 'bangs' | null>(null);
  const target = LENGTH_ROWS[job.request.length];
  const tol = job.difficulty.trimTolerance;
  const bangsTol = Math.min(1, tol);

  const cut = useCallback(() => {
    const which = cutting.current;
    if (which === null) return;
    if (which === 'bangs') setBangs((b) => (b === null ? null : snip(b, 0)));
    else setLengths((now) => now.map((l, i) => (i === which ? snip(l) : l)));
  }, []);
  const scissors = useBeat(cut, job.difficulty.snipMs);
  const startCut = (which: number | 'bangs') => {
    cutting.current = which;
    cut(); // One snip right away, so a quick tap is exactly one row.
    scissors.start();
  };
  const stopCut = () => {
    cutting.current = null;
    scissors.stop();
  };

  const verdicts = lengths.map((l) => trimVerdict(l, target, tol));
  const bangsVerdict = bangs === null ? null : trimVerdict(bangs, TARGET_BANGS, bangsTol);
  const shorts = verdicts.filter((v) => v === 'short').length + (bangsVerdict === 'short' ? 1 : 0);
  const longs = verdicts.filter((v) => v === 'long').length + (bangsVerdict === 'long' ? 1 : 0);
  // The first time each lock goes too short, the client jumps and the phone buzzes.
  const seenShorts = useRef(0);
  useEffect(() => {
    if (shorts > seenShorts.current) buzz(60);
    seenShorts.current = shorts;
  }, [shorts]);

  const shown: Hair = useMemo(
    () => ({ ...hair, bangs, sections: hair.sections.map((s, i) => ({ ...s, length: lengths[i]! })) }),
    [hair, lengths, bangs],
  );
  const names = sectionNames(lengths.length);
  const half = lengths.length / 2;

  let say: string;
  if (shorts > 0) say = SHORT_QUIPS[(shorts - 1) % SHORT_QUIPS.length]!;
  else if (longs === 0) say = 'Snip snip! That is the length.';
  else say = 'Hold a lock to snip it. Let go at the dashed line.';

  const px = PORTRAIT_SCALE;
  const lockButton = (i: number) => (
    <HoldButton
      key={i}
      label={`Cut lock ${names[i]}: ${VERDICT_SPOKEN[verdicts[i]!]}`}
      className={cx('salon-lock', `salon-lock--${verdicts[i]}`)}
      onStart={() => startCut(i)}
      onEnd={stopCut}
    >
      <PixelImage sprite={SCISSORS} scale={3} decorative />
      <span className="salon-lock__name">{names[i]}</span>
      <span className="salon-lock__state">{VERDICT_WORD[verdicts[i]!]}</span>
    </HoldButton>
  );

  return (
    <>
      <Stage
        client={client}
        mood={shorts > 0 ? 'shocked' : 'calm'}
        hair={shown}
        decor={decor}
        say={say}
        overlay={
          <div className="salon-guide" aria-hidden="true">
            <span
              className="salon-guide__band"
              style={{ top: (LENGTH_TOP + target - tol + 1) * px, height: Math.max(1, tol * 2) * px }}
            />
            <span className="salon-guide__line" style={{ top: (LENGTH_TOP + target + 1) * px }} />
            {bangs !== null && <span className="salon-guide__line salon-guide__line--bangs" style={{ top: (BANGS_TOP + TARGET_BANGS) * px }} />}
          </div>
        }
      />
      <div className="salon-controls">
        <div className="salon-locks">
          {lengths.slice(0, half).map((_, i) => lockButton(i))}
          {bangs !== null && bangsVerdict !== null ? (
            <HoldButton
              label={`Cut the bangs: ${VERDICT_SPOKEN[bangsVerdict]}`}
              className={cx('salon-lock', 'salon-lock--bangs', `salon-lock--${bangsVerdict}`)}
              onStart={() => startCut('bangs')}
              onEnd={stopCut}
            >
              <PixelImage sprite={SCISSORS} scale={3} decorative />
              <span className="salon-lock__name">Bangs</span>
              <span className="salon-lock__state">{VERDICT_WORD[bangsVerdict]}</span>
            </HoldButton>
          ) : (
            <span className="salon-locks__face" aria-hidden="true" />
          )}
          {lengths.slice(half).map((_, i) => lockButton(half + i))}
        </div>
        <Button block onClick={() => onDone(shown)}>
          Done trimming
        </Button>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Style

/** Milliseconds of hot air to take the hair from dripping to fully dry (1 on the dryer meter). */
const DRY_MS = 2600;
const DRY_TICK = 40;
const HEAT_TICK = 30;

const STYLE_SHORT: Readonly<Record<HairStyle, string>> = { sleek: 'sleek', waves: 'waves', blowout: 'blow', curls: 'curls' };
const FINISH_WORD: Readonly<Record<Finish, string>> = {
  raw: 'dusty',
  wet: 'wet',
  dry: 'dry',
  limp: 'limp',
  frizz: 'frizz',
  sleek: 'sleek',
  waves: 'waves',
  blowout: 'blow',
  curls: 'curls',
};

const OUTCOME_SAY: Readonly<Record<HeatOutcome, string>> = {
  limp: 'Too soon. That one fell limp. Try it again.',
  good: 'Nice! That will hold.',
  perfect: 'Perfect! Chef kiss.',
  frizz: 'Too hot! That one frizzed.',
};

export function StyleStep({
  client,
  job,
  hair,
  decor,
  attachments,
  onDone,
}: StepProps & { attachments: readonly Attachment[]; onDone: (hair: Hair, dryness: number) => void }) {
  const [attachment, setAttachment] = useState<Attachment>('dryer');
  const [dryness, setDryness] = useState(0);
  const [drying, setDrying] = useState(false);
  const [sections, setSections] = useState(hair.sections);
  const [ponytail, setPonytail] = useState(false);
  const [heat, setHeat] = useState<{ section: number; value: number } | null>(null);
  const [lastOutcome, setLastOutcome] = useState<HeatOutcome | 'wet' | null>(null);
  const hold = useRef<{ section: number; since: number } | null>(null);
  const drynessNow = useRef(0);
  drynessNow.current = dryness;

  const air = useBeat(() => setDryness((d) => Math.min(DRY_MAX, d + DRY_TICK / DRY_MS)), DRY_TICK);

  const finishHold = useCallback(
    (value: number) => {
      const held = hold.current;
      if (!held) return;
      hold.current = null;
      const outcome = heatOutcome(value, job.sweetSpots[held.section]!);
      const dry = drynessNow.current;
      setSections((now) => now.map((s, i) => (i === held.section ? styleSection(s, attachment, outcome, dry) : s)));
      setLastOutcome(dry < DRY_READY ? 'wet' : outcome);
      setHeat(null);
      if (outcome === 'frizz') buzz(80);
    },
    [attachment, job.sweetSpots],
  );
  const heater = useBeat(() => {
    const held = hold.current;
    if (!held) return;
    const value = (Date.now() - held.since) / job.difficulty.heatMs;
    if (value >= 1) {
      // Held to the very end: it scorches by itself.
      heater.stop();
      finishHold(1.01);
    } else {
      setHeat({ section: held.section, value });
    }
  }, HEAT_TICK);
  const startHeat = (section: number) => {
    hold.current = { section, since: Date.now() };
    setHeat({ section, value: 0 });
    setLastOutcome(null);
    heater.start();
  };
  const endHeat = () => {
    heater.stop();
    const held = hold.current;
    if (held) finishHold((Date.now() - held.since) / job.difficulty.heatMs);
  };

  const ready = dryness >= DRY_READY;
  const parched = dryness > DRY_PARCHED;
  const shown: Hair = useMemo(() => {
    // Until a lock is styled it shows how dry the whole head is.
    const unstyled: Finish = !ready ? 'wet' : dryness > 1.05 ? 'frizz' : 'dry';
    return {
      ...hair,
      ponytail,
      sections: sections.map((s) => (s.finish === 'wet' || s.finish === 'raw' || s.finish === 'dry' ? { ...s, finish: unstyled } : s)),
    };
  }, [hair, sections, ponytail, ready, dryness]);
  const finished: Hair = useMemo(
    () => ({ ...hair, ponytail, sections: sections.map((s) => (s.finish === 'wet' && ready ? { ...s, finish: 'dry' as const } : s)) }),
    [hair, sections, ponytail, ready],
  );

  const names = sectionNames(sections.length);
  const half = sections.length / 2;
  const made = ATTACHMENT_STYLE[attachment];
  const { main, accent } = requestStyles(job.request);
  const styledAll = sections.every((s, i) => s.finish === job.request.styles[i]);

  let say: string;
  if (heat) say = 'Hold it... let go in the gold!';
  else if (lastOutcome === 'wet') say = 'It is still wet, so it fell limp. Dry it first with the dryer.';
  else if (lastOutcome) say = OUTCOME_SAY[lastOutcome];
  else if (!ready) say = attachment === 'dryer' ? 'Hold to blow-dry. Stop in the gold.' : 'The wig is still wet. Dry it first with the dryer.';
  else if (attachment === 'dryer') say = parched ? 'That is VERY dry. Pick an attachment and style it.' : 'Dry enough! Now pick an attachment.';
  else if (styledAll) say = job.request.ponytail && !ponytail ? 'Gorgeous. Now tie it up!' : 'Gorgeous! Show the client.';
  else say = `Hold a lock to wrap it. The ${ATTACHMENT_NAME[attachment]} makes ${made === 'blowout' ? 'a blowout' : made}.`;

  const wantedHint = accent
    ? `Use the ${ATTACHMENT_NAME[attachmentFor(main)]} for most of it, the ${ATTACHMENT_NAME[attachmentFor(accent)]} by the face.`
    : `This look needs the ${ATTACHMENT_NAME[attachmentFor(main)]}.`;

  const lockButton = (i: number) => {
    const s = sections[i]!;
    const wanted = job.request.styles[i]!;
    const state = s.finish === 'wet' && ready ? 'dry' : s.finish;
    const match = s.finish === wanted;
    return (
      <HoldButton
        key={i}
        label={`Style lock ${names[i]}: now ${FINISH_WORD[state]}, wants ${wanted}`}
        className={cx('salon-lock', match && 'salon-lock--right', (s.finish === 'limp' || s.finish === 'frizz') && 'salon-lock--short')}
        onStart={() => startHeat(i)}
        onEnd={endHeat}
      >
        <span className="salon-lock__name">{names[i]}</span>
        <span className="salon-lock__state">{FINISH_WORD[state]}</span>
        <span className={cx('salon-lock__want', !match && 'salon-lock__want--ask')}>{match ? (s.perfect ? 'perfect' : 'good') : STYLE_SHORT[wanted]}</span>
      </HoldButton>
    );
  };

  return (
    <>
      <Stage
        client={client}
        mood={lastOutcome === 'frizz' ? 'shocked' : 'calm'}
        hair={shown}
        decor={decor}
        attachment={attachment}
        busy={drying || heat !== null}
        say={say}
      />
      <div className="salon-controls">
        <div className="salon-tools" role="group" aria-label="Styler attachments">
          {ATTACHMENTS.map((a) => {
            const owned = attachments.includes(a);
            return (
              <button
                key={a}
                type="button"
                className={cx('bb-frame', 'salon-tool', a === attachment && 'salon-tool--on')}
                aria-pressed={a === attachment}
                aria-label={owned ? `Use the ${ATTACHMENT_NAME[a]}` : `The ${ATTACHMENT_NAME[a]} is locked`}
                disabled={!owned}
                onClick={() => {
                  // No swapping heads while one is wrapped in hair.
                  if (hold.current) return;
                  setAttachment(a);
                  setLastOutcome(null);
                }}
              >
                <ToolIcon attachment={a} />
                <span className="salon-tool__name">{owned ? ATTACHMENT_LABEL[a] : 'Locked'}</span>
              </button>
            );
          })}
        </div>
        {attachment === 'dryer' ? (
          <>
            <Meter
              label="How dry the wig is"
              value={dryness / DRY_MAX}
              zone={{ start: DRY_READY / DRY_MAX, end: DRY_PARCHED / DRY_MAX }}
              ends={['dripping', 'ready', 'parched']}
            />
            <HoldButton
              label="Hold to blow-dry"
              className="salon-hold--wide"
              onStart={() => {
                setDrying(true);
                setLastOutcome(null);
                air.start();
              }}
              onEnd={() => {
                setDrying(false);
                air.stop();
              }}
            >
              Hold to blow-dry
            </HoldButton>
            <p className="salon-hint">{wantedHint}</p>
          </>
        ) : (
          <>
            <Meter
              label="Heat"
              value={heat?.value ?? 0}
              zone={heat ? job.sweetSpots[heat.section] : undefined}
              ends={['limp', heat ? 'let go in the gold' : 'hold a lock', 'frizz']}
            />
            <div className="salon-locks">
              {sections.slice(0, half).map((_, i) => lockButton(i))}
              <span className="salon-locks__face" aria-hidden="true" />
              {sections.slice(half).map((_, i) => lockButton(half + i))}
            </div>
          </>
        )}
        <div className="salon-finish">
          <button
            type="button"
            className={cx('bb-frame', 'salon-toggle', ponytail && 'salon-toggle--on')}
            aria-pressed={ponytail}
            onClick={() => setPonytail((p) => !p)}
          >
            {ponytail ? 'Ponytail: up' : 'Ponytail: down'}
          </button>
          <Button onClick={() => onDone(finished, dryness)}>All done</Button>
        </div>
      </div>
    </>
  );
}

function ToolIcon({ attachment }: { attachment: Attachment }) {
  const sprite = useMemo(() => composeStyler(attachment), [attachment]);
  return <PixelImage sprite={sprite} scale={2} decorative />;
}
