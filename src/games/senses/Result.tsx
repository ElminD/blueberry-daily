import { SpriteSlot, reactionKindFor } from '../../app/SpriteSlot';
import { Heading, Panel, Screen, Text } from '../../ui';
import type { GameResultProps } from '../types';
import { GAME_NAME, ROUND_NAMES, pointsText } from './labels';
import { puzzleFor } from './puzzle';
import { ROUND_IDS, factLine } from './rules';
import { score, type SensesDetail } from './score';
import './senses.css';

export function Result({ day, puzzle, detail, band, footer }: GameResultProps<SensesDetail>) {
  const p = puzzleFor(puzzle);
  const points = score.points(detail);
  return (
    <Screen className="g-senses-results">
      <Panel as="section" centered>
        <Text size="sm" muted>
          {GAME_NAME} · Day {day}
        </Text>
        <Heading level={1} size="lg">
          {pointsText(points)}
        </Heading>
        <SpriteSlot kind={reactionKindFor(band)} />
        <ol className="g-senses-rows">
          {ROUND_IDS.map((id, i) => (
            <li key={id} className="g-senses-row">
              <span className="g-senses-row__name">{ROUND_NAMES[id]}</span>
              <span className="g-senses-row__bar" role="img" aria-label={`${detail.scores[i]} out of 100`}>
                <span className="g-senses-row__fill" style={{ width: `${detail.scores[i]}%` }} />
              </span>
              <span className="g-senses-row__score">{detail.scores[i]}</span>
              <span className="g-senses-row__fact">{factLine(p, i, detail.facts[i])}</span>
            </li>
          ))}
        </ol>
      </Panel>
      {footer}
    </Screen>
  );
}
