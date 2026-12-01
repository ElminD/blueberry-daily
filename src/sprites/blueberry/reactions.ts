import type { Grid, Layer } from '../compose';

/**
 * Face reactions, drawn in head coordinates (see HEAD). A pose that has a head places
 * these at its head offset. Eyes are 6 pixels wide; the left eye sits at x=6 and the right
 * eye at x=20, starting at y=7 (or y=6 for the taller eyes). The head's own mouth is the
 * calm upside-down "Y" under the nose; a mouth patch replaces columns 13 to 18 from the nose down.
 */

const LEFT_EYE_X = 6;
const RIGHT_EYE_X = 20;
const EYE_Y = 7;
const MOUTH_X = 13;
const MOUTH_Y = 13;

const at = (x: number, y: number, grid: Grid): Layer => ({ grid, x, y });

const eyes = (left: Grid, right: Grid = left, y = EYE_Y): Layer[] => [
  at(LEFT_EYE_X, y, left),
  at(RIGHT_EYE_X, y, right),
];

const mouth = (grid: Grid): Layer => at(MOUTH_X, MOUTH_Y, grid);

const blush = (): Layer[] => [at(5, 12, ['CC']), at(25, 12, ['CC'])];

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
  // Photo 13: calm, direct round gaze.
  calm: eyes([
    '.KKKK.',
    'KEEEWK',
    'KEBBEK',
    'KEBBEK',
    '.KeeK.',
    '..KK..',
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
      6,
    ),
    at(2, 2, ['W..', '.W.', '..W']),
    at(27, 2, ['..W', '.W.', 'W..']),
    mouth([
      '..KK..',
      'WWWWWW',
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
      6,
    ),
    mouth([
      '..KK..',
      'WKCCKW',
      'WWKKWW',
    ]),
  ],

  // Photo 4: eyes closed in happy arcs, blush, the calm mouth.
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
      '..KK..',
      'KWWWWK',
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
      '..KK..',
      'WWWWWW',
      'WKKKKW',
    ]),
  ],

  // Photo 14: ears flattened out sideways, angry squint, frown.
  grumpy: [
    {
      grid: [
        '................................',
        '________________________________',
        '________________________________',
        '________________________________',
        '_________KKKKKKKKKKKKKK_________',
        '_______KKGGGDDGGGGDDGGGKK_______',
        '...KKKKGGGGGDGDGGDGDGGGGGKKKK...',
        '.KGppGGGGGGGDGGDDGGDGGGGGGGppGK.',
        '..KKKKGGGGGGDGGGGGGDGGGGGGKKKK..',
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
      '..KK..',
      'WWWWWW',
      'WKKKKW',
      'K....K',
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
    at(7, 13, ['S', 'S']),
    mouth([
      '..KK..',
      'WWWWWW',
      'WWKKWW',
      '.K..K.',
    ]),
  ],

  // Photo 12: big mismatched, crossed eyes and a tongue blep.
  goofy: [
    at(LEFT_EYE_X, 6, [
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
      '..KK..',
      '..KK..',
      'WKCCKW',
      '.KCCK.',
    ]),
  ],
};
