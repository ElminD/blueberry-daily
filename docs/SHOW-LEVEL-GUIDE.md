# The Blueberry Show: Level Guide

This guide is for whoever writes Levels for The Blueberry Show, usually a Claude model. Terms are defined in [CONTEXT.md](../CONTEXT.md). For who the Recipient is and what she likes, read the "The player" and "Tone and safety" sections of [LEVEL-GUIDE.md](LEVEL-GUIDE.md) first; they apply here too.

## The Game

The Blueberry Show is a single-player quiz show hosted by Blueberry. Each Daily Level is a board of 3 Categories with 3 clues each, worth 100, 200 and 300 points. She picks the clues in any order and answers each by tapping one of four choices. A right answer adds the clue's value; a wrong one adds nothing. After all nine, she sees the final clue's Category and title, wagers some of her points (up to her score, or up to 300 if her score is lower), and answers the final clue. Right adds the wager, wrong takes it away (never below 0). After each answer Blueberry shows the correct choice and an optional short note.

Nobody reviews a Level before she plays it. The tests check structure only. Whether a clue is true is entirely on you.

## Accuracy comes first

A wrong "correct answer" is the worst thing a Level can contain: she is a sharp player, she will notice, and it makes the gift look careless. So:

- **Only write a clue when you are certain of the answer, and certain that none of the three wrong choices is also arguably right.** If you have to think "probably", drop it and write another.
- **Prefer stable facts.** Avoid anything that changes: "current" hosts, cast or holders of a title, follower counts, "most-watched", rankings, the latest season. A fixed past fact is fine ("Who hosted The Bachelor from 2002 until 2021?").
- **Avoid disputed "firsts" and superlatives** unless they are settled beyond argument (YouTube's first video, the first Real Housewives franchise). "The first designer to..." is usually disputed.
- **Avoid recent events** near or after your knowledge cutoff.
- **Pin down the edge.** If a fact is true only for one version (US vs UK show, the original series vs a reboot, the 2004 film vs the musical), say which in the clue.
- **Numbers**: use them only when exact and well established (a cat has 30 adult teeth; a giraffe has 7 neck vertebrae). Avoid "about" numbers where a wrong choice could be close enough to argue.
- **Notes must be true too.** A note is an extra fact or a joke. If it states a fact, the same rules apply. When unsure, make it a joke instead.

Before finishing, reread every clue as a hard-to-please expert in that topic and ask: is the answer definitely right? Could any wrong choice be defended? Is anything dated or vague?

## Categories

Use the same Category ids as the first Game: `fashion`, `pop-culture`, `reality-tv`, `animals`, `game-show`, `internet`, `blueberry`.

- **fashion**: designers, houses, iconic looks, fabrics, jewelry, beauty brands.
- **pop-culture**: films, TV, music and celebrities from 2000 to 2026.
- **reality-tv**: Vanderpump Rules, The Real Housewives, The Bachelor, Love Island, Love Is Blind, Selling Sunset, The Secret Lives of Mormon Wives, Drag Race, Project Runway and similar. Be careful with which network, which season, and who was main cast.
- **animals**: the 100 is easy for anyone; the 300 is something a vet enjoys knowing (anatomy, physiology, vaccines, parasites, breeds, zoology). State veterinary facts exactly as a vet would.
- **game-show**: general knowledge in quiz style (geography, science, history, numbers) plus trivia about TV game shows (The Price Is Right, Wheel of Fortune, Family Feud). Questions about a show are fine; never copy any show's format, wording or clues.
- **internet**: internet personalities, platforms, memes and viral moments. Stick to facts that are settled and neutral.
- **blueberry**: cat knowledge in Blueberry's voice. **Do not invent facts about the real cat or the couple.** The only known facts: Blueberry is a male tabby who steals human food (Cheez-Its, cookie cake, SunChips), he has a navy striped tie and red pajamas, and the second cat, Lemon, is a tortoiseshell. Everything else must be general, verifiable cat knowledge framed in his voice ("Blueberry still steals the cookie cake, but cats can't taste which flavor?"). The same applies to notes and jokes: don't claim he does things nobody told you about.

## Difficulty by value

- **100**: most people get it. A warm-up.
- **200**: a fan of the topic gets it; others might guess.
- **300**: a real fan or professional gets it. For `animals` and `blueberry`, this is where vet-level knowledge belongs.

The final clue can be any difficulty, but it should be satisfying to know. Its title should hint at the topic so the wager is an informed choice.

## Writing the wrong choices

- All four choices are the same kind of thing (four presidents, four breeds, four numbers) and similar in length and style, so the right one doesn't stand out.
- Wrong choices should be plausible to someone who doesn't know, and clearly wrong to someone who does. Good sources: the thing it's often confused with (Angora rabbit for mohair), a related answer that belongs elsewhere (Vocal Adrenaline for the Glee club), or the obvious guess that isn't true (Sydney for the capital of Australia).
- **Never** use a wrong choice that is partly true or true in another version (a later host, a remake, a regional name, a scientific alias of the answer).
- Avoid "All of the above", "None of the above" and joke choices, except very occasionally for warmth.
- "Which is NOT..." clues are fine now and then; make sure exactly one choice is not.
- Write the correct choice anywhere in the list. The screen shuffles choices with a seed per day, and spreads the correct position evenly over the Level, so file order doesn't matter.

## Tone

Blueberry is the host: warm, a little showbiz, cat puns welcome. Board titles are short and playful ("Counter Crimes", "Teen Screen"). Notes are one short sentence or two, kind, and never mock a real person. Nothing about scandals, bodies, health, legal trouble or relationships of real people. Nothing sexual or gruesome. Avoid politics and religion. Song lyrics are not allowed (titles are fine).

## Variety

- Each Level uses 3 different Categories on its board. Rotate so every Category appears regularly (about 6 times in 14 days). The final clue can be any Category; prefer one that is not on that day's board.
- Never repeat a clue, and don't repeat a fact in different words within about two weeks. Don't reuse the exact Prompts of the Rare Answers Levels in `levels/`.
- Day 1 is the Birthday: Blueberry's hosting lines already say so; the facts stay ordinary.

## File format

One Level per file at `show-levels/day-NNN.json` (three-digit day). Day 1 is the Birthday, Sunday, December 6, 2026; day N is N - 1 days later. Days run from 1 with no gaps, so a new Level takes the next number.

```json
{
  "day": 15,
  "categories": [
    {
      "category": "animals",
      "title": "Creature Feature",
      "clues": [
        { "value": 100, "text": "A group of lions is called a...", "choices": ["Pride", "Pack", "Herd", "Flock"], "answer": "Pride" },
        { "value": 200, "text": "...", "choices": ["...", "...", "...", "..."], "answer": "...", "note": "..." },
        { "value": 300, "text": "...", "choices": ["...", "...", "...", "..."], "answer": "..." }
      ]
    }
  ],
  "final": {
    "category": "pop-culture",
    "title": "A Birthday Dress",
    "text": "...",
    "choices": ["...", "...", "...", "..."],
    "answer": "...",
    "note": "..."
  }
}
```

That example is cut short: a real Level has exactly 3 categories. Rules the validator enforces (`src/show/validate.ts`):

- Top-level keys `day`, `categories`, `final`; no unknown keys anywhere.
- Exactly 3 categories with 3 different Category ids; each has `category`, `title` and `clues`.
- Exactly 3 clues per category, with `value` 100, 200, 300 in that order.
- Each clue (and the final) has `text`, exactly 4 distinct non-empty `choices`, and `answer`: either the index of the correct choice (0 to 3) or the correct choice's exact text (preferred, since it is easier to check). `note` is optional.
- Limits so everything fits a phone: `title` 24 characters, `text` 140, each choice 40, `note` 120. No leading or trailing spaces.
- No clue text repeated within a Level, or across Levels.

## Self-check

```
npm run check:show
```

It runs the real checker on every file in `show-levels/` and prints `OK` or the problems. Then run `npm test`, which includes the same gate. The checker cannot judge truth; your final reread can.
