// Where a Blueberry Sprite goes. The sprites are not merged yet, so every slot
// draws a neutral framed placeholder; swapping in the real sprites is a change
// to this file only.
import type { ScoreBand } from '../game/score';
import { cx } from '../ui/cx';
import './SpriteSlot.css';

export type SpriteKind = 'countdown' | 'napping' | 'reaction-low' | 'reaction-good' | 'reaction-great';

/** What each slot shows, read aloud by VoiceOver. */
const LABELS: Readonly<Record<SpriteKind, string>> = {
  countdown: 'Blueberry, waiting',
  napping: 'Blueberry, asleep',
  'reaction-low': "Blueberry's Score Reaction: low",
  'reaction-good': "Blueberry's Score Reaction: good",
  'reaction-great': "Blueberry's Score Reaction: great",
};

/** The Score Reaction slot for a results band. */
export function reactionKindFor(band: ScoreBand): SpriteKind {
  return `reaction-${band}`;
}

interface SpriteSlotProps {
  kind: SpriteKind;
  className?: string;
}

export function SpriteSlot({ kind, className }: SpriteSlotProps) {
  return <div className={cx('sprite-slot', className)} role="img" aria-label={LABELS[kind]} data-kind={kind} />;
}
