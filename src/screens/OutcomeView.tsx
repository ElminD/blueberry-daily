import { useEffect, useRef } from 'react';
import type { PromptOutcome } from '../game/play';
import type { Prompt } from '../levels/types';
import { depthLabel, diveStepLine } from '../game/dive';
import { Badge, Button, Heading, Panel, Text } from '../ui';
import { DiveBag } from './DiveBag';
import { CATEGORY_NAMES, RARITY_NAMES, pointsLabel } from './labels';

interface OutcomeViewProps {
  prompt: Prompt;
  promptIndex: number;
  promptCount: number;
  outcome: PromptOutcome;
  /** The dive before this Prompt: points so far, and the Level maximum (the bottom of the bag). */
  depthBefore: number;
  maxDepth: number;
  onNext: () => void;
}

/** The outcome phase: how the Prompt just decided went, until she moves on. */
export function OutcomeView({ prompt, promptIndex, promptCount, outcome, depthBefore, maxDepth, onNext }: OutcomeViewProps) {
  const depth = depthBefore + outcome.points;
  // The kit's Button does not forward refs, so Next is found through its wrapper.
  const nextRef = useRef<HTMLDivElement>(null);
  const isLast = promptIndex >= promptCount - 1;

  // Focus Next so Enter/Return moves on right away.
  useEffect(() => {
    nextRef.current?.querySelector('button')?.focus();
  }, []);

  return (
    <div className="play-prompt">
      <div className="play-row play-row--between">
        <Badge>{CATEGORY_NAMES[prompt.category]}</Badge>
        <Text size="sm" muted as="span">
          Prompt {promptIndex + 1} of {promptCount}
        </Text>
      </div>
      <Panel as="section" centered className="play-card">
        <Text size="sm" muted className="play-prompt__text">
          {prompt.text}
        </Text>
        {outcome.status === 'answered' ? (
          <>
            <Heading level={2} className="play-outcome__answer">
              {outcome.answer}
            </Heading>
            {outcome.via === 'typo' && (
              <Text size="sm" muted className="play-outcome__typed">
                You typed “{outcome.typed}”, counted as {outcome.answer}.
              </Text>
            )}
            <div className="play-row play-row--center">
              <Badge tier={outcome.rarity}>{RARITY_NAMES[outcome.rarity]}</Badge>
              <span className="play-points">{pointsLabel(outcome.points)}</span>
            </div>
          </>
        ) : (
          <>
            <Heading level={2}>Time's up</Heading>
            <Text muted>No answer this time. 0 points.</Text>
          </>
        )}
        <div className="play-dive">
          <DiveBag depth={depth} from={depthBefore} max={maxDepth} />
          <div className="play-dive__words">
            <Text>{diveStepLine(outcome.points)}</Text>
            <Text size="sm" muted>
              Now {depthLabel(depth)}
            </Text>
          </div>
        </div>
        <div ref={nextRef} className="play-next">
          <Button block onClick={onNext}>
            {isLast ? 'See results' : 'Next'}
          </Button>
        </div>
      </Panel>
    </div>
  );
}
