# Level Guide

This guide is for you, the Claude model that writes Levels for the Rare Answers Game. Terms are defined in [CONTEXT.md](../CONTEXT.md). Read this whole file before writing anything.

## Why this matters

The game is a birthday gift for one person, the Recipient. Each day she gets one new Level of 7 Prompts. For each Prompt she has 30 seconds to type one answer on her phone. If her answer is in the Answer Bank she scores 1, 2, 3 or 5 points depending on its Rarity tier. If it isn't, she scores nothing.

No person reviews a Level before she sees it (ADR 0002). Your Level merges as soon as the tests pass, and the tests can only check structure. They cannot tell whether an answer is true, whether a Prompt is kind, or whether you forgot an obvious answer. That part is on you. Two failures hurt most:

- A correct answer she types that isn't in the bank. It scores zero and feels unfair. Completeness is the main job.
- A wrong, dated or unkind answer in the bank. It may be shown to her, and it makes the gift look careless.

## The player

- She is a veterinarian. Animal Prompts should have easy tier 1 answers anyone knows, but the rare tiers should reward what a vet knows: breeds, anatomy, species, and light, non-gruesome conditions. Something a typical player finds obscure (a Devon Rex, the hyoid bone) may be ordinary to her, so rate it lower than you would for a general audience.
- She likes fashion, pop culture from 2000 to 2026, reality TV (Vanderpump Rules, The Real Housewives, The Secret Lives of Mormon Wives and similar), game-show trivia (The Price Is Right, Jeopardy!) and internet personalities (Trisha Paytas, Alix Earle and similar).
- Her cat is Blueberry, a male tabby who steals food: Cheez-Its, cookie cake, SunChips, takeout noodles, sesame chicken. Her second cat is Lemon, a tortoiseshell. The `blueberry` Category is light, playful Prompts in that spirit ("A snack Blueberry would steal off the counter"). Its Answer Bank is a broad list of plausible answers, not claims about her real home, except that his known favorites belong at tier 1 because they are the first thing she'll think of.

Category ids are fixed: `fashion`, `pop-culture`, `reality-tv`, `animals`, `game-show`, `internet`, `blueberry`.

## Writing a good Prompt

A good Prompt is a short noun phrase starting with "A" or "An" that names a set with many members and a clear edge: "A cat breed", "A US state capital", "A game played on The Price Is Right".

**Many valid answers.** The validator needs at least 12 and allows up to 200. Aim for 30 or more, and go well past that when the set allows it (the drafts have dog breeds at about 200 and elements at 118). Three reasons: she has one guess and you want almost any correct guess to score; four Rarity tiers need room to be meaningful; and a big set is a sign the Prompt is open enough to be fun. If you can't reach 25 confident answers, pick another Prompt.

**A clear boundary.** She should know what counts without asking. If the set has a fuzzy edge, put the edge in the text: "A reality competition show (not a dating show)", "A fashion brand founded in Italy", "A word for a baby or young animal", "A Vanderpump Rules cast member from seasons 1 to 11". Then build the bank to that exact boundary. When an answer sits right on the edge and most people would count it, include it (Pinto and Palomino as horse "breeds"). When it is plainly outside, leave it out even if she might type it (coat patterns like "tabby" are not cat breeds).

**Stable over time.** Levels stay replayable for months. Avoid "current", "this year", "latest", "top-rated", rankings, records, and open sets that keep growing (a singer's albums, a franchise still releasing films, a show still adding cast). Close the set instead: a show that has ended, a numbered range of seasons, a decade.

**Answerable in a few typed words.** Answers should be names or short phrases she can type in a few seconds. Avoid sets of long titles, quotes, numbers, dates and scores. The validator caps answers at 40 characters.

**No tricks.** Plain wording, no double meanings, no "gotcha" exclusions hidden in the phrasing. The Prompt text is limited to 80 characters.

### Bad Prompts and why

- "A current Real Housewife." The cast changes every season, so the bank goes stale, and "current" depends on the day she plays.
- "Something Blueberry does at 3 a.m." Answers are free-form actions ("zoomies", "runs around", "yells at the door") that no bank can anticipate. Blueberry Prompts should have nouns for answers: snacks, objects, places, toys.
- "A popular podcast." The long tail is endless and "popular" has no edge. She will name a real podcast you didn't list.
- "A Taylor Swift album." Fewer than 15 answers, too few for four tiers, and the set may grow after you write it.

## Assigning Rarity

There is no crowd to measure, so you estimate how likely an answer is to come to mind for her within 30 seconds (ADR 0003).

- **Tier 1 (1 point):** what most people say first. Siamese, Persian, Maine Coon.
- **Tier 2 (2 points):** well known but not the first thought. Russian Blue, Scottish Fold.
- **Tier 3 (3 points):** a fan or someone in the field would know it. Cornish Rex, Turkish Van.
- **Tier 4 (5 points):** correct, but it would surprise a fan. Khao Manee, Lykoi.

Rate for this player, per Category. For a vet, common clinical knowledge drops a tier. In `blueberry`, his known favorites are tier 1. In reality TV, the main cast of her favorite shows is tier 1 even if a general audience wouldn't know them.

The validator enforces a spread: all four tiers present, at least 3 tier 1 answers, and no more than 40% at tier 4. These exist because a bank with almost no easy answers is frustrating, and a bank that is mostly tier 4 makes the points meaningless. In practice, aim for roughly 10 to 15% tier 1, 25% tier 2, 30 to 35% tier 3 and at most 30% tier 4. Leave margin under the 40% cap, because completing a bank usually means adding deep cuts, and every draft that skipped this step hit the cap and had to be rebalanced.

When two entries are close in spelling, a typo that is equally close to both is credited to the lower tier. You don't need to avoid such pairs; just know the rare one only scores when typed accurately.

## Completeness and aliases

**List every reasonable correct answer, including the obvious ones.** Write the full set first, then assign tiers. Don't stop at the interesting answers; a missing tier 1 answer is the most common way to make her lose a point she earned. After a first pass, ask: "What would a casual fan type? What would a superfan type? What would she type, given her job and tastes?"

**How typed answers are matched** (`src/game/normalize.ts`, `src/game/match.ts`). The matcher already forgives:

- Case, accents, punctuation and spacing. "Spider-Man", "spiderman" and "Spider Man" all match. So do "Hermès" and "Hermes", "D.C." and "DC".
- A leading "the", "a" or "an", and "&" written as "and".
- Simple plurals with -s, -es and -ies ("poodles", "puppies").
- Small typos, measured on the shorter string without spaces: none for 3 letters or fewer, one edit for 4 to 7, two edits for 8 or more. Swapping two neighboring letters counts as one edit.

So do not add aliases for any of those. The validator rejects an alias that normalizes to the same text as another answer or alias in the Prompt (for example "Löwchen" with alias "Lowchen", "The Bachelor" with "Bachelor", or "Dolce & Gabbana" with "Dolce and Gabbana"), and it counts that as a failure.

The matcher does not forgive, so these need aliases:

- Alternate names, abbreviations and nicknames: "German Shepherd" / "Alsatian" / "GSD", "Real Housewives of Beverly Hills" / "RHOBH".
- Married, maiden and stage names: "Hailey Bieber" / "Hailey Baldwin".
- First names or surnames alone, when unambiguous inside this bank: "Regina George" / "Regina". Don't give a shared name to one person ("Weasley", "Tom").
- Irregular plurals and Latin forms: "Vertebra" / "Vertebrae", "Phalanges" / "Phalanx".
- Numbers written as words, both ways. Digits are never typo-matched: "Three Strikes" / "3 Strikes".
- Misspellings of three or more edits, and any misspelling of a short word: "Brittany" / "Britney".
- The common phrasing of the same thing: "Big Wheel" / "Showcase Showdown" / "Wheel".

## Accuracy

Only include an answer you are confident is correct. When you are unsure, leave it out. A missing rare answer costs her a few points once; a false answer can be shown to her and undermines the whole game. Prefer facts settled well before your knowledge cutoff.

Be most careful with:

- Cast lists. Who was main cast versus a guest, and which season. If a show has a recent season you don't know well, bound the Prompt to the seasons you do know.
- Which network a show is on. Spinoffs often air elsewhere (Real Housewives Ultimate Girls Trip is on Peacock, not Bravo; Vanderpump Villa is on Hulu).
- Dates and origins, when the Prompt depends on them ("founded in Italy", "famous on Vine first", "in the 2000s"). Moncler sounds Italian but was founded in France; Animal Jam launched in 2010.
- Winners, records and "firsts". Avoid Prompts built on them.
- Things that are not what they sound like: designer dog crosses are not breeds, coat patterns are not cat breeds, Przewalski's horse is not a domestic breed.

If you can't enumerate a Prompt's answers with confidence, don't write that Prompt.

## Tone and safety

The game is a gift. Everything should feel warm and fun.

- Never mock a real person. Listing a real person as an answer is fine; writing a Prompt about their scandal, health, body, weight, legal trouble, addiction or relationships is not. Keep to neutral, well-known facts (cast of a show, models, influencers). Leave out people mainly known for criminal cases or recent controversy, and don't use deadnames.
- Nothing sexual, in Prompts or answers. Leave out show titles and terms that are explicit or crude.
- Nothing gruesome. Animal anatomy is fine; injuries, euthanasia, disease close-ups and death are not.
- She is a vet, and she finds it funny that cats go for things they shouldn't have. In `blueberry` Prompts about what a cat would steal or get into, do accept foods that are bad for cats (chocolate, grapes, raisins, onions, garlic bread): she will type them, and a correct answer scoring nothing feels unfair. Still don't write a Prompt whose point is harming a cat.
- In animal Prompts, accept what a vet would naturally type even when it isn't a formal member of the category. For "A cat breed", Domestic Shorthair (DSH), Domestic Longhair (DLH) and Domestic Medium Hair (DMH) are accepted, with Domestic Shorthair as a common answer. Ask what she would say first at work, and make sure it's in the Answer Bank.
- Avoid politics and religion as topics.

## Variety

**Within a Level:**

- The validator requires at least 4 Categories. Aim for 6 or 7, usually one Prompt per Category, never more than two from one Category.
- No two Prompts with the same or largely overlapping answer sets.
- Mix difficulty: some Prompts any casual player can score on, a couple that reward her expertise. Open with an approachable one.

**Across Levels:**

- Never repeat a Prompt, including rewordings ("A breed of dog" after "A dog breed"). Before writing, read the Prompt texts in every file in `levels/` (and `drafts/levels/` if it exists) and list what has been used.
- Don't reuse the same topic within about two weeks even with different wording (two Harry Potter Prompts in a row, two Price Is Right Prompts in one week).
- Some overlap between banks is fine (a show can be both a Bravo show and a competition show).

## File format

One Level per file, at `levels/day-NNN.json` with the day as three digits. Day 1 is the Birthday, Sunday, December 6, 2026, and day N is N - 1 days later. Days must run from 1 with no gaps, so a new Level takes the next number after the highest existing one. The folder may hold only these files and `.gitkeep`.

```json
{
  "day": 6,
  "prompts": [
    {
      "category": "animals",
      "text": "A cat breed",
      "answerBank": [
        { "answer": "Siamese", "rarity": 1 },
        { "answer": "Maine Coon", "rarity": 1 },
        { "answer": "Norwegian Forest Cat", "aliases": ["Norwegian Forest", "Wegie"], "rarity": 2 },
        { "answer": "Lykoi", "aliases": ["Werewolf cat"], "rarity": 4 }
      ]
    }
  ]
}
```

That example is cut short: a real Level has exactly 7 Prompts, each with at least 12 answers. Allowed keys are `day` and `prompts` at the top; `category`, `text` and `answerBank` on a Prompt; `answer`, `aliases` (optional) and `rarity` on an entry. `answer` is the display form, so give it the proper spelling and capitalization. No leading or trailing spaces.

## Worked examples

**Good: "A game played on The Price Is Right"** (game-show, 91 answers). A closed, enumerable set that a fan knows deeply. Tier 1 is what anyone remembers: Plinko, Cliff Hangers, the Big Wheel, the Showcase. Tier 2 is games a casual viewer has seen often (Punch a Bunch, Ten Chances, Squeeze Play). Tier 3 is the long list of regular pricing games, and tier 4 is retired or rare ones (Barker's Bargain Bar, Hurdles). Aliases cover numbers ("Three Strikes" / "3 Strikes") and the usual names for things ("Big Wheel" / "Showcase Showdown"). The Big Wheel and Showcase aren't pricing games, but the Prompt says "a game played on", so they count.

**Good: "A bone in a cat's skeleton"** (animals, 62 answers). Anyone can say skull, rib or femur (tier 1). The rare tiers are real anatomy a vet knows and a trivia fan doesn't: fabella, hyoid, the ossicles. Everyday names are aliases of the anatomical ones ("Kneecap" for "Patella", "Shoulder blade" for "Scapula"), and irregular plurals are listed ("Vertebrae"). The os penis is left out on tone grounds.

**Good: "A snack Blueberry would steal off the counter"** (blueberry, 76 answers). A broad, plausible list of snack foods, with his real favorites (Cheez-It, SunChips, cookie cake) at tier 1 because she'll think of them first. Chocolate and grapes are accepted too: cats do go for them, and she'll type them.

## Self-check loop

After writing or editing a Level file, run the checker on its folder:

```
npm run check:drafts -- levels
```

With no folder it checks `drafts/levels`. It runs the project's real `validateLevel` on every `.json` file, checks the file name against `day`, and reports a Prompt text that repeats one in another file. You can pass several folders to check new files against existing ones, for example `npm run check:drafts -- drafts/levels levels`. It exits non-zero when anything is wrong.

Read every message, fix the cause, and run it again until it prints `OK`. Then run `npm test`, which includes the `levels/` folder gate (days from 1 with no gaps, no stray files).

The checker can't judge content, so before you finish, reread each Prompt as a hard-to-please fan of that topic:

1. Is any answer not definitely correct? Remove it.
2. What obvious answer is missing? Add it.
3. Is any tier off for this player? A vet's ordinary knowledge is not tier 4.
4. Would she type a common alternate name that isn't listed? Add it, unless the matcher already forgives it.
5. Is anything unkind, sexual, gruesome or dated? Remove it.
