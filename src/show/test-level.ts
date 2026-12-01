// A valid sample Level for tests and the ?show preview fallback. The correct
// choice is always written first and is named "Right ...".
import type { Category } from '../levels/types';
import type { ShowLevel } from './types';

const SAMPLE_CATEGORIES: Category[] = ['blueberry', 'animals', 'fashion'];

export function makeShowLevel(day = 1): ShowLevel {
  return {
    day,
    categories: SAMPLE_CATEGORIES.map((category, c) => ({
      category,
      title: `Column ${c + 1}`,
      clues: ([100, 200, 300] as const).map((value, r) => ({
        value,
        text: `Sample clue ${c + 1}-${r + 1} for day ${day}?`,
        choices: [`Right ${c}${r}`, `Wrong A${c}${r}`, `Wrong B${c}${r}`, `Wrong C${c}${r}`],
        answer: `Right ${c}${r}`,
        note: `Note for ${c}-${r}.`,
      })),
    })),
    final: {
      category: 'pop-culture',
      title: 'The Final',
      text: `Sample final clue for day ${day}?`,
      choices: ['Wrong F1', 'Right F', 'Wrong F2', 'Wrong F3'],
      answer: 1,
      note: 'Final note.',
    },
  };
}
