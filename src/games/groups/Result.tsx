// The end of a puzzle: all four groups, the guesses, the points and Blueberry's reaction.
import { SpriteSlot, reactionKindFor } from '../../app/SpriteSlot';
import { Heading, Panel, Screen, Text } from '../../ui';
import type { GameResultProps } from '../types';
import { GroupBar, GroupSymbol } from './parts';
import { COLOR_NAMES } from './rules';
import { puzzleFor } from './puzzles';
import { groupsFound, mistakesOf, score, type GroupsDetail } from './score';
import './groups.css';

const BAND_LINES = {
  low: 'Those were tricky. Tomorrow has a fresh set.',
  good: 'Nicely sorted.',
  great: 'Sharp eyes! Blueberry is impressed.',
} as const;

export function Result({ day, puzzle, detail, band, footer }: GameResultProps<GroupsDetail>) {
  const data = puzzleFor(puzzle);
  const found = groupsFound(detail);
  const mistakes = mistakesOf(detail);
  const points = score.points(detail);
  return (
    <Screen className="g-groups-results">
      <Panel as="section" centered>
        <Text size="sm" muted>
          Four of a Kind · Day {day}
        </Text>
        <Heading level={1} size="lg">
          {detail.solved ? (mistakes === 0 ? 'Perfect!' : 'You found them all!') : 'Good try!'}
        </Heading>
        <div className="g-groups-results__bars">
          {data.groups.map((group, level) => (
            <GroupBar key={level} group={group} level={level} missed={!detail.solved && !detail.rows.some((row) => row.every((l) => l === level))} />
          ))}
        </div>
        <Text>
          {detail.solved
            ? mistakes === 0
              ? 'No mistakes at all.'
              : `${mistakes} ${mistakes === 1 ? 'mistake' : 'mistakes'} on the way.`
            : `You found ${found} of 4 groups.`}{' '}
          {points} points.
        </Text>
        <div className="g-groups-guesses" role="group" aria-label="Your guesses">
          {detail.rows.map((row, i) => (
            <div key={i} className="g-groups-guess" role="img" aria-label={`Guess ${i + 1}: ${row.map((l) => COLOR_NAMES[l]).join(', ')}`}>
              {row.map((level, j) => (
                <span key={j} className={`g-groups-chip g-groups-chip--${level}`}>
                  <GroupSymbol level={level} size={14} />
                </span>
              ))}
            </div>
          ))}
        </div>
        <SpriteSlot kind={reactionKindFor(band)} />
        <Text>{BAND_LINES[band]}</Text>
      </Panel>
      {footer}
    </Screen>
  );
}
