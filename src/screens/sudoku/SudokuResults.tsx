import type { ReactNode } from 'react';
import { SpriteSlot, reactionKindFor } from '../../app/SpriteSlot';
import type { ScoreBand } from '../../game/score';
import { DIFFICULTY_NAMES, type Difficulty } from '../../sudoku/difficulty';
import { formatDuration, sudokuBand } from '../../sudoku/play';
import { Fruit } from '../../sprites';
import { Heading, Panel, Screen, Text } from '../../ui';
import '../screens.css';
import '../LevelResults.css';
import './sudoku.css';

/** The line under Blueberry on a solved Sudoku. */
export const SUDOKU_BAND_LINES: Readonly<Record<ScoreBand, string>> = {
  low: 'Solved! Blueberry approves.',
  good: 'Solved! Blueberry approves.',
  great: 'Solved, and quickly too! Blueberry is impressed.',
};

interface SudokuResultsProps {
  difficulty: Difficulty;
  elapsedMs: number;
  footer?: ReactNode;
}

/** A solved Sudoku: the time it took and Blueberry's Score Reaction. */
export function SudokuResults({ difficulty, elapsedMs, footer }: SudokuResultsProps) {
  const band = sudokuBand(difficulty, elapsedMs);
  return (
    <Screen className="play-screen">
      <Panel as="section" centered className="results-summary">
        <Fruit name="lemon-slice" scale={2} className="results-fruit results-fruit--left" />
        <Fruit name="blueberries" scale={2} className="results-fruit results-fruit--right" />
        <Heading level={1} size="lg">
          Sudoku solved
        </Heading>
        <p className="sudoku-time">
          <span className="sudoku-time__value">{formatDuration(elapsedMs)}</span>
          {DIFFICULTY_NAMES[difficulty]} Sudoku
        </p>
        <SpriteSlot kind={reactionKindFor(band)} />
        <Text>{SUDOKU_BAND_LINES[band]}</Text>
      </Panel>
      {footer && <div className="results-footer">{footer}</div>}
    </Screen>
  );
}
