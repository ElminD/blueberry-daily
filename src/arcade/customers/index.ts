// Customer cats for the arcade games: a whole street of cats from one number each.
//
// Every customer is Blueberry's sitting shape (his body, head and face layers), recolored and varied:
// a coat (tabby, tuxedo, calico, Siamese points and so on), an eye color, sometimes long fur, folded
// ears or a bow. The same seed always gives the same cat, so a game can store just the seed.
//
//   composeCustomer(seed, mood)   the sprite, drawn with <CustomerCat> or <ColorImage>
//   describeCustomer(seed)        the facts: name, coat, eyes, extras
//   customerLabel(seed)           one line for screen readers
//
// Lemon's Lemonade Stand uses it for the line at the stand; Lemon's Salon can use it the same way.
import { SIT_BODY } from '../../sprites/blueberry/bodies';
import { HEAD } from '../../sprites/blueberry/head';
import { REACTIONS, type ReactionName } from '../../sprites/blueberry/reactions';
import { composeLayers, type Grid, type Layer } from '../../sprites/compose';
import type { ColorSprite } from '../pixels';
import { Rng, blotch, hashAt } from '../random';

/** Every customer is drawn on a 32x32 canvas, like the family cats. */
export const CUSTOMER_SIZE = 32;

/** How a customer feels, shown on the face. */
export const CUSTOMER_MOODS = ['calm', 'happy', 'grumpy', 'sad'] as const;
export type CustomerMood = (typeof CUSTOMER_MOODS)[number];

const MOOD_FACES: Readonly<Record<CustomerMood, ReactionName>> = {
  calm: 'calm',
  happy: 'blissful',
  grumpy: 'unimpressed',
  sad: 'sad',
};

const MOOD_WORDS: Readonly<Record<CustomerMood, string>> = {
  calm: '',
  happy: ', happy',
  grumpy: ', getting impatient',
  sad: ', upset',
};

/** The four fur colors Blueberry's grids use: base, stripe, highlight and nose bridge. */
interface Fur {
  readonly base: string;
  readonly stripe: string;
  readonly light: string;
  readonly bridge: string;
}

const fur = (base: string, stripe: string, light: string, bridge = base): Fur => ({ base, stripe, light, bridge });

const FUR = {
  brown: fur('#857563', '#4f4038', '#ad9d86', '#866650'),
  orange: fur('#e09a4f', '#b9692b', '#f2c58c', '#d08742'),
  cream: fur('#efd9b4', '#d6b585', '#fbeed6', '#e6c99c'),
  grey: fur('#8b90a0', '#6a6f81', '#b0b5c2', '#7f8494'),
  silver: fur('#c3c7cf', '#5d616c', '#e3e6eb', '#aeb2bb'),
  black: fur('#48424e', '#37323d', '#625b69'),
  white: fur('#f6f1e7', '#e2dacb', '#ffffff'),
  chocolate: fur('#6e4a38', '#553726', '#8d6650'),
  golden: fur('#d9a25a', '#5a3a22', '#efc98e', '#c98f48'),
  pale: fur('#eee0c8', '#decbab', '#f8efe0', '#d9c3a3'),
  seal: fur('#5b4136', '#49332a', '#765a4d'),
  slate: fur('#777c8c', '#646979', '#959aa8'),
  flame: fur('#de9550', '#c27a37', '#efbb85'),
} as const;

const SPOT = fur(FUR.golden.stripe, FUR.golden.stripe, FUR.golden.stripe);

/** What one pixel of the coat is made of: which fur, and whether the tabby stripes show there. */
interface Zone {
  readonly fur: Fur;
  readonly tabby: boolean;
}

const zone = (f: Fur, tabby = false): Zone => ({ fur: f, tabby });
const WHITE = zone(FUR.white);

// Parts of the sitting shape, in sprite pixels. The head covers rows 0 to 20; the tail stands on the right.
const fromMiddle = (x: number) => Math.abs(x - 15.5);
const isTail = (x: number, y: number) => x >= 26 && y >= 17;
const isEars = (y: number) => y <= 4;
const isMuzzle = (x: number, y: number) => y >= 14 && y <= 20 && fromMiddle(x) <= (y <= 16 ? 5.5 : 4.5);
const isBib = (x: number, y: number) => (y >= 17 && y <= 23 && fromMiddle(x) <= 5.5) || (y >= 24 && y <= 27 && fromMiddle(x) <= 1.5);
const isPaws = (x: number, y: number) => y >= 28 && x < 26;
const isBlaze = (x: number, y: number) => y >= 5 && y <= 13 && fromMiddle(x) <= 1;
const isMask = (x: number, y: number) => y <= 20 && ((x - 15.5) / 7) ** 2 + ((y - 13) / 6) ** 2 < 1;

/** The white parts of a cat "with white": muzzle, bib and paws, and for some a blaze up the nose. */
const whiteParts = (x: number, y: number, blaze: boolean) =>
  (!isTail(x, y) && (isMuzzle(x, y) || isBib(x, y) || isPaws(x, y))) || (blaze && isBlaze(x, y));

type EyeName = 'green' | 'gold' | 'amber' | 'blue' | 'copper';

/** Iris colors, top to bottom: the dark top under the lashes, the middle, and the bright bottom. */
const EYES: Readonly<Record<EyeName, readonly [string, string, string]>> = {
  green: ['#55702c', '#93bd45', '#d3ec86'],
  gold: ['#6f7030', '#bfc24a', '#e4e98a'],
  amber: ['#8a5a1c', '#e0a030', '#f6d77a'],
  blue: ['#2f5fa6', '#5aa2e6', '#bfe2ff'],
  copper: ['#7a3d18', '#c9742e', '#f0b070'],
};

interface Coat {
  /** Lowercase, as it reads after "a" or "an": "orange tabby". */
  readonly label: string;
  /** How often it turns up next to the others. */
  readonly weight: number;
  readonly eyes: readonly EyeName[];
  /** A dark nose and dark inner ears, for black cats and dark points. */
  readonly darkNose?: boolean;
  /** `seed` picks the patches; `blaze` is a per-cat coin flip for coats that can have one. */
  zoneAt(x: number, y: number, seed: number, blaze: boolean): Zone;
}

const plain = (label: string, weight: number, f: Fur, tabby: boolean, eyes: readonly EyeName[], darkNose = false): Coat => ({
  label,
  weight,
  eyes,
  darkNose,
  zoneAt: () => zone(f, tabby),
});

const withWhite = (label: string, weight: number, f: Fur, tabby: boolean, eyes: readonly EyeName[]): Coat => ({
  label,
  weight,
  eyes,
  zoneAt: (x, y, _seed, blaze) => (whiteParts(x, y, blaze) ? WHITE : zone(f, tabby)),
});

/** White with big patches of one color (a "cow cat" when the patches are black). */
const patched = (label: string, weight: number, f: Fur, tabby: boolean, eyes: readonly EyeName[]): Coat => ({
  label,
  weight,
  eyes,
  zoneAt: (x, y, seed) => (!isMuzzle(x, y) && blotch(seed, x, y, 6) > 0.52 ? zone(f, tabby) : WHITE),
});

/** White, with patches of two colors. */
const calico = (label: string, weight: number, warm: Fur, dark: Fur): Coat => ({
  label,
  weight,
  eyes: ['green', 'gold', 'amber'],
  zoneAt: (x, y, seed) => {
    if (whiteParts(x, y, false) || blotch(seed, x, y, 7) < 0.4) return WHITE;
    return blotch(seed + 77, x, y, 5) > 0.5 ? zone(warm, true) : zone(dark);
  },
});

/** Two colors mixed all over in small blotches, no white. */
const tortie = (label: string, weight: number, warm: Fur, dark: Fur): Coat => ({
  label,
  weight,
  eyes: ['gold', 'amber', 'copper', 'green'],
  darkNose: true,
  zoneAt: (x, y, seed) => (blotch(seed, x, y, 3) + (hashAt(seed, x, y) - 0.5) * 0.25 > 0.5 ? zone(warm) : zone(dark)),
});

/** A pale body with dark ears, face, paws and tail, and always blue eyes. */
const pointed = (label: string, weight: number, points: Fur, darkNose: boolean): Coat => ({
  label,
  weight,
  eyes: ['blue'],
  darkNose,
  zoneAt: (x, y) => (isEars(y) || isMask(x, y) || isTail(x, y) || y >= 27 ? zone(points) : zone(FUR.pale)),
});

/** White with a colored cap over the ears and a colored tail. */
const van = (label: string, weight: number, f: Fur, tabby: boolean): Coat => ({
  label,
  weight,
  eyes: ['blue', 'amber', 'gold'],
  zoneAt: (x, y) => ((y <= 7 && fromMiddle(x) > 1) || isTail(x, y) ? zone(f, tabby) : WHITE),
});

const COATS: readonly Coat[] = [
  plain('brown tabby', 7, FUR.brown, true, ['green', 'gold']),
  plain('orange tabby', 10, FUR.orange, true, ['gold', 'amber', 'green']),
  plain('grey tabby', 6, FUR.grey, true, ['green', 'gold']),
  plain('silver tabby', 5, FUR.silver, true, ['green', 'blue']),
  plain('cream tabby', 3, FUR.cream, true, ['amber', 'gold']),
  plain('black cat', 8, FUR.black, false, ['gold', 'green', 'copper'], true),
  plain('white cat', 6, FUR.white, false, ['blue', 'gold', 'amber']),
  plain('grey cat', 6, FUR.grey, false, ['gold', 'copper', 'green']),
  plain('chocolate cat', 2, FUR.chocolate, false, ['gold', 'green'], true),
  {
    label: 'spotted golden cat',
    weight: 4,
    eyes: ['green', 'gold'],
    // Rosettes in place of stripes: small dark dots scattered over the coat, none on the face.
    zoneAt: (x, y, seed) => (!isMask(x, y) && blotch(seed, x, y, 2) > 0.7 ? zone(SPOT) : zone(FUR.golden)),
  },
  withWhite('tuxedo cat', 9, FUR.black, false, ['gold', 'green']),
  withWhite('orange and white cat', 5, FUR.orange, true, ['gold', 'amber', 'green']),
  withWhite('grey and white cat', 4, FUR.grey, false, ['gold', 'green']),
  withWhite('brown tabby with white socks', 3, FUR.brown, true, ['green', 'gold']),
  patched('black and white cat', 5, FUR.black, false, ['gold', 'green']),
  patched('white and orange cat', 3, FUR.orange, true, ['amber', 'gold']),
  calico('calico', 8, FUR.orange, FUR.black),
  calico('dilute calico', 3, FUR.cream, FUR.grey),
  tortie('tortoiseshell', 4, FUR.orange, FUR.black),
  tortie('dilute tortoiseshell', 2, FUR.cream, FUR.slate),
  pointed('Siamese, seal point', 6, FUR.seal, true),
  pointed('Siamese, blue point', 3, FUR.slate, true),
  pointed('flame point cat', 3, FUR.flame, false),
  van('white cat with an orange cap', 2, FUR.orange, true),
  van('white cat with a black cap', 2, FUR.black, false),
];

/** Bow colors: main and shadow. */
const BOWS = [
  { label: 'pink', colors: ['#f08cb6', '#c9658f'] },
  { label: 'red', colors: ['#d63f2c', '#9c2a20'] },
  { label: 'blue', colors: ['#5aa2e6', '#2f5fa6'] },
  { label: 'yellow', colors: ['#f8de72', '#d1a534'] },
  { label: 'purple', colors: ['#a77bd6', '#74489f'] },
  { label: 'mint', colors: ['#8fdcb4', '#4fa57c'] },
] as const;

const NAMES = [
  'Biscuit', 'Mochi', 'Pepper', 'Olive', 'Waffles', 'Pickle', 'Noodle', 'Clementine', 'Tofu', 'Peaches',
  'Mango', 'Pumpkin', 'Sesame', 'Dumpling', 'Pretzel', 'Butter', 'Juniper', 'Clover', 'Maple', 'Basil',
  'Truffle', 'Pudding', 'Sprout', 'Nutmeg', 'Honey', 'Cricket', 'Pistachio', 'Marble', 'Tater Tot', 'Bean',
  'Ziti', 'Oreo', 'Saffron', 'Tulip', 'Bagel', 'Kiwi', 'Chai', 'Radish', 'Gnocchi', 'Pom Pom',
  'Velvet', 'Sequin', 'Tinsel', 'Dolly', 'Duchess', 'Bijou', 'Coco Puff', 'Sundae',
] as const;

/** The facts about one customer. */
export interface CustomerLook {
  readonly seed: number;
  readonly name: string;
  /** "orange tabby", "tuxedo cat", "Siamese, seal point" and so on. */
  readonly coat: string;
  readonly longHaired: boolean;
  readonly foldedEars: boolean;
  /** "green", "blue", or "odd" for one blue eye and one gold. */
  readonly eyes: string;
  /** "a pink bow tie", "a red bow by one ear", or null. */
  readonly accessory: string | null;
  /** A small white marking some cats have: "white toes", "a white tail tip", "a white locket", or null. */
  readonly marking: string | null;
}

type Marking = 'toes' | 'tail' | 'locket';
const MARKING_WORDS: Readonly<Record<Marking, string>> = { toes: 'white toes', tail: 'a white tail tip', locket: 'a white locket' };

interface Build extends CustomerLook {
  readonly coatDef: Coat;
  readonly mark: Marking | null;
  /** How light or dark this cat's coat is next to others of the same coat: 1 is the coat as listed. */
  readonly shade: number;
  readonly blaze: boolean;
  readonly leftEye: EyeName;
  readonly rightEye: EyeName;
  readonly bow: { readonly at: 'neck' | 'ear'; readonly colors: readonly [string, string] } | null;
}

function build(seed: number): Build {
  const rng = new Rng(seed);
  const coatDef = rng.weighted(COATS);
  const name = rng.pick(NAMES);
  const longHaired = rng.chance(0.28);
  const foldedEars = rng.chance(0.1);
  const blaze = rng.chance(0.5);
  let leftEye = rng.pick(coatDef.eyes);
  let rightEye = leftEye;
  // Odd eyes turn up now and then on cats with a lot of white.
  const odd = coatDef.eyes.includes('blue') && coatDef.eyes.length > 1 && rng.chance(0.2);
  if (odd) [leftEye, rightEye] = ['blue', 'gold'];
  const bowRoll = rng.next();
  const bowColor = rng.pick(BOWS);
  const bow = bowRoll < 0.16 ? ('neck' as const) : bowRoll < 0.3 ? ('ear' as const) : null;
  const markRoll = rng.next();
  const mark: Marking | null = markRoll < 0.12 ? 'toes' : markRoll < 0.22 ? 'tail' : markRoll < 0.3 ? 'locket' : null;
  // Seven steps from a little darker to a little lighter.
  const shade = 0.88 + 0.04 * rng.int(0, 6);
  return {
    seed,
    name,
    coat: coatDef.label,
    longHaired,
    foldedEars,
    eyes: odd ? 'odd' : leftEye,
    accessory: bow === 'neck' ? `a ${bowColor.label} bow tie` : bow === 'ear' ? `a ${bowColor.label} bow by one ear` : null,
    marking: mark ? MARKING_WORDS[mark] : null,
    coatDef,
    mark,
    shade,
    blaze,
    leftEye,
    rightEye,
    bow: bow ? { at: bow, colors: bowColor.colors } : null,
  };
}

/** The facts about the customer a seed stands for. */
export function describeCustomer(seed: number): CustomerLook {
  const { name, coat, longHaired, foldedEars, eyes, accessory, marking } = build(seed);
  return { seed, name, coat, longHaired, foldedEars, eyes, accessory, marking };
}

const article = (words: string) => (/^[aeiou]/i.test(words) ? 'an' : 'a');

/** One line for screen readers, e.g. "Biscuit, a long-haired orange tabby with green eyes, wearing a pink bow tie". */
export function customerLabel(seed: number, mood: CustomerMood = 'calm'): string {
  const look = describeCustomer(seed);
  const coat = `${look.longHaired ? 'long-haired ' : ''}${look.coat}`;
  let label = `${look.name}, ${article(coat)} ${coat} with ${look.eyes} eyes`;
  if (look.foldedEars) label += ' and folded ears';
  if (look.marking) label += `, ${look.marking}`;
  if (look.accessory) label += `, wearing ${look.accessory}`;
  return label + MOOD_WORDS[mood];
}

// --- Shape variants, drawn in Blueberry's grid characters so the coat colors them like the rest. ---

/** Long fur: tufts out from the cheeks, a ruff across the chest and a bushier tail. */
const FLUFF: readonly Layer[] = [
  { grid: ['.KG', 'KGG', '.KGG', '..KGG'], x: 3, y: 12 },
  { grid: ['..GK.', '..GGK', '.GGK.', 'GGK..'], x: 24, y: 12 },
  { grid: ['LLGLLLLGLL'], x: 11, y: 21 },
  { grid: ['L..LL..L'], x: 12, y: 22 },
  { grid: ['KG', 'KG'], x: 26, y: 19 },
  { grid: ['KG', 'KG', 'KG', 'KG'], x: 27, y: 21 },
];

/** Folded ears: the tips gone and the tops tipped forward into a flat cap. */
const FOLDED: readonly Layer[] = [
  { grid: ['_____', '_____', '.KKK.', 'KGGGK', 'KGGGG'], x: 6, y: 0 },
  { grid: ['_____', '_____', '.KKK.', 'KGGGK', 'GGGGK'], x: 21, y: 0 },
];

const BOW_TIE: Grid = ['XX...XX', 'XxXKXxX', 'XX...XX'];
const EAR_BOW: Grid = ['X.X', 'XKX', 'x.x'];

const OUTLINE = '#2a1d1a';
const WHISKER = '#fbf6ea';
const WHITE_SHADE = '#d3cabd';
const FIXED: Readonly<Record<string, string>> = { K: OUTLINE, B: '#140d0c', S: '#8fb6e6', C: '#e89a95' };

/** A fur color made a little darker or lighter, staying a plain '#rrggbb'. */
function shaded(hex: string, shade: number): string {
  if (shade === 1) return hex;
  const n = Number.parseInt(hex.slice(1), 16);
  const part = (shift: number) => Math.min(255, Math.round(((n >> shift) & 0xff) * shade));
  return `#${((part(16) << 16) | (part(8) << 8) | part(0)).toString(16).padStart(6, '0')}`;
}

/** The small white markings, in sprite pixels. */
const MARKED: Readonly<Record<Marking, (x: number, y: number) => boolean>> = {
  toes: (x, y) => y >= 28 && x >= 10 && x <= 21,
  tail: (x, y) => x >= 26 && y <= 20,
  locket: (x, y) => y >= 21 && y <= 23 && fromMiddle(x) <= 1.5,
};

const inEye = (x: number, y: number) => y >= 6 && y <= 14 && ((x >= 8 && x <= 14) || (x >= 17 && x <= 23));

const cache = new Map<string, ColorSprite>();

/** Draws the customer a seed stands for. Sprites are remembered, so asking again costs nothing. */
export function composeCustomer(seed: number, mood: CustomerMood = 'calm'): ColorSprite {
  const key = `${seed}:${mood}`;
  const known = cache.get(key);
  if (known) return known;

  const look = build(seed);
  const layers: Layer[] = [{ grid: SIT_BODY }, { grid: HEAD }];
  if (look.longHaired) layers.push(...FLUFF);
  if (look.foldedEars) layers.push(...FOLDED);
  layers.push(...REACTIONS[MOOD_FACES[mood]]);
  const drawn = composeLayers(CUSTOMER_SIZE, CUSTOMER_SIZE, layers);

  const coat = look.coatDef;
  const nose = coat.darkNose ? '#6b4a4a' : '#e08a8a';
  const pixels = drawn.pixels.map((ch, i): string | null => {
    if (ch === null) return null;
    const x = i % CUSTOMER_SIZE;
    const y = Math.floor(i / CUSTOMER_SIZE);
    if (FIXED[ch]) return FIXED[ch]!;
    const eye = EYES[x < 16 ? look.leftEye : look.rightEye];
    if (ch === 'e') return eye[0];
    if (ch === 'E') return eye[1];
    if (ch === 'I') return eye[2];
    if (inEye(x, y) && ch === 'W') return '#ffffff';
    // The whiskers stick out past the cheeks on one row.
    if (ch === 'w' && y === 16 && (x < 8 || x > 23)) return WHISKER;
    const marked = look.mark !== null && MARKED[look.mark](x, y);
    const { fur: f, tabby } = marked ? WHITE : coat.zoneAt(x, y, seed, look.blaze);
    const white = f === FUR.white;
    // White stays white; every other fur takes this cat's own shade.
    const tint = (color: string) => (white ? color : shaded(color, look.shade));
    switch (ch) {
      case 'G':
        return tint(f.base);
      // The shadow under each eye is drawn in the stripe color on every coat.
      case 'D':
        return tint(tabby || inEye(x, y) ? f.stripe : f.base);
      case 'L':
        return tint(f.light);
      case 'A':
        return tint(tabby ? f.bridge : f.base);
      // The muzzle and chin: white on tabbies and cats with white, the coat's own highlight otherwise.
      case 'W':
        return white || tabby ? '#f6f1e7' : tint(f.light);
      case 'w':
        return white || tabby ? WHITE_SHADE : tint(f.base);
      case 'P':
        return nose;
      case 'p':
        return coat.darkNose ? '#8a6a6a' : '#e6a6a0';
      default:
        return tint(f.base);
    }
  });

  if (look.bow) {
    const [main, shade] = look.bow.colors;
    const grid = look.bow.at === 'neck' ? BOW_TIE : EAR_BOW;
    const [ox, oy] = look.bow.at === 'neck' ? [12, 20] : [22, look.foldedEars ? 3 : 2];
    const colors: Record<string, string> = { X: main, x: shade, K: OUTLINE };
    grid.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        const color = colors[row[rx]!];
        if (color) pixels[(oy + ry) * CUSTOMER_SIZE + ox + rx] = color;
      }
    });
  }

  const sprite: ColorSprite = { width: CUSTOMER_SIZE, height: CUSTOMER_SIZE, pixels };
  cache.set(key, sprite);
  return sprite;
}

/** Every coat name, for tests and previews. */
export const CUSTOMER_COATS: readonly string[] = COATS.map((coat) => coat.label);
