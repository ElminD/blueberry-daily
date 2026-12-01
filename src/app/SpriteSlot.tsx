// Where a Blueberry Sprite goes in the daily flow: which pose and face each
// moment uses, how big it is drawn, and the soft backdrop behind it.
import { useMemo } from 'react';
import type { ScoreBand } from '../game/score';
import { Sprite, composeBlueberry, type BlueberryOptions } from '../sprites';
import { backdropFor } from '../sprites/backdrop';
import { cx } from '../ui/cx';
import './SpriteSlot.css';

export type SpriteKind =
  | 'countdown'
  | 'greeting'
  | 'napping'
  | 'watching'
  | 'reaction-low'
  | 'reaction-good'
  | 'reaction-great';

interface SlotSprite {
  /** What the slot shows, read aloud by VoiceOver. */
  readonly label: string;
  readonly sprite: BlueberryOptions;
  /** Whole-number zoom: 5 draws the 32-pixel sprite 160 CSS pixels wide, 6 draws it 192, 2 draws it 64. */
  readonly scale: number;
}

export const SLOT_SPRITES: Readonly<Record<SpriteKind, SlotSprite>> = {
  // Big eyes and an open mouth: waiting for something to arrive.
  countdown: { label: 'Blueberry, waiting', sprite: { pose: 'sit', reaction: 'awe' }, scale: 6 },
  greeting: {
    label: 'Blueberry in his tie, looking happy',
    sprite: { pose: 'sit', reaction: 'blissful', outfit: 'tie' },
    scale: 5,
  },
  napping: { label: 'Blueberry, asleep', sprite: { pose: 'sleep-curled' }, scale: 6 },
  // Small, in the corner of the Sudoku screen: keeping her company while she solves.
  watching: { label: 'Blueberry, watching', sprite: { pose: 'sit', reaction: 'calm' }, scale: 2 },
  // A flat, heavy-lidded look: not cross, just not dazzled.
  'reaction-low': { label: "Blueberry's Score Reaction: low", sprite: { pose: 'sit', reaction: 'unimpressed' }, scale: 5 },
  // Half-closed eyes and a small smile: quietly pleased.
  'reaction-good': { label: "Blueberry's Score Reaction: good", sprite: { pose: 'sit', reaction: 'smug' }, scale: 5 },
  // Sparkling eyes and an open mouth: amazed.
  'reaction-great': { label: "Blueberry's Score Reaction: great", sprite: { pose: 'sit', reaction: 'awe' }, scale: 5 },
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
  const { label, sprite, scale } = SLOT_SPRITES[kind];
  const backdrop = useMemo(() => backdropFor(composeBlueberry(sprite)), [sprite]);
  return (
    <div className={cx('sprite-slot', `sprite-slot--${kind}`, className)} data-kind={kind}>
      <svg
        aria-hidden
        className="sprite-slot__backdrop"
        width={backdrop.width * scale}
        height={backdrop.height * scale}
        viewBox={`0 0 ${backdrop.width} ${backdrop.height}`}
        shapeRendering="crispEdges"
        style={{ top: -backdrop.margin * scale, left: -backdrop.margin * scale }}
      >
        {backdrop.runs.map((run) => (
          <rect key={run.y} x={run.x} y={run.y} width={run.length} height={1} />
        ))}
      </svg>
      <Sprite
        className="sprite-slot__sprite"
        name={sprite.pose}
        reaction={sprite.reaction}
        outfit={sprite.outfit}
        scale={scale}
        label={label}
      />
    </div>
  );
}
