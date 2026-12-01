// The Dive: how Rare Answers shows a score. Blueberry dives into the Cheez-It bag, and every
// point takes him one cracker deeper. The Level's maximum is the bottom of the bag.

export type DiveZone = 'top' | 'middle' | 'deep' | 'bottom';

/** How far down the bag he is, 0 (the opening) to 1 (the bottom). */
export function diveShare(depth: number, max: number): number {
  if (max <= 0) return 0;
  return Math.min(1, Math.max(0, depth / max));
}

/** Which part of the bag a depth is in. Only a perfect Level reaches the bottom. */
export function diveZone(depth: number, max: number): DiveZone {
  const share = diveShare(depth, max);
  if (share >= 1) return 'bottom';
  if (share >= 0.65) return 'deep';
  if (share >= 0.35) return 'middle';
  return 'top';
}

export const DIVE_ZONE_NAMES: Readonly<Record<DiveZone, string>> = {
  top: 'Near the top of the bag',
  middle: 'Halfway down the bag',
  deep: 'Deep in the bag',
  bottom: 'The very bottom of the bag',
};

const crackers = (count: number) => `${count} ${count === 1 ? 'cracker' : 'crackers'}`;

/** "12 crackers deep". */
export function depthLabel(depth: number): string {
  return `${crackers(depth)} deep`;
}

/** What one Prompt did to the dive, shown on its outcome. */
export function diveStepLine(points: number): string {
  return points > 0 ? `Blueberry dives ${crackers(points)} deeper` : 'Blueberry stays put, crunching';
}

/** The line under the bag on the results screen. */
export function diveResultLine(depth: number, max: number): string {
  if (depth <= 0) return 'Blueberry only sniffed the bag';
  if (depth >= max) return `Blueberry dove all ${crackers(max)} to the bottom!`;
  return `Blueberry dove ${depthLabel(depth)}`;
}
