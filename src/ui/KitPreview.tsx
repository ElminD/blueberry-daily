import { Fragment, useState } from 'react';
import { SLOT_SPRITES, SpriteSlot, type SpriteKind } from '../app/SpriteSlot';
import {
  FRUIT_NAMES,
  Fruit,
  POSE_NAMES,
  Sprite,
  outfitsFor,
  reactionsFor,
  type BlueberryOptions,
} from '../sprites';
import { Badge } from './Badge';
import { Button } from './Button';
import { Panel } from './Panel';
import { Screen } from './Screen';
import { Heading, Text } from './Text';
import { TextField } from './TextField';
import { TimerBar } from './TimerBar';
import './KitPreview.css';

const swatches = [
  'sky',
  'blue-soft',
  'blue-light',
  'blue',
  'blue-deep',
  'navy',
  'slate',
  'cream',
  'pink-light',
  'pink',
  'rose',
  'orange',
  'success',
  'success-strong',
  'miss',
  'miss-strong',
  'rare',
  'rare-strong',
];

/** Every pose, face and outfit combination that is drawn, grouped by pose. */
const spriteGroups = POSE_NAMES.map((pose) => {
  const reactions = reactionsFor(pose);
  const outfits = [undefined, ...outfitsFor(pose)];
  const list: BlueberryOptions[] = [];
  for (const outfit of outfits) {
    if (reactions.length === 0) list.push({ pose, outfit });
    for (const reaction of reactions) list.push({ pose, reaction, outfit });
  }
  return { pose, list };
});

const spriteCaption = ({ reaction, outfit }: BlueberryOptions) =>
  [reaction, outfit].filter(Boolean).join(' + ') || 'default';

/** Every UI kit component in its states. Shown when the URL has `?kit`. */
export function KitPreview() {
  const [taps, setTaps] = useState(0);
  const [ticks, setTicks] = useState(0);
  const [answer, setAnswer] = useState('');
  const totalTicks = 30;
  const fraction = (totalTicks - ticks) / totalTicks;

  return (
    <Screen>
      <header className="kit-header">
        <Heading level={1}>Pixel kit</Heading>
        <Text muted>Every Blueberry Daily component in its states.</Text>
      </header>

      <section className="kit-section" aria-labelledby="kit-palette">
        <Heading level={2} size="md" id="kit-palette">
          Palette
        </Heading>
        <ul className="kit-swatches">
          {swatches.map((name) => (
            <li key={name} className="kit-swatch">
              <span className="kit-swatch__chip" style={{ background: `var(--bb-${name})` }} />
              <span className="kit-swatch__name">{name}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="kit-section" aria-labelledby="kit-text">
        <Heading level={2} size="md" id="kit-text">
          Text
        </Heading>
        <Heading level={1}>Heading XL</Heading>
        <Heading level={2}>Heading large</Heading>
        <Heading level={3}>Heading medium</Heading>
        <Text size="lg">Large text for a Prompt: a snack Blueberry would steal.</Text>
        <Text>Body text. Blueberry is a tabby who naps in sunbeams and guards the fridge.</Text>
        <Text size="sm" muted>
          Small muted text for hints and footnotes.
        </Text>
      </section>

      <section className="kit-section" aria-labelledby="kit-panels">
        <Heading level={2} size="md" id="kit-panels">
          Panels
        </Heading>
        <Panel>
          <Heading level={3}>Cream panel</Heading>
          <Text>The everyday box, with stepped corners and a raised bottom edge.</Text>
          <Text size="sm" muted>
            Muted text inside a panel.
          </Text>
        </Panel>
        <Panel tone="blue">
          <Heading level={3}>Blue panel</Heading>
          <Text>A darker box for calm moments, like the Napping Screen.</Text>
        </Panel>
      </section>

      <section className="kit-section" aria-labelledby="kit-buttons">
        <Heading level={2} size="md" id="kit-buttons">
          Buttons
        </Heading>
        <Text size="sm" muted>
          Press and hold a button to see it push down. Tab to see the focus ring.
        </Text>
        <div className="kit-row">
          <Button onClick={() => setTaps((n) => n + 1)}>Primary</Button>
          <Button variant="secondary" onClick={() => setTaps((n) => n + 1)}>
            Secondary
          </Button>
        </div>
        <div className="kit-row">
          <Button disabled>Disabled</Button>
          <Button variant="secondary" disabled>
            Disabled
          </Button>
        </div>
        <Button block onClick={() => setTaps((n) => n + 1)}>
          Full width
        </Button>
        <Text size="sm" muted>
          Taps so far: {taps}
        </Text>
      </section>

      <section className="kit-section" aria-labelledby="kit-badges">
        <Heading level={2} size="md" id="kit-badges">
          Badges
        </Heading>
        <div className="kit-row kit-row--wrap">
          <Badge>Reality TV</Badge>
          <Badge>Animals</Badge>
          <Badge tone="success">Correct</Badge>
          <Badge tone="miss">Not in the bank</Badge>
        </div>
        <div className="kit-row kit-row--wrap">
          <Badge tier={1}>Tier 1</Badge>
          <Badge tier={2}>Tier 2</Badge>
          <Badge tier={3}>Tier 3</Badge>
          <Badge tier={4}>Tier 4</Badge>
        </div>
      </section>

      <section className="kit-section" aria-labelledby="kit-timer">
        <Heading level={2} size="md" id="kit-timer">
          Timer bar
        </Heading>
        <TimerBar fraction={1} label="Full timer" />
        <TimerBar fraction={0.6} label="Timer at 60 percent" />
        <TimerBar fraction={0.2} label="Timer nearly out" />
        <TimerBar fraction={0} label="Timer out" />
        <TimerBar
          fraction={fraction}
          label="Demo timer"
          valueText={`${totalTicks - ticks} seconds left`}
        />
        <div className="kit-row">
          <Button variant="secondary" onClick={() => setTicks((t) => Math.min(totalTicks, t + 1))}>
            Tick 1s
          </Button>
          <Button variant="secondary" onClick={() => setTicks(0)}>
            Reset
          </Button>
        </div>
      </section>

      <section className="kit-section" aria-labelledby="kit-fields">
        <Heading level={2} size="md" id="kit-fields">
          Text fields
        </Heading>
        <TextField label="On the page" placeholder="Type here" hint="Labels and hints sit outside the frame." />
        <TextField label="Disabled" placeholder="Not now" disabled />
      </section>

      <section className="kit-section" aria-labelledby="kit-sprites">
        <Heading level={2} size="md" id="kit-sprites">
          Sprites
        </Heading>
        <Heading level={3} size="md">
          In the app
        </Heading>
        <Text size="sm" muted>
          Each slot with its backdrop, on the page and in a cream panel.
        </Text>
        <div className="kit-sprite-grid kit-sprite-grid--slots">
          {(Object.keys(SLOT_SPRITES) as SpriteKind[]).map((kind) => (
            <figure key={kind} className="kit-sprite">
              <SpriteSlot kind={kind} className="kit-sprite__slot" />
              <figcaption>{kind}</figcaption>
            </figure>
          ))}
        </div>
        <Panel centered>
          <div className="kit-sprite-grid kit-sprite-grid--slots">
            {(['napping', 'reaction-good'] as const).map((kind) => (
              <figure key={kind} className="kit-sprite">
                <SpriteSlot kind={kind} className="kit-sprite__slot" />
                <figcaption>{kind}</figcaption>
              </figure>
            ))}
          </div>
        </Panel>

        {spriteGroups.map(({ pose, list }) => (
          <Fragment key={pose}>
            <Heading level={3} size="md">
              {pose}
            </Heading>
            <div className="kit-sprite-grid">
              {list.map((options) => (
                <figure key={spriteCaption(options)} className="kit-sprite">
                  <Sprite name={options.pose} reaction={options.reaction} outfit={options.outfit} scale={2} />
                  <figcaption>{spriteCaption(options)}</figcaption>
                </figure>
              ))}
            </div>
          </Fragment>
        ))}

        <Heading level={3} size="md">
          Fruit
        </Heading>
        <div className="kit-fruit-row">
          {FRUIT_NAMES.map((name) => (
            <figure key={name} className="kit-sprite">
              <Fruit name={name} scale={4} decorative={false} />
              <figcaption>{name}</figcaption>
            </figure>
          ))}
        </div>
        <Panel>
          <div className="kit-fruit-row">
            {FRUIT_NAMES.map((name) => (
              <Fruit key={name} name={name} scale={2} decorative={false} />
            ))}
          </div>
        </Panel>
        <Panel tone="blue">
          <div className="kit-fruit-row">
            {FRUIT_NAMES.map((name) => (
              <Fruit key={name} name={name} scale={2} decorative={false} />
            ))}
          </div>
        </Panel>
      </section>

      <section className="kit-section" aria-labelledby="kit-together">
        <Heading level={2} size="md" id="kit-together">
          All together
        </Heading>
        <Panel as="section">
          <div className="kit-row kit-row--between">
            <Badge>Stolen foods</Badge>
            <Text size="sm" muted as="span">
              Prompt 3 of 7
            </Text>
          </div>
          <TimerBar fraction={fraction} valueText={`${totalTicks - ticks} seconds left`} />
          <Text size="lg">A snack Blueberry would steal</Text>
          <form
            className="kit-form"
            onSubmit={(event) => {
              event.preventDefault();
              setAnswer('');
            }}
          >
            <TextField
              label="Your answer"
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              enterKeyHint="send"
              placeholder="Type an answer"
            />
            <Button type="submit" block disabled={answer.trim() === ''}>
              Submit
            </Button>
          </form>
          <div className="kit-row kit-row--wrap">
            <Badge tone="success">Cheese</Badge>
            <Badge tier={4}>Butter</Badge>
            <Badge tone="miss">Kale</Badge>
          </div>
        </Panel>
      </section>
    </Screen>
  );
}
