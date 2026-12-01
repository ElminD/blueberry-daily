// Blueberry and Lemon on the home screen, each with arrows either side to try on their outfits.
// The last outfit each one wore is remembered on this phone; that is only a nicety, so if storage
// is unavailable they simply start out with no outfit.
import { useMemo, useState } from 'react';
import {
  LEMON_OUTFIT_NAMES,
  OUTFIT_NAMES,
  PixelImage,
  blueberryLabel,
  composeBlueberry,
  composeLemon,
  lemonLabel,
  type ComposedSprite,
} from '../sprites';
import { Button, Panel, Text } from '../ui';
import { browserStorage } from './storage';
import './Wardrobe.css';

export const WARDROBE_STORAGE_KEY = 'blueberry-daily:wardrobe';

/** What the outfit is called under each cat. */
export const OUTFIT_WORDS: Readonly<Record<string, string>> = {
  none: 'No outfit',
  tie: 'Tie',
  pajamas: 'Red pajamas',
  hoodie: 'Hoodie',
  sweater: 'Christmas sweater',
  bandana: 'Bandana',
  'cowboy-hat': 'Cowboy hat',
};

type CatId = 'blueberry' | 'lemon';

interface CatDefinition {
  readonly name: string;
  /** 'none' first, then each outfit in order. */
  readonly looks: readonly string[];
  readonly sprite: (look: string) => ComposedSprite;
  readonly label: (look: string) => string;
}

const outfitOf = <T extends string>(look: string) => (look === 'none' ? undefined : (look as T));

const CATS: Readonly<Record<CatId, CatDefinition>> = {
  blueberry: {
    name: 'Blueberry',
    looks: ['none', ...OUTFIT_NAMES],
    sprite: (look) =>
      composeBlueberry({
        pose: 'sit',
        reaction: 'calm',
        outfit: outfitOf(look),
      }),
    label: (look) => blueberryLabel({ pose: 'sit', reaction: 'calm', outfit: outfitOf(look) }),
  },
  lemon: {
    name: 'Lemon',
    looks: ['none', ...LEMON_OUTFIT_NAMES],
    sprite: (look) => composeLemon({ pose: 'sit', outfit: outfitOf(look) }),
    label: (look) => lemonLabel({ pose: 'sit', outfit: outfitOf(look) }),
  },
};

type Worn = Record<CatId, string>;

function loadWorn(): Worn {
  const worn: Worn = { blueberry: 'none', lemon: 'none' };
  try {
    const saved = JSON.parse(browserStorage()?.getItem(WARDROBE_STORAGE_KEY) ?? '{}') as Partial<Worn>;
    for (const id of Object.keys(CATS) as CatId[]) {
      if (typeof saved[id] === 'string' && CATS[id].looks.includes(saved[id])) worn[id] = saved[id];
    }
  } catch {
    // Unreadable or missing: start with no outfits.
  }
  return worn;
}

function saveWorn(worn: Worn) {
  try {
    browserStorage()?.setItem(WARDROBE_STORAGE_KEY, JSON.stringify(worn));
  } catch {
    // Not worth bothering her about; the choice just won't be remembered.
  }
}

export function Wardrobe() {
  const [worn, setWorn] = useState<Worn>(loadWorn);
  const change = (id: CatId, step: number) => {
    setWorn((current) => {
      const { looks } = CATS[id];
      const next = looks[(looks.indexOf(current[id]) + step + looks.length) % looks.length]!;
      const updated = { ...current, [id]: next };
      saveWorn(updated);
      return updated;
    });
  };
  return (
    <Panel className="wardrobe">
      <div className="wardrobe__cats">
        {(Object.keys(CATS) as CatId[]).map((id) => (
          <CatWithArrows key={id} cat={CATS[id]} look={worn[id]} onStep={(step) => change(id, step)} />
        ))}
      </div>
    </Panel>
  );
}

function CatWithArrows({ cat, look, onStep }: { cat: CatDefinition; look: string; onStep: (step: number) => void }) {
  const sprite = useMemo(() => cat.sprite(look), [cat, look]);
  return (
    <section className="wardrobe__cat" aria-label={cat.name}>
      <div className="wardrobe__row">
        <Button
          variant="secondary"
          className="wardrobe__arrow"
          aria-label={`${cat.name}: previous outfit`}
          onClick={() => onStep(-1)}
        >
          {'<'}
        </Button>
        <PixelImage sprite={sprite} scale={3} label={cat.label(look)} className="wardrobe__sprite" />
        <Button variant="secondary" className="wardrobe__arrow" aria-label={`${cat.name}: next outfit`} onClick={() => onStep(1)}>
          {'>'}
        </Button>
      </div>
      <div aria-live="polite">
        <Text size="sm" center>
          {OUTFIT_WORDS[look]}
        </Text>
      </div>
    </section>
  );
}
