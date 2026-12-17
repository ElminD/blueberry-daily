// The end of a Word Lattice: the finished lattice (win or lose), the words, and the swaps.
import { SpriteSlot, reactionKindFor } from '../../app/SpriteSlot';
import { Heading, Panel, Screen, Text } from '../../ui';
import type { GameResultProps } from '../types';
import { MAX_SWAPS, SIZE, tileAt, wordsOf, type SwapDetail } from './rules';
import { puzzleFor } from './puzzles';
import './swap.css';

const BAND_LINES: Record<GameResultProps['band'], string> = {
  low: "That one fought back. Tomorrow's lattice is waiting.",
  good: 'Nicely fitted together.',
  great: 'Every tile where it belongs, and swaps to spare.',
};

function summary(detail: SwapDetail): string {
  if (!detail.solved) return `Out of swaps with ${detail.words} of 6 words right.`;
  const left = MAX_SWAPS - detail.swaps;
  return `Solved in ${detail.swaps} swaps, with ${left} left over.`;
}

export function Result({ day, puzzle, detail, band, footer }: GameResultProps<SwapDetail>) {
  const { solution } = puzzleFor(puzzle);
  const words = wordsOf(solution).map((w) => w.toUpperCase());
  return (
    <Screen className="g-swap-results">
      <Panel as="section" centered>
        <Text size="sm" muted>
          Word Lattice · Day {day}
        </Text>
        <Heading level={1} size="lg">
          {detail.solved ? 'Lattice solved!' : 'Here is the lattice'}
        </Heading>
        <div className="g-swap-board" role="img" aria-label={`The lattice. Across: ${words.slice(0, 3).join(', ')}. Down: ${words.slice(3).join(', ')}.`}>
          {Array.from({ length: SIZE * SIZE }, (_, n) => {
            const tile = tileAt(Math.floor(n / SIZE), n % SIZE);
            if (tile < 0) return <span key={n} className="g-swap-hole" aria-hidden="true" />;
            return (
              <span key={n} className="g-swap-tile g-swap-tile--right" aria-hidden="true">
                {solution[tile].toUpperCase()}
              </span>
            );
          })}
        </div>
        <ul className="g-swap-wordlist" aria-hidden="true">
          <li>Across: {words.slice(0, 3).join('  ')}</li>
          <li>Down: {words.slice(3).join('  ')}</li>
        </ul>
        <Text>{summary(detail)}</Text>
        <SpriteSlot kind={reactionKindFor(band)} />
        <Text>{BAND_LINES[band]}</Text>
      </Panel>
      <div className="g-swap-results__footer">{footer}</div>
    </Screen>
  );
}
