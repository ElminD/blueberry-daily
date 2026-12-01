import type { Grid, Layer } from '../compose';

/**
 * Face reactions, drawn in head coordinates (see HEAD). A pose that has a head places
 * these at its head offset. Eyes are 6 pixels wide; the left eye sits at x=8 and the right
 * eye at x=18, either side of the nose bridge, starting at y=7 (or y=6 for the taller eyes).
 * The head's own mouth is the calm upside-down "Y" under the nose; a mouth patch replaces
 * columns 13 to 18 from the nose down (y=17 to 19).
 */

const LEFT_EYE_X = 8;
const RIGHT_EYE_X = 18;
const EYE_Y = 7;
const TALL_EYE_Y = 6;
const MOUTH_X = 13;
const MOUTH_Y = 17;

const at = (x: number, y: number, grid: Grid): Layer => ({ grid, x, y });

const eyes = (left: Grid, right: Grid = left, y = EYE_Y): Layer[] => [
  at(LEFT_EYE_X, y, left),
  at(RIGHT_EYE_X, y, right),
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
  // Photo 13: calm, direct round gaze, big dark pupils in yellow-green irises.
  calm: eyes([
    '.KKKK.',
    'KEEEWK',
    'KEBBEK',
    'KEBBEK',
    'KeEEeK',
    '.KKKK.',
  ]),

  // Photos 1 and 6: startled, eyes opened tall with a ring of iris around small pupils.
  'wide-eyed': [
    ...eyes(
      [
        '.KKKK.',
        'KEEEEK',
        'KEWBEK',
        'KEBBEK',
        'KEEEEK',
        'KeeeeK',
        '.KKKK.',
      ],
      undefined,
      TALL_EYE_Y,
    ),
    at(1, 3, ['W..', '.W.', '..W']),
    at(28, 3, ['..W', '.W.', 'W..']),
    mouth([
      'LLKKLL',
      'LKWWKL',
      'WWKKWW',
    ]),
  ],

  // Photo 9: looking up in awe, huge pupils with two highlights, mouth open.
  awe: [
    ...eyes(
      [
        '.KKKK.',
        'KBBBWK',
        'KBBBBK',
        'KWBBBK',
        'KEBBEK',
        'KeEEeK',
        '.KKKK.',
      ],
      undefined,
      TALL_EYE_Y,
    ),
    mouth([
      'LLKKLL',
      'LKCCKL',
      'WWKKWW',
    ]),
  ],

  // Photos 4 and 16: eyes closed in happy arcs, blush, the calm mouth.
  blissful: [
    ...eyes([
      '......',
      '......',
      '.KKKK.',
      'K....K',
      '......',
      '......',
    ]),
    ...blush(),
  ],

  // Photo 15: content half-moon eyes glancing sideways, a wide pleased smile, blush.
  smug: [
    ...eyes([
      '......',
      '......',
      'KKKKKK',
      'KEEBBK',
      'KeeBBK',
      '.KKKK.',
    ]),
    mouth([
      'LLKKLL',
      'KLWWLK',
      'WKKKKW',
    ]),
    ...blush(),
  ],

  // Photo 5: heavy flat lids of light fur over the top half, flat mouth.
  unimpressed: [
    ...eyes([
      '......',
      'KKKKKK',
      'KLLLLK',
      'KKKKKK',
      'KeBBeK',
      '.KKKK.',
    ]),
    mouth([
      'LLKKLL',
      'LLLLLL',
      'WKKKKW',
    ]),
  ],

  // Photo 14: ears flattened out sideways, angry squint, frown.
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
    ...eyes(
      [
        '......',
        'KK....',
        'KEKK..',
        'KEBBKK',
        'KeBBeK',
        '.KKKK.',
      ],
      [
        '......',
        '....KK',
        '..KKEK',
        'KKBBEK',
        'KeBBeK',
        '.KKKK.',
      ],
    ),
    mouth([
      'LLKKLL',
      'LKKKKL',
      'WKWWKW',
    ]),
  ],

  // Photo 7: worried brows, big glossy pupils, a tear, a small frown.
  sad: [
    ...eyes(
      [
        '......',
        '....KK',
        '..KKWK',
        'KKBBBK',
        'KWBBeK',
        '.KKKK.',
      ],
      [
        '......',
        'KK....',
        'KWKK..',
        'KBBBKK',
        'KeBBWK',
        '.KKKK.',
      ],
    ),
    at(9, 13, ['S', 'S']),
    mouth([
      'LLKKLL',
      'LLKKLL',
      'WKWWKW',
    ]),
  ],

  // Photo 12: big mismatched, crossed eyes and a tongue blep.
  goofy: [
    at(LEFT_EYE_X, TALL_EYE_Y, [
      '.KKKK.',
      'KEEEEK',
      'KEEWBK',
      'KEEBBK',
      'KEEBBK',
      'KeeeeK',
      '.KKKK.',
    ]),
    at(RIGHT_EYE_X, EYE_Y, [
      '.KKKK.',
      'KBWEEK',
      'KBBEEK',
      'KBBEEK',
      'KeeeeK',
      '.KKKK.',
    ]),
    mouth([
      'LLKKLL',
      'LKCCKL',
      'WKCCKW',
    ]),
  ],
};
