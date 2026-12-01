import { useEffect, useState, type FormEvent, type RefObject } from 'react';
import { PROMPT_TIME_MS, type LastSubmit } from '../game/play';
import type { Prompt } from '../levels/types';
import { Badge, Button, Panel, Text, TextField, TimerBar } from '../ui';
import { CATEGORY_NAMES, secondsLeftLabel } from './labels';

interface PromptViewProps {
  prompt: Prompt;
  /** Zero-based position of the Prompt in the Level. */
  promptIndex: number;
  promptCount: number;
  timeLeftMs: number;
  misses: string[];
  lastSubmit: LastSubmit | null;
  onSubmit: (text: string) => void;
  /** The answer form, so the parent can focus its field inside a tap (keeps the iPhone keyboard up). */
  formRef: RefObject<HTMLFormElement>;
}

/** Focuses the text field inside an answer form. The kit's TextField does not forward refs. */
export function focusAnswerField(form: HTMLFormElement | null): void {
  form?.querySelector('input')?.focus();
}

/** The answering phase: one open Prompt with its timer and answer field. */
export function PromptView({
  prompt,
  promptIndex,
  promptCount,
  timeLeftMs,
  misses,
  lastSubmit,
  onSubmit,
  formRef,
}: PromptViewProps) {
  const [draft, setDraft] = useState('');
  const lastMiss = lastSubmit && lastSubmit.result !== 'match' ? lastSubmit : null;

  useEffect(() => {
    focusAnswerField(formRef.current);
  }, [formRef]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (draft.trim() === '') return;
    onSubmit(draft);
    setDraft('');
    focusAnswerField(formRef.current);
  };

  return (
    <div className="play-prompt">
      <div className="play-row play-row--between">
        <Badge>{CATEGORY_NAMES[prompt.category]}</Badge>
        <Text size="sm" muted as="span">
          Prompt {promptIndex + 1} of {promptCount}
        </Text>
      </div>
      <TimerBar fraction={timeLeftMs / PROMPT_TIME_MS} label="Time left" valueText={secondsLeftLabel(timeLeftMs)} />
      <Panel as="section" className="play-card">
        <Text size="lg" className="play-prompt__text">
          {prompt.text}
        </Text>
        <form ref={formRef} className="play-answer" onSubmit={handleSubmit}>
          <TextField
            label="Your answer"
            hideLabel
            className="play-answer__field"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            enterKeyHint="send"
            placeholder="Type an answer"
            maxLength={80}
          />
          <Button
            type="submit"
            className="play-answer__submit"
            disabled={draft.trim() === ''}
            // Keep focus (and the iPhone keyboard) in the field when the button is tapped.
            onMouseDown={(event) => event.preventDefault()}
          >
            Submit
          </Button>
        </form>
        {lastMiss && (
          <p key={lastMiss.seq} className="play-miss">
            <span className="play-miss__title">Not on the list</span>{' '}
            <span className="play-miss__typed">“{lastMiss.typed}”</span>
          </p>
        )}
        {misses.length > 0 && (
          <div className="play-misses">
            <Text size="sm" muted as="span" className="bb-visually-hidden">
              Tried so far:
            </Text>
            <ul className="play-misses__list">
              {misses.map((miss) => (
                <li key={miss}>
                  <Badge tone="miss" className="play-wrap-badge">
                    {miss}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Panel>
    </div>
  );
}
