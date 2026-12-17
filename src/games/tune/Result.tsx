// The end of a puzzle: the tune, its first notes, how the tries went, the points and Blueberry's reaction.
import { useEffect, useMemo, useRef, useState } from 'react';
import { SpriteSlot, reactionKindFor } from '../../app/SpriteSlot';
import { Button, Heading, Panel, Screen, Text } from '../../ui';
import type { GameResultProps } from '../types';
import { TunePlayer } from './audio';
import { firstNotes, notesOf } from './melody';
import { NoteFall, pitchRange } from './NoteFall';
import { puzzleFor } from './puzzles';
import { shareSquares } from './rules';
import { NOTE_COUNTS, isWon, score, triesOf, type TuneDetail } from './score';
import './tune.css';

const BAND_LINES = {
  low: 'A tricky one. Tomorrow has a fresh tune.',
  good: 'Nice ear.',
  great: 'What a great ear! Blueberry is impressed.',
} as const;

export function Result({ day, puzzle, detail, band, footer }: GameResultProps<TuneDetail>) {
  const data = puzzleFor(puzzle);
  const notes = useMemo(() => firstNotes(notesOf(data.bars), NOTE_COUNTS[NOTE_COUNTS.length - 1]), [data]);
  const range = useMemo(() => pitchRange(notes), [notes]);
  const player = useRef<TunePlayer | null>(null);
  if (player.current === null) player.current = new TunePlayer();
  const [playing, setPlaying] = useState(false);
  const doneTimer = useRef<number | null>(null);

  // Stop the sound when the app goes to the background, and give the audio device back when she leaves.
  useEffect(() => {
    const tp = player.current;
    const clearTimer = () => {
      if (doneTimer.current !== null) window.clearTimeout(doneTimer.current);
      doneTimer.current = null;
    };
    const onHidden = () => {
      if (document.visibilityState !== 'hidden') return;
      tp?.stop();
      clearTimer();
      setPlaying(false);
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      clearTimer();
      tp?.close();
    };
  }, []);

  const hear = () => {
    const tp = player.current;
    if (!tp) return;
    if (doneTimer.current !== null) window.clearTimeout(doneTimer.current);
    doneTimer.current = null;
    if (playing) {
      tp.stop();
      setPlaying(false);
      return;
    }
    const schedule = tp.play(notes, data.bpm);
    if (!schedule || schedule.length === 0) return;
    setPlaying(true);
    const last = schedule[schedule.length - 1].end - tp.now;
    // A timer that belongs to an earlier play is cleared above, so it cannot flip the button back mid-tune.
    doneTimer.current = window.setTimeout(() => {
      doneTimer.current = null;
      setPlaying(false);
    }, Math.max(0, last * 1000) + 200);
  };

  const points = score.points(detail);
  const won = isWon(detail);
  const tries = triesOf(detail);
  return (
    <Screen className="g-tune-results">
      <Panel as="section" centered>
        <Text size="sm" muted>
          First Notes · Day {day}
        </Text>
        <Heading level={1} size="lg">
          {won ? 'You named it!' : 'It was...'}
        </Heading>
        <Heading level={2} size="md">
          {data.title}
        </Heading>
        {data.aka.length > 0 && (
          <Text size="sm" muted>
            Also called {data.aka.slice(0, 2).join(' or ')}
          </Text>
        )}
        <NoteFall notes={notes} range={range} />
        <Button variant="secondary" onClick={hear}>
          {playing ? 'Stop' : 'Hear the opening'}
        </Button>
        <p className="g-tune-squares" role="img" aria-label={won ? `Named it on try ${tries} of 6` : 'Did not name it in 6 tries'}>
          {shareSquares(detail.marks)}
        </p>
        <Text>
          {won ? `Named it on try ${tries} of 6.` : 'Six tries used.'} {points} points.
        </Text>
        <SpriteSlot kind={reactionKindFor(band)} />
        <Text>{BAND_LINES[band]}</Text>
      </Panel>
      {footer}
    </Screen>
  );
}
