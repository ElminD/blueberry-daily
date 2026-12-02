// Lemon's Salon: cats come in for a wig, and Lemon washes, trims and styles it to match the picture
// they bring. This file is the flow of a shift (lobby, client after client, closing time); the steps
// are in steps.tsx, the rules in rules.ts and the wigs in hair.ts.
import { useMemo, useRef, useState } from 'react';
import { browserStorage } from '../../app/storage';
import type { StorageLike } from '../../daily/progress';
import { PixelImage } from '../../sprites/PixelImage';
import { composeLemon, lemonMotion } from '../../sprites/lemon';
import { Button } from '../../ui';
import { cx } from '../../ui/cx';
import { DEFAULT_CLIENTS, pickClient, type SalonClient } from './clients';
import { composeWigSwatch } from './hair';
import {
  COLOR_LABEL,
  SHIFT_HEARTS,
  describeRequest,
  generateJob,
  heartsAfter,
  idealHair,
  makeRng,
  moodFor,
  newUnlocks,
  newWig,
  nextUnlock,
  reviewFor,
  scoreClient,
  unlockedAt,
  type ClientScore,
  type Hair,
  type Job,
  type Unlock,
  type WigColor,
} from './rules';
import { loadSalon, recordClient, saveSalon, type SalonSave } from './save';
import { Hearts, Portrait, RequestCard, Stage, Stars } from './Stage';
import { StyleStep, TrimStep, WashStep } from './steps';
import './salon.css';

export interface SalonGameProps {
  /** Back to the arcade. */
  onExit: () => void;
  /** Who comes in. Defaults to the family and a few walk-ins; pass generated cats to add more. */
  clients?: readonly SalonClient[];
  /** Seeds the requests, so a shift can be replayed. Defaults to the clock. */
  seed?: number;
  /** Where the best shift and unlocks are kept. Defaults to the phone's storage. */
  storage?: StorageLike | null;
}

type Phase = 'lobby' | 'welcome' | 'wash' | 'trim' | 'style' | 'result' | 'closed';

interface Shift {
  /** 0 for the first client. */
  readonly clientIndex: number;
  /** Which of `clients` is in the chair. */
  readonly client: number;
  readonly job: Job;
  readonly tips: number;
  readonly hearts: number;
  readonly served: number;
}

interface Result {
  readonly score: ClientScore;
  readonly review: string;
  readonly before: Hair;
  readonly after: Hair;
  readonly unlocks: readonly Unlock[];
  readonly newBest: boolean;
}

const STEPS = ['wash', 'trim', 'style'] as const;
const STEP_LABEL: Readonly<Record<(typeof STEPS)[number], string>> = { wash: 'Wash', trim: 'Trim', style: 'Style' };

const LOBBY_LEMON = composeLemon({ pose: 'sit', outfit: 'hoodie' });
const LOBBY_MOTION = lemonMotion({ pose: 'sit', outfit: 'hoodie' });

export function SalonGame({ onExit, clients = DEFAULT_CLIENTS, seed, storage }: SalonGameProps) {
  const store = useMemo(() => (storage === undefined ? browserStorage() : storage), [storage]);
  // Two streams from one seed: the jobs, and the flavor (who walks in, what they say). Kept apart so the
  // requests of a seeded shift do not depend on how the reviews happened to be picked.
  const [rng, flavor] = useRef([makeRng(seed ?? Date.now()), makeRng((seed ?? Date.now()) ^ 0x5a10)] as const).current;
  const roster = clients.length > 0 ? clients : DEFAULT_CLIENTS;
  const [save, setSave] = useState<SalonSave>(() => loadSalon(store));
  const [phase, setPhase] = useState<Phase>('lobby');
  const [shift, setShift] = useState<Shift | null>(null);
  const [hair, setHair] = useState<Hair | null>(null);
  const [washScore, setWashScore] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const unlocked = useMemo(() => unlockedAt(save.stars), [save.stars]);

  const seat = (clientIndex: number, previous: number | null, tips: number, hearts: number, served: number) => {
    const client = pickClient(flavor, roster, clientIndex, previous);
    setShift({ clientIndex, client, job: generateJob(rng, clientIndex, unlockedAt(save.stars)), tips, hearts, served });
    setHair(null);
    setResult(null);
    setPhase('welcome');
  };

  const finishClient = (styled: Hair, dryness: number) => {
    if (!shift) return;
    const score = scoreClient({ wash: washScore, hair: styled, dryness }, shift.job);
    const tips = shift.tips + score.tips;
    const next = recordClient(save, score.stars, tips);
    saveSalon(store, next);
    setResult({
      score,
      review: reviewFor(flavor, score),
      before: newWig(styled.color, shift.job.difficulty.sections, shift.job.request.bangs),
      after: styled,
      unlocks: newUnlocks(save.stars, next.stars),
      newBest: tips > save.bestTips && save.bestTips > 0,
    });
    setSave(next);
    setShift({ ...shift, tips, hearts: heartsAfter(shift.hearts, score.stars), served: shift.served + 1 });
    setHair(styled);
    setPhase('result');
  };

  if (phase === 'lobby' || !shift) {
    const next = nextUnlock(save.stars);
    return (
      <main className="salon">
        <div className="salon__column salon__column--lobby">
          <h1 className="salon-title">Lemon&apos;s Salon</h1>
          <p className="salon-tagline">Wigs for cats. By a cat.</p>
          <div className="salon-lobby__lemon">
            <PixelImage sprite={LOBBY_LEMON} scale={5} label="Lemon in her pink hoodie, ready to style" motion={LOBBY_MOTION} />
          </div>
          <section className="bb-frame salon-card">
            <p>Each client brings a picture of the look they want. Wash the wig, trim it, then style it with the pink styler.</p>
            <dl className="salon-stats">
              <div>
                <dt>Best shift</dt>
                <dd>${save.bestTips} in tips</dd>
              </div>
              <div>
                <dt>Stars earned</dt>
                <dd>{save.stars}</dd>
              </div>
            </dl>
            <p className="salon-card__next">
              {next ? `Next unlock at ${next.stars} stars: ${next.label}.` : 'Everything is unlocked. The salon is fully fabulous.'}
            </p>
          </section>
          <Button block onClick={() => seat(0, null, 0, SHIFT_HEARTS, 0)}>
            Open the salon
          </Button>
          <Button block variant="secondary" onClick={onExit}>
            Back to the arcade
          </Button>
        </div>
      </main>
    );
  }

  const client = roster[shift.client]!;
  const { job } = shift;

  if (phase === 'closed') {
    return (
      <main className="salon">
        <div className="salon__column salon__column--lobby">
          <h1 className="salon-title">Closing time</h1>
          <p className="salon-tagline">Three clients left unhappy, so Lemon is sweeping up.</p>
          <div className="salon-lobby__lemon">
            <PixelImage sprite={LOBBY_LEMON} scale={5} label="Lemon in her pink hoodie" motion={LOBBY_MOTION} />
          </div>
          <section className="bb-frame salon-card">
            <dl className="salon-stats">
              <div>
                <dt>This shift</dt>
                <dd>
                  ${shift.tips} from {shift.served} {shift.served === 1 ? 'client' : 'clients'}
                </dd>
              </div>
              <div>
                <dt>Best shift</dt>
                <dd>${save.bestTips} in tips</dd>
              </div>
            </dl>
          </section>
          <Button block onClick={() => seat(0, null, 0, SHIFT_HEARTS, 0)}>
            Open again
          </Button>
          <Button block variant="secondary" onClick={onExit}>
            Back to the arcade
          </Button>
        </div>
      </main>
    );
  }

  const header = (
    <header className="salon-header">
      <button type="button" className="bb-frame salon-back" onClick={onExit} aria-label="Leave the salon">
        Leave
      </button>
      <div className="salon-header__mid">
        <span className="salon-header__client">Client {shift.served + (phase === 'result' ? 0 : 1)}</span>
        <ol className="salon-steps" aria-label="Steps">
          {STEPS.map((step) => (
            <li key={step} className={cx('salon-steps__step', step === phase && 'salon-steps__step--now')} aria-current={step === phase ? 'step' : undefined}>
              {STEP_LABEL[step]}
            </li>
          ))}
        </ol>
      </div>
      <div className="salon-header__score">
        <Hearts count={shift.hearts} of={SHIFT_HEARTS} />
        <span className="salon-header__tips" aria-label={`${shift.tips} dollars in tips this shift`}>
          ${shift.tips}
        </span>
      </div>
    </header>
  );

  if (phase === 'result' && result && hair) {
    const { score } = result;
    const closing = shift.hearts <= 0;
    return (
      <main className="salon">
        <div className="salon__column">
          {header}
          <Stage
            client={client}
            mood={moodFor(score.stars)}
            hair={result.after}
            decor={unlocked.decor}
            sparkle={score.stars >= 4}
            say={score.stars >= 4 ? 'Another masterpiece.' : score.stars === 3 ? 'Not my best, not my worst.' : 'We do not speak of this one.'}
          />
          <section className="bb-frame salon-card salon-result" aria-label="How it went">
            <p className="salon-result__review">
              {client.name}: &quot;{result.review}&quot;
            </p>
            <div className="salon-result__stars">
              <Stars count={score.stars} scale={4} />
              <span className="salon-result__tip">+${score.tips} tip</span>
            </div>
            <div className="salon-result__photos">
              <figure>
                <Portrait client={client} hair={result.before} scale={2} label={`Before: ${client.name} in the wig from the box`} />
                <figcaption>Before</figcaption>
              </figure>
              <figure>
                <Portrait client={client} mood={moodFor(score.stars)} hair={result.after} scale={2} label={`After: ${client.name} in the finished wig`} />
                <figcaption>After</figcaption>
              </figure>
              <figure>
                <RequestPhoto client={client} job={job} />
                <figcaption>The ask</figcaption>
              </figure>
            </div>
            <dl className="salon-scores">
              <div>
                <dt>Wash</dt>
                <dd>{score.wash}</dd>
              </div>
              <div>
                <dt>Trim</dt>
                <dd>{score.trim}</dd>
              </div>
              <div>
                <dt>Style</dt>
                <dd>{score.style}</dd>
              </div>
              <div>
                <dt>Total</dt>
                <dd>{score.total}</dd>
              </div>
            </dl>
            {!score.colorMatch && <p className="salon-result__note">Wrong wig color: minus 15.</p>}
            {score.tooShort > 0 && <p className="salon-result__note">Cut too short in {score.tooShort === 1 ? 'one spot' : `${score.tooShort} spots`}.</p>}
            {score.stars <= 2 && <p className="salon-result__note">An unhappy client costs a heart.</p>}
            {result.newBest && <p className="salon-result__good">New best shift!</p>}
            {result.unlocks.map((u) => (
              <p key={u.id} className="salon-result__good">
                Unlocked: {u.label}
              </p>
            ))}
          </section>
          {closing ? (
            <Button block onClick={() => setPhase('closed')}>
              Close up
            </Button>
          ) : (
            <Button block onClick={() => seat(shift.clientIndex + 1, shift.client, shift.tips, shift.hearts, shift.served)}>
              Next client
            </Button>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="salon">
      <div className="salon__column">
        {header}
        <RequestCard client={client} request={job.request} compact={phase !== 'welcome'} />
        {phase === 'welcome' && (
          <>
            <Stage client={client} hair={null} decor={unlocked.decor} say={`Welcome in, ${client.name}! Pick a wig off the shelf.`} />
            <div className="salon-controls">
              <div className="salon-shelf" role="group" aria-label="Wig shelf">
                {unlocked.colors.map((color) => (
                  <WigButton
                    key={color}
                    color={color}
                    onPick={() => {
                      setHair(newWig(color, job.difficulty.sections, job.request.bangs));
                      setPhase('wash');
                    }}
                  />
                ))}
              </div>
            </div>
          </>
        )}
        {phase === 'wash' && hair && (
          <WashStep
            client={client}
            job={job}
            hair={hair}
            decor={unlocked.decor}
            onDone={(score) => {
              setWashScore(score);
              setHair({ ...hair, sections: hair.sections.map((s) => ({ ...s, finish: 'wet' as const })) });
              setPhase('trim');
            }}
          />
        )}
        {phase === 'trim' && hair && (
          <TrimStep
            client={client}
            job={job}
            hair={hair}
            decor={unlocked.decor}
            onDone={(trimmed) => {
              setHair(trimmed);
              setPhase('style');
            }}
          />
        )}
        {phase === 'style' && hair && (
          <StyleStep client={client} job={job} hair={hair} decor={unlocked.decor} attachments={unlocked.attachments} onDone={finishClient} />
        )}
      </div>
    </main>
  );
}

function WigButton({ color, onPick }: { color: WigColor; onPick: () => void }) {
  const sprite = useMemo(() => composeWigSwatch(color), [color]);
  return (
    <button type="button" className="bb-frame salon-wig" onClick={onPick} aria-label={`Pick the ${COLOR_LABEL[color]} wig`}>
      <PixelImage sprite={sprite} scale={2} decorative />
      <span className="salon-wig__name">{color}</span>
    </button>
  );
}

/** The picture from the request card again, for the before and after row. */
function RequestPhoto({ client, job }: { client: SalonClient; job: Job }) {
  const ideal = useMemo(() => idealHair(job.request), [job]);
  return <Portrait client={client} mood="happy" hair={ideal} scale={2} label={`The ask: ${describeRequest(job.request)}`} />;
}
