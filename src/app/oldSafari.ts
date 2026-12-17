// Spots an old Safari, for the few things that are drawn more cheaply there. Every browser on an
// iPhone or iPad is Safari underneath, so on those the iOS version is what counts. A home-screen app
// does not say which Safari it is at all, only the iOS version.

/** Anything before this is old. Every iPhone since 2018 can run iOS 18, so below it the phone is old or long out of date. */
const FIRST_NEW_VERSION = 18;

export function isOldSafari(userAgent: string): boolean {
  const ios = /\b(?:iPhone|iPad|iPod)\b.*? OS (\d+)_/.exec(userAgent);
  // An iPad can call itself a Mac, so desktop Safari goes by its own version.
  const desktop = /Macintosh.* Version\/(\d+)\S* Safari\//.exec(userAgent);
  const version = ios?.[1] ?? desktop?.[1];
  return version !== undefined && Number(version) < FIRST_NEW_VERSION;
}
