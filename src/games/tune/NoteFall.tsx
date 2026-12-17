// A small falling-notes picture of the notes she has heard, so there is something to look at with the sound off.
// Higher notes sit further right, longer notes are taller, and the tune climbs from the bottom up.
import type { Note } from './melody';

export const PICTURE = { width: 300, height: 168, pad: 8, noteWidth: 22, gap: 3, minHeight: 6 } as const;

export interface Block {
  /** Position in the list of notes it came from. */
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The lowest and highest pitch among the notes that sound, widened to at least a fifth so a short tune is not squashed. */
export function pitchRange(notes: readonly Note[]): [number, number] {
  const pitches = notes.flatMap((n) => (n.midi === null ? [] : [n.midi]));
  if (pitches.length === 0) return [60, 67];
  let low = Math.min(...pitches);
  let high = Math.max(...pitches);
  const missing = 7 - (high - low);
  if (missing > 0) {
    low -= Math.floor(missing / 2);
    high += Math.ceil(missing / 2);
  }
  return [low, high];
}

/** Where each sounding note goes. `range` is shared across tries so a note does not move sideways as more arrive. */
export function layoutBlocks(notes: readonly Note[], range: readonly [number, number]): Block[] {
  const { width, height, pad, noteWidth, gap, minHeight } = PICTURE;
  const [low, high] = range;
  const room = height - pad * 2;
  const total = (k: number) => {
    let sum = 0;
    notes.forEach((n, i) => {
      sum += n.midi === null ? n.len * k * 0.5 : Math.max(n.len * k, minHeight);
      if (i > 0) sum += gap;
    });
    return sum;
  };
  let k = 7;
  while (k > 0.25 && total(k) > room) k -= 0.25;
  const blocks: Block[] = [];
  let cursor = height - pad;
  notes.forEach((n, i) => {
    if (i > 0) cursor -= gap;
    if (n.midi === null) {
      cursor -= n.len * k * 0.5;
      return;
    }
    const h = Math.max(n.len * k, minHeight);
    cursor -= h;
    const x = pad + ((n.midi - low) / (high - low)) * (width - pad * 2 - noteWidth);
    blocks.push({ index: i, x: Math.round(x), y: Math.round(cursor), width: noteWidth, height: Math.round(h) });
  });
  return blocks;
}

interface NoteFallProps {
  notes: readonly Note[];
  range: readonly [number, number];
  /** The note that is sounding now, as a position in `notes`. */
  active?: number | null;
  className?: string;
}

export function NoteFall({ notes, range, active = null, className }: NoteFallProps) {
  const blocks = layoutBlocks(notes, range);
  const count = blocks.length;
  return (
    <svg
      className={className ? `g-tune-fall ${className}` : 'g-tune-fall'}
      viewBox={`0 0 ${PICTURE.width} ${PICTURE.height}`}
      role="img"
      aria-label={`The first ${count} ${count === 1 ? 'note' : 'notes'} as a picture. Higher notes are further right. Longer notes are taller. The tune goes from the bottom up.`}
      shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid meet"
    >
      <rect className="g-tune-fall__bg" x="0" y="0" width={PICTURE.width} height={PICTURE.height} />
      {blocks.map((b) => (
        <rect
          key={b.index}
          className={b.index === active ? 'g-tune-fall__note g-tune-fall__note--on' : 'g-tune-fall__note'}
          x={b.x}
          y={b.y}
          width={b.width}
          height={b.height}
        />
      ))}
    </svg>
  );
}
