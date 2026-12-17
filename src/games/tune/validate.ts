// Checks a puzzle and the whole set. The tests run it on every puzzle; nothing in the app needs it.
import { barLength, barsOf, pitchedCount, notesOf, type TunePuzzle } from './melody';
import { normalize } from './names';
import { MAX_TRIES, NOTE_COUNTS } from './score';

const NEEDED = NOTE_COUNTS[MAX_TRIES - 1];

/** Problems with one puzzle, in plain words. Empty when it is fine. */
export function problemsOf(p: TunePuzzle): string[] {
  const out: string[] = [];
  const say = (text: string) => out.push(`${p.id}: ${text}`);

  if (!/^[a-z0-9-]{1,40}$/.test(p.id)) say('id must be lower-case letters, digits and dashes');
  if (p.title.trim() === '') say('no title');
  if (new Set(p.aka.map(normalize)).size !== p.aka.length) say('the other names repeat');
  if (p.aka.some((a) => normalize(a) === normalize(p.title))) say('an other name is the title again');
  if (!/^[A-G][b#]? (major|minor|dorian|mixolydian)$/.test(p.key)) say(`key "${p.key}" is not written like "D major"`);
  if (![2, 3, 4, 6].includes(p.meter.beats) || ![2, 4, 8].includes(p.meter.unit)) say('meter is not one the game knows');
  if (!(p.bpm >= 60 && p.bpm <= 200)) say('tempo is not between 60 and 200');
  if (!Number.isInteger(p.year) || p.year > 1929) say('the year must be a whole year before 1930');
  if (p.yearNote.trim() === '' || /todo/i.test(p.yearNote)) say('the year has no note on where it was read');
  if (p.sources.length === 0 || p.sources.some((s) => !/^https?:\/\//.test(s))) say('sources must be web addresses');
  if (p.checked.trim() === '' || /todo/i.test(p.checked)) say('no note on how it was checked');

  const bars = barsOf(p.bars);
  if (!bars) {
    say('a bar has a token that is not Pitch:length or r:length');
    return out;
  }
  const full = barLength(p.meter);
  bars.forEach((bar, i) => {
    const sum = bar.reduce((total, t) => total + t.len, 0);
    const last = i === bars.length - 1;
    const first = i === 0;
    if (sum > full) say(`bar ${i + 1} is ${sum} sixteenths, longer than the ${full} of a full bar`);
    else if (sum < full && !first && !last) say(`bar ${i + 1} is ${sum} sixteenths, shorter than the ${full} of a full bar`);
    // A short first bar is a pickup, and the last bar may stop part way: only the opening is stored.
  });

  bar0: for (let i = 0; i < bars.length; i += 1) {
    for (let j = 0; j < bars[i].length; j += 1) {
      const t = bars[i][j];
      if (!t.tied) continue;
      const before = j > 0 ? bars[i][j - 1] : i > 0 ? bars[i - 1][bars[i - 1].length - 1] : undefined;
      if (!before || before.midi !== t.midi || t.midi === null) {
        say(`a tie in bar ${i + 1} does not follow the same note`);
        break bar0;
      }
    }
  }

  try {
    const notes = notesOf(p.bars);
    if (pitchedCount(notes) < NEEDED) say(`only ${pitchedCount(notes)} notes, ${NEEDED} are needed`);
    const first = notes.find((n) => n.midi !== null);
    if (first === undefined) say('no notes');
  } catch {
    say('could not read the notes');
  }
  return out;
}

/** Problems with the set as a whole. */
export function setProblems(puzzles: readonly TunePuzzle[]): string[] {
  const out: string[] = [];
  puzzles.forEach((p, i) => {
    if (p.n !== i + 1) out.push(`${p.id}: puzzle number ${p.n} is in position ${i + 1}`);
    out.push(...problemsOf(p));
  });
  const seen = new Map<string, string>();
  for (const p of puzzles) {
    for (const name of [p.title, ...p.aka]) {
      const key = normalize(name);
      const other = seen.get(key);
      if (other !== undefined && other !== p.id) out.push(`"${name}" is a name of both ${other} and ${p.id}`);
      seen.set(key, p.id);
    }
  }
  if (new Set(puzzles.map((p) => p.id)).size !== puzzles.length) out.push('an id is used twice');
  return out;
}
