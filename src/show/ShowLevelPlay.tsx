// The play screens of The Blueberry Show for one Level: intro, board, clue and
// reveal, wager, final clue, results. The state is saved after every change,
// so closing the app mid-Level resumes where she left off.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, Panel } from '../ui';
import { cx } from '../ui/cx';
import { HostSprite, type HostCue } from './HostSprite';
import { choiceOrder, FINAL_CLUE_NUMBER } from './order';
import {
  MIN_WAGER_CAP,
  boardScore,
  clueAt,
  clueKey,
  currentScore,
  doubleKey,
  doubleWagerPresets,
  maxDoubleWager,
  maxWager,
  outcomePoints,
  parseClueKey,
  reduceShow,
  showResult,
  startShow,
  wagerPresets,
  type ShowEvent,
  type ShowResult,
  type ShowState,
} from './play';
import { browserShowStorage, loadShowState, saveShowState, SHOW_STORAGE_KEY, type ShowStorage } from './storage';
import { answerIndex, type ShowLevel } from './types';
import {
  announceLead,
  closingLine,
  DOUBLE_CLUE_LINE,
  DOUBLE_LINE,
  LOW_SCORE_WAGER_LINE,
  pointsLabel,
  revealLine,
  RULES_LINE,
  SHOW_CATEGORY_NAMES,
  SHOW_NAME,
  WAGER_LINE,
  welcomeLine,
  WORDS,
  type HostLine,
} from './words';
import './show.css';

/** Letters on the choices, in the order they are shown. */
const CHOICE_LETTERS = ['A', 'B', 'C', 'D'];

export interface ShowLevelPlayProps {
  level: ShowLevel;
  /** Where the play in progress is saved. Defaults to localStorage; pass null to keep it in memory only. */
  storage?: ShowStorage | null;
  /** Called once, as soon as the Level is finished (before she leaves the results). */
  onFinished?: (result: ShowResult) => void;
  /** Called when she taps Done on the results screen. Without it there is no Done button. */
  onDone?: (result: ShowResult) => void;
  /** Text of the Done button. */
  doneLabel?: string;
  /** The key the play in progress is saved under. Defaults to SHOW_STORAGE_KEY (one slot for any day). */
  storageKey?: string;
  /** Shows a Back button above the play (not on the results) that calls this. Every step is already saved. */
  onBack?: () => void;
}

export function ShowLevelPlay({
  level,
  storage,
  onFinished,
  onDone,
  doneLabel = WORDS.done,
  storageKey = SHOW_STORAGE_KEY,
  onBack,
}: ShowLevelPlayProps) {
  const [store] = useState(() => (storage === undefined ? browserShowStorage() : storage));
  const [state, setState] = useState<ShowState>(() => loadShowState(store, level, storageKey) ?? startShow(level));

  useEffect(() => {
    saveShowState(store, state, storageKey);
  }, [store, state, storageKey]);

  // Plain sky behind the show, like a Level of the first Game (theme.css).
  useEffect(() => {
    document.body.classList.add('bb-page--calm');
    return () => document.body.classList.remove('bb-page--calm');
  }, []);

  // Report the finish once, including when she reopens a finished play.
  const reported = useRef(false);
  useEffect(() => {
    if (state.phase !== 'finished' || reported.current) return;
    const result = showResult(level, state);
    if (!result) return;
    reported.current = true;
    onFinished?.(result);
  }, [level, state, onFinished]);

  // Blueberry announces the Categories once, right after she starts (not when a play is resumed).
  const [announce, setAnnounce] = useState(false);
  const dispatch = (event: ShowEvent) => {
    if (event.type === 'start') setAnnounce(wantsMotion());
    setState((s) => reduceShow(level, s, event));
  };

  return (
    <main className="show" data-phase={state.phase}>
      {onBack && state.phase !== 'finished' && (
        <div className="show__back">
          <Button variant="secondary" className="show__back-button" onClick={onBack}>
            {WORDS.back}
          </Button>
        </div>
      )}
      <div className="show__column" key={`${state.phase}:${state.current ?? ''}`}>
        <Phase
          level={level}
          state={state}
          dispatch={dispatch}
          onDone={onDone}
          doneLabel={doneLabel}
          announce={announce}
          onAnnounced={() => setAnnounce(false)}
        />
      </div>
    </main>
  );
}

interface PhaseProps {
  level: ShowLevel;
  state: ShowState;
  dispatch: (event: ShowEvent) => void;
  onDone?: (result: ShowResult) => void;
  doneLabel: string;
  /** Blueberry is still announcing the Categories. */
  announce: boolean;
  onAnnounced: () => void;
}

/** True when the phone has not asked for reduced motion (and can say so; the test environment cannot). */
function wantsMotion(): boolean {
  return typeof window.matchMedia === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function Phase({ level, state, dispatch, onDone, doneLabel, announce, onAnnounced }: PhaseProps) {
  switch (state.phase) {
    case 'intro':
      return <Intro level={level} onStart={() => dispatch({ type: 'start' })} />;
    case 'board':
      return (
        <Board
          level={level}
          state={state}
          onOpen={(column, row) => dispatch({ type: 'open', column, row })}
          announce={announce}
          onAnnounced={onAnnounced}
        />
      );
    case 'double':
      return <DoubleWager level={level} state={state} onWager={(amount) => dispatch({ type: 'double-wager', amount })} />;
    case 'clue':
    case 'reveal':
    case 'final':
    case 'final-reveal':
      return <ClueView level={level} state={state} dispatch={dispatch} />;
    case 'wager':
      return <Wager level={level} state={state} onWager={(amount) => dispatch({ type: 'wager', amount })} />;
    case 'finished': {
      const result = showResult(level, state);
      return result ? <Results level={level} result={result} onDone={onDone} doneLabel={doneLabel} /> : null;
    }
  }
}

/** Blueberry with a speech bubble. */
function HostSays({ line, scale = 2, cue, children }: { line: HostLine; scale?: number; cue?: HostCue; children?: ReactNode }) {
  return (
    <div className="show-says">
      <HostSprite reaction={line.reaction} scale={scale} cue={cue} />
      <div className="show-says__bubble bb-frame" role="status">
        <p className="show-says__text">{line.text}</p>
        {children}
      </div>
    </div>
  );
}

function ScoreChip({ score }: { score: number }) {
  return (
    <p className="show-score" aria-label={`${WORDS.score}: ${score}`}>
      <span className="show-score__label">{WORDS.score}</span> <span className="show-score__value">{pointsLabel(score)}</span>
    </p>
  );
}

function Intro({ level, onStart }: { level: ShowLevel; onStart: () => void }) {
  const welcome = welcomeLine(level.day);
  return (
    <div className="show-intro">
      <h1 className="show-marquee bb-frame">
        <span className="show-marquee__name">{SHOW_NAME}</span>
      </h1>
      <div className="show-stage">
        <HostSprite reaction={welcome.reaction} scale={4} className="show-intro__host" />
      </div>
      <Panel centered className="show-intro__panel">
        <p className="show-intro__welcome">{welcome.text}</p>
        <p className="show-intro__rules">{RULES_LINE}</p>
      </Panel>
      <Button block onClick={onStart}>
        {WORDS.start}
      </Button>
    </div>
  );
}

/** How long Blueberry spends on each Category when he announces the board. */
export const ANNOUNCE_STEP_MS = 1500;
const ANNOUNCE_REACTIONS = ['smug', 'wide-eyed', 'awe'] as const;

interface BoardProps {
  level: ShowLevel;
  state: ShowState;
  onOpen: (column: number, row: number) => void;
  announce?: boolean;
  onAnnounced?: () => void;
}

function Board({ level, state, onOpen, announce = false, onAnnounced }: BoardProps) {
  const played = Object.keys(state.picks).length;
  // While he announces, the columns light up one at a time; `step` is the one he is on.
  const [step, setStep] = useState(0);
  const announcing = announce && step < level.categories.length;
  useEffect(() => {
    if (!announce) return;
    if (step >= level.categories.length) {
      onAnnounced?.();
      return;
    }
    const id = setTimeout(() => setStep((current) => current + 1), ANNOUNCE_STEP_MS);
    return () => clearTimeout(id);
  }, [announce, step, level.categories.length, onAnnounced]);

  return (
    <div className={cx('show-board-screen', announcing && 'show-board-screen--announcing')}>
      <header className="show-topbar">
        <HostSprite
          key={announcing ? `announce-${step}` : 'host'}
          reaction={announcing ? ANNOUNCE_REACTIONS[step % ANNOUNCE_REACTIONS.length]! : 'calm'}
          scale={2}
          cue={announcing ? 'right' : undefined}
        />
        <div className="show-topbar__panel bb-frame">
          {announcing ? (
            <div className="show-topbar__text" role="status">
              <p className="show-topbar__sub">{announceLead(step, level.categories.length)}</p>
              <p className="show-topbar__name show-topbar__name--announce" key={step}>
                {level.categories[step]!.title}!
              </p>
            </div>
          ) : (
            <>
              <div className="show-topbar__text">
                <p className="show-topbar__name">{SHOW_NAME}</p>
                <p className="show-topbar__sub">{`${played} of 9 played`}</p>
              </div>
              <ScoreChip score={boardScore(level, state)} />
            </>
          )}
        </div>
      </header>
      {/* A tap anywhere on the board while he is announcing skips to the full board. */}
      <div
        className="show-board bb-frame"
        aria-label="Board"
        onClickCapture={
          announcing
            ? (event) => {
                event.stopPropagation();
                setStep(level.categories.length);
              }
            : undefined
        }
      >
        {level.categories.map((column, c) => (
          <div
            className={cx(
              'show-board__column',
              announcing && c > step && 'show-board__column--waiting',
              announcing && c === step && 'show-board__column--announced',
            )}
            key={c}
          >
            <div className="show-board__heading bb-frame">
              <span className="show-board__title">{column.title}</span>
              <span className="show-board__category">{SHOW_CATEGORY_NAMES[column.category]}</span>
            </div>
            {column.clues.map((clue, r) => {
              const key = clueKey(c, r);
              const pick = state.picks[key];
              if (pick === undefined) {
                return (
                  <button
                    key={r}
                    type="button"
                    className="show-tile bb-frame"
                    onClick={() => onOpen(c, r)}
                    aria-label={`${column.title}, ${clue.value} points`}
                  >
                    {clue.value}
                  </button>
                );
              }
              // A played tile goes blank, like a used tile on a TV quiz board; the label still says how it went.
              const right = pick === answerIndex(clue);
              return (
                <div
                  key={r}
                  className={cx('show-tile', 'show-tile--played', 'bb-frame')}
                  role="img"
                  aria-label={`${column.title}, ${clue.value} points: ${right ? WORDS.right : WORDS.wrong}`}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** She found the Double Blueberry: she picks a wager before seeing the clue. */
function DoubleWager({ level, state, onWager }: { level: ShowLevel; state: ShowState; onWager: (amount: number) => void }) {
  const ref = state.current ? parseClueKey(state.current) : null;
  const column = ref ? level.categories[ref.column] : undefined;
  if (!column) return null;
  const score = boardScore(level, state);
  const max = maxDoubleWager(score);
  const line: HostLine = { text: DOUBLE_LINE, reaction: 'awe' };
  return (
    <div className="show-wager-screen show-double-screen">
      <HostSays line={line} cue="right" />
      <section className="show-wager show-double bb-frame" aria-label={WORDS.double}>
        <p className="show-double__name">{WORDS.double}</p>
        <p className="show-wager__category">{SHOW_CATEGORY_NAMES[column.category]}</p>
        <p className="show-wager__title">{column.title}</p>
        <ScoreChip score={score} />
      </section>
      <div className="show-wager__options" role="group" aria-label={WORDS.yourWager}>
        {doubleWagerPresets(max).map((amount) => (
          <button
            key={amount}
            type="button"
            className={cx('show-wager__option', 'bb-frame', amount === max && 'show-wager__option--all-in')}
            onClick={() => onWager(amount)}
          >
            <span className="show-wager__amount">{pointsLabel(amount)}</span>
            {amount === max ? <span className="show-wager__tag">{WORDS.allIn}</span> : null}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A board clue or the final clue, before and after she answers. */
function ClueView({ level, state, dispatch }: { level: ShowLevel; state: ShowState; dispatch: (event: ShowEvent) => void }) {
  const isFinal = state.phase === 'final' || state.phase === 'final-reveal';
  const revealed = state.phase === 'reveal' || state.phase === 'final-reveal';
  const ref = state.current ? parseClueKey(state.current) : null;
  const clue = isFinal ? level.final : state.current ? clueAt(level, state.current) : undefined;
  if (!clue || (!isFinal && !ref)) return null;

  const column = ref ? level.categories[ref.column]! : null;
  const category = isFinal ? level.final.category : column!.category;
  const title = isFinal ? level.final.title : column!.title;
  const clueNumber = isFinal ? FINAL_CLUE_NUMBER : ref!.column * 3 + ref!.row;
  const answer = answerIndex(clue);
  const order = choiceOrder(level.day, clueNumber, answer);
  const picked = isFinal ? state.finalPick : state.current ? state.picks[state.current] : undefined;
  const correct = picked === answer;

  const isDouble = !isFinal && state.current === doubleKey(level) && state.doubleWager != null;
  const stake = isFinal
    ? `${WORDS.yourWager}: ${pointsLabel(state.wager ?? 0)}`
    : isDouble
      ? `${WORDS.double}: ${pointsLabel(state.doubleWager ?? 0)}`
      : `${'value' in clue ? clue.value : 0} points`;
  const line: HostLine = revealed
    ? revealLine(correct, clueNumber, level.day)
    : {
        text: isFinal ? 'The final clue. Good luck!' : isDouble ? DOUBLE_CLUE_LINE : 'Take your time. No timer on my show.',
        reaction: isDouble ? 'wide-eyed' : 'calm',
      };

  const allPlayed = Object.keys(state.picks).length === 9;
  const nextLabel = isFinal ? WORDS.seeResults : allPlayed ? WORDS.toFinal : WORDS.next;

  return (
    <div className={cx('show-clue-screen', isFinal && 'show-clue-screen--final')}>
      <HostSays line={line} cue={revealed ? (correct ? 'right' : 'wrong') : isFinal ? 'final' : undefined}>
        {revealed && clue.note ? <p className="show-says__note">{clue.note}</p> : null}
      </HostSays>
      <section className="show-clue bb-frame" aria-label={isFinal ? WORDS.wagerTitle : title}>
        <div className="show-clue__meta">
          <span className="show-clue__category">{isFinal ? WORDS.wagerTitle : SHOW_CATEGORY_NAMES[category]}</span>
          <span className="show-clue__stake">{stake}</span>
        </div>
        <p className="show-clue__title">{isFinal ? `${SHOW_CATEGORY_NAMES[category]}: ${title}` : title}</p>
        <p className="show-clue__text">{clue.text}</p>
      </section>
      <ol className="show-choices" aria-label="Choices">
        {order.map((index, place) => {
          const isAnswer = index === answer;
          const isPick = index === picked;
          const status = !revealed ? 'open' : isAnswer ? 'answer' : isPick ? 'picked-wrong' : 'other';
          return (
            <li key={index}>
              <button
                type="button"
                className={cx('show-choice', 'bb-frame', `show-choice--${status}`)}
                disabled={revealed}
                aria-pressed={revealed ? isPick : undefined}
                onClick={() => dispatch({ type: 'answer', choice: index })}
              >
                <span className="show-choice__letter" aria-hidden>
                  {revealed && (isAnswer || isPick) ? (isAnswer ? '✓' : '✗') : CHOICE_LETTERS[place]}
                </span>
                <span className="show-choice__text">{clue.choices[index]}</span>
                {revealed && isAnswer ? <span className="bb-visually-hidden">{` (${WORDS.correctMark})`}</span> : null}
                {revealed && isPick && !isAnswer ? <span className="bb-visually-hidden">{` (${WORDS.yourPick})`}</span> : null}
              </button>
            </li>
          );
        })}
      </ol>
      {revealed ? (
        <div className="show-clue-screen__footer">
          <ScoreChip score={currentScore(level, state)} />
          <Button className="show-next" onClick={() => dispatch({ type: 'next' })}>
            {nextLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function Wager({ level, state, onWager }: { level: ShowLevel; state: ShowState; onWager: (amount: number) => void }) {
  const score = boardScore(level, state);
  const max = maxWager(score);
  const presets = wagerPresets(max);
  const line: HostLine = { text: score < MIN_WAGER_CAP ? `${WAGER_LINE} ${LOW_SCORE_WAGER_LINE}` : WAGER_LINE, reaction: 'wide-eyed' };
  return (
    <div className="show-wager-screen">
      <HostSays line={line} />
      <section className="show-wager bb-frame" aria-label={WORDS.wagerTitle}>
        <p className="show-wager__eyebrow">{WORDS.wagerTitle}</p>
        <p className="show-wager__category">{SHOW_CATEGORY_NAMES[level.final.category]}</p>
        <p className="show-wager__title">{level.final.title}</p>
        <ScoreChip score={score} />
      </section>
      <div className="show-wager__options" role="group" aria-label={WORDS.yourWager}>
        {presets.map((amount) => (
          <button
            key={amount}
            type="button"
            className={cx('show-wager__option', 'bb-frame', amount === max && 'show-wager__option--all-in')}
            onClick={() => onWager(amount)}
          >
            <span className="show-wager__amount">{pointsLabel(amount)}</span>
            {amount === max ? <span className="show-wager__tag">{WORDS.allIn}</span> : null}
            {amount === 0 ? <span className="show-wager__tag">{WORDS.nothing}</span> : null}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * The results of a finished Level on their own, for showing a saved result again.
 * `footer` goes under the summary (the daily app's Reward Photo and buttons).
 */
export function ShowResults({ level, result, footer }: { level: ShowLevel; result: ShowResult; footer?: ReactNode }) {
  return (
    <main className="show" data-phase="finished">
      <div className="show__column">
        <Results level={level} result={result} footer={footer} doneLabel={WORDS.done} />
      </div>
    </main>
  );
}

function Results({
  level,
  result,
  onDone,
  doneLabel,
  footer,
}: {
  level: ShowLevel;
  result: ShowResult;
  onDone?: (result: ShowResult) => void;
  doneLabel: string;
  footer?: ReactNode;
}) {
  const line = closingLine(result.band, level.day);
  const finalLine = result.final.correct
    ? `Final clue: right! +${pointsLabel(result.final.wager)}`
    : `Final clue: not this time. -${pointsLabel(Math.min(result.final.wager, result.boardScore))}`;
  const double = result.clues.find((clue) => clue.double);
  const doubleLine = double
    ? double.correct
      ? `${WORDS.double}: right! +${pointsLabel(outcomePoints(double))}`
      : `${WORDS.double}: missed. -${pointsLabel(Math.abs(outcomePoints(double)))}`
    : null;
  return (
    <div className="show-results">
      <HostSprite reaction={line.reaction} scale={4} className="show-results__host" />
      <p className="show-results__line" role="status">
        {line.text}
      </p>
      <Panel centered className="show-results__score">
        <p className="show-results__label">Final score</p>
        <p className="show-results__value">{pointsLabel(result.score)}</p>
        <p className="show-results__sub">{`${result.correctCount} of 9 on the board, ${pointsLabel(result.boardScore)} points`}</p>
        {doubleLine ? <p className="show-results__sub">{doubleLine}</p> : null}
        <p className="show-results__sub">{finalLine}</p>
      </Panel>
      <ul className="show-summary" aria-label="By Category">
        {level.categories.map((column, c) => {
          const clues = result.clues.filter((clue) => clue.column === c);
          const points = clues.reduce((sum, clue) => sum + outcomePoints(clue), 0);
          return (
            <li className="show-summary__row" key={c}>
              <span className="show-summary__title">{column.title}</span>
              <span className="show-summary__marks" aria-label={`${clues.filter((x) => x.correct).length} of 3 right`}>
                {clues.map((clue) => (
                  <span key={clue.row} aria-hidden className={cx('show-summary__mark', clue.correct ? 'is-right' : 'is-wrong')}>
                    {clue.correct ? '✓' : '✗'}
                  </span>
                ))}
              </span>
              <span className="show-summary__points">{pointsLabel(points)}</span>
            </li>
          );
        })}
      </ul>
      {onDone ? (
        <Button block onClick={() => onDone(result)}>
          {doneLabel}
        </Button>
      ) : null}
      {footer}
    </div>
  );
}
