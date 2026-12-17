// Playing one puzzle of Four of a Kind. Every move is saved, so a reopened app lands exactly here.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Button, Heading, Text } from '../../ui';
import type { GamePlayProps } from '../types';
import { GroupBar } from './parts';
import {
  checkSelection,
  clearSelection,
  derive,
  detailOf,
  newState,
  parse,
  remainingTiles,
  serialize,
  shuffleState,
  toggleTile,
  GROUP_SIZE,
  type Derived,
  type GroupsState,
} from './rules';
import { puzzleFor } from './puzzles';
import { MAX_MISTAKES } from './score';
import './groups.css';

/** Pause after the last move so she sees the final bar or the reveal before the results. */
export const FINISH_DELAY_MS = 1100;

const INTRO = 'Find four groups of four.';
const START_LINE = 'Pick four that go together, then press Check.';

/** Longer words get smaller letters so every tile fits on the narrowest phone. */
function tileClass(text: string): string {
  const longest = Math.max(...text.split(' ').map((word) => word.replace(/[^a-z]/gi, '').length));
  if (longest >= 12) return ' g-groups-tile--l12';
  if (longest >= 10) return ' g-groups-tile--l10';
  if (longest === 9) return ' g-groups-tile--l9';
  if (longest === 8) return ' g-groups-tile--l8';
  return '';
}

function startOf(puzzle: number, saved: string | null): { state: GroupsState; derived: Derived } {
  const restored = parse(saved);
  const state = restored ?? newState(puzzle);
  return { state, derived: derive(state) as Derived };
}

export function Play({ day, puzzle, saved, onSave, onFinished, onBack }: GamePlayProps) {
  const data = useMemo(() => puzzleFor(puzzle), [puzzle]);
  const [initial] = useState(() => startOf(puzzle, saved));
  const [state, setState] = useState<GroupsState>(initial.state);
  const [message, setMessage] = useState<string>(START_LINE);
  const derived = useMemo(() => derive(state) as Derived, [state]);
  const finishedOnOpen = useRef(initial.derived.status !== 'playing');

  const playing = derived.status === 'playing';
  const mistakesLeft = MAX_MISTAKES - derived.mistakes;

  // Report the end once: after a short pause for a live finish, straight away for a finished save.
  const reported = useRef(false);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;
  useEffect(() => {
    if (playing || reported.current) return;
    const detail = detailOf(derived);
    if (!detail) return;
    const report = () => {
      if (reported.current) return;
      reported.current = true;
      onFinishedRef.current(detail);
    };
    if (finishedOnOpen.current) {
      report();
      return;
    }
    const timer = window.setTimeout(report, FINISH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [playing, derived]);

  const change = (next: GroupsState) => {
    setState(next);
    onSave(serialize(next));
  };

  const tiles = remainingTiles(state, derived);
  const textOf = (tile: number) => data.groups[tile >> 2].tiles[tile & 3];

  const onTile = (tile: number) => {
    const next = toggleTile(state, derived, tile);
    if (next === state) return;
    change(next);
  };

  const onCheck = () => {
    const outcome = checkSelection(state, derived);
    if (outcome.kind === 'ignored') return;
    if (outcome.kind === 'short') {
      setMessage(`Pick ${GROUP_SIZE - state.selected.length} more.`);
      return;
    }
    if (outcome.kind === 'repeat') {
      setMessage('You already tried that one. Try a different four.');
      return;
    }
    change(outcome.state);
    const after = derive(outcome.state) as Derived;
    if (outcome.kind === 'found') {
      setMessage(after.status === 'won' ? 'You found them all!' : `Yes! ${data.groups[outcome.group].label}.`);
    } else if (after.status === 'lost') {
      setMessage('Out of mistakes. Here are the groups.');
    } else {
      const left = MAX_MISTAKES - after.mistakes;
      const lead = outcome.kind === 'one-away' ? 'One away!' : 'Not a group.';
      setMessage(`${lead} ${left} ${left === 1 ? 'mistake' : 'mistakes'} left.`);
    }
  };

  const onShuffle = () => change(shuffleState(state, derived));
  const onClear = () => {
    change(clearSelection(state));
    setMessage(START_LINE);
  };

  return (
    <main className="g-groups-screen">
      <div className="g-groups-column">
        <header className="g-groups-header">
          <Button variant="secondary" className="g-groups-back" onClick={onBack}>
            Back
          </Button>
          <Heading level={1} size="md">
            Four of a Kind
          </Heading>
          <Badge>Day {day}</Badge>
        </header>

        <Text size="sm" muted center className="g-groups-intro">
          {INTRO}
        </Text>

        <div className="g-groups-mistakes">
          <span>Mistakes left</span>
          <span className="g-groups-pips" aria-hidden="true">
            {Array.from({ length: MAX_MISTAKES }, (_, i) => (
              <span key={i} className={i < mistakesLeft ? 'g-groups-pip g-groups-pip--on' : 'g-groups-pip'} />
            ))}
          </span>
          <span className="bb-visually-hidden">{mistakesLeft} of {MAX_MISTAKES}</span>
          <span aria-hidden="true">{mistakesLeft}</span>
        </div>

        <div className="g-groups-board">
          {derived.found.map((group) => (
            <GroupBar key={group} group={data.groups[group]} level={group} />
          ))}
          {derived.status === 'lost' &&
            [0, 1, 2, 3]
              .filter((group) => !derived.found.includes(group))
              .map((group) => <GroupBar key={group} group={data.groups[group]} level={group} missed />)}
          {playing && tiles.length > 0 && (
            <div className="g-groups-grid">
              {tiles.map((tile) => {
                const selected = state.selected.includes(tile);
                const text = textOf(tile);
                return (
                  <button
                    key={tile}
                    type="button"
                    className={`bb-frame g-groups-tile${selected ? ' g-groups-tile--on' : ''}${tileClass(text)}`}
                    aria-pressed={selected}
                    disabled={!playing}
                    onClick={() => onTile(tile)}
                  >
                    <span className="g-groups-tile__text">{text}</span>
                    {selected && <span className="g-groups-tile__tick" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <p className="g-groups-message" role="status" aria-live="polite">
          {message}
        </p>

        <div className="g-groups-actions">
          <Button variant="secondary" className="g-groups-action" disabled={!playing || tiles.length < 2} onClick={onShuffle}>
            Shuffle
          </Button>
          <Button
            variant="secondary"
            className="g-groups-action"
            disabled={!playing || state.selected.length === 0}
            onClick={onClear}
          >
            Clear
          </Button>
          <Button className="g-groups-action g-groups-check" disabled={!playing || state.selected.length !== GROUP_SIZE} onClick={onCheck}>
            Check
          </Button>
        </div>
      </div>
    </main>
  );
}
