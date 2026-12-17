// The end of a Tiny Crossword: the time, the finished grid and every answer.
import { useMemo } from 'react';
import { SpriteSlot, reactionKindFor } from '../../app/SpriteSlot';
import { Heading, Panel, Screen, Text } from '../../ui';
import type { GameResultProps } from '../types';
import type { MiniDetail } from './score';
import { MiniGrid } from './Grid';
import { CELLS, formatTime, layoutOf } from './rules';
import { PUZZLES } from './puzzles';
import './mini.css';

const BAND_LINES = {
  low: 'The answers are in. Tomorrow has a new grid.',
  good: 'Nicely done. Blueberry nods.',
  great: 'Fast and tidy. Blueberry is impressed.',
} as const;

export function Result({ day, puzzle, detail, band, footer }: GameResultProps<MiniDetail>) {
  const puzzleData = PUZZLES[(Math.max(1, puzzle) - 1) % Math.max(1, PUZZLES.length)];
  const layout = useMemo(() => layoutOf(puzzleData), [puzzleData]);
  const state = { cells: layout.solution, sel: 0, dir: 'A' as const, wrong: '0'.repeat(CELLS) };
  const across = layout.entries.filter((e) => e.dir === 'A');
  const down = layout.entries.filter((e) => e.dir === 'D');
  return (
    <Screen className="g-mini-results">
      <Panel as="section" centered className="g-mini-results__summary">
        <Text size="sm" muted>
          Tiny Crossword · Day {day}
        </Text>
        <Heading level={1} size="lg">
          {detail.shown ? 'Here are the answers' : 'Solved!'}
        </Heading>
        {!detail.shown && (
          <Text>
            {formatTime(detail.seconds)} with {detail.checks === 0 ? 'no Checks' : detail.checks === 1 ? '1 Check' : `${detail.checks} Checks`}
          </Text>
        )}
        <div className="g-mini-results__grid">
          <MiniGrid layout={layout} state={state} still />
        </div>
        <SpriteSlot kind={reactionKindFor(band)} />
        <Text>{BAND_LINES[band]}</Text>
      </Panel>

      <Panel as="section" className="g-mini-results__clues">
        {[
          ['Across', across],
          ['Down', down],
        ].map(([title, list]) => (
          <div key={title as string}>
            <Heading level={2} size="md">
              {title as string}
            </Heading>
            <ul className="g-mini-results__list">
              {(list as typeof across).map((e) => (
                <li key={`${e.dir}${e.n}`}>
                  <b>{e.n}</b> {e.clue} <span className="g-mini-results__answer">{e.answer.toUpperCase()}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Panel>

      <div className="g-mini-results__footer">{footer}</div>
    </Screen>
  );
}
