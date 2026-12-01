import type { Grid } from '../compose';

// Fig's grids. The head and outfits are drawn by hand from her photos; the bodies are Blueberry's
// body shapes (src/sprites/blueberry/bodies.ts) recolored as a dilute tortoiseshell. Edit them directly.

const EMPTY_ROWS = (n: number): string[] => Array.from({ length: n }, () => '.'.repeat(32));

/**
 * Fig's front-facing head, 32 wide and 21 tall, in the same frame as Blueberry's HEAD so his eye
 * and mouth layers fit her too. The eye areas are left as fur.
 *
 * What makes it her: a dilute tortoiseshell, so soft blue-grey where her sister Coconut is brown and
 * black, and cream where Coconut is ginger. Big pink ears, faint forehead stripes, a cream patch over
 * one eye and on the other cheek, a pale line down to a pink nose, and a white chin.
 */
export const FIG_HEAD: Grid = [
  '.......K................K.......', // 0 ear tips
  '......K1K..............K1K......', // 1
  '......K1pK............Kp1K......', // 2 big pink ears
  '.....K11ppK..........Kpp11K.....', // 3
  '.....K11pp1KKKKKKKKKK1pp11K.....', // 4 top of head
  '.....K11112121221212144411K.....', // 5 faint forehead stripes, a cream patch over her left eye
  '....K1111112112211211444111K....', // 6
  '....K1211111111331111111121K....', // 7 eyes start; a pale line down the nose
  '....K1111111111331111111111K....', // 8
  '...K121111111113311111111121K...', // 9 round cheeks
  '...K112111111113311111111211K...', // 10
  '...K144111111113311111111121K...', // 11 a cream patch on her right cheek
  '...K114411111113311111111211K...', // 12
  '...K121111111133331111111121K...', // 13
  '....K1211111333333331111121K....', // 14
  '.....K113333wwwPPwww333311K.....', // 15 pink nose, pale muzzle
  '..wwwwK1333wwwwPPwwww3331Kwwww..', // 16 whiskers
  '.......K133wwwWKKWwww331K.......', // 17 mouth
  '........K1wwwWKwwKWwww1K........', // 18
  '.........K1wWWWWWWWWw1K.........', // 19 white chin
  '..........KKKKKKKKKKKK..........', // 20 jaw line
];

/**
 * Sitting, front-facing: blue-grey with faint stripes and cream on her chest, her haunches and her tail tip.
 */
export const FIG_SIT_BODY: Grid = [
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
  '........K11111111111111K........', // 17
  '.......K1221444444441221K...KK..', // 18
  '.......K1112554444552111K..K55K.', // 19
  '.......K2111445555441112K..K55K.', // 20
  '......K112214444444412211K..K11K', // 21
  '......K111K111K11K111K111K..K22K', // 22
  '......K211K222K11K222K112K..K11K', // 23
  '.....K4541K111K11K111K1121K.K22K', // 24
  '.....K4451K222K11K222K1211KK11K.', // 25
  '....K45442K111K11K111K54451K22K.', // 26
  '....K44541K222K11K222K4454K11K..', // 27
  '....K11121K111K11K111K4544K2K...', // 28
  '....K21111K1K1KKKK1K1K1111KK....', // 29
  '.....KKKKKKKKKKKKKKKKKKKKKK.....', // 30
  '................................', // 31
];

/**
 * Loaf: blue-grey with cream across her chest and patches on her shoulders. The head sits FIG_LOAF_HEAD_Y rows lower.
 */
export const FIG_LOAF_BODY: Grid = [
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
  '..KK111111111111111111444444KK..', // 16
  '.K1121111111111111111144444541K.', // 17
  '.K4544511111111111111144454451K.', // 18
  'K154454111111111111111444454421K', // 19
  'K145445111111111111111111211211K', // 20
  'K244544111111111111111111112112K', // 21
  'K121121111111111111111111121121K', // 22
  'K112112114444444444444411211211K', // 23
  'K211211114455444444554411112112K', // 24
  'K121111114544554455445414444451K', // 25
  'K112111KKKKK11111111KKKKK444541K', // 26
  '.K2112K11111K111111K11114K5445K.', // 27
  '..K121K1K1K1K111111K1K1K1K121K..', // 28
  '...KKKKKKKKKKKKKKKKKKKKKKKKKK...', // 29
  '................................', // 30
  '................................', // 31
];

export const FIG_LOAF_HEAD_Y = 4;

/**
 * Her blue and magenta harness for going outside: a magenta strap round the neck and chest, a blue pad
 * between, and her blue cord running down to the floor and off to the side.
 */
export const FIG_HARNESS: Grid = [
  ...EMPTY_ROWS(21),
  '.........77777777777777.........', // 21
  '.............7SSSS7.............', // 22
  '.............7SWWS7.............', // 23
  '.............7SSSS7.............', // 24
  '........7777777777777777........', // 25
  '........................U.......', // 26
  '.........................S......', // 27
  '..........................U.....', // 28
  '...........................S....', // 29
  '............................U...', // 30
  '.............................SUS', // 31
];

/**
 * The blue plaid bow tie from her bear costume.
 */
export const FIG_BOW_TIE: Grid = [
  ...EMPTY_ROWS(21),
  '...........UUSUKKUSUU...........', // 21
  '...........USUUKKUUSU...........', // 22
];

/**
 * The fuzzy orange pumpkin costume: a green leaf at the collar and a jack-o-lantern grin.
 */
export const FIG_PUMPKIN: Grid = [
  ...EMPTY_ROWS(21),
  '.......6666666FFFF6666666.......', // 21
  '.......66666666Ff66666666.......', // 22
  '.......66KKK66666666KKK66.......', // 23
  '......6666.666.66.666.6666......', // 24
  '......6666.666.66.666.6666......', // 25
  '.....66666.666.66.666.66666.....', // 26
  '.....66666............66666.....', // 27
];

/**
 * The butterfly she hunts, 7 by 5, in her blue and magenta.
 */
export const FIG_BUTTERFLY: Grid = [
  'UU...UU', // 0
  'USU.USU', // 1
  '.UUKUU.', // 2
  '.7S.S7.', // 3
  '..7.7..', // 4
];
