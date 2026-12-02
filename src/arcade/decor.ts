// Fashion decor for Lemon's Arcade, drawn in code: a dressing-room mirror with bulbs, a clothes
// rail, a handbag and a sparkle. Ornaments only, so they are always hidden from screen readers.
import { Painter, type ColorSprite } from './pixels';

const INK = '#5c1f43';
const PINK = '#f08cb6';
const PINK_DARK = '#c9658f';
const PINK_LIGHT = '#ffc3dc';
const GOLD = '#f8de72';
const GOLD_DARK = '#d1a534';
const SILVER = '#d4d8e2';
const SILVER_DARK = '#9aa0b0';
const GLASS = '#cfe8fb';
const GLASS_SHINE = '#ffffff';

/** A dressing-room mirror: a pink frame with warm bulbs all round it, on a little foot. */
export function mirrorSprite(): ColorSprite {
  const p = new Painter(22, 28);
  p.box(0, 0, 22, 24, PINK, INK);
  p.rect(1, 22, 20, 1, PINK_DARK);
  p.rect(4, 4, 14, 16, INK).rect(5, 5, 12, 14, GLASS);
  // Two streaks of shine across the glass.
  for (let i = 0; i < 5; i++) p.set(7 + i, 11 - i, GLASS_SHINE).set(10 + i, 14 - i, GLASS_SHINE);
  // Bulbs along the top, bottom and sides of the frame.
  for (let x = 3; x <= 18; x += 5) p.set(x, 2, GOLD).set(x, 21, GOLD);
  for (let y = 6; y <= 18; y += 4) p.set(2, y, GOLD).set(19, y, GOLD);
  p.rect(9, 24, 4, 2, PINK_DARK).box(5, 26, 12, 2, PINK, INK);
  return p.done();
}

const GARMENTS = [
  { x: 5, length: 14, fill: '#f08cb6', shade: '#c9658f' },
  { x: 12, length: 9, fill: '#8fb6e6', shade: '#5a86c2' },
  { x: 19, length: 17, fill: '#f8de72', shade: '#d1a534' },
  { x: 26, length: 11, fill: '#b78be0', shade: '#8659b5' },
] as const;

/** A clothes rail on two legs with four things hanging from it. */
export function clothesRailSprite(): ColorSprite {
  const p = new Painter(36, 28);
  p.rect(1, 2, 34, 1, SILVER).rect(1, 3, 34, 1, SILVER_DARK);
  for (const x of [2, 33]) p.rect(x, 3, 1, 23, SILVER_DARK).rect(x - 1, 26, 3, 1, INK);
  for (const { x, length, fill, shade } of GARMENTS) {
    // The hanger hook, the shoulders, then the cloth.
    p.set(x + 2, 3, INK).set(x + 2, 4, INK);
    p.rect(x + 1, 5, 3, 1, INK).rect(x, 6, 5, 1, INK);
    p.rect(x, 7, 5, length, fill).rect(x + 4, 7, 1, length, shade).rect(x, 6 + length, 5, 1, shade);
    p.rect(x - 1, 7, 1, length, INK).rect(x + 5, 7, 1, length, INK).rect(x, 7 + length, 5, 1, INK);
  }
  return p.done();
}

const HANDBAG = [
  '....KKKKKK....',
  '...K......K...',
  '..K........K..',
  '..K........K..',
  '.KKKKKKKKKKKK.',
  'KhhhhhhhhhhhhK',
  'KhjjhhhhhhhhhK',
  'KhhhhhGGhhhhhK',
  'KhhhhhGghhhhhK',
  'KhhhhhhhhhhhhK',
  'KihhhhhhhhhhiK',
  'KiiiiiiiiiiiiK',
  '.KKKKKKKKKKKK.',
];

export function handbagSprite(): ColorSprite {
  return new Painter(14, 13)
    .stamp(HANDBAG, 0, 0, { K: INK, h: PINK, i: PINK_DARK, j: PINK_LIGHT, G: GOLD, g: GOLD_DARK })
    .done();
}

const SPARKLE = ['...W...', '...W...', '..WYW..', 'WWYYYWW', '..WYW..', '...W...', '...W...'];

/** A four-pointed sparkle. */
export function sparkleSprite(color = GOLD): ColorSprite {
  return new Painter(7, 7).stamp(SPARKLE, 0, 0, { W: '#ffffff', Y: color }).done();
}
