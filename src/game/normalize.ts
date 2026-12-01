const LEADING_ARTICLE = /^(the|a|an) /;

/**
 * Reduces an answer to a comparable form: lowercase, no accents, "&" as "and",
 * no punctuation, single spaces, and no leading "the", "a" or "an".
 * Used to spot duplicate answers and to match what the Recipient types.
 *
 * Punctuation is deleted rather than turned into a space, so "Spider-Man" and
 * "Spiderman" match, as do "U.S." and "US".
 */
export function normalizeAnswer(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(LEADING_ARTICLE, '');
}
