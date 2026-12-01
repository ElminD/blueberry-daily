import type { Grid } from '../compose';

/**
 * Pixel fruit for the two cats' names: blueberries for Blueberry, lemons for Lemon.
 * Same format as the cat sprites (one palette character per pixel, '.' transparent),
 * but each grid is only as big as the fruit, about 12 to 16 pixels a side.
 */

/** One blueberry, seen a little from above: indigo skin, a dusty bloom and the star-shaped crown. */
export const BLUEBERRY: Grid = [
  '....Q.Q.Q....', // 0  crown tips
  '...QuQuQuQ...', // 1  crown
  '.QQUUQQQUUQQ.', // 2
  '.QUVHUUUUUUQ.', // 3  shine
  'QUVHHVUUUUUuQ', // 4
  'QUVHVUUUUUUuQ', // 5
  'QUVVUUUUUUUuQ', // 6  bloom
  'QUUVUUUUUUUuQ', // 7
  'QUUUUVUUUUuuQ', // 8
  '.QUUUUUUUuuQ.', // 9  shadow
  '.QuUUUUUuuuQ.', // 10
  '..QQuuuuuQQ..', // 11
  '....QQQQQ....', // 12
];

/** A smaller blueberry, used twice in the cluster. */
export const SMALL_BLUEBERRY: Grid = [
  '....Q.Q....', // 0  crown tips
  '...QuQuQ...', // 1
  '.QQUQQQUQQ.', // 2
  '.QVHUUUUUQ.', // 3
  'QUVHVUUUUuQ', // 4
  'QUVVUUUUUuQ', // 5
  'QUUUUUUUUuQ', // 6
  'QUUUUUUUuuQ', // 7
  '.QUUUUUuuQ.', // 8
  '.QQuuuuuQQ.', // 9
  '...QQQQQ...', // 10
];

/** The leaf on the blueberry cluster, its stem end at the bottom left. */
export const BLUEBERRY_LEAF: Grid = [
  '....XXX', // 0
  '..XXFFX', // 1
  '.XFFFfX', // 2
  'XFFffX.', // 3
  'XXXX...', // 4
];

/** A whole lemon lying on its side: soft yellow, pointed ends and a leaf by the stem. */
/** A half coconut: white flesh with a shaded hollow, in a hairy brown shell. 15 x 12. */
export const COCONUT: Grid = [
  '...bbbbbbbbb...', // 0  rim
  '.bbsssssssssbb.', // 1  white flesh
  'bssvvvvvvvvvssb', // 2  the hollow
  'bsvvvvvvvvvvvsb', // 3
  'bssvvvvvvvvvssb', // 4
  'bcssssssssssscb', // 5  flesh meets shell
  'bccbcccbcccbccb', // 6  hairy shell
  '.bcccbcccbcccb.', // 7
  '.bbcccbcccbccb.', // 8
  '..bcccbcccbcb..', // 9
  '...bbcccccbb...', // 10
  '.....bbbbb.....', // 11
];

/** A fig: a purple teardrop with a stem and a small leaf. 13 x 14. */
export const FIG: Grid = [
  '......XFF....', // 0  stem and leaf
  '.....kXk.....', // 1
  '.....kxk.....', // 2  neck
  '....kxxzk....', // 3
  '...kxxxzzk...', // 4
  '..kxxxxxzzk..', // 5
  '.kxxxxxxxzzk.', // 6
  '.kkxxxxxxxzk.', // 7
  'kkxxxxxxxxxzk', // 8  round bottom
  'kkxxxxxxxxxxk', // 9
  'kkkxxxxxxxxxk', // 10
  '.kkkxxxxxxxk.', // 11
  '..kkkkxxxkk..', // 12
  '...kkkkkkk...', // 13
];

export const LEMON: Grid = [
  '...........XXX..', // 0  leaf
  '.........XXFFFX.', // 1
  '........XFFFfX..', // 2
  '.....JJJXXJ.....', // 3  top of the lemon, stem
  '...JJYYYYYYJJ...', // 4
  '..JYYZZYYYYYYJ..', // 5  shine
  '..JYZZYYYYYyyJ..', // 6
  'JYYZYYYYYYYYyyyJ', // 7  pointed ends
  'JYYYYYYYYYYyyyyJ', // 8
  '..JYYYYYYYyyyJ..', // 9
  '..JyYYYYYYyyyJ..', // 10
  '...JJyyyyyyJJ...', // 11
  '.....JJJJJJ.....', // 12
];

/** A round lemon slice: rind, white pith, eight segments split by pale membranes. */
export const LEMON_SLICE: Grid = [
  '.....JJJJJ.....', // 0
  '...JJyyyyyJJ...', // 1  rind
  '..JyyWWWWWyyJ..', // 2  pith
  '.JyWYYYZYYYWyJ.', // 3
  '.JyWZYYZYYZWyJ.', // 4
  'JyWYYZYZYZYYWyJ', // 5  segments
  'JyWYYYZZZYYYWyJ', // 6
  'JyWZZZZWZZZZWyJ', // 7  center
  'JyWYYYZZZYYYWyJ', // 8
  'JyWYYZYZYZYYWyJ', // 9
  '.JyWZYYZYYZWyJ.', // 10
  '.JyWYYYZYYYWyJ.', // 11
  '..JyyWWWWWyyJ..', // 12
  '...JJyyyyyJJ...', // 13
  '.....JJJJJ.....', // 14
];
