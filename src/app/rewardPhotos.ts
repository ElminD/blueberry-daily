// The Reward Photo for each day, shown with that day's results. None exist yet;
// a day without one simply shows no photo.
import type { GreetingPhoto } from './greeting';

export type RewardPhoto = GreetingPhoto;

/** Day number to photo. Add entries as photos arrive, e.g. `1: { src: day1, alt: 'Blueberry ...' }`. */
export const REWARD_PHOTOS: Readonly<Record<number, RewardPhoto>> = {};

export function rewardPhotoFor(day: number): RewardPhoto | null {
  return REWARD_PHOTOS[day] ?? null;
}
