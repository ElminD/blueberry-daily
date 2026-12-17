// Round 1: treats show for two seconds, then she says how many.
import { useMemo, useState } from 'react';
import { Fruit, composeFruit } from '../../sprites';
import { Button } from '../../ui';
import { Adjuster, READY_MS, useElapsed, type RoundProps } from './shared';

export const COUNT_SHOW_MS = 2000;
const SLIDER_MIN = 5;
const SLIDER_MAX = 50;
/**
 * Each sprite pixel is this share of the field's width, so treats shrink with the field and never
 * run off its edge or into each other on a 320-wide phone (about 2 screen pixels on a 375-wide one).
 */
export const TREAT_PIXEL_PCT = 0.5;

export function CountRound({ puzzle, step, watch, onSubmit }: RoundProps) {
  const { count, fruit, spots } = puzzle.count;
  const [value, setValue] = useState(28);
  const size = useMemo(() => composeFruit(fruit), [fruit]);
  const live = step === 'shown' && watch;
  const begun = useElapsed(live, READY_MS);
  const looked = useElapsed(live && begun, COUNT_SHOW_MS);
  const waiting = live && !begun;
  const showing = live && begun && !looked;
  const reveal = step === 'reveal';
  const visible = showing || reveal;

  let say = '';
  if (step === 'ready') say = 'Treats pop up for two seconds. Count them with your eyes.';
  else if (waiting) say = 'Get ready...';
  else if (showing) say = 'Look!';
  else if (step === 'shown') say = watch ? 'How many treats were there?' : 'You looked away. Make your best guess.';

  return (
    <>
      <div
        className="g-senses-field g-senses-field--count"
        role="img"
        aria-label={visible ? `${count} treats` : 'The treats are hidden'}
      >
        {visible ? (
          spots.map((spot, i) => (
            <span
              key={i}
              className="g-senses-treat"
              style={{
                left: `${spot.x}%`,
                top: `${spot.y}%`,
                width: `${size.width * TREAT_PIXEL_PCT}%`,
                aspectRatio: `${size.width} / ${size.height}`,
              }}
            >
              <Fruit name={fruit} scale={2} />
            </span>
          ))
        ) : (
          <span className="g-senses-cover">{step === 'ready' || waiting ? 'Ready?' : '?'}</span>
        )}
      </div>
      {!reveal && (
        <p className="g-senses-say" role="status" aria-live="polite">
          {say}
        </p>
      )}
      {step === 'shown' && !showing && !waiting && (
        <div className="g-senses-controls">
          <Adjuster
            label="How many treats"
            min={SLIDER_MIN}
            max={SLIDER_MAX}
            value={value}
            onChange={setValue}
            readout={<span className="g-senses-big">{value}</span>}
            lessLabel="One fewer"
            moreLabel="One more"
            valueText={`${value} treats`}
          />
          <Button block onClick={() => onSubmit([value])}>
            Lock it in
          </Button>
        </div>
      )}
    </>
  );
}
