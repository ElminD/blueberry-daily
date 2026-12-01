import type { Grid } from '../compose';

// Lemon's grids. The head is drawn by hand from her photos; the bodies are Blueberry's
// body shapes (src/sprites/blueberry/bodies.ts) recolored as a tortoiseshell. Edit them directly.
/**
 * Lemon's front-facing head, 32 wide and 21 tall, in the same frame as Blueberry's HEAD so
 * his eye layers (src/sprites/blueberry/reactions.ts) fit her too. The eye areas are left as fur.
 *
 * Drawn from photos 05, 07 and 11 in photos-inbox/lemon. What makes it her: a round face,
 * wider at the cheeks than Blueberry's, a split tortoiseshell face (a ginger blaze from the
 * forehead down over her right side, the viewer's left, and solid black on the other side),
 * a black stripe down the nose, a nose that is half pink and half ginger, a ginger muzzle on
 * the blaze side and a dark chin.
 */
export const LEMON_HEAD: Grid = [
  '.......K................K.......', // 0 ear tips
  '......KmK..............KmK......', // 1
  '......KmpK............KpmK......', // 2
  '.....KmmppK..........KppmmK.....', // 3
  '.....KmmppmKKKKKKKKKKmppmmK.....', // 4 top of head
  '.....KmmmmmmdgogdmmmmmmmmmK.....', // 5 ginger blaze starts on the forehead
  '....KmmdmgdgoogdmmmmmmmmmmmK....', // 6 eyes start
  '....KmdgdgggdgogmmmmmmmmMmmK....', // 7
  '....KmmgdgdgggggmmmmmmmmmMmK....', // 8 blaze meets the black nose stripe
  '...KmdmgdgggdgggmmmmmmmmMmmmK...', // 9 round cheeks, mottled ginger on her right
  '...KmgddgggdgggdmmmmmmmmmMmmK...', // 10
  '...KmmgdgdgggdggmmmmmmmmmmMmK...', // 11
  '...KmdggggggdggdmmmmmmmmmmmmK...', // 12
  '...KmmdgdggggdggmmmmmmmmmmmmK...', // 13
  '....KmdggdgggdggmmmmmmmmmmmK....', // 14
  '.....KmdgdggoooPPPMMmmmmmmK.....', // 15 nose: half ginger, half pink
  '..wwwwKdgdgooooPPmMMMmmmmKwwww..', // 16 whiskers
  '.......KdggooooKKmmmmmmmK.......', // 17 mouth
  '........KgdoooKomKmmmmmK........', // 18
  '.........KdggdgdmmmmmmK.........', // 19 chin, ginger on her right
  '..........KKKKKKKKKKKK..........', // 20 jaw line
];

/**
 * Sitting, front-facing: Blueberry's sitting shape in her near-black coat, with a ginger ruff
 * round the chin, a ginger patch on the viewer's-left haunch, a ginger tail tip and one pale toe
 * (photo 07).
 */
export const LEMON_SIT_BODY: Grid = [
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
  '........KmmmmmmmmmmmmmmK........', // 17
  '.......KmMMmmmmmmmmmmMMmK...KK..', // 18
  '.......KmggdddggggdddggmK..KddK.', // 19
  '.......KMgggggddddgggggMK..KddK.', // 20
  '......KmmddgoooooooogddmmK..KmmK', // 21
  '......KmmgKgggKggKgggKgmmK..KMMK', // 22
  '......KMmmKMMMKmmKMMMKmmMK..KmmK', // 23
  '.....KgdgmKmmmKmmKmmmKmmMmK.KMMK', // 24
  '.....KggdmKMMMKmmKMMMKmMmmKKmmK.', // 25
  '....KgdggMKmmmKmmKmmmKMmmMmKMMK.', // 26
  '....KggdgmKMMMKmmKMMMKmmMmKmmK..', // 27
  '....KmmmMmKmmmKmmKmmmKmMmmKMK...', // 28
  '....KMmmmmKoKmKKKKmKmKmmmmKK....', // 29
  '.....KKKKKKKKKKKKKKKKKKKKKK.....', // 30
  '................................', // 31
];

/**
 * Loaf (photo 05): a dark back with brindle and a ginger chest under the chin. The head sits in
 * front of it, lowered by LEMON_LOAF_HEAD_Y rows.
 */
export const LEMON_LOAF_BODY: Grid = [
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
  '..KKmmmmmmmmmmmmmmmmmmmmmmmmKK..', // 16
  '.KmmMmmmmmmmmmmmmmmmmmmmgggdgmK.', // 17
  '.KmMmmMmmmmmmmmmmmmmmmmmgdggdmK.', // 18
  'KmdggdmmmmmmmmmmmmmmmmmmggdggMmK', // 19
  'KmgdggMmmmmmmmmmmmmmmmmmmMmmMmmK', // 20
  'KMggdgmmmmmmmmmmmmmmmmmmmmmMmmMK', // 21
  'KmdggdmmmmmmmmmmmmmmmmmmmmMmmMmK', // 22
  'KmmMmmMmmmmmmmmmmmmmmmmmmMmmMmmK', // 23
  'KMmmMmmmmmgddooooooddgmmmmmMmmMK', // 24
  'KmMmmmmmmmdggddggddggdmmmmmmmMmK', // 25
  'KmmMmmmKKKKKmmmmmmmmKKKKKmmmMmmK', // 26
  '.KMmmMKmmmmmKmmmmmmKmmmmmKMmmMK.', // 27
  '..KmMmKmKmKmKmmmmmmKmKmKmKmMmK..', // 28
  '...KKKKKKKKKKKKKKKKKKKKKKKKKK...', // 29
  '................................', // 30
  '................................', // 31
];

export const LEMON_LOAF_HEAD_Y = 4;

/**
 * Curled asleep: a dark curl with a ginger patch across the back and a ginger-flecked tail.
 * LEMON_SLEEPING_HEAD rests on the right, at LEMON_CURLED_HEAD_X and LEMON_CURLED_HEAD_Y.
 */
export const LEMON_SLEEP_CURLED: Grid = [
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
  '......KKoooggMMMMMMMKK..........', // 11
  '....KKgoooodgmmMmmmMMMKK........', // 12
  '...KMggdgggdgmmMmmmMmmMMK.......', // 13
  '..KMmggdgggdgmmMmmmMmmmMMK......', // 14
  '..KmMgggdgggdmmmMmmmMmmmMK......', // 15
  '.KmmMgggdgggdmmmMmmmMmmmMmK.....', // 16
  '.KmmMmmmMmmmmmmmmmmmMmmmMmK.....', // 17
  '.KmmMmmmMmmmmmmmmmmmMmmmMmK.....', // 18
  '.KmmMmmmMmmmmmmmmmmmMmmmMmK.....', // 19
  '.KmmMmmmMmmmmmmmmmmmMmmmMmK.....', // 20
  '.KmmMmmmMmmmmmmmmmmmMmmmMmK.....', // 21
  '.KmmMmmmMmmmMmmmMmmmMmmmMmK.....', // 22
  '..KmMmmmMmmmMmmmMmmmMmmmMK......', // 23
  '..KKKKKMmmmMmmmMmmKKKKKMmK......', // 24
  '.KgddggKKKKKKKKKKKmKmKmKK.......', // 25
  '.KdggddggdMmmddgddKKKKKK........', // 26
  '..KKggddggMMmgddgdMMKK..........', // 27
  '....KKKKKKKKKKKKKKKK............', // 28
  '................................', // 29
  '................................', // 30
  '................................', // 31
];

/**
 * The sleeping head, 16 wide: her split face with the ginger blaze on the viewer's left, the
 * black nose stripe, eyes closed.
 */
export const LEMON_SLEEPING_HEAD: Grid = [
  '.K............K.', // 0
  'KmK..........KmK', // 1
  'KpmK........KmpK', // 2
  'KppmKKKKKKKKmppK', // 3
  'KggggdgMMmMmmmmK', // 4
  'KggggggMMmmmmmmK', // 5
  'KdgggggggmmmmmMK', // 6
  'KgKgggKggKmmmKmK', // 7
  'KdgKKKgggmKKKmMK', // 8
  '.KggoooggMMMMmK.', // 9
  '.KggooPPPPdMmmK.', // 10
  'wwwKMggPPddMKwww', // 11
  '...KdggKKdddK...', // 12
  '....KgggdddK....', // 13
  '.....KggddK.....', // 14
  '......KKKK......', // 15
];

export const LEMON_CURLED_HEAD_X = 15;
export const LEMON_CURLED_HEAD_Y = 9;
