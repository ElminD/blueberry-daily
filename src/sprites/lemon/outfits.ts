import type { Grid } from '../compose';

/**
 * Lemon's outfits, drawn on the 32x32 canvas of her sit pose. Her sitting body has Blueberry's
 * shape, so his tie (src/sprites/blueberry/outfits.ts) fits her as it is. Her head is wider than
 * his, so anything round the neck stays clear of it.
 */

const EMPTY_ROWS = (n: number): string[] => Array.from({ length: n }, () => '.'.repeat(32));

/** Photo 03: a red bandana with white lettering, knotted round the neck, the point down the chest. */
export const LEMON_BANDANA: Grid = [
  ...EMPTY_ROWS(21),
  '.......rRRRRRRRRRRRRRRRRr.......', // 21 round the neck under her chin
  '........RRWRWRRRRRRWRWRR........', // 22 white lettering
  '.........RRRWWRWWRWWRRR.........',
  '..........rRRRRRRRRRRr..........', // 24 the point down her chest
  '...........rRRRRRRRRr...........',
  '............rRRRRRRr............',
  '..............rRRr..............',
];

/** Photos 02 and 10: the pink hoodie. The hood bunches either side of her round face. */
export const LEMON_HOODIE: Grid = [
  ...EMPTY_ROWS(17),
  '......i..................i......', // 17 hood, clear of her cheeks
  '......ih................hi......',
  '......ihh..............hhi......',
  '......ihhh............hhhi......',
  '......ihhhhhhhhhhhhhhhhhhi......', // 21 neckline
  '......ihhjhhhhhhhhhhhhjhhi......',
  '......ihhihhhhhhhhhhhhihhi......',
  '......ihhh.hhh.hh.hhh.hhhi......', // 24 sleeves over the front legs
  '.....ihhhh.hhh.hh.hhh.hhhhi.....',
  '.....iiiii.iii.hh.iii.iiiii.....', // 26 cuffs
  '.....iiiii............iiiii.....', // 27 hem
];

/**
 * Photos 06 and 07: the pink cowboy hat with a silver star and a tinsel hatband. It sits high on
 * her head, with her ear tips poking out either side of the crown and the brim curling up.
 */
export const LEMON_COWBOY_HAT: Grid = [
  '..........KKKKKKKKKKKK..........', // 0 crown
  '..........KhhhhllhhhhK..........', // 1 silver star
  '..........KhhhllllhhhK..........',
  '.KK.......KlhlhlhlhlhK.......KK.', // 3 tinsel hatband, brim tips curl up
  '.KhKKKKKKKKhhhhhhhhhhKKKKKKKKhK.',
  '..KhhhhhhhhhhhhhhhhhhhhhhhhhhK..', // 5 brim
  '...KiiiiiiiiiiiiiiiiiiiiiiiiK...', // 6 shade under the brim
];
