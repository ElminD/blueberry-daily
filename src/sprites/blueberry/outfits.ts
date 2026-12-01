import type { Grid } from '../compose';

/** Outfit overlays, drawn on the 32x32 canvas of the sit pose (and the beg pose built on it). */

const EMPTY_ROWS = (n: number): string[] => Array.from({ length: n }, () => '.'.repeat(32));

/** Photo 1: navy tie with thin light blue diagonal stripes, knotted under the chin. */
export const TIE: Grid = [
  ...EMPTY_ROWS(21),
  '.............KNNNNK.............', // 21 knot
  '..............KnnK..............',
  '..............KNSK..............', // 23 blade
  '.............KNSNNK.............',
  '.............KSNNSK.............', // 25
  '.............KNNSNK.............',
  '.............KNSNNK.............',
  '.............KSNNnK.............',
  '..............KnnK..............', // 29 tip
  '...............KK...............',
];

/** Photo 6: red satin pajama shirt with white piping, white buttons and cuffed sleeves. */
export const PAJAMAS: Grid = [
  ...EMPTY_ROWS(21),
  '.......RRRRWWRRRRRRWWRRRR.......', // 21 collar
  '.......RRRRRWWRRRRWWRRRRR.......',
  '.......ROORRRRWRRWRRRROOR.......',
  '......RRRR.ROR.RW.ROR.RRRR......', // 24 sleeves over the front legs, placket
  '......rRRR.RRR.RR.RRR.RRRr......',
  '.....rRRRR.WWW.RW.WWW.RRRRr.....', // 26 cuffs, button
  '.....WWWWW............WWWWW.....', // 27 hem
];
