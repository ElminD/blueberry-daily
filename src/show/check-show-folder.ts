// Checks a whole folder of Blueberry Show Level files: each parses and passes
// validateShowLevel, its name matches its day, nothing else is in the folder,
// the days run from 1 with no gaps, and no clue text repeats across days.
// Used by the test suite and by scripts/show/check.mjs.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { clueTexts, normalizeText, validateShowLevel } from './validate';
import type { ShowLevel } from './types';

const FILE_NAME = /^day-(\d{3})\.json$/;
const ALLOWED_OTHER_FILES = ['.gitkeep'];

export function showLevelFileName(day: number): string {
  return `day-${String(day).padStart(3, '0')}.json`;
}

export interface FolderCheck {
  problems: string[];
  levels: ShowLevel[];
}

export function checkShowFolder(folder: string): FolderCheck {
  const label = basename(folder);
  if (!existsSync(folder)) return { problems: [`${label}: folder does not exist`], levels: [] };

  const problems: string[] = [];
  const levels: ShowLevel[] = [];
  const days: number[] = [];
  const texts = new Map<string, string>();

  const entries = readdirSync(folder, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const where = `${label}/${entry.name}`;
    if (entry.isFile() && ALLOWED_OTHER_FILES.includes(entry.name)) continue;
    const match = FILE_NAME.exec(entry.name);
    if (!entry.isFile() || !match) {
      problems.push(`${where}: unexpected entry; the folder may only hold Level files named day-NNN.json`);
      continue;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(readFileSync(join(folder, entry.name), 'utf8'));
    } catch (error) {
      problems.push(`${where}: is not valid JSON (${error instanceof Error ? error.message : String(error)})`);
      continue;
    }
    const levelProblems = validateShowLevel(parsed);
    for (const problem of levelProblems) problems.push(`${where}: ${problem}`);
    const fileDay = Number(match[1]);
    days.push(fileDay);
    const day = (parsed as { day?: unknown }).day;
    if (day !== fileDay) problems.push(`${where}: file name says day ${fileDay} but the Level says day ${String(day)}`);
    if (levelProblems.length > 0) continue;

    const level = parsed as ShowLevel;
    levels.push(level);
    for (const text of clueTexts(level)) {
      const key = normalizeText(text);
      const first = texts.get(key);
      if (first !== undefined) problems.push(`${where}: clue ${JSON.stringify(text)} repeats a clue in ${first}`);
      else texts.set(key, entry.name);
    }
  }

  days.sort((a, b) => a - b);
  const gap = days.findIndex((day, index) => day !== index + 1);
  if (gap >= 0) {
    problems.push(`${label}: days must run from 1 with no gaps or repeats; expected day ${gap + 1}, found day ${days[gap]}`);
  }

  return { problems, levels };
}
