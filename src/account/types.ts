// What the app and the server say to each other. Both sides import these.
import type { Progress } from '../daily/progress';

export const LEADERBOARD_TABS = ['today', 'week', 'all', 'streak'] as const;
export type LeaderboardTab = (typeof LEADERBOARD_TABS)[number];

export interface LeaderboardRow {
  rank: number;
  username: string;
  points: number;
  streak: number;
  bestStreak: number;
  isYou: boolean;
}

export interface Leaderboard {
  tab: LeaderboardTab;
  rows: LeaderboardRow[];
  /** Your own row when it is below the ones listed. */
  you: LeaderboardRow | null;
}

/** Whether this site has accounts at all, whether signing up needs a code, and who is signed in. */
export interface AccountStatus {
  accounts: boolean;
  codeRequired: boolean;
  username: string | null;
}

/** Every finished Level on the account. Part-played Levels stay on the device. */
export interface SyncReply {
  progress: Progress;
}

export const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,16}$/;
export const MIN_PASSWORD = 8;
export const MAX_PASSWORD = 128;
