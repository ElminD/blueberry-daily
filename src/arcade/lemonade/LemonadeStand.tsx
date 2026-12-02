// Lemon's Lemonade Stand: the front of the stand (best day, tip jar, the shop and who is hired) and
// the day itself (StandPlay). Tips, upgrades and hires are kept on the phone; a day is never saved
// half way, because a day is short and can be played again at any time.
import { useCallback, useMemo, useState } from 'react';
import { LemonSprite, PixelImage, Sprite, coconutLabel, composeCoconut, composeFig, figLabel } from '../../sprites';
import { Badge, Button, Heading, Panel, Screen, Text } from '../../ui';
import type { ArcadeGameProps } from '../games';
import { LightStrip } from '../LightStrip';
import type { RunState } from './run';
import {
  HIRES,
  HIRE_IDS,
  STATION_NAMES,
  UPGRADES,
  UPGRADE_IDS,
  bankRun,
  buyUpgrade,
  hire,
  isNewBest,
  loadLemonade,
  perksFor,
  saveLemonade,
  upgradeCost,
  type HireId,
  type LemonadeSave,
} from './shop';
import { StandPlay } from './StandPlay';
import './lemonade.css';

interface DayResult {
  earnings: number;
  served: number;
  bestStreak: number;
  newBest: boolean;
  /** True when the stand closed because too many cats left unhappy; false when she closed up herself. */
  soldOut: boolean;
}

interface LemonadeStandProps extends ArcadeGameProps {
  /** A fixed seed for every day, for tests. Normally each day gets a fresh random one. */
  seed?: number;
}

export default function LemonadeStand({ storage, onExit, seed }: LemonadeStandProps) {
  const [save, setSave] = useState(() => loadLemonade(storage));
  const [playing, setPlaying] = useState<number | null>(null);
  const [last, setLast] = useState<DayResult | null>(null);

  const update = useCallback(
    (change: (save: LemonadeSave) => LemonadeSave) => {
      setSave((current) => {
        const next = change(current);
        if (next !== current) saveLemonade(storage, next);
        return next;
      });
    },
    [storage],
  );

  const onOver = useCallback(
    (run: RunState) => {
      setLast({
        earnings: run.earnings,
        served: run.served,
        bestStreak: run.bestStreak,
        newBest: isNewBest(save, run.earnings),
        soldOut: run.strikes >= run.perks.maxStrikes,
      });
      update((current) => bankRun(current, run.earnings, run.served));
      setPlaying(null);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    },
    [save, update],
  );

  const perks = useMemo(() => perksFor(save), [save]);

  if (playing !== null) return <StandPlay key={playing} seed={playing} perks={perks} onOver={onOver} />;

  return (
    <Screen className="stand-front">
      <Panel tone="blue" centered className="stand-sign">
        <LightStrip />
        <div className="stand-sign__row">
          <LemonSprite outfit="cowboy-hat" scale={3} label="Lemon in her pink cowboy hat, behind her stand" />
          <div className="stand-sign__text">
            <Heading level={1} size="lg">
              Lemon's Lemonade Stand
            </Heading>
            <Text size="sm">
              {save.best.earnings > 0
                ? `Best day: $${save.best.earnings}, ${save.best.served} ${save.best.served === 1 ? 'cat' : 'cats'} served`
                : 'Fresh lemons. Thirsty cats. Open all day.'}
            </Text>
          </div>
        </div>
      </Panel>

      {last && (
        <Panel centered className="stand-result">
          <Heading level={2} size="md">
            {last.soldOut ? 'Closing time!' : 'Closed for the day'}
          </Heading>
          {last.newBest && <Badge tier={4} className="stand-result__best">New best day</Badge>}
          <Text>
            ${last.earnings} in tips from {last.served} {last.served === 1 ? 'cat' : 'cats'}
          </Text>
          {last.bestStreak >= 2 && (
            <Text size="sm" muted>
              {last.bestStreak} perfect drinks in a row
            </Text>
          )}
          <Text size="sm" muted>
            {last.soldOut ? 'Too many cats left unhappy, so Lemon packed up.' : 'The tips are in the jar.'}
          </Text>
        </Panel>
      )}

      <div className="stand-jar bb-frame" aria-label={`Tip jar: ${save.money} dollars`}>
        <span>Tip jar</span>
        <strong>${save.money}</strong>
      </div>

      <Button block onClick={() => setPlaying(seed ?? Math.floor(Math.random() * 0x7fffffff))}>
        {last || save.runs > 0 ? 'Play again' : 'Open the stand'}
      </Button>

      {save.runs === 0 && !last && (
        <Panel className="stand-how">
          <Heading level={2} size="md">
            How it works
          </Heading>
          <ol className="stand-how__list">
            <li>Tap a cat in line to take its order.</li>
            <li>Hold to squeeze, and let go at the green line.</li>
            <li>Mix in the sugar, ice and pink sparkle it asked for.</li>
            <li>Serve it. Right and fast means a bigger tip.</li>
          </ol>
          <Text size="sm" muted>
            Three unhappy cats and the stand closes for the day.
          </Text>
        </Panel>
      )}

      <section className="stand-shop" aria-label="Upgrades">
        <Heading level={2} size="md">
          Upgrades
        </Heading>
        <ul className="stand-shop__list">
          {UPGRADE_IDS.map((id) => {
            const upgrade = UPGRADES[id];
            const level = save.upgrades[id];
            const cost = upgradeCost(save, id);
            return (
              <li key={id}>
                <Panel className="stand-item">
                  <div className="stand-item__text">
                    <Text className="stand-item__name">{upgrade.name}</Text>
                    <Text size="sm" muted>
                      {upgrade.blurb}
                    </Text>
                    <span className="stand-pips" role="img" aria-label={`Level ${level} of ${upgrade.costs.length}`}>
                      {upgrade.costs.map((_, i) => (
                        <span key={i} className={i < level ? 'stand-pip stand-pip--on' : 'stand-pip'} />
                      ))}
                    </span>
                  </div>
                  {cost === null ? (
                    <Badge tone="success">Max</Badge>
                  ) : (
                    <Button
                      className="stand-item__buy"
                      disabled={cost > save.money}
                      aria-label={`Buy ${upgrade.name} for ${cost} dollars`}
                      onClick={() => update((current) => buyUpgrade(current, id))}
                    >
                      ${cost}
                    </Button>
                  )}
                </Panel>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="stand-shop" aria-label="Hire the family">
        <Heading level={2} size="md">
          Hire the family
        </Heading>
        <ul className="stand-shop__list">
          {HIRE_IDS.map((id) => {
            const person = HIRES[id];
            const hired = save.hires.includes(id);
            return (
              <li key={id}>
                <Panel className="stand-item">
                  <FamilyCat id={id} />
                  <div className="stand-item__text">
                    <Text className="stand-item__name">{person.name}</Text>
                    <Text size="sm">Runs the {STATION_NAMES[person.station].toLowerCase()} station</Text>
                    <Text size="sm" muted>
                      {person.blurb}
                    </Text>
                  </div>
                  {hired ? (
                    <Badge tone="success">Hired</Badge>
                  ) : (
                    <Button
                      className="stand-item__buy"
                      disabled={person.cost > save.money}
                      aria-label={`Hire ${person.name} for ${person.cost} dollars`}
                      onClick={() => update((current) => hire(current, id))}
                    >
                      ${person.cost}
                    </Button>
                  )}
                </Panel>
              </li>
            );
          })}
        </ul>
      </section>

      <Button block variant="secondary" onClick={onExit}>
        Back to the arcade
      </Button>
    </Screen>
  );
}

function FamilyCat({ id }: { id: HireId }) {
  const coconut = useMemo(() => composeCoconut({ pose: 'sit' }), []);
  const fig = useMemo(() => composeFig({ pose: 'sit', outfit: 'bow-tie' }), []);
  if (id === 'blueberry') return <Sprite name="sit" reaction="calm" outfit="tie" scale={2} className="stand-item__cat" />;
  if (id === 'coconut') return <PixelImage sprite={coconut} scale={2} label={coconutLabel()} className="stand-item__cat" />;
  return <PixelImage sprite={fig} scale={2} label={figLabel({ outfit: 'bow-tie' })} className="stand-item__cat" />;
}
