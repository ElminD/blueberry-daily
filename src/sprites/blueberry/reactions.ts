import type { Grid, Layer } from '../compose';

/**
 * Face reactions, drawn in head coordinates (see HEAD). A pose that has a head places
 * these at its head offset.
 *
 * Eyes are 7 by 7 pixels with the corners cut away so they read round, not boxy: a dark
 * rim that is heavier on the top lid and the outer corner, a thinner shadow rim below,
 * pale olive irises and a vertical pupil. The head draws the pale rim under each eye.
 * Eyes are drawn for the viewer's left eye; the right eye is its mirror image. The left
 * eye sits at x=7 and the right eye at x=18, either side of the nose bridge, at y=7.
 * Half-lidded eyes are the same round eye with a lid cutting across the top.
 *
 * The head's own mouth is the calm upside-down "Y" under the nose; a mouth patch replaces
 * columns 13 to 18 from the nose down (y=17 to 19).
 */

const LEFT_EYE_X = 7;
const RIGHT_EYE_X = 18;
const EYE_Y = 7;
const MOUTH_X = 13;
const MOUTH_Y = 17;

const at = (x: number, y: number, grid: Grid): Layer => ({ grid, x, y });

const mirror = (grid: Grid): Grid => grid.map((row) => [...row].reverse().join(''));

const eyes = (left: Grid, right: Grid = mirror(left)): Layer[] => [
  at(LEFT_EYE_X, EYE_Y, left),
  at(RIGHT_EYE_X, EYE_Y, right),
];

const mouth = (grid: Grid): Layer => at(MOUTH_X, MOUTH_Y, grid);

const blush = (): Layer[] => [at(7, 14, ['CC']), at(23, 14, ['CC'])];

export const REACTION_NAMES = [
  'calm',
  'wide-eyed',
  'awe',
  'blissful',
  'smug',
  'unimpressed',
  'grumpy',
  'sad',
  'goofy',
] as const;

export type ReactionName = (typeof REACTION_NAMES)[number];

export const REACTIONS: Readonly<Record<ReactionName, readonly Layer[]>> = {
  // Photos 1 and 13: calm, direct gaze, round eyes with a vertical pupil and one highlight.
  calm: eyes([
    '..KKK..',
    'KKeEeK.',
    'KEEBWEK',
    'KEEBEEK',
    'KEEBEEK',
    '.DeBeD.',
    '..DDD..',
  ]),

  // Photo 6: startled, wide round eyes with big round pupils and sparkle marks.
  'wide-eyed': [
    ...eyes([
      '..KKK..',
      'KKeEeK.',
      'KEBBWEK',
      'KEBBBEK',
      'KEBBBEK',
      '.DeBeD.',
      '..DDD..',
    ]),
    at(1, 3, ['W..', '.W.', '..W']),
    at(28, 3, ['..W', '.W.', 'W..']),
    mouth([
      'wWKKWw',
      'WKWWKW',
      'WWKKWW',
    ]),
  ],

  // Photo 9: looking up in awe, pupils filling the eyes, two highlights, mouth open.
  awe: [
    ...eyes([
      '..KKK..',
      'KKBBWK.',
      'KBBBBBK',
      'KWBBBBK',
      'KWBBBBK',
      '.DEBeD.',
      '..DDD..',
    ]),
    mouth([
      'wWKKWw',
      'WKCCKW',
      'WWKKWW',
    ]),
  ],

  // Photos 4 and 16: eyes closed in happy arcs, blush, the calm mouth.
  blissful: [
    ...eyes([
      '.......',
      '.......',
      '..KKK..',
      '.K...K.',
      '.......',
      '.......',
    ]),
    ...blush(),
  ],

  // Photo 15: content, the round eye half covered by a lid, glancing sideways, a pleased smile.
  smug: [
    ...eyes(
      [
        '.......',
        '.......',
        'KKKKKKK',
        'KEEEBBK',
        'KEEEBBK',
        '.DEeBD.',
        '..DDD..',
      ],
      // Both eyes glance the same way.
      [
        '.......',
        '.......',
        'KKKKKKK',
        'KEEEBBK',
        'KEEEBBK',
        '.DEeBD.',
        '..DDD..',
      ],
    ),
    mouth([
      'wWKKWw',
      'KWWWWK',
      'WKKKKW',
    ]),
    ...blush(),
  ],

  // Photo 5: heavy flat lids over most of the round eye, flat mouth.
  unimpressed: [
    ...eyes([
      '.......',
      '.......',
      '.......',
      'KKKKKKK',
      'KEEBEEK',
      '.DeBeD.',
      '..DDD..',
    ]),
    mouth([
      'wWKKWw',
      'WWWWWW',
      'WKKKKW',
    ]),
  ],

  // Photo 14: ears flattened out sideways, lids slanting down to the nose, frown.
  grumpy: [
    {
      grid: [
        '________________________________',
        '________________________________',
        '________________________________',
        '________________________________',
        '_______KKKKKKKKKKKKKKKKKK_______',
        '.KKKKKGGGGGDGDGDDGDGDGGGGGKKKKK.',
        'KGppGGGGGGGDGDGDDGDGDGGGGGGGppGK',
        '.KKKKKGGGGGGGGGDDGGGGGGGGGKKKKK.',
      ],
    },
    ...eyes([
      '.......',
      'KK.....',
      'KEKK...',
      'KEEBKK.',
      'KEEBEEK',
      '.DeBeD.',
      '..DDD..',
    ]),
    mouth([
      'wWKKWw',
      'WKKKKW',
      'WKWWKW',
    ]),
  ],

  // Photo 7: lids slanting up to the nose, big glossy pupils, a tear, a small frown.
  sad: [
    ...eyes([
      '.......',
      '....KK.',
      '.KKEWEK',
      'KBBBBEK',
      'KBBBBEK',
      '.DBBeD.',
      '..DDD..',
    ]),
    at(9, 13, ['S', 'S']),
    mouth([
      'wWKKWw',
      'WWKKWW',
      'WKWWKW',
    ]),
  ],

  // Photo 12: crossed eyes looking at the nose and a tongue blep.
  goofy: [
    ...eyes([
      '..KKK..',
      'KKEEWK.',
      'KEEEBBK',
      'KEEEBBK',
      'KEEEBBK',
      '.DEeBD.',
      '..DDD..',
    ]),
    mouth([
      'wWKKWw',
      'WKCCKW',
      'WKCCKW',
    ]),
  ],
};
