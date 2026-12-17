// Playing Quick Ten: ten questions, ten seconds each. The clock is a saved deadline, so closing the
// app does not give time back, and a question that ran out while it was closed counts as missed.
import { useCallback, useEffect, useRef, useState } from 'react';
import { SpriteSlot, type HeaderKind } from '../../app/SpriteSlot';
import { Badge, Button, Heading, Panel, Text, TimerBar } from '../../ui';
import type { GamePlayProps } from '../types';
import {
  LIMIT_MS,
  QUESTIONS,
  begin,
  choose,
  expire,
  msLeft,
  next,
  parse,
  phaseOf,
  serialize,
  type QuickState,
} from './rules';
import { puzzleFor } from './questions';
import './quick.css';

const TICK_MS = 100;
/** Taps this soon after a question appears are ignored. */
const TAP_GUARD_MS = 300;

function kindFor(mark: string | undefined, phase: string): HeaderKind {
  if (phase === 'answered' && mark !== undefined) return mark === 'M' || mark === 'W' ? 'sad' : 'cheering';
  return 'watching';
}

export function Play({ day, puzzle, saved, onSave, onFinished, onBack }: GamePlayProps) {
  const questions = puzzleFor(puzzle);
  const [state, setState] = useState<QuickState>(() => expire(parse(saved), Date.now()));
  const [now, setNow] = useState(() => Date.now());
  const stateRef = useRef(state);
  stateRef.current = state;
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  const commit = useCallback((nextState: QuickState) => {
    if (nextState === stateRef.current) return;
    stateRef.current = nextState;
    setState(nextState);
    onSaveRef.current(serialize(nextState));
  }, []);

  // Keep what the first look found (a question that ran out while the app was closed).
  useEffect(() => {
    if (state !== parse(saved) && serialize(state) !== serialize(parse(saved))) onSaveRef.current(serialize(state));
    // Only once, on opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const phase = phaseOf(state);

  // The clock.
  useEffect(() => {
    if (phase !== 'asking') return;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      commit(expire(stateRef.current, t));
    };
    tick();
    const timer = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(timer);
  }, [phase, state.index, commit]);

  // Report the end once, also for a finished save that is opened again.
  const reported = useRef(false);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;
  useEffect(() => {
    if (phase !== 'done' || reported.current) return;
    reported.current = true;
    onFinishedRef.current({ marks: state.marks });
  }, [phase, state.marks]);

  const question = questions[Math.min(state.index, QUESTIONS - 1)];

  const pick = useCallback(
    (choice: number) => {
      const current = stateRef.current;
      if (phaseOf(current) !== 'asking') return;
      // Start sits where the first choices appear, so a quick double tap on it must not answer.
      if (Date.now() - current.start < TAP_GUARD_MS) return;
      commit(choose(current, choice, questions[current.index].a, Date.now()));
    },
    [commit, questions],
  );

  const advance = useCallback(() => commit(next(stateRef.current, Date.now())), [commit]);

  // Number keys 1 to 4 choose, Enter or Space moves on, on a computer.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (/^[1-4]$/.test(event.key) && phaseOf(stateRef.current) === 'asking') pick(Number(event.key) - 1);
      // The chosen button is disabled once answered, so focus is gone; let Enter or Space go on.
      const onButton = event.target instanceof HTMLElement && event.target.closest('button') !== null;
      if ((event.key === 'Enter' || event.key === ' ') && !onButton && phaseOf(stateRef.current) === 'answered') {
        event.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pick, advance]);

  const left = msLeft(state, now);
  const seconds = Math.ceil(left / 1000);
  const answered = phase === 'answered';
  const mark = answered ? state.marks[state.index] : undefined;
  const lastMark = state.marks[state.marks.length - 1];

  let feedback = '';
  if (answered && mark !== undefined) {
    feedback = mark === 'M' ? "Time's up." : mark === 'W' ? 'Not quite.' : 'Right!';
  }

  return (
    <main className="g-quick">
      <div className="g-quick__column">
        <header className="g-quick__header">
          <Button variant="secondary" className="g-quick__back" onClick={onBack}>
            Back
          </Button>
          <Heading level={1} size="md">
            Quick Ten
          </Heading>
          <div className="g-quick__end">
            <Badge>Day {day}</Badge>
            <SpriteSlot kind={kindFor(lastMark, phase)} className="sprite-slot--header" />
          </div>
        </header>

        {phase === 'intro' || phase === 'done' ? (
          <Panel centered className="g-quick__intro">
            <Heading level={2} size="md">
              {phase === 'done' ? 'All ten done' : 'Ten questions, ten seconds each'}
            </Heading>
            <Text size="sm">Pick one of four. Right answers are worth more the faster you are.</Text>
            {phase === 'intro' && (
              <Button block onClick={() => commit(begin(stateRef.current, Date.now()))}>
                Start
              </Button>
            )}
          </Panel>
        ) : (
          <>
            <div className="g-quick__progress">
              <p className="g-quick__count">
                Question {state.index + 1} of {QUESTIONS}
              </p>
              <ol className="g-quick__dots" aria-hidden="true">
                {Array.from({ length: QUESTIONS }, (_, i) => {
                  const m = state.marks[i];
                  const cls = m === undefined ? (i === state.index ? 'is-now' : '') : m === 'M' ? 'is-miss' : m === 'W' ? 'is-wrong' : 'is-right';
                  return <li key={i} className={`g-quick__dot ${cls}`} />;
                })}
              </ol>
            </div>
            <TimerBar
              fraction={answered ? 0 : left / LIMIT_MS}
              segments={20}
              lowAt={0.3}
              label="Time left on this question"
              valueText={answered ? 'Answered' : `${seconds} seconds left`}
            />
            <Panel as="section" className="g-quick__question">
              <Text as="p" className="g-quick__q">
                {question.q}
              </Text>
            </Panel>
            <div className="g-quick__choices" role="group" aria-label="Choices">
              {question.c.map((text, i) => {
                const isRight = answered && i === question.a;
                const isPick = answered && i === state.pick;
                const cls = ['g-quick__choice', isRight && 'is-right', isPick && !isRight && 'is-wrong'].filter(Boolean).join(' ');
                return (
                  <Button
                    key={i}
                    variant="secondary"
                    className={cls}
                    disabled={answered}
                    aria-disabled={answered}
                    onClick={() => pick(i)}
                  >
                    <span className="g-quick__key" aria-hidden="true">
                      {i + 1}
                    </span>
                    <span className="g-quick__text">{text}</span>
                    {isRight && <span className="g-quick__tag">Right answer</span>}
                    {isPick && !isRight && <span className="g-quick__tag">Your pick</span>}
                  </Button>
                );
              })}
            </div>
            <div className="g-quick__feedback" role="status" aria-live="polite">
              {answered && (
                <>
                  <p className="g-quick__verdict">
                    {feedback} <span className="g-quick__answer">Answer: {question.c[question.a]}.</span>
                  </p>
                  <p className="g-quick__fact">{question.f}</p>
                </>
              )}
            </div>
            <Button block disabled={!answered} onClick={advance} className="g-quick__next">
              {state.index === QUESTIONS - 1 ? 'See results' : 'Next'}
            </Button>
          </>
        )}
      </div>
    </main>
  );
}
