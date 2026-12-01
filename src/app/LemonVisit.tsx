// Lemon's little Easter egg at the bottom of the home screen. Most days she is loafing there:
// tap her and Blueberry comes tearing in and chases her off. Every third day the two of them
// are curled up asleep together instead, and a tap gets a heart. Nothing here is saved or scored.
import { useState } from 'react';
import { LemonSprite, Sprite, type LemonOutfitName } from '../sprites';
import { Text } from '../ui';
import { loadWorn, outfitOf } from './wardrobeStore';
import './LemonVisit.css';

export type LemonMood = 'visiting' | 'cuddling';

/** Every third day they cuddle; the other days she visits on her own. */
export function lemonMoodFor(day: number): LemonMood {
  return day % 3 === 0 ? 'cuddling' : 'visiting';
}

/** How long the chase runs before the strip is empty; matches LemonVisit.css. */
export const CHASE_MS = 1600;

type Phase = 'here' | 'chased' | 'gone';

export function LemonVisit({ day }: { day: number }) {
  const mood = lemonMoodFor(day);
  const [phase, setPhase] = useState<Phase>('here');
  const [hearts, setHearts] = useState(0);
  // She loafs in whatever she wore on the countdown, when that outfit can be worn sitting; loafs go without.
  const [lemonOutfit] = useState(() => outfitOf<LemonOutfitName>(loadWorn().lemon));

  if (mood === 'cuddling') {
    return (
      <div className="lemon-visit lemon-visit--cuddling">
        <button
          type="button"
          className="lemon-visit__tap"
          aria-label="Blueberry and Lemon, asleep together. Tap for a heart"
          onClick={() => setHearts((count) => count + 1)}
        >
          <Sprite name="sleep-curled" scale={3} label="Blueberry, curled up asleep" className="lemon-visit__blueberry" />
          <LemonSprite name="sleep-curled" scale={3} label="Lemon, curled up asleep" className="lemon-visit__lemon" />
          {hearts > 0 && <span key={hearts} className="lemon-visit__heart" aria-hidden />}
        </button>
        <Text size="sm" muted center>
          Shh. Nap time.
        </Text>
      </div>
    );
  }

  if (phase === 'gone') {
    return (
      <div className="lemon-visit lemon-visit--gone" role="status">
        <Text size="sm" muted center>
          Blueberry chased Lemon off. She'll be back.
        </Text>
      </div>
    );
  }

  const chase = () => {
    if (phase !== 'here') return;
    setPhase('chased');
    setTimeout(() => setPhase('gone'), CHASE_MS);
  };

  return (
    <div className={phase === 'chased' ? 'lemon-visit lemon-visit--chased' : 'lemon-visit'}>
      <div className="lemon-visit__stage">
        {phase === 'chased' && (
          <Sprite name="sit" reaction="pounce" scale={3} label="Blueberry, chasing Lemon" className="lemon-visit__chaser" />
        )}
        <button type="button" className="lemon-visit__tap lemon-visit__runner" aria-label="Lemon is visiting. Tap her" onClick={chase}>
          {phase === 'chased' ? (
            <LemonSprite name="sit" outfit={lemonOutfit} scale={3} label="Lemon, running off" />
          ) : (
            <LemonSprite name="loaf" scale={3} label="Lemon, loafing" />
          )}
        </button>
      </div>
      <Text size="sm" muted center>
        {phase === 'chased' ? 'Hey! My spot!' : 'Lemon stopped by.'}
      </Text>
    </div>
  );
}
