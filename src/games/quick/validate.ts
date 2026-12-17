// Checks a set of Quick Ten puzzles. Used by the tests and by anyone adding questions.
import type { QuickPuzzle, QuickQuestion } from './questions';

export const MAX_QUESTION = 90;
export const MAX_CHOICE = 28;
export const MAX_FACT = 120;

export const SUBJECTS = [
  'history',
  'science',
  'geography',
  'food',
  'sports',
  'music',
  'film',
  'books',
  'nature',
  'language',
  'life',
  'iowa',
  'animals',
  'fashion',
  'tv',
] as const;

const norm = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Problems with one question. Empty when it is fine. */
export function questionProblems(q: QuickQuestion): string[] {
  const out: string[] = [];
  if (!(SUBJECTS as readonly string[]).includes(q.t)) out.push(`unknown subject ${q.t}`);
  if (!Number.isInteger(q.l) || q.l < 1 || q.l > 5) out.push('level must be 1 to 5');
  if (q.q.length === 0 || q.q.length > MAX_QUESTION) out.push(`question is ${q.q.length} letters`);
  if (!Array.isArray(q.c) || q.c.length !== 4) return [...out, 'needs four choices'];
  q.c.forEach((c, i) => {
    if (c.length === 0 || c.length > MAX_CHOICE) out.push(`choice ${i + 1} is ${c.length} letters`);
  });
  if (new Set(q.c.map(norm)).size !== 4) out.push('two choices are the same');
  if (!Number.isInteger(q.a) || q.a < 0 || q.a > 3) out.push('answer index out of range');
  if (q.f.length === 0 || q.f.length > MAX_FACT) out.push(`fact is ${q.f.length} letters`);
  if (!Array.isArray(q.s) || q.s.some((s) => !/^https?:\/\//.test(s))) out.push('sources must be web addresses');
  if (q.s.length === 0) out.push('needs a source address');
  const text = [q.q, ...q.c, q.f].join(' ');
  if (/[–—]/.test(text)) out.push('has a dash');
  if (/maggie/i.test(text)) out.push('names the recipient');
  if (q.a >= 0 && q.a <= 3) {
    const right = norm(q.c[q.a]);
    // The right choice must not just sit in the question.
    if (right.length > 3 && ` ${norm(q.q)} `.includes(` ${right} `)) out.push('answer appears in the question');
  }
  return out;
}

/** Problems across the whole set, as readable lines. */
export function setProblems(puzzles: readonly QuickPuzzle[]): string[] {
  const out: string[] = [];
  const answers = new Map<string, string>();
  const overall = [0, 0, 0, 0];
  const levelMeans: number[] = [];
  let longest = 0;
  puzzles.forEach((day, d) => {
    const name = `day ${d + 1}`;
    if (day.length !== 10) out.push(`${name}: has ${day.length} questions`);
    const subjects = new Set(day.map((q) => q.t));
    if (subjects.size < 6) out.push(`${name}: only ${subjects.size} subjects`);
    if (day.filter((q) => q.t === 'iowa').length > 1) out.push(`${name}: more than one Iowa question`);
    const places = [0, 0, 0, 0];
    day.forEach((q, k) => {
      for (const p of questionProblems(q)) out.push(`${name} q${k + 1}: ${p}`);
      places[q.a] += 1;
      overall[q.a] += 1;
      const right = norm(q.c[q.a]);
      const seen = answers.get(right);
      if (seen) out.push(`${name} q${k + 1}: answer "${q.c[q.a]}" already used on ${seen}`);
      else answers.set(right, `${name} q${k + 1}`);
      const lengths = q.c.map((c) => c.length);
      if (lengths[q.a] === Math.max(...lengths) && lengths.filter((n) => n === lengths[q.a]).length === 1) longest += 1;
      const wrong = lengths.filter((_, i) => i !== q.a);
      const mean = wrong.reduce((a, b) => a + b, 0) / 3;
      if (mean > 0 && (lengths[q.a] > mean * 2.5 + 4 || lengths[q.a] * 2.5 + 4 < mean))
        out.push(`${name} q${k + 1}: right choice length is far from the others`);
    });
    for (let p = 0; p < 4; p += 1) if (places[p] < 2 || places[p] > 3) out.push(`${name}: right answer in place ${p + 1} ${places[p]} times`);
    const first = day.slice(0, 5).reduce((a, q) => a + q.l, 0);
    const second = day.slice(5).reduce((a, q) => a + q.l, 0);
    if (second <= first) out.push(`${name}: does not get harder`);
    levelMeans.push(day.reduce((a, q) => a + q.l, 0) / day.length);
  });
  const total = puzzles.reduce((a, d) => a + d.length, 0);
  if (total > 0) {
    const even = total / 4;
    overall.forEach((n, p) => {
      if (Math.abs(n - even) > Math.max(2, total * 0.015)) out.push(`place ${p + 1} holds the right answer ${n} of ${total} times`);
    });
    if (longest / total > 0.4) out.push(`the right choice is the longest ${longest} of ${total} times`);
  }
  return out;
}
