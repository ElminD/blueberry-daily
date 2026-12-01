import { describe, expect, test } from 'vitest';
import { normalizeAnswer } from './normalize';

describe('normalizeAnswer', () => {
  test.each([
    ['lowercases', 'Golden Retriever', 'golden retriever'],
    ['strips accents', 'Beyoncé', 'beyonce'],
    ['strips accents from several letters', 'Crème Brûlée', 'creme brulee'],
    ['strips other diacritics', 'Mötley Crüe', 'motley crue'],
    ['turns & into and', 'Dolce & Gabbana', 'dolce and gabbana'],
    ['turns & with no spaces into and', 'Dolce&Gabbana', 'dolce and gabbana'],
    ['removes apostrophes', "Blueberry's Tuna", 'blueberrys tuna'],
    ['removes curly apostrophes', 'Blueberry’s Tuna', 'blueberrys tuna'],
    ['removes hyphens without adding a space', 'Spider-Man', 'spiderman'],
    ['removes periods', 'Mr. T', 'mr t'],
    ['removes periods inside abbreviations', 'U.S.', 'us'],
    ['removes other punctuation', 'Wait, What?!', 'wait what'],
    ['removes symbols', 'Ke$ha', 'keha'],
    ['collapses inner whitespace', 'Maine   Coon', 'maine coon'],
    ['trims outer whitespace', '  Sphynx \t', 'sphynx'],
    ['collapses tabs and newlines', 'Maine\t\nCoon', 'maine coon'],
    ['drops a leading "the "', 'The Bachelor', 'bachelor'],
    ['drops a leading "a "', 'A Tuna Can', 'tuna can'],
    ['drops a leading "an "', 'An Apple', 'apple'],
    ['drops a leading article after trimming', '  the   Bachelor', 'bachelor'],
    ['drops a leading article after punctuation is removed', '"The Bachelor"', 'bachelor'],
    ['keeps "the" in the middle', 'Love Is the Answer', 'love is the answer'],
    ['keeps words that start with an article', 'Theodore', 'theodore'],
    ['keeps "an" as part of a word', 'Anaconda', 'anaconda'],
    ['keeps "a" as part of a word', 'Axolotl', 'axolotl'],
    ['drops only one leading article', 'The The', 'the'],
    ['keeps a lone article', 'The', 'the'],
    ['keeps digits', 'Blink-182', 'blink182'],
    ['returns empty for only punctuation', '?!...', ''],
    ['returns empty for only whitespace', '   ', ''],
    ['returns empty for an empty string', '', ''],
  ])('%s', (_name, input, expected) => {
    expect(normalizeAnswer(input)).toBe(expected);
  });

  test('treats different spellings of the same answer as equal', () => {
    expect(normalizeAnswer('The Real Housewives of Beverly Hills')).toBe(
      normalizeAnswer('real housewives of beverly hills'),
    );
    expect(normalizeAnswer('Rock & Roll')).toBe(normalizeAnswer('rock and roll'));
  });
});
