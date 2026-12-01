import { useCallback, useEffect, useReducer, useRef } from 'react';
import { flushSync } from 'react-dom';
import { reduce, selectResults, startLevel, type LevelResults, type PlayState } from '../game/play';
import { levelTotal, maxLevelPoints } from '../game/score';
import type { Level } from '../levels/types';
import { SpriteSlot, type HeaderKind } from '../app/SpriteSlot';
import { Button, Screen } from '../ui';
import { RARITY_NAMES } from './labels';
import { DiveScene } from './DiveScene';
import { OutcomeView } from './OutcomeView';
import { PromptView, focusAnswerField } from './PromptView';
import { usePromptClock, type Now } from './usePromptClock';
import './screens.css';

interface PlayLevelProps {
  level: Level;
  /** Called once when the last Prompt's outcome is left. */
  onFinished: (results: LevelResults) => void;
  /** A saved play-through to resume instead of starting the Level fresh. */
  initialState?: PlayState;
  /** Called with every new state, so a parent can save progress. */
  onStateChange?: (state: PlayState) => void;
  /** Time source for the Prompt clock. Defaults to `performance.now()`; tests inject their own. */
  now?: Now;
  /** Leaves the Level. With it, a Back button shows at the top until the Level is finished. */
  onBack?: () => void;
}

/**
 * Plays one Level: the Prompt view while answering, the outcome view after
 * each Prompt, and `onFinished` at the end. Mount it with `key={level.day}`
 * (or similar) if the Level can change, since the state is created once.
 */
export function PlayLevel({ level, onFinished, initialState, onStateChange, now, onBack }: PlayLevelProps) {
  const [state, dispatch] = useReducer(reduce, initialState ?? level, (init: PlayState | Level) =>
    'phase' in init ? init : startLevel(init),
  );
  const formRef = useRef<HTMLFormElement>(null);

  usePromptClock({
    running: state.phase === 'answering',
    remainingMs: state.timeLeftMs,
    onElapsed: (elapsedMs) => dispatch({ type: 'tick', elapsedMs }),
    now,
  });

  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;
  useEffect(() => {
    onStateChangeRef.current?.(state);
  }, [state]);

  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;
  const reportedFinish = useRef(false);
  useEffect(() => {
    if (state.phase === 'finished' && !reportedFinish.current) {
      reportedFinish.current = true;
      onFinishedRef.current(selectResults(state));
    }
  }, [state]);

  const handleSubmit = useCallback((text: string) => dispatch({ type: 'submit', text }), []);

  const handleNext = useCallback(() => {
    // Render the next Prompt synchronously so its field can be focused inside
    // the same tap; iOS only opens the keyboard for focus within a user gesture.
    flushSync(() => dispatch({ type: 'next' }));
    focusAnswerField(formRef.current);
  }, []);

  const prompt = state.level.prompts[state.promptIndex];
  const outcome = state.outcomes[state.promptIndex];
  const promptCount = state.level.prompts.length;
  const live = announcement(state);

  const playing = state.phase !== 'finished';

  return (
    <>
      {/* The inside of the bag behind everything, for as long as she is playing. */}
      {playing && <DiveScene depth={levelTotal(state.outcomes)} max={maxLevelPoints(state.level)} />}
      <Screen className={playing ? 'play-screen play-screen--dive' : 'play-screen'}>
      <div className="bb-visually-hidden" role="status" aria-live="polite">
        <p key={live.key}>{live.text}</p>
      </div>
      {state.phase !== 'finished' && (
        <header className="play-header">
          {onBack && (
            <Button variant="secondary" className="play-back" onClick={onBack}>
              Back
            </Button>
          )}
          <SpriteSlot kind={blueberryKind(state)} className="sprite-slot--header play-blueberry" />
        </header>
      )}
      {prompt && state.phase === 'answering' && (
        <PromptView
          key={state.promptIndex}
          prompt={prompt}
          promptIndex={state.promptIndex}
          promptCount={promptCount}
          timeLeftMs={state.timeLeftMs}
          misses={state.misses}
          lastSubmit={state.lastSubmit}
          onSubmit={handleSubmit}
          formRef={formRef}
        />
      )}
      {prompt && state.phase === 'outcome' && outcome && (
        <OutcomeView
          prompt={prompt}
          promptIndex={state.promptIndex}
          promptCount={promptCount}
          outcome={outcome}
          depthBefore={levelTotal(state.outcomes.slice(0, state.promptIndex))}
          maxDepth={maxLevelPoints(state.level)}
          onNext={handleNext}
        />
      )}
      </Screen>
    </>
  );
}

/** When this little time is left on a Prompt, Blueberry goes wide-eyed. */
export const LOW_TIME_MS = 10_000;

/** Blueberry in the header: happy on a match, sad on a miss or a timeout, wide-eyed when time runs low. */
export function blueberryKind(state: PlayState): HeaderKind {
  if (state.phase === 'outcome') {
    return state.outcomes[state.promptIndex]?.status === 'answered' ? 'cheering' : 'sad';
  }
  if (state.phase !== 'answering') return 'watching';
  if (state.timeLeftMs <= LOW_TIME_MS) return 'alert';
  const last = state.lastSubmit;
  return last && last.result !== 'match' ? 'sad' : 'watching';
}

interface Announcement {
  /** A new key replaces the live region's node, so even an identical message is read again. */
  key: string;
  text: string;
}

/** What the live region says about the latest miss, match or timeout. */
function announcement(state: PlayState): Announcement {
  if (state.phase === 'answering') {
    const last = state.lastSubmit;
    if (!last || last.result === 'match') return { key: 'none', text: '' };
    return { key: `miss-${last.seq}`, text: `Not on the list: ${last.typed}` };
  }
  if (state.phase === 'outcome') {
    const outcome = state.outcomes[state.promptIndex];
    const key = `outcome-${state.promptIndex}`;
    if (!outcome) return { key, text: '' };
    if (outcome.status === 'timed-out') return { key, text: "Time's up. 0 points." };
    const points = `${outcome.points} ${outcome.points === 1 ? 'point' : 'points'}`;
    return { key, text: `${outcome.answer}. ${RARITY_NAMES[outcome.rarity]}, ${points}.` };
  }
  return { key: 'none', text: '' };
}
