// The end of a day of Finish the Line: each chart's score, the average, and Blueberry's reaction.
import { SpriteSlot, reactionKindFor } from '../../app/SpriteSlot';
import { Heading, Panel, Screen, Text } from '../../ui';
import type { GameResultProps } from '../types';
import { bandOfMark } from './rules';
import { puzzleFor } from './puzzles';
import { pointsOf, type LineDetail } from './score';
import './line.css';

const BAND_LINES = {
  low: 'Charts like that are hard to guess. Tomorrow has three more.',
  good: 'A good eye for where things are heading.',
  great: 'Blueberry is impressed. You can read a line!',
} as const;

const WORDS = { low: 'Tricky', good: 'Close', great: 'Spot on' } as const;

export function Result({ day, puzzle, detail, band, footer }: GameResultProps<LineDetail>) {
  const data = puzzleFor(puzzle);
  const points = pointsOf(detail);
  return (
    <Screen className="g-line-results">
      <Panel as="section" centered>
        <Text size="sm" muted>
          Finish the Line · Day {day}
        </Text>
        <Heading level={1} size="lg">
          {points} out of 100
        </Heading>
        <ul className="g-line-rows">
          {data.charts.map((chart, i) => {
            const mark = detail.marks[i];
            const word = WORDS[bandOfMark(mark)];
            return (
              <li key={chart.id} className="g-line-row">
                <span className="g-line-row__title">{chart.title}</span>
                <span className="g-line-row__bar" role="img" aria-label={`${mark} out of 100, ${word}`}>
                  <span className="g-line-row__fill" style={{ width: `${mark}%` }} />
                </span>
                <span className="g-line-row__mark">
                  {mark} <span className="g-line-row__word">{word}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <SpriteSlot kind={reactionKindFor(band)} />
        <Text>{BAND_LINES[band]}</Text>
      </Panel>
      {footer}
    </Screen>
  );
}
