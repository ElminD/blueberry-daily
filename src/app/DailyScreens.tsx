// The screens of the daily flow that are not play or results. Each one only
// draws; DailyApp decides which one shows and what the buttons do.
import type { Countdown } from '../daily/calendar';
import type { ReplayableDay } from '../daily/today';
import { Fruit } from '../sprites';
import { Badge, Button, Heading, Panel, Screen, Text } from '../ui';
import type { GreetingContent } from './greeting';
import { WORDS, dayDateLabel, savedScoreLabel, streakLabel } from './labels';
import { SpriteSlot } from './SpriteSlot';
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
      <SpriteSlot kind="countdown" />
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

interface StartScreenProps {
  day: number;
  /** True when a part-played Level is saved, so the button says Continue. */
  resuming: boolean;
  streak: number;
  onPlay: () => void;
  /** Omitted when there are no earlier Daily Levels. */
  onEarlierDays?: () => void;
}

/** Today's Daily Level before it starts, so the clock never starts the moment the app opens. */
export function StartScreen({ day, resuming, streak, onPlay, onEarlierDays }: StartScreenProps) {
  return (
    <Screen centered className="daily-screen">
      <Panel tone="blue" centered>
        <Heading level={1}>Day {day}</Heading>
        <Text>{dayDateLabel(day)}</Text>
        {streak >= 2 && <Badge tone="success">{streakLabel(streak)}</Badge>}
      </Panel>
      <Text center muted>
        {WORDS.promptsLine}
      </Text>
      <div className="daily-actions">
        <Button block onClick={onPlay}>
          {resuming ? WORDS.continue : WORDS.play}
        </Button>
        {onEarlierDays && (
          <Button block variant="secondary" onClick={onEarlierDays}>
            {WORDS.earlierDays}
          </Button>
        )}
      </div>
    </Screen>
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

interface EarlierDaysScreenProps {
  days: ReplayableDay[];
  onOpen: (day: number) => void;
  onBack: () => void;
}

/** Earlier Daily Levels, newest first, with her saved score for each. */
export function EarlierDaysScreen({ days, onOpen, onBack }: EarlierDaysScreenProps) {
  const newestFirst = [...days].reverse();
  return (
    <Screen className="daily-screen">
      <Heading level={1} size="lg">
        {WORDS.earlierDays}
      </Heading>
      {newestFirst.length === 0 ? (
        <Text muted>{WORDS.noEarlierDays}</Text>
      ) : (
        <ul className="daily-days">
          {newestFirst.map(({ day, result }) => (
            <li key={day}>
              <button type="button" className="bb-frame daily-day" onClick={() => onOpen(day)}>
                <span className="daily-day__name">Day {day}</span>
                <span className="daily-day__date">{dayDateLabel(day)}</span>
                <span className={result ? 'daily-day__score' : 'daily-day__score daily-day__score--none'}>
                  {savedScoreLabel(result)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Text size="sm" muted center>
        {WORDS.replayNote}
      </Text>
      <Button block variant="secondary" onClick={onBack}>
        {WORDS.back}
      </Button>
    </Screen>
  );
}
