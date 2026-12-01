import type { Grid, Layer } from '../compose';

/**
 * Face reactions, drawn in head coordinates (see HEAD). A pose that has a head places
 * these at its head offset.
 *
 * Eyes are big and cute, 7 wide and up to 9 tall: a thick dark upper lash line with a
 * small flick at the outer corner, no hard lower outline, an iris that runs from dark
 * olive at the top to light yellow-green at the bottom (his real olive-gold, made to
 * glow), a large round pupil with iris still showing round it, a big white highlight
 * upper left and a small one lower right.
 *
 * Eyes are drawn for the viewer's left eye. The right eye mirrors its shape (lids, lashes,
 * flick) but keeps the inside as drawn, so the highlights sit on the same side in both
 * eyes, as if lit by one light. The left eye sits at x=8 and the right eye at x=17,
 * either side of the nose bridge, from y=6.
 *
 * The head's own mouth is the calm upside-down "Y" under the nose; a mouth patch replaces
 * columns 13 to 18 from the nose down (y=17 to 19).
 */

const LEFT_EYE_X = 8;
const RIGHT_EYE_X = 17;
const EYE_Y = 6;
const MOUTH_X = 13;
const MOUTH_Y = 17;

/** Pixels inside the eye: these keep their place in the right eye instead of mirroring. */
const INSIDE = new Set(['e', 'E', 'I', 'B', 'W', 'S']);

const at = (x: number, y: number, grid: Grid): Layer => ({ grid, x, y });

/** The right eye: the left eye's shape mirrored, with the inside (highlights, pupil) kept as drawn. */
const rightEyeOf = (left: Grid): Grid =>
  left.map((row) => {
    const mirrored = [...row].reverse();
    return [...row].map((ch, i) => (INSIDE.has(ch) && INSIDE.has(mirrored[i]) ? ch : mirrored[i])).join('');
  });

const eyes = (left: Grid, right: Grid = rightEyeOf(left)): Layer[] => [
  at(LEFT_EYE_X, EYE_Y, left),
  at(RIGHT_EYE_X, EYE_Y, right),
];

const mouth = (grid: Grid): Layer => at(MOUTH_X, MOUTH_Y, grid);

const blush = (): Layer[] => [at(8, 15, ['CC']), at(22, 15, ['CC'])];

/** True for the two eye layers of a reaction, which a blink swaps for CLOSED_EYES. */
export const isEyeLayer = (layer: Layer): boolean =>
  layer.y === EYE_Y && (layer.x === LEFT_EYE_X || layer.x === RIGHT_EYE_X);

/**
 * Eyes shut for a blink: a relaxed lash line curving down across the middle of the eye. Drawn
 * in place of a reaction's eye layers, so the head's own fur shows above and below it.
 */
export const CLOSED_EYES: readonly Layer[] = eyes([
  '.......',
  '.......',
  '.......',
  '.......',
  'K.....K',
  '.KKKKK.',
  '.......',
  '.......',
  '.......',
]);

/** Faces whose eyes are already shut, so they do not blink. */
export const EYES_SHUT: ReadonlySet<string> = new Set(['blissful']);

export const REACTION_NAMES = [
  'calm',
  'wide-eyed',
  'awe',
  'blissful',
  'smug',
  'unimpressed',
  'pounce',
  'sad',
  'goofy',
] as const;

export type ReactionName = (typeof REACTION_NAMES)[number];

export const REACTIONS: Readonly<Record<ReactionName, readonly Layer[]>> = {
  // Photos 1 and 13: big, bright, sparkly eyes looking straight out.
  calm: eyes([
    'K......',
    '.KKKKK.',
    'KKeeeKK',
    'KWWBBeK',
    'KWWBBEK',
    'KEBBBEK',
    'KEBBWIK',
    '.IIIII.',
    '..DDD..',
  ]),

  // Photo 6: startled, the iris wide open round a small pupil, extra sparkle.
  'wide-eyed': [
    ...eyes([
      'K......',
      '.KKKKK.',
      'KKeeeKK',
      'KWWeeeK',
      'KWEBBEK',
      'KEEBBEK',
      'KEEEWIK',
      '.IIIII.',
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

  // Photo 9: looking up in awe, extra shine in the eyes, twinkles round the head, mouth open.
  awe: [
    ...eyes([
      'K......',
      '.KKKKK.',
      'KKeeeKK',
      'KWWBBWK',
      'KWWBBEK',
      'KEBBBEK',
      'KEBWBIK',
      '.IIIII.',
      '..DDD..',
    ]),
    at(1, 8, ['.W.', 'W.W', '.W.']),
    at(28, 8, ['.W.', 'W.W', '.W.']),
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
      '.......',
      '..KKK..',
      '.K...K.',
      'K.....K',
      '.......',
      '.......',
      '.......',
    ]),
    ...blush(),
  ],

  // Photo 15: pleased with himself, a flat lid over the top half and a sideways glance.
  smug: [
    ...eyes([
      '.......',
      '.......',
      '.......',
      'KKKKKKK',
      'KWeeBBK',
      'KEEEBBK',
      'KEEEBIK',
      '.IIIII.',
      '..DDD..',
    ]),
    mouth([
      'wWKKWw',
      'KWWWWK',
      'WKKKKW',
    ]),
    ...blush(),
  ],

  // Photo 5: flat, heavy lids, "-_-", with a strip of iris still showing.
  unimpressed: [
    ...eyes([
      '.......',
      '.......',
      '.......',
      '.......',
      'KKKKKKK',
      'KWeBBeK',
      'KEEBBIK',
      '.IIIII.',
      '..DDD..',
    ]),
    mouth([
      'wWKKWw',
      'WWWWWW',
      'WKKKKW',
    ]),
  ],

  // Photo 14: ready to pounce. Airplane ears flattened straight out sideways, wide round eyes with
  // the pupils blown huge, and the nose flared, sniffing. Alert and excited, not angry.
  pounce: [
    {
      grid: [
        '________________________________',
        '________________________________',
        '________________________________',
        '________________________________',
        '_______KKKKKKKKKKKKKKKKKK_______',
        'KKKKKKKGGGGDGDGDDGDGDGGGGKKKKKKK',
        'KGpppGGGGGGDGDGDDGDGDGGGGGGpppGK',
        'KKKKKKKGGGGGGGGDDGGGGGGGGKKKKKKK',
      ],
    },
    // Open, round lids (no angry brow) and pupils blown wide, just a rim of green left.
    ...eyes([
      'K......',
      '.KKKKK.',
      'KKBBBKK',
      'KWWBBBK',
      'KWBBBBK',
      'KBBBBBK',
      'KBBBBWK',
      '.IBBBI.',
      '..DDD..',
    ]),
    // Sniffing: nostrils flared on the nose, mouth closed and relaxed.
    at(14, 15, ['PKKP']),
    mouth([
      'wWKKWw',
      'WwwwwW',
      'WWWWWW',
    ]),
  ],

  // Photo 7: big watery eyes, lids rising to the nose, wobbling highlights, a tear.
  sad: [
    ...eyes([
      '.......',
      '.....KK',
      '..KKKeK',
      'KKWWBeK',
      'KWWBBEK',
      'KEBBBWK',
      'KEWBBIK',
      '.SSSSS.',
      '..DDD..',
    ]),
    at(9, 15, ['S', 'S']),
    mouth([
      'wWKKWw',
      'WWKKWW',
      'WKWWKW',
    ]),
  ],

  // Photo 12: crossed eyes looking at the nose and a tongue blep.
  goofy: [
    ...eyes(
      [
        'K......',
        '.KKKKK.',
        'KKeeeKK',
        'KWeeBBK',
        'KEEEBBK',
        'KEEEBBK',
        'KEEEWIK',
        '.IIIII.',
        '..DDD..',
      ],
      [
        '......K',
        '.KKKKK.',
        'KKeeeKK',
        'KBBeWWK',
        'KBBEEEK',
        'KBBEEEK',
        'KIWEEEK',
        '.IIIII.',
        '..DDD..',
      ],
    ),
    mouth([
      'wWKKWw',
      'WKCCKW',
      'WKCCKW',
    ]),
  ],
};
