/**
 * The shared Blueberry palette. Every sprite grid is made of these single characters.
 *
 * Colors are picked from the reference photos of Blueberry: a brown-grey mackerel tabby
 * with a warm tawny belly, white muzzle and chin, a brick-pink nose and olive-gold eyes.
 * Each color family has 2 to 3 shades so the sprites stay readable at small sizes.
 */

/** Fully transparent pixel. In an overlay layer it means "keep what is below". */
export const TRANSPARENT = '.';

/** Only used in overlay layers: clears the pixel below back to transparent (e.g. to flatten ears). */
export const CLEAR = '_';

export const PALETTE: Readonly<Record<string, string>> = {
  // Outline and stripes
  K: '#2a1d1a', // outline, near black warm brown
  D: '#4f4038', // dark tabby stripe, dark paws
  // Fur (brown-grey agouti)
  G: '#857563', // base fur
  L: '#ad9d86', // light fur, highlights and eye rims
  A: '#866650', // warm brown nose bridge
  // Tawny belly
  T: '#c48a55', // tawny
  t: '#9c6a42', // tawny shadow
  // White muzzle, chin, whiskers
  W: '#f6f1e7', // white
  w: '#d3cabd', // white shadow
  // Nose and inner ears
  P: '#cf7b70', // brick-pink nose
  p: '#b4807a', // inner ear pink-brown
  C: '#e89a95', // blush, tongue
  // Eyes
  E: '#bfc24a', // olive-gold iris, middle
  e: '#6f7030', // dark olive, top of the iris under the lashes
  I: '#e4e98a', // light yellow-green, bottom of the iris where it glows
  B: '#140d0c', // pupil
  // Tie (navy with light blue stripes)
  N: '#24305f', // navy
  n: '#161c3b', // navy shadow
  S: '#8fb6e6', // light blue stripe, tears
  // Red satin pajamas
  R: '#d63f2c', // red
  r: '#9c2a20', // red shadow
  O: '#f27a5c', // red sheen

  // Lemon (src/sprites/lemon), from photos-inbox/lemon: a tortoiseshell, near-black brown with
  // ginger patches. She shares the outline, eyes and nose colors above.
  m: '#3a2b27', // coat, near-black brown
  M: '#57403a', // coat sheen and brindle
  g: '#a9653a', // ginger
  o: '#cf8d58', // light ginger, the blaze and muzzle highlights
  d: '#6f4129', // ginger shadow, where ginger and black mix

  // Fruit (src/sprites/fruit). Soft, slightly dusty colors that sit next to the app's sky blue and pink.
  // Blueberry: indigo with a powdery bloom
  Q: '#262c5e', // blueberry outline and crown
  U: '#3f4f9e', // blueberry skin
  u: '#2f3b7a', // blueberry shadow
  V: '#7184cc', // blueberry bloom
  H: '#c9d4f4', // blueberry shine
  // Leaves
  F: '#8fc77c', // leaf
  f: '#5d9b58', // leaf shadow
  X: '#335f3b', // leaf outline, stems
  // Lemon
  Y: '#f8de72', // lemon
  y: '#e5b948', // lemon shadow, rind
  Z: '#fff5c2', // lemon shine, pulp highlight
  J: '#a37b2c', // lemon outline
};

export type PaletteChar = keyof typeof PALETTE;

/** Characters allowed in a base pose grid. */
export const BASE_CHARS: ReadonlySet<string> = new Set([TRANSPARENT, ...Object.keys(PALETTE)]);

/** Characters allowed in an overlay layer grid (adds CLEAR). */
export const OVERLAY_CHARS: ReadonlySet<string> = new Set([...BASE_CHARS, CLEAR]);

/** Turns '#rrggbb' into [r, g, b]. */
export function hexToRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}
