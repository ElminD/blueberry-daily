// The screens of the daily flow that are not play or results. Each one only
// draws; DailyApp decides which one shows and what the buttons do.
import { ArcadeDoor } from '../arcade/ArcadeDoor';
import type { Countdown } from '../daily/calendar';
import { Fruit } from '../sprites';
import { Badge, Button, Heading, Panel, Screen, Text } from '../ui';
import type { GreetingContent } from './greeting';
import { WORDS, dayDateLabel, streakLabel } from './labels';
import { CatTower } from './CatTower';
import { FallingFruit } from './FallingFruit';
import { Wardrobe } from './Wardrobe';
import { SpriteSlot, homeKindFor } from './SpriteSlot';
import './daily.css';

const COUNTDOWN_UNITS = [
  ['days', 'Days'],
  ['hours', 'Hours'],
  ['minutes', 'Minutes'],
  ['seconds', 'Seconds'],
] as const;

export function CountdownScreen({ countdown }: { countdown: Countdown }) {
  return (
    <Screen centered className="daily-screen">
      <Panel tone="blue" centered>
        <div className="daily-title">
          <Fruit name="blueberry" scale={5} />
          <Heading level={1}>{WORDS.appName}</Heading>
        </div>
        <Text>{WORDS.countdownLine}</Text>
      </Panel>
      <Wardrobe />
      <ol className="daily-countdown" aria-label="Time left">
        {COUNTDOWN_UNITS.map(([unit, label]) => (
          <li key={unit}>
            <Panel centered className="daily-countdown__unit">
              <span className="daily-countdown__value">
                {unit === 'days' ? countdown[unit] : String(countdown[unit]).padStart(2, '0')}
              </span>
              <span className="daily-countdown__label">{label}</span>
            </Panel>
          </li>
        ))}
      </ol>
    </Screen>
  );
}

export function GreetingScreen({ content, onContinue }: { content: GreetingContent; onContinue: () => void }) {
  return (
    <Screen centered className="daily-screen">
      <Panel centered>
        <SpriteSlot kind="greeting" />
        <Heading level={1}>{content.heading}</Heading>
        {content.photo && (
          <img className="bb-frame daily-photo" src={content.photo.src} alt={content.photo.alt} />
        )}
        {content.message.map((paragraph, index) => (
          <Text key={index}>{paragraph}</Text>
        ))}
      </Panel>
      <Button block onClick={onContinue}>
        {content.button}
      </Button>
    </Screen>
  );
}

/** One Game on the home screen. */
export interface GameEntry {
  name: string;
  /** A short line under the name, e.g. "7 Prompts, 30 seconds each". */
  detail: string;
  status: 'napping' | 'new' | 'in-progress' | 'done';
  /** Shown as the badge when done, e.g. "14 of 35" or "Solved in 12:34". */
  doneLabel?: string;
  /** A small tile under the main cards, two to a row. */
  small?: boolean;
  onOpen?: () => void;
}

interface HomeScreenProps {
  day: number;
  streak: number;
  games: GameEntry[];
  /** Omitted when there are no earlier Daily Levels. */
  onEarlierDays?: () => void;
  /** Opens Lemon's Arcade. Omitted where there is no arcade to go to. */
  onArcade?: () => void;
  /** Omitted on a site without accounts. */
  account?: { username: string | null; onAccount: () => void; onLeaderboard: () => void };
}

const ACTION_WORDS = { new: WORDS.play, 'in-progress': WORDS.continue, done: WORDS.seeResults } as const;

/**
 * Today: the day, the streak, and one card per Game with where it stands. Nothing
 * starts until she taps, so no clock runs the moment the app opens.
 */
export function HomeScreen({ day, streak, games, onEarlierDays, onArcade, account }: HomeScreenProps) {
  // Blueberry's mood follows the main Games; the small ones are extra.
  const main = games.filter((game) => !game.small);
  const open = main.filter((game) => game.status !== 'napping').length;
  const done = main.filter((game) => game.status === 'done').length;
  return (
    <>
      <FallingFruit />
      <Screen className="daily-screen daily-home">
        <Panel tone="blue" className="daily-today">
          <SpriteSlot kind={homeKindFor(done, open)} className="daily-today__blueberry" />
          <div className="daily-today__text">
            <Heading level={1} size="lg">
              Day {day}
            </Heading>
            <Text>{dayDateLabel(day)}</Text>
            {streak >= 2 && <Badge tone="success">{streakLabel(streak)}</Badge>}
          </div>
        </Panel>
        {account && (
          <div className="account-bar">
            <Button variant="secondary" onClick={account.onLeaderboard}>
              Leaderboard
            </Button>
            <Button variant="secondary" onClick={account.onAccount} aria-label={account.username ? `Your account: ${account.username}` : undefined}>
              <span className="account-bar__name">{account.username ?? 'Sign in'}</span>
            </Button>
          </div>
        )}
        {/* Lemon's side of the app: games that are not daily. */}
        {onArcade && <ArcadeDoor onOpen={onArcade} />}
        <ul className="daily-games" aria-label="Today's Games">
          {games
            .filter((game) => !game.small)
            .map((game) => (
              <li key={game.name}>
                <GameCard game={game} />
              </li>
            ))}
        </ul>
        {games.some((game) => game.small) && (
          <section className="daily-more">
            <Heading level={2} size="md">
              {WORDS.moreGames}
            </Heading>
            <ul className="daily-tiles" aria-label={WORDS.moreGames}>
              {games
                .filter((game) => game.small)
                .map((game) => (
                  <li key={game.name}>
                    <GameTile game={game} />
                  </li>
                ))}
            </ul>
          </section>
        )}
        {onEarlierDays && (
          <Button block variant="secondary" onClick={onEarlierDays}>
            {WORDS.earlierDays}
          </Button>
        )}
        {/* The cats, under the games: a different scene each day. */}
        <CatTower day={day} />
      </Screen>
    </>
  );
}

/** One small tile: the whole of it opens the game. */
function GameTile({ game: { name, detail, status, doneLabel, onOpen } }: { game: GameEntry }) {
  if (status === 'napping') {
    return (
      <div className="bb-frame daily-tile daily-tile--napping">
        <span className="daily-tile__name">{name}</span>
        <span className="daily-tile__line">Napping</span>
      </div>
    );
  }
  return (
    <button type="button" className={`bb-frame daily-tile daily-tile--${status}`} aria-label={`${ACTION_WORDS[status]}: ${name}`} onClick={onOpen}>
      <span className="daily-tile__name">{name}</span>
      <span className="daily-tile__line">{status === 'done' ? doneLabel : status === 'in-progress' ? WORDS.inProgress : detail}</span>
    </button>
  );
}

/** One compact card: name, a short line and where it stands on the left; the button on the right. */
function GameCard({ game }: { game: GameEntry }) {
  const { name, detail, status, doneLabel, onOpen } = game;
  return (
    <Panel as="section" className={`daily-game daily-game--${status}`}>
      <Heading level={2} size="md" className="daily-game__name">
        {name}
      </Heading>
      {status === 'napping' ? (
        <div className="daily-game__napping">
          <Fruit name="blueberry" scale={2} />
          <Text size="sm">{WORDS.gameNappingLine}</Text>
        </div>
      ) : (
        <>
          <Text size="sm" muted className="daily-game__detail">
            {detail}
          </Text>
          <div className="daily-game__status">
            {status === 'new' && <Badge>{WORDS.notStarted}</Badge>}
            {status === 'in-progress' && <Badge tone="miss">{WORDS.inProgress}</Badge>}
            {status === 'done' && <Badge tone="success">{doneLabel ?? 'Done'}</Badge>}
          </div>
          <Button
            className="daily-game__action"
            variant={status === 'done' ? 'secondary' : 'primary'}
            aria-label={`${ACTION_WORDS[status]}: ${name}`}
            onClick={onOpen}
          >
            {ACTION_WORDS[status]}
          </Button>
        </>
      )}
    </Panel>
  );
}

export function NappingScreen({ onEarlierDays }: { onEarlierDays?: () => void }) {
  return (
    <Screen centered className="daily-screen">
      <Panel centered>
        <SpriteSlot kind="napping" />
        <Heading level={1} size="lg">
          {WORDS.nappingHeading}
        </Heading>
        <Text>{WORDS.nappingLine}</Text>
      </Panel>
      {onEarlierDays && (
        <Button block variant="secondary" onClick={onEarlierDays}>
          {WORDS.earlierDays}
        </Button>
      )}
    </Screen>
  );
}

/** One row of the earlier days list. */
export interface EarlierDayRow {
  day: number;
  /** Her saved score or time, or where the day stands. */
  label: string;
  /** True when the day has a saved result (drawn stronger). */
  done: boolean;
}

/** Every Game, in home screen order. */
/** 'rare-answers', 'sudoku', or a SavedGameId. */
export type GameId = string;

/** A Game the earlier days list can switch to. */
export interface GameTab {
  id: GameId;
  name: string;
}

interface EarlierDaysScreenProps {
  game: GameTab;
  rows: EarlierDayRow[];
  /** The line under the list, e.g. "Replays don't change your score". */
  replayNote: string;
  /** The Games to switch between. Omitted (or fewer than two) when only one Game has earlier days. */
  tabs?: GameTab[];
  onGameChange?: (game: GameId) => void;
  onOpen: (day: number) => void;
  onBack: () => void;
}

/** Earlier Daily Levels of one Game, newest first, with her saved score or time for each. */
export function EarlierDaysScreen({ game, rows, replayNote, tabs = [], onGameChange, onOpen, onBack }: EarlierDaysScreenProps) {
  const newestFirst = [...rows].reverse();
  return (
    <Screen className="daily-screen">
      <Heading level={1} size="lg">
        {WORDS.earlierDays}
      </Heading>
      {onGameChange && tabs.length > 1 && (
        <div className="daily-tabs" role="group" aria-label="Game">
          {tabs.map(({ id, name }) => (
            <Button
              key={id}
              variant={id === game.id ? 'primary' : 'secondary'}
              aria-pressed={id === game.id}
              onClick={() => onGameChange(id)}
            >
              {name}
            </Button>
          ))}
        </div>
      )}
      {newestFirst.length === 0 ? (
        <Text muted>{WORDS.noEarlierDays}</Text>
      ) : (
        <ul className="daily-days" aria-label={`Earlier ${game.name} days`}>
          {newestFirst.map(({ day, label, done }) => (
            <li key={day}>
              <button type="button" className="bb-frame daily-day" onClick={() => onOpen(day)}>
                <span className="daily-day__name">Day {day}</span>
                <span className="daily-day__date">{dayDateLabel(day)}</span>
                <span className={done ? 'daily-day__score' : 'daily-day__score daily-day__score--none'}>{label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Text size="sm" muted center>
        {replayNote}
      </Text>
      <Button block variant="secondary" onClick={onBack}>
        {WORDS.back}
      </Button>
    </Screen>
  );
}
