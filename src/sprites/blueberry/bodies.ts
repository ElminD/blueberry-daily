import type { Grid } from '../compose';

/**
 * Body grids for the poses. Base grids are drawn on the full 32x32 canvas so their rows
 * line up with the head; smaller overlays say where they go.
 */

/**
 * Sitting, front-facing (photos 3 and 9): a slim build, necklace stripes on the chest,
 * striped front legs side by side, round striped haunches and a striped tail with a dark
 * tip standing up on the right. Rows 0 to 20 are mostly covered by the head.
 */
export const SIT_BODY: Grid = [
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
  '........KKKKKKKKKKKKKKKK........', // 16 chest, behind the head
  '........KGGGGGGGGGGGGGGK........', // 17
  '.......KGDDGGGGGGGGGGDDGK...KK..', // 18
  '.......KGGGDDDGGGGDDDGGGK..KDDK.', // 19 necklace stripes
  '.......KDGGGGGDDDDGGGGGDK..KDDK.', // 20
  '......KGGDDGGGGGGGGGGDDGGK..KGGK', // 21
  '......KGGGKGGGKGGKGGGKGGGK..KDDK', // 22 front legs
  '......KDGGKDDDKGGKDDDKGGDK..KGGK', // 23
  '.....KGDGGKGGGKGGKGGGKGGDGK.KDDK', // 24 haunches
  '.....KGGDGKDDDKGGKDDDKGDGGKKGGK.', // 25
  '....KGDGGDKGGGKGGKGGGKDGGDGKDDK.', // 26
  '....KGGDGGKDDDKGGKDDDKGGDGKGGK..', // 27
  '....KGGGDGKGGGKGGKGGGKGDGGKDK...', // 28
  '....KDGGGGKGKGKKKKGKGKGGGGKK....', // 29 toes, tail tucked round
  '.....KKKKKKKKKKKKKKKKKKKKKK.....', // 30
  '................................', // 31
];

/**
 * Begging: the viewer's-left front paw raised in front of the chest, light toes up and
 * pink pads showing. Drawn over the head, starting at BEG_PAW_Y. Below the forearm it
 * repaints the spot where the leg used to stand.
 */
export const BEG_PAW: Grid = [
  '.........KKKKK', // 19 raised paw in front of the chest, toes up
  '........KLKLKLK',
  '........KLLLLLK',
  '........KLpppLK', // 22 pink toe and paw pads
  '........KLLpLLK',
  '.........KLLLK',
  '..........KDDK', // 25 forearm
  '..........GKGGG', // 26 where the leg stood
  '..........GGDGG',
  '..........GDGGG',
  '..........GGGGG',
];
export const BEG_PAW_Y = 19;

/**
 * Loaf (photo 13): a rounded, striped body wider than the head, with the front paws
 * tucked under the chest, seen from the front. The head sits in front of it, lowered by
 * LOAF_HEAD_Y rows.
 */
export const LOAF_BODY: Grid = [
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
  '....KKKKKKKKKKKKKKKKKKKKKKKK....', // 15 back, low behind the head so the narrow head stands clear
  '..KKGGGGGGGGGGGGGGGGGGGGGGGGKK..', // 16
  '.KGGDGGGGGGGGGGGGGGGGGGGGGGDGGK.', // 17 shoulders
  '.KGDGGDGGGGGGGGGGGGGGGGGGDGGDGK.', // 18
  'KGDGGDGGGGGGGGGGGGGGGGGGGGDGGDGK', // 19 stripes curve down the sides
  'KGGDGGDGGGGGGGGGGGGGGGGGGDGGDGGK', // 20
  'KDGGDGGGGGGGGGGGGGGGGGGGGGGDGGDK', // 21
  'KGDGGDGGGGGGGGGGGGGGGGGGGGDGGDGK', // 22
  'KGGDGGDGGGGGGGGGGGGGGGGGGDGGDGGK', // 23
  'KDGGDGGGGGGDDGGGGGGDDGGGGGGDGGDK', // 24 chest under the chin
  'KGDGGGGGGGDGGDDGGDDGGDGGGGGGGDGK', // 25
  'KGGDGGGKKKKKGGGGGGGGKKKKKGGGDGGK', // 26 tucked front paws
  '.KDGGDKGGGGGKGGGGGGKGGGGGKDGGDK.', // 27
  '..KGDGKGKGKGKGGGGGGKGKGKGKGDGK..', // 28
  '...KKKKKKKKKKKKKKKKKKKKKKKKKK...', // 29
  '................................', // 30
  '................................', // 31
];

/** How far down the head sits in the loaf pose. */
export const LOAF_HEAD_Y = 4;

/**
 * Curled asleep (photo 16): a round curl with stripes running round it, the striped tail
 * wrapped along the front and a paw tucked under the chin. SMALL_SLEEPING_HEAD rests on
 * the right, at CURLED_HEAD_X and CURLED_HEAD_Y.
 */
export const SLEEP_CURLED: Grid = [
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
  '........KKKKKKKKKKKK............', // 10
  '......KKLLLLLLLLLLLLKK..........', // 11
  '....KKLLGGGDGGGDGGGDLLKK........', // 12
  '...KLLGDGGGDGGGDGGGDGGLLK.......', // 13
  '..KLGGGDGGGDGGGDGGGDGGGDLK......', // 14
  '..KGDGGGDGGGDGGGDGGGDGGGDK......', // 15
  '.KGGDGGGDGGGDGGGDGGGDGGGDGK.....', // 16
  '.KGGDGGGDGGGGGGGGGGGDGGGDGK.....', // 17
  '.KGGDGGGDGGGGGGGGGGGDGGGDGK.....', // 18
  '.KGGDGGGDGGGGGGGGGGGDGGGDGK.....', // 19
  '.KGGDGGGDGGGGGGGGGGGDGGGDGK.....', // 20
  '.KGGDGGGDGGGGGGGGGGGDGGGDGK.....', // 21
  '.KGGDGGGDGGGDGGGDGGGDGGGDGK.....', // 22
  '..KGDGGGDGGGDGGGDGGGDGGGDK......', // 23
  '..KKKKKDGGGDGGGDGGKKKKKDGK......', // 24
  '.KGDDGGKKKKKKKKKKKGKGKGKK.......', // 25
  '.KDGGDDGGDDGGDDGDDKKKKKK........', // 26
  '..KKGGDDGGDDGGDDGDDDKK..........', // 27
  '....KKKKKKKKKKKKKKKK............', // 28
  '................................', // 29
  '................................', // 30
  '................................', // 31
];

/**
 * The sleeping head, 16 wide: the same narrow face, big ears, long nose bridge and white
 * chin as HEAD, with the eyes closed. Both sleeping poses rest it on the body.
 */
export const SMALL_SLEEPING_HEAD: Grid = [
  '.K............K.', // 0  ear tips
  'KGK..........KGK',
  'KpGK........KGpK',
  'KppGKKKKKKKKGppK', // 3  top of head
  'KGGGGDGDDGDGGGGK', // 4  forehead M
  'KGGGGGGDDGGGGGGK',
  'KDGGGGGAAGGGGGDK', // 6  nose bridge
  'KGKGGGKAAKGGGKGK', // 7  closed eyes: lash lines curving down
  'KDGKKKGAAGKKKGDK',
  '.KGLLLLAALLLLGK.',
  '.KGGLwPPPPwLGGK.', // 10 nose
  'wwwKLwwPPwwLKwww', // 11 whiskers, pale whisker pads
  '...KwwwKKwwwK...',
  '....KwWWWWwK....', // 13 white chin
  '.....KWWWWK.....',
  '......KKKK......',
];
export const CURLED_HEAD_X = 15;
export const CURLED_HEAD_Y = 9;
export const SMALL_HEAD_X = 8;
export const SMALL_HEAD_Y = 0;

/**
 * Belly up asleep (photos 4 and 11): seen from above, sprawled on his back. A round
 * tawny belly in the middle with striped sides, front paws curled up on the chest, hind
 * legs splayed out at the bottom with pink toe beans and the tail curling up on the left,
 * all one outline. SMALL_SLEEPING_HEAD sits on top at SMALL_HEAD_X and SMALL_HEAD_Y, chin
 * on the chest, the way his head tips back on a lap in photo 4.
 */
export const BELLY_UP_BODY: Grid = [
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
  '.KKKKK..........................', // 11
  '.KDDDK.......KKKKKK.............', // 12
  'KDDDKK.....KKGGGGGGKK...........', // 13
  'KGGK.....KKGDDDGGDDDGKK.........', // 14
  'KDDK....KGGGGGttttGGGGGK........', // 15
  'KGGK....KDKDttttttttDKDK........', // 16
  'KGGK...KKKGKKTTTTtTKKGKKK.......', // 17
  'KDDK...KKGGGKTTTTTTKGGGKK.......', // 18
  'KGGK...KKKLKKTtTTTTKKLKKK.......', // 19
  'KGGK...KGKKKTTTTTTTTKKKGK.......', // 20
  'KDDK...KDGttTTTTTTtTttGDK.......', // 21
  'KGGGKKKGGDttTTTTTTTTttDGGKKKK...', // 22
  'KGGGGGGGGGttTTTTTTTTttGGGGGGGK..', // 23
  '.KGGGpGGGGttTTTtTTTTttGGGGpGGGK.', // 24
  '.KGpGGGpGDDttTTTTTTttDDGpGGGpGK.', // 25
  '.KGGGGGGGGGttTTTTTTttGGGGGGGGGK.', // 26
  '.KGGpppGKKKGttttttttGKKKGpppGGK.', // 27
  '..KGGpGK...KKGttttGKK...KGpGGK..', // 28
  '...KKKK......KKKKKK......KKKK...', // 29
  '................................', // 30
  '................................', // 31
];
