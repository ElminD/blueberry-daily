import type { Grid } from '../compose';

// Coconut's grids. The head and the toys are drawn by hand from her photos; the bodies are
// Blueberry's body shapes (src/sprites/blueberry/bodies.ts) with her ginger patches added.
// Edit them directly.

/**
 * Coconut's front-facing head, 32 wide and 21 tall, in the same frame as Blueberry's HEAD so his
 * eye and mouth layers fit her too. The eye areas are left as fur.
 *
 * What makes it her: a torbie, so a brown-grey tabby with tortoiseshell ginger. A rounder, wider
 * face than Blueberry's, bold black stripes on the forehead, a small orange spot above each eye, a
 * peach blaze down the nose that widens to ginger round a salmon nose, and a white chin.
 */
export const COCONUT_HEAD: Grid = [
  '.......K................K.......', // 0 ear tips
  '......KGK..............KGK......', // 1
  '......KGpK............KpGK......', // 2
  '.....KGGppK..........KppGGK.....', // 3
  '.....KGGppGKKKKKKKKKKGppGGK.....', // 4 top of head
  '.....KGGooGDGDDGDDGDGGooGGK.....', // 5 bold black forehead stripes, an orange spot above each eye
  '....KGGGGGGDGGDDDDGGDGGGGGGK....', // 6
  '....KGDGGGGGGGGooGGGGGGGGDGK....', // 7 eyes start; the peach blaze down her nose
  '....KGGGGGGGGGGooGGGGGGGGGGK....', // 8
  '...KGDGGGGGGGGGooGGGGGGGGGDGK...', // 9 round cheeks with cheek stripes
  '...KGGDGGGGGGGGooGGGGGGGGDGGK...', // 10
  '...KGDGGGGGGGGGggGGGGGGGGGDGK...', // 11
  '...KGGDGGGGGGGGggGGGGGGGGDGGK...', // 12
  '...KGDGGGGGGGgggggGGGGGGGGDGK...', // 13
  '....KGDGGGGLLggggLLGGGGGGDGK....', // 14
  '.....KGGLLLwwgPPgwwLLLGGGGK.....', // 15 salmon nose with ginger either side
  '..wwwwKGLLwwwwPPwwwwLLGGKwwww...', // 16 whiskers
  '.......KGLwwwWKKWwwwLGGGK.......', // 17 mouth
  '........KGwwWKwwKWwwGGGK........', // 18
  '.........KGwWWWWWWwGGGK.........', // 19 white chin
  '..........KKKKKKKKKKKKK.........', // 20 jaw line
];

/**
 * Sitting, front-facing: Blueberry's striped sitting shape with ginger patches on her chest, a
 * haunch, a front leg and her tail.
 */
export const COCONUT_SIT_BODY: Grid = [
  '................................', // 0
  '................................', // 1
  '................................', // 2
  '................................', // 3
  '................................', // 4
  '................................', // 5
  '................................', // 6
  '................................', // 7
  '................................', // 8
  '................................', // 9
  '................................', // 10
  '................................', // 11
  '................................', // 12
  '................................', // 13
  '................................', // 14
  '................................', // 15
  '........KKKKKKKKKKKKKKKK........', // 16
  '........KGGGGGGGGGGGGGGK........', // 17
  '.......KGDDGGGgggggggDDGK...KK..', // 18
  '.......KGGGDDDggoodddGGGK..KDDK.', // 19
  '.......KDGGGGGddddoggGGDK..KDDK.', // 20
  '......KggdDGGGgggggggDDGGK..KggK', // 21
  '......KgggKGGGKGGKGGGKGGGK..KddK', // 22
  '......KdggKDDDKGGKDDDKGGDK..KggK', // 23
  '.....KGDGGKGGGKGGKGGgKggdgK.KddK', // 24
  '.....KGGDGKDDDKGGKDDdKgdggKKGGK.', // 25
  '....KGDGGDKgggKGGKGGgKdggdGKDDK.', // 26
  '....KGGDGGKdddKGGKDDdKggdgKGGK..', // 27
  '....KGGGDGKgggKGGKGGgKgdggKDK...', // 28
  '....KDGGGGKGKGKKKKGKGKGGGGKK....', // 29
  '.....KKKKKKKKKKKKKKKKKKKKKK.....', // 30
  '................................', // 31
];

/**
 * Loaf: the striped loaf with ginger patches across one shoulder, a flank and her chest. The head
 * sits in front of it, lowered by COCONUT_LOAF_HEAD_Y rows.
 */
export const COCONUT_LOAF_BODY: Grid = [
  '................................', // 0
  '................................', // 1
  '................................', // 2
  '................................', // 3
  '................................', // 4
  '................................', // 5
  '................................', // 6
  '................................', // 7
  '................................', // 8
  '................................', // 9
  '................................', // 10
  '................................', // 11
  '................................', // 12
  '................................', // 13
  '................................', // 14
  '....KKKKKKKKKKKKKKKKKKKKKKKK....', // 15
  '..KKGGGGGGGGGGGGGGggggggggggKK..', // 16
  '.KGGDGGGGGGGGGGGGGgggooooggdGGK.', // 17
  '.KGDGGDGGGGGGGGGGGgggoooodggDGK.', // 18
  'KGDGGDGGGGGGGGGGGGggggggggdgGDGK', // 19
  'KGGDGGDGGGGGGGGGGGgggggggdggDGGK', // 20
  'KDGGDGGGGGGGGGGGGGgggggggggdGGDK', // 21
  'KGdggdggGGGGGGGGGGGGGGGGGGDGGDGK', // 22
  'KGgdggdgGGGGGGGGGGGGGGGGGDGGDGGK', // 23
  'KDggdgggGGGddgggGGGDDGGGGGGDGGDK', // 24
  'KGdgggggGGDggddgGDDGGDGGGGGGGDGK', // 25
  'KGgdgggKKKKKGGGGGGGGKKKKKgggdgGK', // 26
  '.KDGGDKGGGGGKGGGGGGKGGGGgKdggdK.', // 27
  '..KGDGKGKGKGKGGGGGGKGKGKgKgdgK..', // 28
  '...KKKKKKKKKKKKKKKKKKKKKKKKKK...', // 29
  '................................', // 30
  '................................', // 31
];

export const COCONUT_LOAF_HEAD_Y = 4;

/** Where the toy sits on her head: across her mouth. Add the head offset of the pose. */
export const COCONUT_TOY_Y = 16;

/**
 * Her finger trap in red and white: a slim woven tube held across her mouth, with a flared end
 * either side.
 */
export const COCONUT_TOY_RED: Grid = [
  '.......KKK............KKK.......', // 0
  '.......KRKRWRWRWRWRWRWKRK.......', // 1
  '.......KWKWRWRWRWRWRWRKWK.......', // 2
  '.......KKK............KKK.......', // 3
];

/**
 * The bright orange finger trap.
 */
export const COCONUT_TOY_ORANGE: Grid = [
  '.......KKK............KKK.......', // 0
  '.......KOKOZOZOZOZOZOZKOK.......', // 1
  '.......KZKZOZOZOZOZOZOKZK.......', // 2
  '.......KKK............KKK.......', // 3
];
