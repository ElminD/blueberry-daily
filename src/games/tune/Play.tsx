// Playing one puzzle of First Notes. Every try is saved, so a reopened app lands exactly here.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Button, Heading, Text, TextField } from '../../ui';
import type { GamePlayProps } from '../types';
import { TunePlayer } from './audio';
import { firstNotes, notesForTry, notesOf, type Note } from './melody';
import { NAMES, nameOf, normalize, search } from './names';
import { NoteFall, pitchRange } from './NoteFall';
import { puzzleFor } from './puzzles';
import {
  NEW_STATE,
  detailOf,
  guess,
  missedIds,
  notesNow,
  parse,
  serialize,
  skip,
  statusOf,
  tryIndex,
  type TuneState,
} from './rules';
import { MAX_TRIES, NOTE_COUNTS } from './score';
import './tune.css';

/** Pause after the last try so she sees the answer before the results. */
export const FINISH_DELAY_MS = 1400;

const KNOWN_IDS = new Set(NAMES.map((n) => n.id));

function startOf(saved: string | null): TuneState {
  return parse(saved, (id) => KNOWN_IDS.has(id)) ?? NEW_STATE;
}

const INTRO = 'Name the tune from its first notes.';

/** Less than this is a toolbar or a zoom, not the phone keyboard. */
const KEYBOARD_MIN_PX = 150;

export function Play({ day, puzzle, saved, onSave, onFinished, onBack }: GamePlayProps) {
  const data = useMemo(() => puzzleFor(puzzle), [puzzle]);
  const allNotes = useMemo(() => notesOf(data.bars), [data]);
  const range = useMemo(() => pitchRange(firstNotes(allNotes, NOTE_COUNTS[MAX_TRIES - 1])), [allNotes]);

  const [state, setState] = useState<TuneState>(() => startOf(saved));
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [active, setActive] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);

  const status = statusOf(state);
  const over = status !== 'playing';
  // When the game is over, the picture shows every note she has the right to see: all sixteen.
  const shown = useMemo(
    () => (over ? firstNotes(allNotes, NOTE_COUNTS[MAX_TRIES - 1]) : notesForTry(allNotes, tryIndex(state))),
    [allNotes, over, state],
  );

  const player = useRef<TunePlayer | null>(null);
  const frame = useRef<number | null>(null);
  if (player.current === null) player.current = new TunePlayer();

  const stopWatching = useCallback(() => {
    if (frame.current !== null) window.cancelAnimationFrame(frame.current);
    frame.current = null;
  }, []);

  const silence = useCallback(() => {
    player.current?.stop();
    stopWatching();
    setActive(null);
    setPlaying(false);
  }, [stopWatching]);

  /** Play these notes. Always called straight from a tap, so the audio can start on iPhones. */
  const sound = useCallback(
    (notes: readonly Note[]) => {
      const tp = player.current;
      if (!tp) return;
      stopWatching();
      const schedule = tp.play(notes, data.bpm);
      if (!schedule) {
        setMessage('This device has no sound. The picture shows the tune.');
        return;
      }
      setPlaying(true);
      const lastEnd = schedule.length > 0 ? schedule[schedule.length - 1].end : 0;
      const watch = () => {
        const t = tp.now;
        const current = schedule.find((s) => t >= s.start && t < s.end);
        setActive(current ? current.index : null);
        if (t >= lastEnd) {
          setActive(null);
          setPlaying(false);
          frame.current = null;
          return;
        }
        frame.current = window.requestAnimationFrame(watch);
      };
      frame.current = window.requestAnimationFrame(watch);
    },
    [data.bpm, stopWatching],
  );

  // Leaving the screen, or the app going to the background, stops the sound and gives the audio device back.
  useEffect(() => {
    const tp = player.current;
    const onHidden = () => {
      if (document.visibilityState === 'hidden') silence();
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      stopWatching();
      tp?.close();
    };
  }, [silence, stopWatching]);

  // When the phone keyboard opens under the name field, the list of tunes below it would sit behind the
  // keyboard. Scroll the field to the top of what is still visible so the list and the buttons show.
  const field = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    const viewport = typeof window === 'undefined' ? null : window.visualViewport;
    if (!viewport) return;
    const onResize = () => {
      const input = field.current;
      if (!input || document.activeElement !== input) return;
      if (window.innerHeight - viewport.height < KEYBOARD_MIN_PX) return;
      input.scrollIntoView({ block: 'start' });
    };
    viewport.addEventListener('resize', onResize);
    return () => viewport.removeEventListener('resize', onResize);
  }, []);

  // Report the end once: after a short pause, or straight away for a finished save.
  const reported = useRef(false);
  const startedOver = useRef(statusOf(state) !== 'playing');
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;
  useEffect(() => {
    if (!over || reported.current) return;
    const detail = detailOf(state);
    if (!detail) return;
    const report = () => {
      if (reported.current) return;
      reported.current = true;
      onFinishedRef.current(detail);
    };
    if (startedOver.current) {
      report();
      return;
    }
    const timer = window.setTimeout(report, FINISH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [over, state]);

  const missed = missedIds(state);
  const matches = useMemo(() => search(query).filter((m) => !missed.includes(m.entry.id)), [query, missed]);

  const change = (next: TuneState) => {
    setState(next);
    onSave(serialize(next));
  };

  const pick = (id: string) => {
    const entry = nameOf(id);
    if (!entry) return;
    setChosen(id);
    setQuery(entry.name);
  };

  const onGuess = (id: string | null) => {
    if (over || !id) return;
    const entry = nameOf(id);
    const outcome = guess(state, data.id, id);
    if (!outcome.ok) {
      setMessage(outcome.reason === 'repeat' ? 'You already tried that one. It costs nothing, pick another.' : '');
      return;
    }
    change(outcome.state);
    setChosen(null);
    setQuery('');
    const after = statusOf(outcome.state);
    if (outcome.right) {
      setMessage(`Yes! It is ${data.title}.`);
      sound(firstNotes(allNotes, NOTE_COUNTS[MAX_TRIES - 1]));
    } else if (after === 'lost') {
      setMessage(`Not ${entry?.name ?? 'that'}. It was ${data.title}.`);
      sound(firstNotes(allNotes, NOTE_COUNTS[MAX_TRIES - 1]));
    } else {
      setMessage(`Not ${entry?.name ?? 'that'}. Here are ${NOTE_COUNTS[tryIndex(outcome.state)]} notes.`);
      sound(notesForTry(allNotes, tryIndex(outcome.state)));
    }
  };

  const onSkip = () => {
    const next = skip(state);
    if (!next) return;
    change(next);
    setChosen(null);
    setQuery('');
    if (statusOf(next) === 'lost') {
      setMessage(`It was ${data.title}.`);
      sound(firstNotes(allNotes, NOTE_COUNTS[MAX_TRIES - 1]));
    } else {
      setMessage(`Here are ${NOTE_COUNTS[tryIndex(next)]} notes.`);
      sound(notesForTry(allNotes, tryIndex(next)));
    }
  };

  const onPlay = () => {
    if (playing) {
      silence();
      return;
    }
    sound(shown);
  };

  const onEnter = () => {
    if (chosen) onGuess(chosen);
    else if (query.trim() !== '' && matches.length > 0) onGuess(matches[0].entry.id);
  };

  const current = tryIndex(state);
  const answerText = status === 'won' ? `Yes! It is ${data.title}.` : status === 'lost' ? `It was ${data.title}.` : '';

  return (
    <main className="g-tune-screen">
      <div className="g-tune-column">
        <header className="g-tune-header">
          <Button variant="secondary" className="g-tune-back" onClick={onBack}>
            Back
          </Button>
          <Heading level={1} size="md">
            First Notes
          </Heading>
          <Badge>Day {day}</Badge>
        </header>

        <Text size="sm" muted center className="g-tune-intro">
          {INTRO}
        </Text>

        <ol className="g-tune-tries" aria-label="Your tries">
          {NOTE_COUNTS.map((count, i) => {
            const entry = state.entries[i];
            const mark = entry ? (entry.kind === 'win' ? 'right' : entry.kind === 'miss' ? 'wrong' : 'skipped') : i === current && !over ? 'now' : 'next';
            const symbol = mark === 'right' ? '✓' : mark === 'wrong' ? '✗' : mark === 'skipped' ? '→' : '';
            return (
              <li key={count} className={`g-tune-try g-tune-try--${mark}`}>
                <span className="g-tune-try__count">{count}</span>
                <span className="g-tune-try__mark" aria-hidden="true">
                  {symbol}
                </span>
                <span className="bb-visually-hidden">
                  {count} {count === 1 ? 'note' : 'notes'}: {mark}
                </span>
              </li>
            );
          })}
        </ol>

        <NoteFall notes={shown} range={range} active={active} />

        <Button block className="g-tune-play" onClick={onPlay}>
          {playing ? 'Stop' : over ? 'Play it again' : `Play ${notesNow(state)} ${notesNow(state) === 1 ? 'note' : 'notes'}`}
        </Button>

        <p className="g-tune-message" role="status" aria-live="polite">
          {answerText || message}
        </p>

        {!over && (
          <>
            <TextField
              label="Name the tune"
              hideLabel
              placeholder="Type to find a tune"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setChosen(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onEnter();
                }
              }}
              onFocus={(e) => {
                field.current = e.currentTarget;
              }}
              enterKeyHint="go"
              className="g-tune-field"
            />
            <ul className="g-tune-list" aria-label="Tunes. Pick one, then press Guess.">
              {matches.length === 0 && <li className="g-tune-empty">No tune by that name. Try fewer letters.</li>}
              {matches.map(({ entry, via }) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    className="g-tune-item"
                    aria-pressed={chosen === entry.id}
                    onClick={() => pick(entry.id)}
                  >
                    <span>{entry.name}</span>
                    {via && normalize(via) !== normalize(entry.name) && <span className="g-tune-item__via">also {via}</span>}
                  </button>
                </li>
              ))}
            </ul>
            <div className="g-tune-actions">
              <Button disabled={!chosen} onClick={() => onGuess(chosen)}>
                Guess
              </Button>
              <Button variant="secondary" onClick={onSkip}>
                {current >= MAX_TRIES - 1 ? 'Give up' : 'Hear more'}
              </Button>
            </div>
          </>
        )}

        <p className="g-tune-hint">If you hear nothing, check that your phone is not on silent.</p>
      </div>
    </main>
  );
}
