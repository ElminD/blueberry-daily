// Test helpers only: builds made-up Levels for validator tests. Not real Level content.
import type { AnswerBankEntry, Category, Level, Prompt, Rarity } from './types';

/** Rarity for each of the 12 answers in a sample Prompt: 4 of tier 1, 3 of tier 2, 3 of tier 3, 2 of tier 4. */
const SAMPLE_RARITIES: Rarity[] = [1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4];

type SampleAnswer = string | [answer: string, ...aliases: string[]];

function samplePrompt(category: Category, text: string, answers: SampleAnswer[]): Prompt {
  return {
    category,
    text,
    answerBank: answers.map((sample, index): AnswerBankEntry => {
      const rarity = SAMPLE_RARITIES[index];
      if (rarity === undefined) throw new Error(`Sample Prompt "${text}" has too many answers`);
      if (typeof sample === 'string') return { answer: sample, rarity };
      const [answer, ...aliases] = sample;
      return { answer, aliases, rarity };
    }),
  };
}

/** A fresh, valid Level each call, so tests can change it freely. */
export function makeLevel(day = 1): Level {
  return {
    day,
    prompts: [
      samplePrompt('animals', 'A dog breed', [
        ['Labrador Retriever', 'Labrador', 'Lab'],
        'Golden Retriever',
        ['German Shepherd', 'Alsatian'],
        'Poodle',
        'Beagle',
        'Dachshund',
        'Bulldog',
        'Shiba Inu',
        'Whippet',
        'Basenji',
        'Otterhound',
        'Lagotto Romagnolo',
      ]),
      samplePrompt('fashion', 'A luxury fashion house', [
        'Chanel',
        'Gucci',
        'Prada',
        ['Louis Vuitton', 'LV'],
        'Dior',
        'Versace',
        'Hermès',
        'Balenciaga',
        'Givenchy',
        'Bottega Veneta',
        'Schiaparelli',
        ['Maison Margiela', 'Margiela'],
      ]),
      samplePrompt('reality-tv', 'A Real Housewives city', [
        'Beverly Hills',
        ['New York City', 'New York'],
        'Atlanta',
        'Orange County',
        'New Jersey',
        'Salt Lake City',
        'Potomac',
        'Miami',
        'Dallas',
        'Dubai',
        ['Washington, D.C.', 'DC'],
        'Cheshire',
      ]),
      samplePrompt('game-show', 'A TV game show', [
        'Jeopardy!',
        'Wheel of Fortune',
        'The Price Is Right',
        'Family Feud',
        ['Who Wants to Be a Millionaire', 'Millionaire'],
        'Deal or No Deal',
        'The Chase',
        'Password',
        'Pyramid',
        'Press Your Luck',
        'Lingo',
        'Concentration',
      ]),
      samplePrompt('pop-culture', 'A Taylor Swift album', [
        'Fearless',
        '1989',
        'Red',
        'Midnights',
        'Reputation',
        'Lover',
        'Folklore',
        'Speak Now',
        'Evermore',
        'The Tortured Poets Department',
        ['Taylor Swift', 'Debut'],
        'The Life of a Showgirl',
      ]),
      samplePrompt('internet', 'A famous internet cat', [
        'Grumpy Cat',
        'Keyboard Cat',
        ['Nyan Cat', 'Pop-Tart Cat'],
        'Lil Bub',
        'Maru',
        'Longcat',
        ['Smudge', 'Table Cat'],
        'Colonel Meow',
        'Henri',
        'Pudge',
        'Hamilton the Hipster Cat',
        'Ceiling Cat',
      ]),
      samplePrompt('blueberry', 'A snack Blueberry would steal', [
        'Tuna',
        'Chicken',
        'Cheese',
        'Butter',
        'Ham',
        ['Yogurt', 'Yoghurt'],
        'Salmon',
        'Bacon',
        'Whipped Cream',
        ['Shrimp', 'Prawns'],
        'Croissant',
        'Olives',
      ]),
    ],
  };
}

/** An Answer Bank of any size with made-up unique answers and a valid Rarity spread (tiers cycle 1, 2, 3, 4). */
export function makeAnswerBank(size: number): AnswerBankEntry[] {
  return Array.from({ length: size }, (_, index) => ({
    answer: `Answer ${index + 1}`,
    rarity: ((index % 4) + 1) as Rarity,
  }));
}
