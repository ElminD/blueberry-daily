// Every query parameter the app understands, parsed in one place. They work in
// the production build too, so the owner can rehearse the flow on a real phone:
//
//   ?kit                      the UI kit preview
//   ?play                     the play screens with a sample Level
//   ?date=2026-12-06T09:00    pretend "now" is this local time; the clock runs on from there
//   ?sample=5                 use generated sample Levels for days 1 to 5 instead of the bundled ones
//                             (Sudoku keeps its real Levels, but only days 1 to 5)
//   ?reset                    clear saved progress (after a confirm)
//
// With ?date or ?sample the app keeps its progress apart from the real record
// (see storage.ts), so a rehearsal never touches the Recipient's scores.

export interface DebugOptions {
  kit: boolean;
  play: boolean;
  /** The pretend "now" from ?date, or null for the real clock. */
  date: Date | null;
  /** How many sample Levels ?sample asks for, or null for the bundled Levels. */
  sampleDays: number | null;
  reset: boolean;
}

/** ?sample with no number. */
export const DEFAULT_SAMPLE_DAYS = 7;
const MAX_SAMPLE_DAYS = 366;

export function parseDebug(search: string): DebugOptions {
  const params = new URLSearchParams(search);
  const date = params.get('date');
  return {
    kit: params.has('kit'),
    play: params.has('play'),
    date: date === null ? null : parseLocalDateTime(date),
    sampleDays: params.has('sample') ? parseSampleDays(params.get('sample') ?? '') : null,
    reset: params.has('reset'),
  };
}

/** True when the app is not showing the real day with the real Levels. */
export function isRehearsal(options: DebugOptions): boolean {
  return options.date !== null || options.sampleDays !== null;
}

/**
 * Reads "2026-12-06", "2026-12-06T09:00" or "2026-12-06T09:00:30" as local
 * time (a space works in place of the T). Anything else, or an impossible date
 * like February 30, gives null.
 */
export function parseLocalDateTime(text: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(text.trim());
  if (!match) return null;
  const [year, month, day, hours = 0, minutes = 0, seconds = 0] = match.slice(1).map((part) => (part === undefined ? undefined : Number(part)));
  const date = new Date(year!, month! - 1, day!, hours, minutes, seconds, 0);
  const sameFields =
    date.getFullYear() === year &&
    date.getMonth() === month! - 1 &&
    date.getDate() === day &&
    date.getHours() === hours &&
    date.getMinutes() === minutes &&
    date.getSeconds() === seconds;
  return sameFields ? date : null;
}

function parseSampleDays(text: string): number | null {
  if (text.trim() === '') return DEFAULT_SAMPLE_DAYS;
  if (!/^\d+$/.test(text.trim())) return null;
  const days = Number(text);
  return days >= 1 && days <= MAX_SAMPLE_DAYS ? days : null;
}

/** The search string with one parameter removed, for tidying the address after ?reset. */
export function withoutParam(search: string, name: string): string {
  const params = new URLSearchParams(search);
  params.delete(name);
  const rest = params.toString();
  return rest ? `?${rest}` : '';
}
