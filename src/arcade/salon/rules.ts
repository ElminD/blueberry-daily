// The rules of Lemon's Salon, with no React and no drawing: who asks for what, how each step is
// scored, how the clients get pickier, and what she unlocks. Every random choice takes an Rng, so a
// seed replays the same shift (and the tests can pin one down).

/** A random number in [0, 1), like Math.random. */
export type Rng = () => number;

/** A small seedable generator (mulberry32). The same seed always gives the same stream. */
export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: Rng, items: readonly T[]): T {
  return items[Math.min(items.length - 1, Math.floor(rng() * items.length))]!;
}

const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));

// ---------------------------------------------------------------------------------------------
// What a wig can be

export const WIG_COLORS = ['blonde', 'brunette', 'black', 'pink', 'red', 'blue', 'purple', 'silver', 'mint'] as const;
export type WigColor = (typeof WIG_COLORS)[number];

export const COLOR_LABEL: Readonly<Record<WigColor, string>> = {
  blonde: 'blonde',
  brunette: 'brunette',
  black: 'jet black',
  pink: 'bubblegum pink',
  red: 'fiery red',
  blue: 'blueberry blue',
  purple: 'fig purple',
  silver: 'silver',
  mint: 'mint green',
};

export const HAIR_STYLES = ['sleek', 'waves', 'blowout', 'curls'] as const;
export type HairStyle = (typeof HAIR_STYLES)[number];

export const STYLE_LABEL: Readonly<Record<HairStyle, string>> = {
  sleek: 'sleek straight',
  waves: 'beach waves',
  blowout: 'blowout',
  curls: 'bouncy curls',
};

export const LENGTH_NAMES = ['bob', 'shoulder', 'long'] as const;
export type LengthName = (typeof LENGTH_NAMES)[number];

/**
 * Hair length is counted in rows of pixels hanging below the ears. A wig comes out of the box
 * overgrown, and can never be cut shorter than a (very funny) tuft.
 */
export const START_LENGTH = 30;
export const MIN_LENGTH = 4;
export const LENGTH_ROWS: Readonly<Record<LengthName, number>> = { bob: 14, shoulder: 21, long: 27 };
export const LENGTH_LABEL: Readonly<Record<LengthName, string>> = { bob: 'Chin-length', shoulder: 'Shoulder length', long: 'Long' };

/** Bangs come down over the eyes and want cutting back to the brow. */
export const START_BANGS = 7;
export const TARGET_BANGS = 2;

/** The styler's heads. The dryer dries; each of the others makes one style. */
export const ATTACHMENTS = ['dryer', 'paddle', 'round', 'wide-barrel', 'slim-barrel'] as const;
export type Attachment = (typeof ATTACHMENTS)[number];

export const ATTACHMENT_LABEL: Readonly<Record<Attachment, string>> = {
  dryer: 'Dryer',
  paddle: 'Paddle',
  round: 'Round',
  'wide-barrel': 'Wide',
  'slim-barrel': 'Slim',
};

export const ATTACHMENT_NAME: Readonly<Record<Attachment, string>> = {
  dryer: 'concentrator nozzle',
  paddle: 'paddle brush',
  round: 'round brush',
  'wide-barrel': 'wide curling barrel',
  'slim-barrel': 'slim curling barrel',
};

export const ATTACHMENT_STYLE: Readonly<Record<Attachment, HairStyle | null>> = {
  dryer: null,
  paddle: 'sleek',
  round: 'blowout',
  'wide-barrel': 'waves',
  'slim-barrel': 'curls',
};

/** The attachment that makes a style. */
export function attachmentFor(style: HairStyle): Attachment {
  return ATTACHMENTS.find((a) => ATTACHMENT_STYLE[a] === style)!;
}

/**
 * How one lock of hair looks right now. A wig starts "raw" (dusty, from the box), is "wet" after the
 * wash and "dry" after the dryer. The styler then leaves a style, or "limp" (not enough heat) or
 * "frizz" (too much).
 */
export type Finish = 'raw' | 'wet' | 'dry' | 'limp' | 'frizz' | HairStyle;

export interface HairSection {
  readonly length: number;
  readonly finish: Finish;
  /** Released in the middle of the sweet spot. */
  readonly perfect: boolean;
  /** How many times it was styled again after the first go; every extra pass singes it a little. */
  readonly redos: number;
}

export interface Hair {
  readonly color: WigColor;
  /** Left to right across the head; always an even number, half on each side of the face. */
  readonly sections: readonly HairSection[];
  /** Rows of fringe over the forehead, or null for a wig with no bangs. */
  readonly bangs: number | null;
  readonly ponytail: boolean;
  /** Shampoo foam, 0 to 1. Only for drawing. */
  readonly lather?: number;
}

/** A fresh wig from the box: far too long, dusty, with a fringe over the eyes if the look has bangs. */
export function newWig(color: WigColor, sections: number, bangs: boolean): Hair {
  const one: HairSection = { length: START_LENGTH, finish: 'raw', perfect: false, redos: 0 };
  return { color, sections: new Array<HairSection>(sections).fill(one), bangs: bangs ? START_BANGS : null, ponytail: false };
}

// ---------------------------------------------------------------------------------------------
// Unlocks, earned with stars over every shift she has ever worked

export type UnlockKind = 'attachment' | 'color' | 'decor';
export const DECOR = ['garland', 'plant', 'disco-ball'] as const;
export type Decor = (typeof DECOR)[number];

export interface Unlock {
  readonly kind: UnlockKind;
  readonly id: string;
  /** Lifetime stars needed. */
  readonly stars: number;
  readonly label: string;
}

export const UNLOCKS: readonly Unlock[] = [
  { kind: 'attachment', id: 'round', stars: 4, label: 'Round brush (blowouts)' },
  { kind: 'attachment', id: 'slim-barrel', stars: 9, label: 'Slim curling barrel (bouncy curls)' },
  { kind: 'color', id: 'red', stars: 14, label: 'Fiery red wigs' },
  { kind: 'decor', id: 'garland', stars: 20, label: 'Sparkle garland' },
  { kind: 'color', id: 'blue', stars: 27, label: 'Blueberry blue wigs' },
  { kind: 'decor', id: 'plant', stars: 35, label: 'Salon plant' },
  { kind: 'color', id: 'purple', stars: 44, label: 'Fig purple wigs' },
  { kind: 'decor', id: 'disco-ball', stars: 54, label: 'Disco ball' },
  { kind: 'color', id: 'silver', stars: 65, label: 'Silver wigs' },
  { kind: 'color', id: 'mint', stars: 78, label: 'Mint green wigs' },
];

const STARTING_COLORS: readonly WigColor[] = ['blonde', 'brunette', 'black', 'pink'];
const STARTING_ATTACHMENTS: readonly Attachment[] = ['dryer', 'paddle', 'wide-barrel'];

export interface Unlocked {
  readonly colors: readonly WigColor[];
  readonly attachments: readonly Attachment[];
  readonly decor: readonly Decor[];
}

/** Everything she has with this many lifetime stars, in a steady order. */
export function unlockedAt(stars: number): Unlocked {
  const has = new Set(UNLOCKS.filter((u) => stars >= u.stars).map((u) => u.id));
  return {
    colors: WIG_COLORS.filter((c) => STARTING_COLORS.includes(c) || has.has(c)),
    attachments: ATTACHMENTS.filter((a) => STARTING_ATTACHMENTS.includes(a) || has.has(a)),
    decor: DECOR.filter((d) => has.has(d)),
  };
}

/** What going from one star count to another unlocks. */
export function newUnlocks(before: number, after: number): Unlock[] {
  return UNLOCKS.filter((u) => u.stars > before && u.stars <= after);
}

/** The next thing to work toward, or null when she has it all. */
export function nextUnlock(stars: number): Unlock | null {
  return UNLOCKS.find((u) => u.stars > stars) ?? null;
}

// ---------------------------------------------------------------------------------------------
// Difficulty

export interface Difficulty {
  /** 0 for the first client of a shift, then up by one each client. */
  readonly level: number;
  /** Locks of hair to trim and style. */
  readonly sections: 2 | 4 | 6;
  /** Rows either side of the requested length that still count as spot on. */
  readonly trimTolerance: number;
  /** Milliseconds between snips while the scissors are held. */
  readonly snipMs: number;
  /** Milliseconds for the heat meter to run from cold to scorched. */
  readonly heatMs: number;
  /** Width of the sweet spot, as a share of the meter. */
  readonly sweetWidth: number;
  /** Lather lost per second while scrubbing, so she has to keep at it. */
  readonly latherDecay: number;
  readonly bangsChance: number;
  readonly ponytailChance: number;
  /** Chance of two styles in one look (a different one framing the face). */
  readonly mixChance: number;
}

/** How demanding the client at this place in the shift is. Every number only ever gets harder. */
export function difficultyFor(clientIndex: number): Difficulty {
  const level = Math.max(0, Math.floor(clientIndex));
  return {
    level,
    sections: level < 2 ? 2 : level < 6 ? 4 : 6,
    trimTolerance: level < 3 ? 2 : level < 10 ? 1 : 0,
    snipMs: Math.max(70, 150 - level * 8),
    heatMs: Math.max(1200, 2400 - level * 110),
    sweetWidth: Math.max(0.12, 0.3 - level * 0.018),
    latherDecay: level < 3 ? 0 : Math.min(0.12, 0.03 + (level - 3) * 0.015),
    bangsChance: level < 2 ? 0 : Math.min(0.6, 0.3 + level * 0.03),
    ponytailChance: level < 3 ? 0 : Math.min(0.4, 0.2 + level * 0.02),
    mixChance: level < 5 ? 0 : Math.min(0.6, 0.3 + (level - 5) * 0.05),
  };
}

// ---------------------------------------------------------------------------------------------
// The request

export interface LookRequest {
  readonly color: WigColor;
  readonly length: LengthName;
  /** The style wanted on each section, left to right. Usually all the same. */
  readonly styles: readonly HairStyle[];
  readonly bangs: boolean;
  readonly ponytail: boolean;
}

/** Where on the heat meter (0 to 1) a section wants the styler taken off. */
export interface SweetSpot {
  readonly start: number;
  readonly end: number;
}

/** One client's visit: who, what they want, and how fussy the hair is. */
export interface Job {
  readonly clientIndex: number;
  readonly difficulty: Difficulty;
  readonly request: LookRequest;
  readonly sweetSpots: readonly SweetSpot[];
}

/** A look to ask for, using only the colors and attachments she owns. */
export function generateRequest(rng: Rng, difficulty: Difficulty, unlocked: Unlocked): LookRequest {
  const styles = HAIR_STYLES.filter((s) => unlocked.attachments.includes(attachmentFor(s)));
  const color = pick(rng, unlocked.colors);
  const length = pick(rng, LENGTH_NAMES);
  const main = pick(rng, styles);
  const bangs = rng() < difficulty.bangsChance;
  const ponytail = rng() < difficulty.ponytailChance;
  const mixed = rng() < difficulty.mixChance && styles.length > 1 && difficulty.sections > 2;
  const accent = mixed ? pick(rng, styles.filter((s) => s !== main)) : main;
  // The two locks beside the face take the accent style.
  const half = difficulty.sections / 2;
  const perSection = Array.from({ length: difficulty.sections }, (_, i) => (i === half - 1 || i === half ? accent : main));
  return { color, length, styles: perSection, bangs, ponytail };
}

/** A sweet spot somewhere in the upper middle of the meter, so no two sections share a rhythm. */
export function generateSweetSpot(rng: Rng, difficulty: Difficulty): SweetSpot {
  const start = 0.4 + rng() * (0.92 - 0.4 - difficulty.sweetWidth);
  return { start, end: start + difficulty.sweetWidth };
}

export function generateJob(rng: Rng, clientIndex: number, unlocked: Unlocked): Job {
  const difficulty = difficultyFor(clientIndex);
  const request = generateRequest(rng, difficulty, unlocked);
  const sweetSpots = request.styles.map(() => generateSweetSpot(rng, difficulty));
  return { clientIndex, difficulty, request, sweetSpots };
}

/** The main style and, for a mixed look, the one framing the face. */
export function requestStyles(request: LookRequest): { main: HairStyle; accent: HairStyle | null } {
  const main = request.styles[0]!;
  const accent = request.styles.find((s) => s !== main) ?? null;
  return { main, accent };
}

/** The request in words, e.g. "Long bouncy curls in bubblegum pink, with bangs". */
export function describeRequest(request: LookRequest): string {
  const { main, accent } = requestStyles(request);
  let words = `${LENGTH_LABEL[request.length]} ${STYLE_LABEL[main]}`;
  if (accent) words += `, with ${STYLE_LABEL[accent]} framing the face`;
  words += `, in ${COLOR_LABEL[request.color]}`;
  if (request.bangs) words += ', with bangs';
  if (request.ponytail) words += ', up in a high ponytail';
  return words;
}

/** The finished look exactly as asked: what the picture on the request card shows. */
export function idealHair(request: LookRequest): Hair {
  return {
    color: request.color,
    sections: request.styles.map((style) => ({ length: LENGTH_ROWS[request.length], finish: style, perfect: true, redos: 0 })),
    bangs: request.bangs ? TARGET_BANGS : null,
    ponytail: request.ponytail,
  };
}

// ---------------------------------------------------------------------------------------------
// Step 1: wash

/** Rinsing runs past 1 (just clean); beyond this the client is getting soaked. */
export const RINSE_SOAKED = 1.3;
export const RINSE_MAX = 1.8;

/**
 * Wash score out of 100: 60 for lather (every spot scrubbed to a full foam) and 40 for the rinse
 * (all the suds out, without drowning the client).
 */
export function scoreWash(lather: readonly number[], rinse: number): number {
  const foam = lather.length === 0 ? 0 : lather.reduce((sum, l) => sum + clamp(l, 0, 1), 0) / lather.length;
  let rinsed: number;
  if (rinse < 1) rinsed = clamp(rinse, 0, 1);
  else if (rinse <= RINSE_SOAKED) rinsed = 1;
  else rinsed = clamp(1 - ((rinse - RINSE_SOAKED) / (RINSE_MAX - RINSE_SOAKED)) * 0.6, 0.4, 1);
  return Math.round(foam * 60 + rinsed * 40);
}

// ---------------------------------------------------------------------------------------------
// Step 2: trim

export type TrimVerdict = 'long' | 'right' | 'short';

/** Whether a length is still too long, spot on, or cut too short. */
export function trimVerdict(length: number, target: number, tolerance: number): TrimVerdict {
  if (length > target + tolerance) return 'long';
  if (length < target - tolerance) return 'short';
  return 'right';
}

/** One lock's trim score: full marks inside the tolerance, then 9 a row too long or 14 a row too short. */
export function trimSectionScore(length: number, target: number, tolerance: number): number {
  const off = length - target;
  if (Math.abs(off) <= tolerance) return 100;
  if (off > 0) return Math.max(0, 100 - (off - tolerance) * 9);
  return Math.max(0, 100 - (-off - tolerance) * 14);
}

export interface TrimScore {
  readonly score: number;
  /** Locks (bangs included) cut shorter than asked. */
  readonly tooShort: number;
  readonly tooLong: number;
}

/** Trim score out of 100: the average over every lock, with the bangs counted as one more lock. */
export function scoreTrim(hair: Hair, request: LookRequest, difficulty: Difficulty): TrimScore {
  const target = LENGTH_ROWS[request.length];
  const tol = difficulty.trimTolerance;
  const marks = hair.sections.map((s) => ({ verdict: trimVerdict(s.length, target, tol), score: trimSectionScore(s.length, target, tol) }));
  if (request.bangs && hair.bangs !== null) {
    // Bangs are a short strip, so one row matters more there: the tolerance is never above 1.
    const bangsTol = Math.min(1, tol);
    marks.push({
      verdict: trimVerdict(hair.bangs, TARGET_BANGS, bangsTol),
      score: trimSectionScore(hair.bangs * 3, TARGET_BANGS * 3, bangsTol * 3),
    });
  }
  const score = Math.round(marks.reduce((sum, m) => sum + m.score, 0) / marks.length);
  return {
    score,
    tooShort: marks.filter((m) => m.verdict === 'short').length,
    tooLong: marks.filter((m) => m.verdict === 'long').length,
  };
}

/** One snip of the scissors: a row off, down to the shortest a wig can go. */
export function snip(length: number, min = MIN_LENGTH): number {
  return Math.max(min, length - 1);
}

// ---------------------------------------------------------------------------------------------
// Step 3: style

/** The dryer meter runs 0 (dripping) to DRY_MAX (parched). Hair holds a style once it is DRY_READY. */
export const DRY_READY = 0.7;
export const DRY_PARCHED = 0.92;
export const DRY_MAX = 1.3;

export type HeatOutcome = 'limp' | 'good' | 'perfect' | 'frizz';

/** What letting go at this heat does: under the sweet spot is limp, over it frizzes. */
export function heatOutcome(heat: number, spot: SweetSpot): HeatOutcome {
  if (heat < spot.start) return 'limp';
  if (heat > spot.end) return 'frizz';
  const quarter = (spot.end - spot.start) / 4;
  return heat >= spot.start + quarter && heat <= spot.end - quarter ? 'perfect' : 'good';
}

/**
 * Styles one lock. The style is whatever the attachment makes, asked for or not. Hair that is still
 * wet steams and falls limp whatever the timing. Styling a lock a second time counts as a redo.
 */
export function styleSection(section: HairSection, attachment: Attachment, outcome: HeatOutcome, dryness: number): HairSection {
  const style = ATTACHMENT_STYLE[attachment];
  if (style === null) return section;
  const styledBefore = section.finish !== 'raw' && section.finish !== 'wet' && section.finish !== 'dry';
  const redos = section.redos + (styledBefore ? 1 : 0);
  if (dryness < DRY_READY || outcome === 'limp') return { ...section, finish: 'limp', perfect: false, redos };
  if (outcome === 'frizz') return { ...section, finish: 'frizz', perfect: false, redos };
  return { ...section, finish: style, perfect: outcome === 'perfect', redos };
}

/** One lock's style score against the style asked for. */
export function styleSectionScore(section: HairSection, wanted: HairStyle): number {
  let score: number;
  if (section.finish === wanted) score = section.perfect ? 100 : 85;
  else if (section.finish === 'limp') score = 40;
  else if (section.finish === 'frizz') score = 30;
  else if (section.finish === 'dry') score = 15;
  else if (section.finish === 'raw' || section.finish === 'wet') score = 0;
  else score = 35; // a nice style, just not the one they asked for
  return Math.max(0, score - section.redos * 10);
}

/** The blow-dry score: full marks for stopping between ready and parched. */
export function scoreDry(dryness: number): number {
  if (dryness < DRY_READY) return Math.round((clamp(dryness, 0, DRY_READY) / DRY_READY) * 70);
  if (dryness <= DRY_PARCHED) return 100;
  return Math.round(clamp(100 - ((dryness - DRY_PARCHED) / (DRY_MAX - DRY_PARCHED)) * 60, 40, 100));
}

/** Style score out of 100: a fifth for the blow-dry, the rest for the locks, less 15 for the wrong updo. */
export function scoreStyle(hair: Hair, request: LookRequest, dryness: number): number {
  const locks = hair.sections.reduce((sum, s, i) => sum + styleSectionScore(s, request.styles[i] ?? request.styles[0]!), 0);
  const average = hair.sections.length === 0 ? 0 : locks / hair.sections.length;
  const updo = hair.ponytail === request.ponytail ? 0 : 15;
  return Math.round(clamp(scoreDry(dryness) * 0.2 + average * 0.8 - updo, 0, 100));
}

// ---------------------------------------------------------------------------------------------
// The result

export interface ClientScore {
  readonly wash: number;
  readonly trim: number;
  readonly style: number;
  readonly colorMatch: boolean;
  readonly tooShort: number;
  /** 0 to 100. */
  readonly total: number;
  /** 1 to 5. */
  readonly stars: number;
  /** Dollars in the tip jar. */
  readonly tips: number;
}

export const COLOR_PENALTY = 15;

/** 1 to 5 stars for a total out of 100. */
export function starsFor(total: number): number {
  return total >= 90 ? 5 : total >= 75 ? 4 : total >= 55 ? 3 : total >= 35 ? 2 : 1;
}

/** Tips grow with the score and with how far into the shift she is: pickier clients tip better. */
export function tipsFor(total: number, level: number): number {
  return Math.round((total / 5) * (1 + level * 0.15));
}

/** Styling counts for half, the trim for 30 and the wash for 20; the wrong wig color costs 15. */
export function scoreClient(parts: { wash: number; hair: Hair; dryness: number }, job: Job): ClientScore {
  const trim = scoreTrim(parts.hair, job.request, job.difficulty);
  const style = scoreStyle(parts.hair, job.request, parts.dryness);
  const colorMatch = parts.hair.color === job.request.color;
  const total = Math.round(clamp(parts.wash * 0.2 + trim.score * 0.3 + style * 0.5 - (colorMatch ? 0 : COLOR_PENALTY), 0, 100));
  return {
    wash: parts.wash,
    trim: trim.score,
    style,
    colorMatch,
    tooShort: trim.tooShort,
    total,
    stars: starsFor(total),
    tips: tipsFor(total, job.difficulty.level),
  };
}

/** A shift starts with three hearts. A client who leaves with two stars or fewer takes one. */
export const SHIFT_HEARTS = 3;
export function heartsAfter(hearts: number, stars: number): number {
  return stars <= 2 ? Math.max(0, hearts - 1) : hearts;
}

export type ClientMood = 'calm' | 'happy' | 'thrilled' | 'shocked' | 'unimpressed';

/** The face the client makes at the mirror. */
export function moodFor(stars: number): ClientMood {
  return stars >= 5 ? 'thrilled' : stars >= 4 ? 'happy' : stars >= 3 ? 'calm' : stars >= 2 ? 'unimpressed' : 'shocked';
}

const REVIEWS: Readonly<Record<number, readonly string[]>> = {
  5: ['I am the moment.', 'Ten out of ten. No notes.', 'Somebody call the reunion special.'],
  4: ['Okay, I look expensive.', 'Cute! Very cute.', 'I would wear this to a reunion.'],
  3: ['It is giving... hair.', 'Fine. It is fine.', 'I have had worse. From a dog groomer.'],
  2: ['Hmm. I asked for the picture.', 'I will be wearing a hat home.', 'Is there a manager cat?'],
  1: ['I am not here to make friends.', 'What have you done.', 'This is going in my confessional.'],
};

/** What the client says, picked with the rng so a seeded shift reads the same. */
export function reviewFor(rng: Rng, score: ClientScore): string {
  if (score.tooShort > 0 && score.stars <= 3) return 'It will grow back. It is a wig. It will NOT grow back.';
  return pick(rng, REVIEWS[score.stars]!);
}
