// Blueberry's Word: the interface for the home screen.
//
//   const level = wordLevelForDay(day);                 // { day, answer }
//   const store = createWordStore(browserWordStorage()); // saves under blueberry-daily:word:day-<n>
//   <WordLevelPlay level={level} store={store} onFinished={(result, state) => ...} />
//   <WordResults result={result} guesses={state.guesses} footer={<Button>Done</Button>} />
//
// A saved Level can be checked without rendering: resultOf(level, store.load(level) ?? NEW_WORD_STATE).
export {
  MAX_GUESSES,
  NEW_WORD_STATE,
  WORD_LENGTH,
  bandFor,
  canUseHint,
  letterMarks,
  resultOf,
  scoreGuess,
  statusOf,
  submitGuess,
  takeHint,
  type Mark,
  type WordLevel,
  type WordResult,
  type WordState,
  type WordStatus,
} from './rules';
export { DAILY_WORD_COUNT, isGuessWord, loadWordLevels, wordForDay, wordLevelForDay } from './words';
export {
  WORD_KEY_PREFIX,
  WORD_PREVIEW_KEY_PREFIX,
  browserWordStorage,
  createWordStore,
  restoreWordState,
  serializeWordState,
  type WordStorage,
  type WordStore,
} from './storage';
export { WordLevelPlay, type WordLevelPlayProps } from './WordLevelPlay';
export { WordResults } from './WordResults';
export { GAME_NAME } from './labels';
