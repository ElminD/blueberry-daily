/** Body class the app sets while a Level is being played (see DailyApp and theme.css). */
export const PLAYING_BODY_CLASS = 'bb-page--calm';

export interface ReloadState {
  /** A worker already controlled this page when it loaded, so a change means an update. */
  hadController: boolean;
  /** A Level is in progress. */
  isPlaying: boolean;
  /** This page already reloaded (or is about to) for an update. */
  alreadyReloaded: boolean;
}

/**
 * Whether to reload now after a new worker took control.
 * - First install (no earlier controller): the page is already the newest, so no.
 * - Mid-Level: no, a reload would throw away her answers. The caller tries again later.
 * - Already reloaded once: no, so a misbehaving worker can never cause a reload loop.
 */
export function shouldReloadNow({ hadController, isPlaying, alreadyReloaded }: ReloadState): boolean {
  return hadController && !isPlaying && !alreadyReloaded;
}
