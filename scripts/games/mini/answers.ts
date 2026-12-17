// Lists every answer in the set, sorted, to look over for words a typical adult would not know.
import { PUZZLES } from '../../../src/games/mini/puzzles';
import { layoutOf } from '../../../src/games/mini/rules';

const all = PUZZLES.flatMap((p) => layoutOf(p).entries.map((e) => e.answer));
console.log(all.length, new Set(all).size);
console.log([...new Set(all)].sort().join(' '));
