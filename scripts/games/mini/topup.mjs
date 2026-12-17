// Lists fills that share no answer with an already chosen set. Run: node topup.mjs <chosen.json> <dir>...
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const [chosen, ...dirs] = process.argv.slice(2);
const used = new Set(JSON.parse(readFileSync(chosen, 'utf8')).flatMap((x) => x.ents));
const seen = new Set();
const out = [];
for (const dir of dirs) for (const f of readdirSync(dir).filter((x) => x.startsWith('pool2-'))) {
  for (const line of readFileSync(resolve(dir, f), 'utf8').split('\n')) {
    const m = line.match(/^(\S+) (.+)$/);
    if (!m || seen.has(m[1])) continue;
    seen.add(m[1]);
    const ents = m[2].split(' ');
    if (ents.some((w) => used.has(w))) continue;
    out.push(`${f.split('-')[1]} ${m[1]} ${ents.join(' ')}`);
  }
}
console.log(out.join('\n'));
