// Lemon on the home screen, in the row with Coconut and Fig. Most days she is loafing there: tap
// her and Blueberry comes tearing in and chases her off across the row, and she slinks back a few
// seconds later. Every third day she and Blueberry are curled up asleep together instead, and a tap
// gets a heart. Nothing here is saved or scored, and the words are for screen readers only.
import { useEffect, useState } from 'react';
import { LemonSprite, Sprite, type LemonOutfitName } from '../sprites';
import { loadWorn, outfitOf } from './wardrobeStore';
import './LemonVisit.css';

export type LemonMood = 'visiting' | 'cuddling';

/** Every third day they cuddle; the other days she visits on her own. */
export function lemonMoodFor(day: number): LemonMood {
  return day % 3 === 0 ? 'cuddling' : 'visiting';
}

/** How long the chase runs before the strip is empty; matches LemonVisit.css. */
export const CHASE_MS = 1600;
/** How long she stays away before she comes back. */
export const AWAY_MS = 4000;

type Phase = 'here' | 'chased' | 'gone';

export function LemonVisit({ day }: { day: number }) {
  const mood = lemonMoodFor(day);
  const [phase, setPhase] = useState<Phase>('here');
  const [hearts, setHearts] = useState(0);
  // She loafs in whatever she wore on the countdown, when that outfit can be worn sitting; loafs go without.
  const [lemonOutfit] = useState(() => outfitOf<LemonOutfitName>(loadWorn().lemon));

  // The chase, then a while away, then she is back in her spot.
  useEffect(() => {
    if (phase === 'here') return;
    const id = setTimeout(() => setPhase(phase === 'chased' ? 'gone' : 'here'), phase === 'chased' ? CHASE_MS : AWAY_MS);
    return () => clearTimeout(id);
  }, [phase]);

  if (mood === 'cuddling') {
    return (
      <div className="lemon-visit lemon-visit--cuddling">
        <button
          type="button"
          className="lemon-visit__tap"
          aria-label="Blueberry and Lemon, asleep together. Tap for a heart"
          onClick={() => setHearts((count) => count + 1)}
        >
          <Sprite name="sleep-curled" scale={2} label="Blueberry, curled up asleep" className="lemon-visit__blueberry" />
          <LemonSprite name="sleep-curled" scale={2} label="Lemon, curled up asleep" className="lemon-visit__lemon" />
          {hearts > 0 && <span key={hearts} className="lemon-visit__heart" aria-hidden />}
        </button>
      </div>
    );
  }

  return (
    <div className={phase === 'chased' ? 'lemon-visit lemon-visit--chased' : 'lemon-visit'}>
      <div className="lemon-visit__stage">
        {phase === 'chased' && (
          <Sprite name="sit" reaction="pounce" scale={3} label="Blueberry, chasing Lemon" className="lemon-visit__chaser" />
        )}
        {phase !== 'gone' && (
          <button
            type="button"
            className="lemon-visit__tap lemon-visit__runner"
            aria-label="Lemon is visiting. Tap her"
            onClick={() => phase === 'here' && setPhase('chased')}
          >
            {phase === 'chased' ? (
              <LemonSprite name="sit" outfit={lemonOutfit} scale={3} label="Lemon, running off" />
            ) : (
              <LemonSprite name="loaf" scale={3} label="Lemon, loafing" />
            )}
          </button>
        )}
      </div>
      <div className="bb-visually-hidden" role="status">
        {phase === 'chased' ? 'Hey! My spot!' : phase === 'gone' ? "Blueberry chased Lemon off. She'll be back." : 'Lemon stopped by.'}
      </div>
    </div>
  );
}
