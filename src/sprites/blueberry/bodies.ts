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
  '......KGGDDGGGGGGGGGGDDGGK.KGGK.', // 21
  '......KGGGKGGGKGGKGGGKGGGK.KDDK.', // 22 front legs
  '......KDGGKDDDKGGKDDDKGGDK.KGGK.', // 23
  '.....KGDGGKGGGKGGKGGGKGGDGKKDDK.', // 24 haunches
  '.....KGGDGKDDDKGGKDDDKGDGGKKGGK.', // 25
  '....KGDGGDKGGGKGGKGGGKDGGDGKDDK.', // 26
  '....KGGDGGKDDDKGGKDDDKGGDGGKGGK.', // 27
  '....KGGGDGKGGGKGGKGGGKGDGGGKDK..', // 28
  '....KDGGGGKGKGKKKKGKGKGGGGDKK...', // 29 toes, tail tucked round
  '.....KKKKKKKKKKKKKKKKKKKKKK.....', // 30
  '................................', // 31
];

/**
 * Begging: the viewer's-left front paw raised in front of the chest, light toes up and
 * pink pads showing. Drawn over the head, starting at BEG_PAW_Y. Below the forearm it
 * repaints the spot where the leg used to stand.
 */
export const BEG_PAW: Grid = [
  '..........KKKK', // 20 raised paw in front of the chest, toes up
  '.........KLKLKK',
  '.........KLLLLK',
  '.........KLppLK', // 23 pink pads
  '..........KLLK',
  '..........KDDK', // 25 forearm
  '..........GKGGG', // 26 where the leg stood
  '..........GGDGG',
  '..........GDGGG',
  '..........GGGGG',
];
export const BEG_PAW_Y = 20;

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
  '......KKKKKKKKKKKKKKKKKKKK......', // 9  back, behind the head
  '....KKGGGGGGGGGGGGGGGGGGGGKK....', // 10
  '...KGGGGGGGGGGGGGGGGGGGGGGGGK...', // 11 shoulders
  '..KGGDGGGGGGGGGGGGGGGGGGGGDGGK..', // 12
  '..KGDGGDGGGGGGGGGGGGGGGGDGGDGK..', // 13
  '.KGDGGDGGGGGGGGGGGGGGGGGGDGGDGK.', // 14 stripes curve down the sides
  '.KGGDGGDGGGGGGGGGGGGGGGGDGGDGGK.', // 15
  '.KDGGDGGGGGGGGGGGGGGGGGGGGDGGDK.', // 16
  '.KGDGGDGGGGGGGGGGGGGGGGGGDGGDGK.', // 17
  '.KGGDGGDGGGGGGGGGGGGGGGGDGGDGGK.', // 18
  '.KDGGDGGGGGGGGGGGGGGGGGGGGDGGDK.', // 19
  '.KGDGGDGGGGGGGGGGGGGGGGGGDGGDGK.', // 20
  '.KGGDGGDGGGGGGGGGGGGGGGGDGGDGGK.', // 21
  '.KDGGDGGGGGGGGGGGGGGGGGGGGDGGDK.', // 22
  '.KGDGGDGGGGGGGGGGGGGGGGGGDGGDGK.', // 23
  '.KGGDGGGGGGGGGGGGGGGGGGGGGGDGGK.', // 24
  '.KDGGDGGGGGDDGGGGGGDDGGGGGDGGDK.', // 25 chest under the chin
  '.KGDGGGGKKKKKGGGGGGKKKKKGGGGDGK.', // 26 tucked front paws
  '..KGDGGKGGGGGKGGGGKGGGGGKGGDGK..', // 27
  '...KGGDKGKGKGKGGGGKGKGKGKDGGK...', // 28
  '....KKKKKKKKKKKKKKKKKKKKKKKK....', // 29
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
 * chin as HEAD, with the eyes closed. The curled pose uses it upright; the belly-up pose
 * flips it upside down, the way he sleeps in photo 11.
 */
export const SMALL_SLEEPING_HEAD: Grid = [
  '.K............K.', // 0  ear tips
  'KGK..........KGK',
  'KpGK........KGpK',
  'KppGKKKKKKKKGppK', // 3  top of head
  'KGGGGDGDDGDGGGGK', // 4  forehead M
  'KGGGGGGDDGGGGGGK',
  'KDGGGGGAAGGGGGDK', // 6  nose bridge
  'KGDGKKGAAGKKGDGK', // 7  closed eyes
  'KDGKGGKAAKGGKGDK',
  '.KGLLLLAALLLLGK.',
  '.KGGLLPPPPLLGGK.', // 10 nose
  'WWWKLLLPPLLLKWWW', // 11 whiskers
  '...KLLLKKLLLK...',
  '....KLWWWWLK....', // 13 chin
  '.....KWWWWK.....',
  '......KKKK......',
];
export const CURLED_HEAD_X = 15;
export const CURLED_HEAD_Y = 9;
export const SMALL_HEAD_X = 16;
export const SMALL_HEAD_Y = 15;

/**
 * Belly up asleep (photo 11): on his back, tawny belly up, striped sides, hind legs in the
 * air with the pink pads showing, front paws curled beside the upside-down head and the
 * tail out to the side. The head goes over the bottom.
 */
export const BELLY_UP_BODY: Grid = [
  '................................', // 0
  '................................', // 1
  '................................', // 2
  '................................', // 3
  '................................', // 4
  '.........KKKK...................', // 5
  '.KKK....KpKpKK..................', // 6
  'KpKpK...KGpppK..................', // 7
  'KpppK...KGGGGK..................', // 8
  '.KGGDK..KDDGGK.KKK...KKK........', // 9
  '.KDGGK..KGGGGKKGKGK.KGKGK.......', // 10
  '..KGDGK.KDDGGKKGGGK.KGGGK.......', // 11
  '..KDGGK.KGGGGK.KDK...KDK........', // 12
  '...KGGKKKDDGGKKKGK...KGK........', // 13
  '....KKTTTTTTTTTTTTKK............', // 14
  '...KtTTTTTTtTTTTTtTtK...........', // 15
  '..KttTTTtTTTTTTTTTTttK..........', // 16
  '.KGttTTTTTTTTTtTTTTttDK.........', // 17
  '.KGttTTTTTTTTTTTTTTttDK.........', // 18
  '.KGDttTTTTtTTTTTTTttGDK.........', // 19
  'KGGDtttTTTTTTTTTTtttGDGK........', // 20
  '.KGDGGttttttttttttDGGDK.........', // 21
  '.KGDGGDGttttttttGGDGGDK.........', // 22
  '.KGDGGDGGDGGDGGDGGDGGDK.........', // 23
  '..KGGDGGDGGDGGDGGDGGDK..........', // 24
  '.KKKKDGGDGGDGGDGGDGGK...........', // 25
  'KDDGGKGGDGGDGGDGGDKK............', // 26
  'KKKGDKKKKKKKKKKKKK..............', // 27
  '...KK...........................', // 28
  '................................', // 29
  '................................', // 30
  '................................', // 31
];
