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

/**
 * Photo 08: the coral "CUTE" hoodie. The bunched hood shows either side of his chin, the
 * sleeves come down over the front legs with ribbed cuffs, and the lettering is a row of dots.
 */
export const HOODIE: Grid = [
  ...EMPTY_ROWS(17),
  '.......qa..............aq.......', // 17 hood behind the head
  '......qaa..............aaq......',
  '......qaaa............aaaq......',
  '......qaaaa..........aaaaq......',
  '......qaaaaaaaaaaaaaaaaaaq......', // 21 neckline
  '......qaaqaaaaaaaaaaaaqaaq......',
  '......qaaqaaaKaKaKaKaaqaaq......', // 23 "CUTE"
  '......qaaa.aaa.aa.aaa.aaaq......', // 24 sleeves over the front legs
  '.....qaaaa.aaa.aa.aaa.aaaaq.....',
  '.....qqqqq.qqq.aa.qqq.qqqqq.....', // 26 ribbed cuffs
  '.....qqqqq............qqqqq.....', // 27 hem
];

/** Photo 09: the red Christmas knit with a white diamond pattern, pompoms at the collar and white ribbing. */
export const SWEATER: Grid = [
  ...EMPTY_ROWS(21),
  '.......RRFWRRRRRRRRRRWFRR.......', // 21 collar with green and white pompoms
  '.......RRWRRRWRRRWRRRWRRR.......', // 22 diamond pattern
  '.......RWRWRWRWRWRWRWRWRR.......',
  '......RWRR.RWR.RR.RWR.RRWR......', // 24 sleeves
  '......rRRR.RRR.RR.RRR.RRRr......',
  '.....rWWWW.WWW.RR.WWW.WWWWr.....', // 26 white ribbed cuffs
  '.....WWWWW............WWWWW.....', // 27 hem
];
