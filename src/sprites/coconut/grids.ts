import type { Grid } from '../compose';

// Coconut's grids. The head and the toys are drawn by hand from her photos; the bodies are
// The head, the fat sitting body and the toys are hers; the loaf is Blueberry's with her ginger patches.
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
 * Sitting, front-facing. She is the fat one: the same height as the others, but her striped body
 * is as wide as the canvas, with ginger on her chest and both haunches. Her tail is tucked behind.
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
  '................................', // 16
  '.....KKKGGGGGGGGGGGGGGGGKKK.....', // 17
  '...KKGGGDGGGGGGGGGGGGGGDGGGKK...', // 18
  '..KGGGDGGGGGGGggggGGGGGGGDGGGK..', // 19
  '..KGGDGGGGGGGGggggGGGGGGGGDGGK..', // 20
  '..KGGDDGGGGGGGggggGGGGGGGDDGGK..', // 21
  '.KGGGGKGGGKGGGGGGGGGKGGGKGGGGGK.', // 22
  '.KDGGGKDDDKGGGGGGGGGKDDDKGGGDDK.', // 23
  'KGDGGGKGGGKGGGGGGGGGKGGGKGGGGDGK', // 24
  'KGGDGGKDDDKGGGGGGGGGKDDDKGGDGGGK', // 25
  'KggDGGKGGGKGGGGGGGGGKGGGKGGDgggK', // 26
  'KgggDGKDDDKGGGGGGGGGKDDDKGDggggK', // 27
  'KGggGGKGGGKGGGGGGGGGKGGGKGGgggGK', // 28
  '.KGGGGKGKGKKKKKKKKKKKGKGKGGGGGK.', // 29
  '..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..', // 30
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

/**
 * Her teeth, bared round the toy. Drawn over the toy, at COCONUT_TOY_Y.
 */
export const COCONUT_TEETH: Grid = [
  '..........KWKW....WKWK..........', // 0
  '................................', // 1
  '................................', // 2
  '..........WKWK....KWKW..........', // 3
];

/**
 * Growling eyes, the viewer's-left one: the lid slants down to the nose. At x 8, y 6 on the head.
 */
export const COCONUT_GROWL_LEFT: Grid = [
  '.......', // 0
  'KK.....', // 1
  'KKKK...', // 2
  'KWWKKK.', // 3
  'KWWBBKK', // 4
  'KEBBBEK', // 5
  'KEBBWIK', // 6
  '.IIIII.', // 7
  '..DDD..', // 8
];

/**
 * The other growling eye, at x 17, y 6 on the head.
 */
export const COCONUT_GROWL_RIGHT: Grid = [
  '.......', // 0
  '.....KK', // 1
  '...KKKK', // 2
  '.KKKWWK', // 3
  'KKBBWWK', // 4
  'KEBBBEK', // 5
  'KIWBBEK', // 6
  '.IIIII.', // 7
  '..DDD..', // 8
];
