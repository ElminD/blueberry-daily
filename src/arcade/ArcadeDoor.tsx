import { LemonSprite } from '../sprites';
import { LightStrip } from './LightStrip';
import './arcade.css';

/** The way into Lemon's Arcade from the home screen: one pink strip with Lemon and her lights. */
export function ArcadeDoor({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" className="bb-frame arcade-door" onClick={onOpen} aria-label="Open Lemon's Arcade">
      <LightStrip count={14} className="arcade-door__lights" />
      <span className="arcade-door__row">
        <LemonSprite outfit="cowboy-hat" scale={2} label="" className="arcade-door__lemon" />
        <span className="arcade-door__text">
          <span className="arcade-door__name">Lemon's Arcade</span>
          <span className="arcade-door__line">Games for any time</span>
        </span>
        <span className="arcade-door__go" aria-hidden="true">
          Go
        </span>
      </span>
    </button>
  );
}
