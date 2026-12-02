// One day at the stand, on screen. All the rules live in run.ts; this file only draws the state,
// feeds it the passing time and turns taps into the action functions.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { LemonSprite, PixelImage, Sprite, coconutLabel, composeButterfly, composeCoconut, composeFig } from '../../sprites';
import { Button, Heading, Panel, Screen, Text } from '../../ui';
import { cx } from '../../ui/cx';
import { CustomerCat } from '../customers/CustomerCat';
import { customerLabel, describeCustomer } from '../customers';
import { ColorImage } from '../pixels';
import { Glass } from './Glass';
import { ICONS } from './icons';
import {
  activeCustomer,
  addIce,
  addPink,
  addSugar,
  callFigBack,
  closeUp,
  dumpGlass,
  goTo,
  moodOf,
  selectOrder,
  serve,
  setSqueezing,
  startRun,
  stationFor,
  takeOrder,
  tick,
  trayIsFull,
  type Customer,
  type RunState,
} from './run';
import { VERDICT_WORDS, recipeLabel } from './rules';
import { HIRES, STATION_IDS, STATION_NAMES, type HireId, type Perks, type StationId } from './shop';

/** The game moves on this often. Thirty steps a second is smooth enough for pixel juice. */
const STEP_MS = 33;
/** The most time one step may cover, so a phone waking from sleep does not skip half the day. */
const MAX_STEP_MS = 120;

interface StandPlayProps {
  seed: number;
  perks: Perks;
  /** Called once, when the stand closes. */
  onOver: (run: RunState) => void;
}

const STAFF_AT: Readonly<Record<StationId, HireId | null>> = { order: 'blueberry', squeeze: 'coconut', mix: 'fig', serve: null };

const STATUS_WORDS: Readonly<Record<StationId, string>> = { order: 'Order?', squeeze: 'Squeeze', mix: 'Mix', serve: 'Ready!' };

export function StandPlay({ seed, perks, onOver }: StandPlayProps) {
  const [run, setRun] = useState(() => startRun(seed, perks));
  const runRef = useRef(run);
  const apply = useCallback((change: (state: RunState) => RunState) => {
    const next = change(runRef.current);
    if (next === runRef.current) return;
    runRef.current = next;
    setRun(next);
  }, []);

  // The clock. Time stands still while the app is in the background.
  useEffect(() => {
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = Math.min(MAX_STEP_MS, now - last);
      last = now;
      if (document.visibilityState !== 'hidden') apply((state) => tick(state, dt));
    }, STEP_MS);
    return () => clearInterval(id);
  }, [apply]);

  const reported = useRef(false);
  useEffect(() => {
    if (!run.over || reported.current) return;
    reported.current = true;
    onOver(run);
  }, [run, onOver]);

  const active = activeCustomer(run);
  const staff = perks.staff;
  const suggested: StationId = active ? stationFor(active) : 'order';
  const figAway = run.staff.distractedMs > 0;
  const squeeze = (on: boolean) => apply((state) => setSqueezing(state, on));

  // Letting go anywhere stops the squeeze, even if her thumb slid off the button.
  useEffect(() => {
    if (!run.squeezing) return;
    const stop = () => apply((state) => setSqueezing(state, false));
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    window.addEventListener('blur', stop);
    return () => {
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      window.removeEventListener('blur', stop);
    };
  }, [run.squeezing, apply]);

  return (
    <Screen className="stand-screen">
      <Hud run={run} onClose={() => apply(closeUp)} />

      <div className="stand-line-wrap">
        <div className="stand-awning" aria-hidden="true" />
        <ul className="stand-line" aria-label="Cats in line">
          {run.spots.map((customer, index) => (
            <li key={index} className="stand-spot">
              {customer && (
                <LineCat
                  key={customer.id}
                  customer={customer}
                  active={customer.id === run.activeId}
                  trayFull={trayIsFull(run)}
                  onTap={() =>
                    apply((state) => (customer.stage === 'waiting' ? takeOrder(state, customer.id) : selectOrder(state, customer.id)))
                  }
                />
              )}
            </li>
          ))}
        </ul>
        {run.feedback && (
          <div key={run.feedback.key} className={cx('stand-feedback', `stand-feedback--${run.feedback.kind}`)} role="status">
            {run.feedback.kind === 'walkout'
              ? `${run.feedback.name} gave up and left`
              : run.feedback.kind === 'refused'
                ? `${run.feedback.name}: ${VERDICT_WORDS.refused}`
                : `${VERDICT_WORDS[run.feedback.verdict ?? 'fine']} +$${run.feedback.tip}`}
          </div>
        )}
      </div>

      <Panel className="stand-work">
        <div className="stand-work__top">
          <LemonSprite outfit="cowboy-hat" scale={2} label="Lemon in her pink cowboy hat" className="stand-work__lemon" />
          <div className="stand-work__title">
            <Heading level={2} size="md">
              {STATION_NAMES[run.station]} station
            </Heading>
            <Text size="sm" muted>
              {hintFor(run, active)}
            </Text>
          </div>
          <StaffCat station={run.station} run={run} onCallFig={() => apply(callFigBack)} />
        </div>

        {active && active.stage === 'ordered' && (
          <div className="stand-work__body">
            <Glass drink={active.drink} order={active.order} tolerance={active.tolerance} />
            <Ticket customer={active} />
          </div>
        )}

        <div className="stand-controls">
          {run.station === 'squeeze' && active && (
            <>
              <button
                type="button"
                className={cx('bb-frame bb-button bb-button--primary stand-squeeze', run.squeezing && 'stand-squeeze--on')}
                aria-label="Hold to squeeze lemons"
                aria-pressed={run.squeezing}
                onPointerDown={(event) => {
                  event.preventDefault();
                  squeeze(true);
                }}
                onKeyDown={(event) => {
                  if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) squeeze(true);
                }}
                onKeyUp={(event) => {
                  if (event.key === ' ' || event.key === 'Enter') squeeze(false);
                }}
                onBlur={() => squeeze(false)}
                onContextMenu={(event) => event.preventDefault()}
              >
                <ColorImage sprite={ICONS.lemon} scale={4} className="stand-squeeze__lemon" />
                <span>{run.squeezing ? 'Squeezing...' : 'Hold to squeeze'}</span>
              </button>
              <Button variant="secondary" className="stand-dump" onClick={() => apply(dumpGlass)}>
                Pour out
              </Button>
            </>
          )}
          {run.station === 'mix' && active && (
            <>
              <MixButton icon="sugar" label="Sugar" hint="Add a spoon of sugar" onClick={() => apply(addSugar)} />
              <MixButton icon="ice" label="Ice" hint="Add ice" done={active.drink.ice} onClick={() => apply(addIce)} />
              <MixButton icon="pink" label="Pink" hint="Add pink sparkle" done={active.drink.pink} onClick={() => apply(addPink)} />
              <Button variant="secondary" className="stand-dump" onClick={() => apply(dumpGlass)}>
                Pour out
              </Button>
            </>
          )}
          {run.station === 'serve' && active && (
            <Button block className="stand-serve" onClick={() => apply(serve)}>
              Serve {describeCustomer(active.seed).name}
            </Button>
          )}
        </div>
      </Panel>

      <div className="stand-tabs" role="group" aria-label="Stations">
        {STATION_IDS.map((station) => {
          const hired = STAFF_AT[station];
          const staffed = hired !== null && staff[hired];
          return (
            <Button
              key={station}
              variant={station === run.station ? 'primary' : 'secondary'}
              aria-pressed={station === run.station}
              aria-label={stationLabel(station, staffed ? HIRES[hired].name : null, staffed && hired === 'fig' && figAway)}
              className={cx('stand-tab', station === suggested && station !== run.station && 'stand-tab--next')}
              onClick={() => apply((state) => goTo(state, station))}
            >
              <span>{STATION_NAMES[station]}</span>
              {staffed && (
                <span className={cx('stand-tab__staff', hired === 'fig' && figAway && 'stand-tab__staff--away')}>
                  {hired === 'fig' && figAway ? 'Fig is away!' : HIRES[hired].name}
                </span>
              )}
            </Button>
          );
        })}
      </div>
    </Screen>
  );
}

/** "Mix station, run by Fig, who is off chasing a butterfly" */
function stationLabel(station: StationId, staffName: string | null, away: boolean): string {
  let label = `${STATION_NAMES[station]} station`;
  if (staffName) label += `, run by ${staffName}`;
  if (away) label += ', who is off chasing a butterfly';
  return label;
}

function hintFor(run: RunState, active: Customer | null): string {
  if (!active) {
    if (run.perks.staff.blueberry) return 'Blueberry is taking orders. Tap a cat with an order to start its drink.';
    return 'Tap a cat in line to take its order.';
  }
  const next = stationFor(active);
  switch (run.station) {
    case 'order':
      return trayIsFull(run) ? 'The tray is full. Finish a drink first.' : 'Tap a cat in line to take its order.';
    case 'squeeze':
      return next === 'squeeze' ? 'Hold the button and let go at the green line.' : `That is enough juice. Next: ${next}.`;
    case 'mix':
      if (next === 'squeeze') return 'This glass still needs its lemons.';
      return next === 'mix' ? 'Add what the ticket asks for, and nothing more.' : 'All mixed. Time to serve.';
    case 'serve':
      return next === 'serve' ? 'Looks right. Hand it over.' : 'Not finished yet. Serve it anyway?';
  }
}

function Hud({ run, onClose }: { run: RunState; onClose: () => void }) {
  // Closing takes two taps, so a stray thumb does not end a good day.
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!asking) return;
    const id = setTimeout(() => setAsking(false), 3000);
    return () => clearTimeout(id);
  }, [asking]);
  const { maxStrikes } = run.perks;
  return (
    <div className="stand-hud">
      <div className="bb-frame stand-hud__stat" aria-label={`Tips today: ${run.earnings} dollars`}>
        ${run.earnings}
      </div>
      <div className="bb-frame stand-hud__stat" aria-label={`Cats served: ${run.served}`}>
        {run.served} served
      </div>
      <div className="stand-hud__strikes" role="img" aria-label={`Unhappy cats: ${run.strikes} of ${maxStrikes}`}>
        {Array.from({ length: maxStrikes }, (_, i) => (
          <span key={i} className={cx('stand-strike', i < run.strikes && 'stand-strike--used')} />
        ))}
      </div>
      <Button variant="secondary" className="stand-hud__close" onClick={() => (asking ? onClose() : setAsking(true))}>
        {asking ? 'Sure?' : 'Close up'}
      </Button>
    </div>
  );
}

interface LineCatProps {
  customer: Customer;
  active: boolean;
  trayFull: boolean;
  onTap: () => void;
}

/** One cat in line: a button that takes its order, or picks its drink to work on. */
function LineCat({ customer, active, trayFull, onTap }: LineCatProps) {
  const mood = moodOf(customer);
  const waiting = customer.stage === 'waiting';
  const next = stationFor(customer);
  const left = Math.max(0, customer.patienceMs / customer.patienceMaxMs);
  const what = waiting
    ? trayFull
      ? 'Waiting to order. The tray is full.'
      : 'Take order.'
    : `Ordered ${recipeLabel(customer.order)}. Next: ${STATION_NAMES[next].toLowerCase()}.`;
  return (
    <button
      type="button"
      className={cx('stand-cat', active && 'stand-cat--active', waiting && 'stand-cat--waiting')}
      aria-label={`${customerLabel(customer.seed, mood)}. ${what}`}
      aria-pressed={waiting ? undefined : active}
      onClick={onTap}
    >
      <span className={cx('stand-cat__status', `stand-cat__status--${next}`)}>{STATUS_WORDS[next]}</span>
      <CustomerCat seed={customer.seed} mood={mood} scale={2} decorative className="stand-cat__sprite" />
      <span className="stand-patience" aria-hidden="true">
        <span className={cx('stand-patience__fill', `stand-patience__fill--${mood}`)} style={{ width: `${Math.round(left * 100)}%` }} />
      </span>
    </button>
  );
}

/** The order for the glass being made, line by line, with a mark on each part that is right. */
function Ticket({ customer }: { customer: Customer }) {
  const { order, drink, tolerance } = customer;
  const off = drink.juice - order.lemons;
  const juiceState = Math.abs(off) <= tolerance + 1e-9 ? 'ok' : off > 0 ? 'over' : 'todo';
  const sugarState = drink.sugar === order.sugar ? 'ok' : drink.sugar > order.sugar ? 'over' : 'todo';
  const iceState = drink.ice === order.ice ? 'ok' : drink.ice ? 'over' : 'todo';
  const pinkState = drink.pink === order.pink ? 'ok' : drink.pink ? 'over' : 'todo';
  return (
    <div className="stand-ticket">
      <Text size="sm" className="stand-ticket__name">
        For {describeCustomer(customer.seed).name}
      </Text>
      <ul className="stand-ticket__lines" aria-label={`Order: ${recipeLabel(order)}`}>
        <TicketLine icon="lemon" state={juiceState}>
          {order.lemons} {order.lemons === 1 ? 'lemon' : 'lemons'}
        </TicketLine>
        <TicketLine icon="sugar" state={sugarState}>
          {order.sugar === 0 ? 'No sugar' : `${order.sugar} sugar`}
        </TicketLine>
        <TicketLine icon="ice" state={iceState} extra="Oops">
          {order.ice ? 'Ice' : 'No ice'}
        </TicketLine>
        {(order.pink || drink.pink) && (
          <TicketLine icon="pink" state={pinkState} extra="Oops">
            {order.pink ? 'Pink sparkle' : 'Not pink'}
          </TicketLine>
        )}
      </ul>
    </div>
  );
}

const STATE_WORDS = { ok: 'OK', over: 'Too much', todo: '' } as const;

interface TicketLineProps {
  icon: keyof typeof ICONS;
  state: keyof typeof STATE_WORDS;
  /** What to say when the glass has something the order did not ask for. Defaults to "Too much". */
  extra?: string;
  children: ReactNode;
}

function TicketLine({ icon, state, extra, children }: TicketLineProps) {
  return (
    <li className={cx('stand-ticket__line', `stand-ticket__line--${state}`)}>
      <ColorImage sprite={ICONS[icon]} scale={2} />
      <span className="stand-ticket__what">{children}</span>
      {state !== 'todo' && <span className="stand-ticket__state">{state === 'over' && extra ? extra : STATE_WORDS[state]}</span>}
    </li>
  );
}

interface MixButtonProps {
  icon: keyof typeof ICONS;
  label: string;
  /** What the button does, read aloud. */
  hint: string;
  /** True once it is in the glass: ice and pink only go in once. */
  done?: boolean;
  onClick: () => void;
}

function MixButton({ icon, label, hint, done, onClick }: MixButtonProps) {
  return (
    <Button className="stand-mix" aria-label={done ? `${label}: added` : hint} disabled={done} onClick={onClick}>
      <ColorImage sprite={ICONS[icon]} scale={3} />
      <span>{label}</span>
    </Button>
  );
}

/** Whoever has been hired for the station Lemon is at, doing their job beside her. */
function StaffCat({ station, run, onCallFig }: { station: StationId; run: RunState; onCallFig: () => void }) {
  const hired = STAFF_AT[station];
  const distracted = run.staff.distractedMs > 0;
  const coconut = useMemo(() => composeCoconut({ pose: 'sit', reaction: 'blissful' }), []);
  const fig = useMemo(
    () => composeFig({ pose: 'sit', reaction: distracted ? 'wide-eyed' : 'calm', outfit: 'bow-tie' }),
    [distracted],
  );
  const butterfly = useMemo(() => composeButterfly(), []);
  if (hired === null || !run.perks.staff[hired]) return null;
  if (hired === 'blueberry') {
    return (
      <Sprite name="sit" reaction="calm" outfit="tie" scale={2} label="Blueberry in his tie, taking orders" className="stand-staff" />
    );
  }
  if (hired === 'coconut') {
    const label = `${coconutLabel({ reaction: 'blissful' })}, squeezing slowly`;
    return <PixelImage sprite={coconut} scale={2} label={label} className="stand-staff" />;
  }
  if (!distracted) return <PixelImage sprite={fig} scale={2} label="Fig in her bow tie, mixing" className="stand-staff" />;
  return (
    <button
      type="button"
      className="stand-staff stand-staff--away"
      aria-label="Fig is chasing a butterfly. Call her back"
      onClick={onCallFig}
    >
      <PixelImage sprite={butterfly} scale={2} decorative className="stand-butterfly" />
      <PixelImage sprite={fig} scale={2} decorative />
    </button>
  );
}
