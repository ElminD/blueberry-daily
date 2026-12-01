import type { ReactNode } from 'react';
import type { LevelResults as LevelResultsData, PromptResult } from '../game/play';
import { Badge, Heading, Panel, Screen, Text } from '../ui';
import { BAND_LINES, CATEGORY_NAMES, RARITY_NAMES, pointsLabel } from './labels';
import './screens.css';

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
        <Heading level={1} size="lg">
          Level complete
        </Heading>
        <p className="results-total">
          <span className="results-total__score">{results.total}</span> of {results.max}
        </p>
        {/* Placeholder: Blueberry's Score Reaction sprite for this band goes here. */}
        <div
          className="results-reaction"
          role="img"
          aria-label={`Blueberry's Score Reaction (${results.band}) will appear here`}
          data-band={results.band}
        />
        <Text>{BAND_LINES[results.band]}</Text>
      </Panel>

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

      {footer && <div className="results-footer">{footer}</div>}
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
