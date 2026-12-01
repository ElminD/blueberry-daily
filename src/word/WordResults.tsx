// The end of a Level of Blueberry's Word: the word, how many guesses it took, whether
// Blueberry's hint was used, and his Score Reaction.
import type { ReactNode } from 'react';
import { SpriteSlot, reactionKindFor } from '../app/SpriteSlot';
import { Heading, Panel, Screen, Text } from '../ui';
import { GAME_NAME, WORD_BAND_LINES, guessesLine, hintResultLine } from './labels';
import { scoreGuess, type WordResult } from './rules';
import { Tile } from './WordBoard';
import './word.css';

interface WordResultsProps {
  result: WordResult;
  /** Her guesses, oldest first, to show as a small grid. Optional. */
  guesses?: readonly string[];
  /** An action under the results, such as a "Done" button from the parent. */
  footer?: ReactNode;
}

export function WordResults({ result, guesses, footer }: WordResultsProps) {
  return (
    <Screen className="word-results">
      <Panel as="section" centered className="word-results__summary">
        <Text size="sm" muted>
          {GAME_NAME} · Day {result.day}
        </Text>
        <Heading level={1} size="lg">
          {result.solved ? 'You found it!' : "Today's word was"}
        </Heading>
        <div className="word-row word-results__answer" role="img" aria-label={`The word: ${result.answer.toUpperCase()}`}>
          {[...result.answer].map((letter, i) => (
            <Tile key={i} letter={letter} mark="right" />
          ))}
        </div>
        <Text>{guessesLine(result.solved, result.guessesUsed)}</Text>
        <Text size="sm" muted>
          {hintResultLine(result.hintUsed, result.solved)}
        </Text>
        <SpriteSlot kind={reactionKindFor(result.band)} />
        <Text>{WORD_BAND_LINES[result.band]}</Text>
      </Panel>

      {guesses && guesses.length > 0 && (
        <section className="word-results__guesses" aria-label="Your guesses">
          {guesses.map((guess, r) => {
            const marks = scoreGuess(guess, result.answer);
            return (
              <div key={r} className="word-row word-row--small" role="group" aria-label={`Guess ${r + 1}`}>
                {[...guess].map((letter, i) => (
                  <Tile key={i} letter={letter} mark={marks[i]} small />
                ))}
              </div>
            );
          })}
        </section>
      )}

      {footer && <div className="word-results__footer">{footer}</div>}
    </Screen>
  );
}
