import type { Grid } from '../compose';

/**
 * Body grids for the poses. Base grids are drawn on the full 32x32 canvas so their rows
 * line up with the head; smaller overlays say where they go.
 */

/**
 * Sitting, front-facing (photos 3, 9, 13). Striped chest, tawny belly between striped
 * front legs, dark paws, striped tail with a dark tip curling up on the right.
 * Rows 0 to 17 are covered by the head.
 */
export const SIT_BODY: Grid = [
  '................................', // 0
  '................................',
  '................................',
  '................................',
  '................................',
  '................................', // 5
  '................................',
  '................................',
  '................................',
  '................................',
  '................................', // 10
  '................................',
  '................................',
  '................................',
  '................................',
  '................................', // 15
  '................................',
  '................................',
  '........KGGGGGGGGGGGGGGK....KK..', // 18 chest
  '........KDDDGGGGGGGGDDDK...KDDK.', // 19 tail tip
  '.......KGGGGGGTTTTGGGGGGK..KDDK.', // 20 tawny belly
  '.......KDDDGGGTTTTGGGDDDK..KGGK.', // 21
  '......KGGGKGGGTTTTGGGKGGGK.KDDK.', // 22 legs and haunches
  '......KDDGKDDDTTTTDDDKGDDK.KGGK.', // 23
  '......KGDDKGGGtTTtGGGKDDGK.KGDK.', // 24
  '.....KGGGDKDDDtTTtDDDKDGGGKGDK..', // 25
  '.....KDDGGKGGGKttKGGGKGGDDKDGK..', // 26
  '.....KGDDGKGGGKttKGGGKGDDGKGDK..', // 27
  '.....KGGDDKDDDKttKDDDKDDGGKDK...', // 28 paws
  '.....KGGGGKDKDKKKKDKDKGGGGKK....', // 29 toes
  '......KKKKKKKKKKKKKKKKKKKKK.....', // 30
  '................................', // 31
];

/**
 * Begging (photo 3): the viewer's-left front paw raised in front of the chest, pads showing.
 * Drawn over the head, starting at BEG_PAW_Y. Below the forearm it repaints the spot where
 * the leg used to stand.
 */
export const BEG_PAW: Grid = [
  '........KKKKK', // 15 raised paw, toes up
  '.......KLKLKLK',
  '.......KLLLLLK',
  '.......KLLLLLK',
  '........KLLLK',
  '.........KGGK', // 20 forearm
  '.........KDDK',
  '.........KGGK',
  '..........KDDK',
  '...........GGG', // 24 where the leg was
  '...........DDD',
  '...........GGG',
  '...........GGG',
  '...........DDD',
  '...........GGG',
];
export const BEG_PAW_Y = 15;

/**
 * Loaf (photo 13): a rounded body with the paws tucked under, seen from the front.
 * The head sits on top of it, lowered by LOAF_HEAD_Y rows.
 */
export const LOAF_BODY: Grid = [
  '................................', // 0
  '................................',
  '................................',
  '................................',
  '................................',
  '................................', // 5
  '................................',
  '................................',
  '................................',
  '................................',
  '................................', // 10
  '.......KKKKKKKKKKKKKKKKKK.......', // 11 back, behind the head
  '.....KKGGGGGGGGGGGGGGGGGGKK.....',
  '...KKGGGGGGGGGGGGGGGGGGGGGGKK...',
  '..KGGGGGGGGGGGGGGGGGGGGGGGGGGK..',
  '.KGDGGGGGGGGGGGGGGGGGGGGGGGGDGK.', // 15
  '.KDGGGGGGGGGGGGGGGGGGGGGGGGGGDK.',
  '.KGDGGGGGGGGGGGGGGGGGGGGGGGGDGK.',
  '.KGGDGGGGGGGGGGGGGGGGGGGGGGDGGK.',
  '.KGDGGGGGGGGGGGGGGGGGGGGGGGGDGK.',
  '.KDGGGGGGGGGGGGGGGGGGGGGGGGGGDK.', // 20
  '.KGDGGGGGGGGGGGGGGGGGGGGGGGGDGK.',
  '.KGGDGGDDDGGGGGGGGGGGGDDDGGDGGK.', // 22 chest stripes under the chin
  '.KGDGGGGGDDGGGGGGGGGGDDGGGGGDGK.',
  '.KDGGGDDGGGGGGGGGGGGGGGGDDGGGDK.',
  '.KGDGGGGDDDGGGGGGGGGGDDDGGGGDGK.', // 25
  '.KGGDGKKKKKKGGGGGGGGKKKKKKGDGGK.', // 26 tucked paws
  '.KGDGKDDDDDDKGGGGGGKDDDDDDKGDGK.',
  '..KGGKDKDKDDKGGGGGGKDDKDKDKGGK..',
  '...KKKKKKKKKKKKKKKKKKKKKKKKKK...', // 29
  '................................', // 30
  '................................',
];

/** How far down the head sits in the loaf pose. */
export const LOAF_HEAD_Y = 4;

/** Replaces the head's jaw line in the loaf pose so the chin flows into the chest. */
export const LOAF_CHIN: Grid = ['......KKKGGGGWWWWWWGGGGKKK......'];

/**
 * Curled asleep (photo 16): body curled on the left, head resting on the right with
 * closed eyes, paws tucked under the chin and the striped tail wrapped along the front.
 */
export const SLEEP_CURLED: Grid = [
  '................................', // 0
  '................................',
  '................................',
  '................................',
  '................................',
  '................................', // 5
  '................................',
  '................................',
  '................................',
  '................K..........K....', // 9  ear tips
  '...............KpK........KpK...', // 10
  '...............KGpKKKKKKKKpGK...', // 11
  '..........KKKKKKGGGDGDDGDGGGK...', // 12 back, forehead M
  '.......KKKGGDGGKGGGGDGGDGGGGK...', // 13 stripes radiate from the curl
  '.....KKGDGGGDGGKGKGGKGGKGGKGK...', // 14 closed eyes
  '....KGDGGDGGDGGKGGKKGGGGKKGGK...', // 15
  '...KGGGDGGDGGGGKDGGGKPPKGGGDK...', // 16 nose
  '..KDGGGGDGGGGGGKGGWWWKKWWWGGK...', // 17 muzzle
  '..KGDGGGGGGGGGGKGGWWWKKWWWGGKWWW', // 18 mouth, whiskers
  '..KDDDGGGGGGGGGGKGGWKWWKWGGK.ww.', // 19
  '.KGGGGGGGGGGGGGGGKKGWWWWGKKGK...', // 20 chin
  '..KGGDGGGGGGGGGGGGGKKKKKKGGK....', // 21
  '..KGDGGGGGGGGGGGGKKKKGKKKKGK....', // 22 paws under the chin
  '..KDGGGGGGGGGGGGGKLLKGKLLKGK....', // 23
  '...KGGGDGGGGDGGGGKKKKDKKKKK.....', // 24
  '....KKKKKKKKKKKKKKKKKKKDDK......', // 25 tail wrapped in front, dark tip
  '....KGGDDGGDDGGDDGGDDDDKK.......', // 26
  '...KGGDDGGDDGGDDGGDDDDDK........', // 27
  '....KKKKKKKKKKKKKKKKKKK.........', // 28
  '................................',
  '................................', // 30
  '................................',
];

/**
 * Head for the belly-up pose, drawn upright with closed eyes, 16 wide.
 * The pose flips it upside down, the way he sleeps in photo 11.
 */
export const SMALL_SLEEPING_HEAD: Grid = [
  '.K............K.',
  'KpK..........KpK',
  'KppKKKKKKKKKKppK',
  'KGGGGDDGGDDGGGGK',
  'KGGGGGDGGDGGGGGK',
  'KGKGGKGGGGKGGKGK',
  'KGGKKGGGGGGKKGGK',
  'KDGGGGKPPKGGGGDK',
  'KGGGWWWKKWWWGGGK',
  'KDGWWWKWWKWWWGDK',
  '.KGGWWWWWWWWGGK.',
  '..KKGWWWWWWGKK..',
  '....KKKKKKKK....',
];
export const SMALL_HEAD_X = 8;
export const SMALL_HEAD_Y = 18;

/**
 * Belly up asleep (photo 11): on his back, tawny belly up, hind paws in the air and front
 * paws curled beside the upside-down head. The head goes over the bottom.
 */
export const BELLY_UP_BODY: Grid = [
  '................................', // 0
  '........KKK..........KKK........', // 1  hind paws up
  '.......KDDDK........KDDDK.......',
  '.......KDKDK........KDKDK.......',
  '........KGDK........KDGK........',
  '......KKKGGKKKKKKKKKKGGKKK......', // 5
  '.....KDDDGGGGGGGGGGGGGGDDDK.....',
  '.....KGGGGGTTTTTTTTTTGGGGGK.....',
  '....KDDDGTTTTTTTTTTTTTTGDDDK....', // 8  belly, striped sides
  '....KGGGTTTTTTTTTTTTTTTTGGGK....',
  '....KDDGTTTTTTTTTTTTTTTTGDDK.KK.', // 10 tail tip
  '....KGGGTTTTTTTTTTTTTTTTGGGKKDDK',
  '....KDDDGTTTTTTTTTTTTTTGDDDKGGK.',
  '....KGGGGtTTTTTTTTTTTTtGGGGKDK..',
  '.....KDDDGtTTTTTTTTTTtGDDDKK....',
  '.....KGGGGGttTTTTTTttGGGGGK.....', // 15
  '...KKKDDDDGGGTTTTTTGGGDDDDKKK...', // 16 front paws
  '..KDDDKGGGGGGGGGGGGGGGGGGKDDDK..',
  '..KDKDKGGGGGGGGGGGGGGGGGGKDKDK..',
  '...KKKKGGGGGGGGGGGGGGGGGGKKKK...',
  '.......KGGGGGGGGGGGGGGGGK.......', // 20
  '........KKKKKKKKKKKKKKKK........',
  '................................',
  '................................',
  '................................',
  '................................', // 25
  '................................',
  '................................',
  '................................',
  '................................',
  '................................', // 30
  '................................',
];
