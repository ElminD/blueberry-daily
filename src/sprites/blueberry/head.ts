import type { Grid } from '../compose';

/**
 * Blueberry's front-facing head, 32 wide and 21 tall, shared by the sit, beg and loaf poses.
 * The eye areas are left as plain fur: the face reaction layers draw the eyes and mouth.
 *
 * Drawn from photos 1, 5, 6 and 13. What makes it him: a narrow, wedge-shaped face
 * (22 pixels at the cheeks, tapering to a small white chin), big upright ears on the
 * top corners, a long warm-brown nose bridge down to a brick-pink nose, thin forehead
 * "M" stripes, cheek stripes, pale rims under the eyes and a white muzzle and chin.
 */
export const HEAD: Grid = [
  '.......K................K.......', // 0  ear tips
  '......KGK..............KGK......', // 1
  '......KLpK............KpLK......', // 2
  '......KGppK..........KppGK......', // 3
  '......KGppGKKKKKKKKKKGppGK......', // 4  top of head
  '......KGGGGDGDGDDGDGDGGGGK......', // 5  forehead M
  '......KGGGGGDGGDDGGDGGGGGK......', // 6
  '......KGGGGGGGGGGGGGGGGGGK......', // 7  eyes start
  '......KGGGGGGGGAAGGGGGGGGK......', // 8  nose bridge
  '.....KDGGGGGGGGAAGGGGGGGGDK.....', // 9  cheeks, cheek stripes
  '.....KGDGGGGGGGAAGGGGGGGDGK.....', // 10
  '.....KDDGGGGGGGAAGGGGGGGDDK.....', // 11
  '.....KGGGGGGGGGAAGGGGGGGGGK.....', // 12
  '.....KDDGGGGGGAAAAGGGGGGDDK.....', // 13
  '......KDGLLLGLAAAALGLLLGDK......', // 14 pale rims under the eyes
  '.......KGGLLwwPPPPwwLLGGK.......', // 15 nose, pale whisker pads
  '...wwwwwKGLwwwwPPwwwwLGKwwwww...', // 16 whiskers
  '.........KLwwwWKKWwwwLK.........', // 17 mouth
  '..........KwwWKwwKWwwK..........', // 18
  '...........KwWWWWWWwK...........', // 19 chin
  '............KKKKKKKK............', // 20 jaw line
];
