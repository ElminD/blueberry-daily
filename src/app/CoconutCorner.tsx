// Coconut's spot on the home screen. She is the biggest of the three cats, so she is drawn a size
// up. Tap her to change her look: her pink cowboy hat, her finger-trap toy in her mouth (red and
// white, or orange), or both. The look is remembered with the other cats' outfits.
import { useMemo, useState } from 'react';
import { PixelImage, coconutLabel, composeCoconut, type CoconutOptions } from '../sprites';
import { Text } from '../ui';
import { COCONUT_LOOKS, loadWorn, next, saveWorn, type CoconutLook } from './wardrobeStore';
import './CoconutCorner.css';

/** What each look is called under her. */
export const COCONUT_LOOK_WORDS: Readonly<Record<CoconutLook, string>> = {
  none: 'Just Coconut',
  toy: 'With her finger trap',
  hat: 'Pink cowboy hat',
  'hat-toy': 'Hat and finger trap',
  'toy-orange': 'With her orange finger trap',
  'hat-toy-orange': 'Hat and orange finger trap',
};

/** The sprite options for a look. */
export function coconutLookOptions(look: CoconutLook): CoconutOptions {
  return {
    pose: 'sit',
    reaction: look === 'none' ? 'calm' : 'wide-eyed',
    hat: look.startsWith('hat'),
    toy: look.includes('toy') ? (look.endsWith('orange') ? 'orange' : 'red') : undefined,
  };
}

export function CoconutCorner() {
  const [look, setLook] = useState<CoconutLook>(() => loadWorn().coconut);
  const options = useMemo(() => coconutLookOptions(look), [look]);
  const sprite = useMemo(() => composeCoconut(options), [options]);
  const change = () => {
    const updated = next(COCONUT_LOOKS, look, 1);
    setLook(updated);
    // Read the others fresh, so a change made elsewhere since this screen opened is kept.
    saveWorn({ ...loadWorn(), coconut: updated });
  };
  return (
    <div className="coconut-corner">
      <button type="button" className="coconut-corner__tap" aria-label="Change Coconut's look" data-look={look} onClick={change}>
        <PixelImage sprite={sprite} scale={4} label={coconutLabel(options)} />
      </button>
      <div aria-live="polite">
        <Text size="sm" center>
          {COCONUT_LOOK_WORDS[look]}
        </Text>
      </div>
      <Text size="sm" muted center>
        Tap Coconut to dress her
      </Text>
    </div>
  );
}
