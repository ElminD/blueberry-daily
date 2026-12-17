import { SpriteSlot, reactionKindFor } from '../../app/SpriteSlot';
import { Heading, Panel, Screen, Text } from '../../ui';
import type { GameResultProps } from '../types';
import type { QuickDetail } from './score';
import { pointsOfMarks, rightCount } from './rules';
import './quick.css';

const LINES = {
  low: 'Ten seconds goes fast. Blueberry says try again tomorrow.',
  good: 'Nicely done. A few more fast ones and it is a top score.',
  great: 'Quick and sharp. Blueberry is very impressed.',
} as const;

const NAMES: Record<string, string> = { M: 'time ran out', W: 'wrong' };

export function Result({ day, detail, band, footer }: GameResultProps<QuickDetail>) {
  const right = rightCount(detail.marks);
  return (
    <Screen className="g-quick-result">
      <Panel as="section" centered>
        <Text size="sm" muted>
          Quick Ten · Day {day}
        </Text>
        <Heading level={1} size="lg">
          {right} of 10 right
        </Heading>
        <ol className="g-quick__squares" aria-label="Your ten answers">
          {[...detail.marks].map((m, i) => {
            const cls = m === 'M' ? 'is-miss' : m === 'W' ? 'is-wrong' : 'is-right';
            const words = NAMES[m] ?? 'right';
            return (
              <li key={i} className={`g-quick__square ${cls}`} aria-label={`Question ${i + 1}: ${words}`}>
                <span aria-hidden="true">{i + 1}</span>
              </li>
            );
          })}
        </ol>
        <Text>{pointsOfMarks(detail.marks)} points</Text>
        <SpriteSlot kind={reactionKindFor(band)} />
        <Text>{LINES[band]}</Text>
      </Panel>
      {footer}
    </Screen>
  );
}
