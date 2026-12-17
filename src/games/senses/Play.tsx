// Cat Senses: five quick tests of judgment, made from the puzzle number. Every step is saved before
// the next thing is shown, so a reload cannot show a round a second time: she carries on from the answer.
import { useMemo, useRef, useState } from 'react';
import { SpriteSlot, type HeaderKind } from '../../app/SpriteSlot';
import { Badge, Button, Heading, Text } from '../../ui';
import type { GamePlayProps } from '../types';
import { AimRound } from './AimRound';
import { AngleRound } from './AngleRound';
import { unlockAudio } from './audio';
import { BeatRound } from './BeatRound';
import { CountRound } from './CountRound';
import { HalveRound } from './HalveRound';
import { GAME_NAME, ROUND_NAMES, pointsText, scoreWord } from './labels';
import { puzzleFor } from './puzzle';
import {
  FRESH_STATE,
  ROUNDS,
  ROUND_IDS,
  decodeState,
  detailOf,
  encodeState,
  evaluate,
  factLine,
  roundOf,
  type SensesState,
} from './rules';
import { prefersReducedMotion, type RoundProps } from './shared';
import './senses.css';

const ROUND_VIEWS = [CountRound, AimRound, AngleRound, BeatRound, HalveRound] as const;

export function Play({ day, puzzle: puzzleNumber, saved, onSave, onFinished, onBack }: GamePlayProps) {
  const puzzle = useMemo(() => puzzleFor(puzzleNumber), [puzzleNumber]);
  const [state, setState] = useState<SensesState>(() => decodeState(saved) ?? FRESH_STATE);
  // True only for a round started on this screen. After a reload the round is not shown again.
  const [watch, setWatch] = useState(false);
  const reduced = useMemo(prefersReducedMotion, []);
  const finished = useRef(false);

  const round = roundOf(state);
  const reveal = state.step === 'reveal';
  const last = round === ROUNDS - 1;

  // Save first, then change the screen, so nothing is shown that the save does not know about.
  const go = (next: SensesState) => {
    onSave(encodeState(next));
    setState(next);
  };

  const start = () => {
    if (round === 3) unlockAudio();
    setWatch(true);
    go({ answers: state.answers, step: 'shown' });
  };

  const submit = (answer: number[]) => {
    if (state.step !== 'shown') return;
    go({ answers: [...state.answers, answer], step: 'reveal' });
  };

  const next = () => {
    if (last) {
      if (finished.current) return;
      finished.current = true;
      onFinished(detailOf(puzzle, state.answers));
      return;
    }
    setWatch(false);
    go({ answers: state.answers, step: 'ready' });
  };

  const outcome = reveal ? evaluate(puzzle, round, state.answers[round]) : null;
  const headerKind: HeaderKind = outcome ? (outcome.score >= 75 ? 'cheering' : outcome.score < 40 ? 'sad' : 'watching') : 'watching';

  const View: (props: RoundProps) => JSX.Element = ROUND_VIEWS[round];

  return (
    <main className="g-senses">
      <div className="g-senses-column">
        <header className="g-senses-header">
          <Button variant="secondary" className="g-senses-back" onClick={onBack}>
            Back
          </Button>
          <Heading level={1} size="md">
            {GAME_NAME}
          </Heading>
          <div className="g-senses-header__end">
            <Badge>Day {day}</Badge>
            <SpriteSlot kind={headerKind} className="sprite-slot--header" />
          </div>
        </header>

        <div className="g-senses-round">
          <div className="g-senses-pips" aria-hidden>
            {ROUND_IDS.map((id, i) => (
              <span
                key={id}
                className={
                  i < round || (i === round && reveal)
                    ? 'g-senses-pip g-senses-pip--done'
                    : i === round
                      ? 'g-senses-pip g-senses-pip--now'
                      : 'g-senses-pip'
                }
              />
            ))}
          </div>
          <Heading level={2} size="md" className="g-senses-title">
            {`Round ${round + 1} of ${ROUNDS}: ${ROUND_NAMES[ROUND_IDS[round]]}`}
          </Heading>
        </div>

        <View
          key={round}
          puzzle={puzzle}
          step={state.step}
          watch={watch}
          answer={reveal ? state.answers[round] : null}
          reduced={reduced}
          onSubmit={submit}
        />

        {outcome && (
          <div className="g-senses-summary" role="status" aria-live="polite">
            <Text className="g-senses-summary__score">
              {pointsText(outcome.score)}. {scoreWord(outcome.score)}
            </Text>
            <Text size="sm" muted>
              {factLine(puzzle, round, outcome.fact)}
            </Text>
          </div>
        )}

        <div className="g-senses-actions">
          {state.step === 'ready' && (
            <Button block onClick={start}>
              Start
            </Button>
          )}
          {reveal && (
            <Button block onClick={next}>
              {last ? 'See results' : 'Next round'}
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}
