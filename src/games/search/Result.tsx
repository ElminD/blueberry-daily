// The end of Treat Trail: the theme, the Big Treat and every word, and how much sniffing it took.
import { SpriteSlot, reactionKindFor } from '../../app/SpriteSlot';
import { Heading, Panel, Screen, Text } from '../../ui';
import type { GameResultProps } from '../types';
import { itemsOf } from './rules';
import { puzzleFor } from './puzzles';
import type { TrailDetail } from './score';
import './search.css';

const BAND_LINES = {
  low: 'Blueberry did a lot of sniffing, but every treat is found. That counts.',
  good: 'Blueberry is pleased. A little sniffing never hurt anybody.',
  great: 'Blueberry is purring. Nearly all by your own nose!',
} as const;

export function Result({ day, puzzle, detail, band, footer }: GameResultProps<TrailDetail>) {
  const found = puzzleFor(puzzle);
  const items = itemsOf(found);
  const sniffed = new Set(detail.sniffs);
  const sniffLine =
    detail.sniffs.length === 0
      ? 'No sniffs at all.'
      : `${detail.sniffs.length} ${detail.sniffs.length === 1 ? 'sniff' : 'sniffs'} along the way.`;
  return (
    <Screen className="g-search-results">
      <Panel as="section" centered>
        <Text size="sm" muted>
          Treat Trail · Day {day}
        </Text>
        <Heading level={1} size="lg">
          Every treat found!
        </Heading>
        <Text>
          Today's trail: <strong>{found.theme}</strong>
        </Text>
        <ul className="g-search__tray g-search__tray--results" aria-label="Every word on the trail">
          {items.map((item) => (
            <li
              key={item.index}
              className={`g-search__pill g-search__pill--found${item.big ? ' g-search__pill--big' : ''}`}
            >
              {item.big ? '★ ' : ''}
              {item.label}
              {sniffed.has(item.index) ? ' (sniffed)' : ''}
            </li>
          ))}
        </ul>
        <Text size="sm" muted>
          {sniffLine}
        </Text>
        <SpriteSlot kind={reactionKindFor(band)} />
        <Text>{detail.sniffs.length === 0 ? 'Blueberry is purring. All by your own nose!' : BAND_LINES[band]}</Text>
      </Panel>
      {footer}
    </Screen>
  );
}
