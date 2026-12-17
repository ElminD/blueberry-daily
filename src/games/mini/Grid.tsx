// The 5x5 board, shared by the play screen (tappable) and the results (still).
import { cx } from '../../ui/cx';
import { CELLS, SIZE, entryAt, type Layout, type MiniState } from './rules';

interface MiniGridProps {
  layout: Layout;
  state: Pick<MiniState, 'cells' | 'sel' | 'dir' | 'wrong'>;
  /** Tap handler. Leave out for a board that only shows. */
  onTap?: (index: number) => void;
  /** Show no selection (results). */
  still?: boolean;
}

function cellName(layout: Layout, state: MiniGridProps['state'], i: number): string {
  const r = Math.floor(i / SIZE) + 1;
  const c = (i % SIZE) + 1;
  const letter = state.cells[i];
  const parts = [`Row ${r}, column ${c}`];
  if (layout.numbers[i]) parts.push(`number ${layout.numbers[i]}`);
  parts.push(/[a-z]/.test(letter) ? letter.toUpperCase() : 'empty');
  if (state.wrong[i] === '1') parts.push('checked and wrong');
  return parts.join(', ');
}

export function MiniGrid({ layout, state, onTap, still = false }: MiniGridProps) {
  const entry = still ? null : entryAt(layout, state);
  return (
    <div className="g-mini-grid" role="group" aria-label="Crossword grid">
      {Array.from({ length: CELLS }, (_, i) => {
        if (layout.solution[i] === '#') return <div key={i} className="g-mini-cell g-mini-cell--black" aria-hidden />;
        const letter = state.cells[i];
        const selected = !still && i === state.sel;
        const inEntry = !still && !selected && !!entry && entry.cells.includes(i);
        const wrong = state.wrong[i] === '1';
        const className = cx(
          'g-mini-cell',
          selected && 'g-mini-cell--selected',
          inEntry && 'g-mini-cell--entry',
          wrong && 'g-mini-cell--wrong',
        );
        const inside = (
          <>
            {layout.numbers[i] > 0 && <span className="g-mini-num">{layout.numbers[i]}</span>}
            <span className="g-mini-letter">{/[a-z]/.test(letter) ? letter.toUpperCase() : ''}</span>
            {wrong && <span className="g-mini-x" aria-hidden />}
          </>
        );
        return onTap ? (
          <button
            key={i}
            type="button"
            className={className}
            aria-label={cellName(layout, state, i)}
            aria-pressed={selected}
            onClick={() => onTap(i)}
          >
            {inside}
          </button>
        ) : (
          <div key={i} className={className}>
            {inside}
          </div>
        );
      })}
    </div>
  );
}
