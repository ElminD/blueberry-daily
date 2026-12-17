// Builds src/games/line/puzzles.json from the raw source files in ./raw and the specs and days in this
// folder. Run: node scripts/games/line/build.mjs [--show]
// Nothing here makes numbers up: every value is read from a raw file (a copy of what the source served),
// divided by a unit step if the spec says so, and rounded only to the places the spec gives.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPECS } from './specs.mjs';
import { DAYS } from './days.mjs';
import { SENTENCES } from './sentences.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function readFred(file) {
  const rows = readFileSync(join(here, 'raw', `${file}.csv`), 'utf8').trim().split(/\r?\n/).slice(1);
  const byYear = new Map();
  for (const row of rows) {
    const [date, value] = row.split(',');
    if (value === undefined || value.trim() === '') continue;
    byYear.set(Number(date.slice(0, 4)), Number(value));
  }
  return byYear;
}

function readNoaa() {
  const rows = readFileSync(join(here, 'raw', 'noaa-normals.csv'), 'utf8').trim().split(/\r?\n/).slice(1);
  const out = new Map();
  for (const row of rows) {
    const m = row.match(/^([A-Z0-9]+),"[^"]*",(\w+),(.*)$/);
    out.set(`${m[1]}:${m[2]}`, m[3].split(',').map(Number));
  }
  return out;
}

const noaa = readNoaa();

export function buildChart(spec) {
  let labels;
  let values;
  let periodWord;
  if (spec.noaa) {
    const months = noaa.get(spec.noaa.join(':'));
    if (!months || months.length !== 12) throw new Error(`no normals for ${spec.id}`);
    const order = [];
    for (let i = 0; i < 12; i++) order.push(((spec.start - 1 + i) % 12) + 1);
    labels = order.map((m) => MONTHS[m - 1]);
    values = order.map((m) => months[m - 1]);
    const cutIndex = order.indexOf(spec.cut);
    if (cutIndex < 0) throw new Error(`bad cut for ${spec.id}`);
    return finish(spec, labels, values, cutIndex + 1, 'Month', 'Climate normals for 1991 to 2020');
  }
  const series = readFred(spec.file);
  labels = [];
  values = [];
  for (let y = spec.from; y <= spec.to; y++) {
    if (!series.has(y)) throw new Error(`${spec.id}: no value for ${y}`);
    labels.push(String(y));
    values.push(series.get(y));
  }
  const shown = spec.cut - spec.from + 1;
  periodWord = `Last year shown: ${spec.to}`;
  return finish(spec, labels, values, shown, 'Year', periodWord);
}

function finish(spec, labels, rawValues, shown, xLabel, note) {
  const div = spec.div ?? 1;
  const factor = 10 ** spec.dec;
  const values = rawValues.map((v) => Math.round((v / div) * factor) / factor);
  return {
    id: spec.id,
    kind: spec.kind,
    title: spec.title,
    xLabel,
    yLabel: spec.yLabel,
    dec: spec.dec,
    money: spec.money ?? false,
    suffix: spec.suffix ?? "",
    labels,
    values,
    shown,
    note,
    sentence: SENTENCES[spec.id],
    last: spec.noaa ? "1991-2020 normals" : spec.to,
    source: spec.source,
  };
}

const byId = new Map(SPECS.map((s) => [s.id, s]));
if (byId.size !== SPECS.length) throw new Error('duplicate spec id');

if (process.argv.includes('--show')) {
  for (const spec of SPECS) {
    const c = buildChart(spec);
    console.log(`\n${c.id} [${c.kind}] ${c.labels[0]}..${c.labels[c.labels.length - 1]} n=${c.values.length} shown=${c.shown} hidden=${c.values.length - c.shown}`);
    console.log('  shown :', c.values.slice(0, c.shown).join(' '));
    console.log('  hidden:', c.labels.slice(c.shown).map((l, i) => `${l}=${c.values[c.shown + i]}`).join(' '));
  }
  process.exit(0);
}

const seen = new Set();
for (const [d, ids] of DAYS.entries()) {
  if (ids.length !== 3) throw new Error(`day ${d + 1} needs 3 charts`);
  for (const id of ids) {
    if (seen.has(id)) throw new Error(`${id} used twice`);
    seen.add(id);
  }
}
const perWeek = new Map();
for (const [d, ids] of DAYS.entries()) {
  for (const id of ids) {
    const key = `${Math.floor(d / 7)}:${byId.get(id).kind}`;
    perWeek.set(key, (perWeek.get(key) ?? 0) + 1);
    if (perWeek.get(key) > 3) throw new Error(`more than 3 ${byId.get(id).kind} charts in week ${Math.floor(d / 7) + 1}`);
  }
}
const puzzles = DAYS.map((ids, i) => ({
  day: i + 1,
  charts: ids.map((id) => {
    const spec = byId.get(id);
    if (!spec) throw new Error(`unknown chart ${id}`);
    return buildChart(spec);
  }),
}));
writeFileSync(join(here, '..', '..', '..', 'src', 'games', 'line', 'puzzles.json'), `${JSON.stringify({ puzzles })}\n`);
console.log(`wrote ${puzzles.length} puzzles`);
