/** Reads the wall-clock time. Injectable so tests and ?date can move it. */
export type Clock = () => Date;

export const systemClock: Clock = () => new Date();

/** A clock that starts at `start` and runs forward in real time from there. */
export function clockStartingAt(start: Date, realNow: () => number = Date.now): Clock {
  const offsetMs = start.getTime() - realNow();
  return () => new Date(realNow() + offsetMs);
}
