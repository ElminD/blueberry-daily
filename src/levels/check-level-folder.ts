import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { validateLevel } from './validate';

/** Level files are named day-NNN.json, with the day as three digits. */
const LEVEL_FILE_NAME = /^day-(\d{3})\.json$/;
/** Files allowed in the folder besides Level files. */
const ALLOWED_OTHER_FILES = ['.gitkeep'];
/** Subfolders other Games keep their own Levels in, checked by their own tests (src/sudoku/validate.ts). */
const OTHER_GAME_FOLDERS = ['sudoku', 'map'];

export function levelFileName(day: number): string {
  return `day-${String(day).padStart(3, '0')}.json`;
}

/**
 * Checks every Level file in a folder: each parses and passes validateLevel, its
 * name matches its day, nothing else is in the folder, and the days run from 1
 * with no gaps or repeats. Returns human-readable problems; empty means all good.
 */
export function checkLevelFolder(folder: string): string[] {
  const label = basename(folder);
  if (!existsSync(folder)) {
    return [`${label}: folder does not exist`];
  }

  const problems: string[] = [];
  const fileDays: number[] = [];
  const filesByDay = new Map<number, string>();

  const entries = readdirSync(folder, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  for (const entry of entries) {
    const where = `${label}/${entry.name}`;
    if (ALLOWED_OTHER_FILES.includes(entry.name) && entry.isFile()) continue;
    if (OTHER_GAME_FOLDERS.includes(entry.name) && entry.isDirectory()) continue;

    const match = LEVEL_FILE_NAME.exec(entry.name);
    if (!entry.isFile() || !match) {
      problems.push(
        `${where}: unexpected ${entry.isFile() ? 'file' : 'entry'}; the folder may only hold Level files named day-NNN.json (and ${ALLOWED_OTHER_FILES.join(', ')})`,
      );
      continue;
    }
    const fileDay = Number(match[1]);
    fileDays.push(fileDay);

    let level: unknown;
    try {
      level = JSON.parse(readFileSync(join(folder, entry.name), 'utf8'));
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      problems.push(`${where}: is not valid JSON (${reason})`);
      continue;
    }

    for (const problem of validateLevel(level)) {
      problems.push(`${where}: ${problem}`);
    }

    const day = typeof level === 'object' && level !== null ? (level as { day?: unknown }).day : undefined;
    if (typeof day === 'number' && Number.isSafeInteger(day) && day > 0) {
      if (day !== fileDay) {
        problems.push(`${where}: day is ${day} but the file name says day ${fileDay}; it should be named ${levelFileName(day)}`);
      }
      const other = filesByDay.get(day);
      if (other !== undefined) {
        problems.push(`${where}: day ${day} is also used by ${label}/${other}`);
      } else {
        filesByDay.set(day, entry.name);
      }
    }
  }

  fileDays.sort((a, b) => a - b);
  const lastDay = fileDays.at(-1) ?? 0;
  const present = new Set(fileDays);
  const missing: number[] = [];
  for (let day = 1; day <= lastDay; day += 1) {
    if (!present.has(day)) missing.push(day);
  }
  if (missing.length > 0) {
    problems.push(
      `${label}: missing ${missing.map(levelFileName).join(', ')}; days must run from 1 to ${lastDay} with no gaps`,
    );
  }

  return problems;
}
