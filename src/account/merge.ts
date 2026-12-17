// Putting the phone's record and the account's together. Only finished Levels travel; a Level in
// progress stays on the phone it was started on.
import { emptyProgress, type Progress } from '../daily/progress';

const SECTIONS = ['rareAnswers', 'sudoku', 'word', 'map', 'show'] as const;

/** How many Levels are finished: grows with every new result, so it says when there is news to send. */
export function finishedCount(progress: Progress): number {
  const sections = [...SECTIONS.map((section) => progress[section]), ...Object.values(progress.games)];
  return sections.reduce((count, { results }) => count + Object.keys(results).length, 0);
}

/** The part of a record that goes to the server. */
export function finishedOnly(progress: Progress): Progress {
  return {
    ...progress,
    rareAnswers: { ...progress.rareAnswers, inProgress: null },
    sudoku: { ...progress.sudoku, inProgress: {} },
  };
}

/** The phone's record with the account's results added. Where both have a Level, the account's stands. */
export function withAccountResults(local: Progress, account: Progress): Progress {
  const games = { ...local.games };
  for (const [id, { results }] of Object.entries(account.games)) games[id] = { results: { ...games[id]?.results, ...results } };
  return {
    ...local,
    rareAnswers: { ...local.rareAnswers, results: { ...local.rareAnswers.results, ...account.rareAnswers.results } },
    sudoku: { ...local.sudoku, results: { ...local.sudoku.results, ...account.sudoku.results } },
    word: { results: { ...local.word.results, ...account.word.results } },
    map: { results: { ...local.map.results, ...account.map.results } },
    show: { results: { ...local.show.results, ...account.show.results } },
    games,
  };
}

/** What a phone holds once its scores belong to someone who has signed out. The greeting is not shown twice. */
export function clearedProgress(progress: Progress): Progress {
  return { ...emptyProgress(), greetingSeen: progress.greetingSeen };
}
