// Lemon on the home screen, in the row with Coconut and Fig. Visiting, she is loafing there: tap
// her and Blueberry comes tearing in and chases her off across the row, and she slinks back a few
// seconds later. Cuddling, she and Blueberry are curled up asleep together instead, and a tap gets
// a heart. CatScene picks which, by the day. The words are for screen readers only.
import { useEffect, useState } from 'react';
import { LemonSprite, Sprite, type LemonOutfitName } from '../sprites';
import { loadWorn, outfitOf } from './wardrobeStore';
import './LemonVisit.css';

export type LemonMood = 'visiting' | 'cuddling';

/** How long the chase runs before the strip is empty; matches LemonVisit.css. */
export const CHASE_MS = 3000;
/** How long she stays away before she comes back. */
export const AWAY_MS = 4000;

export type LemonPhase = 'here' | 'chased' | 'gone';
type Phase = LemonPhase;

export function LemonVisit({ mood, onPhase }: { mood: LemonMood; onPhase?: (phase: LemonPhase) => void }) {
  const [phase, setPhase] = useState<Phase>('here');
  const [hearts, setHearts] = useState(0);
  // She loafs in whatever she wore on the countdown, when that outfit can be worn sitting; loafs go without.
  const [lemonOutfit] = useState(() => outfitOf<LemonOutfitName>(loadWorn().lemon));

  // The chase, then a while away, then she is back in her spot. The scene around her is told each step.
  useEffect(() => {
    onPhase?.(phase);
    if (phase === 'here') return;
    const id = setTimeout(() => setPhase(phase === 'chased' ? 'gone' : 'here'), phase === 'chased' ? CHASE_MS : AWAY_MS);
    return () => clearTimeout(id);
    // Only the phase matters here; the callback may be a fresh function each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
