import type { Grid } from '../compose';

/**
 * Blueberry's front-facing head, 32 wide and 18 tall, shared by the sit, beg and loaf poses.
 * The eye areas are left as plain fur: the face reaction layers draw the eyes and mouth.
 *
 * Drawn from photos 1, 3, 6 and 13: forehead "M" stripes, cheek stripes,
 * brick-pink nose with a dark outline, white muzzle and chin, long white whiskers.
 */
export const HEAD: Grid = [
  '................................', // 0
  '.......K................K.......', // 1  ear tips
  '......KGK..............KGK......', // 2
  '......KppK............KppK......', // 3
  '.....KGppGKKKKKKKKKKKKGppGK.....', // 4  top of head
  '.....KGpGGGGDDGGGGDDGGGGpGK.....', // 5  forehead M
  '....KGGGGGGGDGDGGDGDGGGGGGGK....', // 6
  '....KGGGGGGGDGGDDGGDGGGGGGGK....', // 7
  '....KGGGGGGGDGGGGGGDGGGGGGGK....', // 8
  '...KGGGGGGGGGGGGGGGGGGGGGGGGK...', // 9
  '...KGGGGGGGGGGKKKKGGGGGGGGGGK...', // 10 nose top outline
  '...KDDGGGGGGGKPPPPKGGGGGGGDDK...', // 11 nose, cheek stripes
  '.WWKGGGGGGGGWWKPPKWWGGGGGGGGKWW.', // 12 whiskers
  '...KDDGGGGGWWWWKKWWWWGGGGGDDK...', // 13 muzzle
  'wwwKGGGGGGGWWWWKKWWWWGGGGGGGKwww', // 14 mouth, whiskers
  '....KGGGGGGGWWKWWKWWGGGGGGGK....', // 15
  '.....KGGGGGGGGWWWWGGGGGGGGK.....', // 16 chin
  '......KKKKKKKKKKKKKKKKKKKK......', // 17 jaw line
];
