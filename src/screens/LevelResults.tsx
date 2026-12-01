import type { ReactNode } from 'react';
import { SpriteSlot, reactionKindFor } from '../app/SpriteSlot';
import { DIVE_ZONE_NAMES, diveResultLine, diveZone } from '../game/dive';
import type { LevelResults as LevelResultsData, PromptResult } from '../game/play';
import { Fruit } from '../sprites';
import { Badge, Heading, Panel, Screen, Text } from '../ui';
import { DiveBag } from './DiveBag';
import { BAND_LINES, CATEGORY_NAMES, RARITY_NAMES, pointsLabel } from './labels';
import './screens.css';
import './LevelResults.css';

interface LevelResultsProps {
  results: LevelResultsData;
  /** An action under the results, such as a "Done" button from the parent. */
  footer?: ReactNode;
}

/** The end of a Level: the total, how it went, and each Prompt with its rarest answers. */
export function LevelResults({ results, footer }: LevelResultsProps) {
  return (
    <Screen className="play-screen">
      <Panel as="section" centered className="results-summary">
        <Fruit name="lemon-slice" scale={2} className="results-fruit results-fruit--left" />
        <Fruit name="blueberries" scale={2} className="results-fruit results-fruit--right" />
        <Heading level={1} size="lg">
          Level complete
        </Heading>
        <p className="results-total">
          <span className="results-total__score">{results.total}</span> of {results.max}
        </p>
        <div className="results-dive">
          <SpriteSlot kind={reactionKindFor(results.band)} />
          <DiveBag depth={results.total} from={0} max={results.max} size="large" />
        </div>
        <Text className="results-dive__line">{diveResultLine(results.total, results.max)}</Text>
        <Text size="sm" muted>
          {DIVE_ZONE_NAMES[diveZone(results.total, results.max)]}
        </Text>
        <Text>{BAND_LINES[results.band]}</Text>
      </Panel>

      {/* Share and Back come before the long list of answers, so she never scrolls to find them. */}
      {footer && <div className="results-footer">{footer}</div>}

      <section className="results-prompts" aria-labelledby="results-prompts-heading">
        <Heading level={2} size="md" id="results-prompts-heading">
          Your answers
        </Heading>
        <ol className="results-list">
          {results.prompts.map((prompt, index) => (
            <li key={index}>
              <PromptResultCard prompt={prompt} />
            </li>
          ))}
        </ol>
      </section>

    </Screen>
  );
}

function PromptResultCard({ prompt }: { prompt: PromptResult }) {
  return (
    <Panel as="article" className="results-card">
      <div className="play-row play-row--between">
        <Badge>{CATEGORY_NAMES[prompt.category]}</Badge>
        <span className="play-points" aria-label={`${prompt.points} points`}>
          {pointsLabel(prompt.points)}
        </span>
      </div>
      <Text size="sm" muted>
        {prompt.text}
      </Text>
      {prompt.answer !== null && prompt.rarity !== null ? (
        <div className="play-row play-row--wrap">
          <Text className="results-card__answer">{prompt.answer}</Text>
          <Badge tier={prompt.rarity}>{RARITY_NAMES[prompt.rarity]}</Badge>
        </div>
      ) : (
        <Text className="results-card__answer">Time's up</Text>
      )}
      {prompt.rarestAnswers.length > 0 && (
        <div className="results-rare">
          <Text size="sm" muted as="span">
            Rarest answers
          </Text>
          <ul className="results-rare__list">
            {prompt.rarestAnswers.map((rare) => (
              <li key={rare.answer} className="results-rare__item">
                <span className="results-rare__answer">{rare.answer}</span>
                <Badge tier={rare.rarity}>{RARITY_NAMES[rare.rarity]}</Badge>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}
