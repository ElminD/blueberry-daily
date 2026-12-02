// The small pictures on an order ticket and on the mix buttons: a lemon, a sugar cube, an ice cube
// and a pink sparkle.
import { sparkleSprite } from '../decor';
import { Painter, type ColorSprite } from '../pixels';

const LEMON = ['..KKKK..', '.KYYZYK.', 'KYYYYZYK', 'KYYYYYYK', 'KyYYYYYK', '.KyyYYK.', '..KKKK..'];
const CUBE = ['.KKKKK.', 'KWWWWWK', 'KWLLWwK', 'KWLWWwK', 'KWWWWwK', 'KwwwwwK', '.KKKKK.'];

export const ICONS: Readonly<Record<'lemon' | 'sugar' | 'ice' | 'pink', ColorSprite>> = {
  lemon: new Painter(8, 7).stamp(LEMON, 0, 0, { K: '#a37b2c', Y: '#f8de72', y: '#e5b948', Z: '#fff5c2' }).done(),
  sugar: new Painter(7, 7).stamp(CUBE, 0, 0, { K: '#8a7f9a', W: '#ffffff', L: '#ffffff', w: '#ddd5e6' }).done(),
  ice: new Painter(7, 7).stamp(CUBE, 0, 0, { K: '#4a7fb8', W: '#bfe2ff', L: '#ffffff', w: '#8fc4f0' }).done(),
  pink: sparkleSprite('#f08cb6'),
};
