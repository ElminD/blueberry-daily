// The list she picks from: every tune in the set plus well-known tunes that are not in it, so the list
// does not give the answer away. Other names a tune goes by are accepted for that tune.
import { PUZZLES } from './puzzles';

export interface TuneName {
  id: string;
  name: string;
  /** Other names for the same tune. Typing one finds the tune and picking it is a right answer. */
  aka: readonly string[];
}

/** Names of tunes that are not in the set, none of them sharing a melody with a tune that is. */
const OTHER_TUNES: readonly string[] = [
  'Happy Birthday to You',
  'Mary Had a Little Lamb',
  'London Bridge',
  'Itsy Bitsy Spider',
  'The Wheels on the Bus',
  'Hot Cross Buns',
  'Row, Row, Row Your Boat',
  'Three Blind Mice',
  'The Farmer in the Dell',
  'Ring Around the Rosie',
  'Skip to My Lou',
  'Turkey in the Straw',
  'Clementine',
  'Red River Valley',
  'Shenandoah',
  'Home Sweet Home',
  'Beautiful Dreamer',
  'Swing Low, Sweet Chariot',
  'Go Tell It on the Mountain',
  'Battle Hymn of the Republic',
  "My Country, 'Tis of Thee",
  'This Land Is Your Land',
  'You Are My Sunshine',
  'Take Me Home, Country Roads',
  'Jolly Old Saint Nicholas',
  'Jingle Bell Rock',
  'White Christmas',
  'Rudolph the Red-Nosed Reindeer',
  'Frosty the Snowman',
  "Santa Claus Is Comin' to Town",
  'Let It Snow',
  'Winter Wonderland',
  'Silver Bells',
  'The First Noel',
  'Angels We Have Heard on High',
  'O Little Town of Bethlehem',
  'It Came Upon the Midnight Clear',
  'We Three Kings',
  'God Rest Ye Merry, Gentlemen',
  'O Holy Night',
  'Carol of the Bells',
  'The Little Drummer Boy',
  'Good King Wenceslas',
  'The Twelve Days of Christmas',
  'Up on the Housetop',
  'We Wish You a Merry Christmas',
  'Joy to the World',
  'Silent Night',
  'Hark! The Herald Angels Sing',
  'Deck the Halls',
  'Jingle Bells',
  'Away in a Manger',
  "O Come, All Ye Faithful",
  'Auld Lang Syne',
  'Twinkle, Twinkle, Little Star',
  'Camptown Races',
  'Ode to Joy',
  'Old MacDonald Had a Farm',
  'Oh! Susanna',
  'Amazing Grace',
  "Brahms' Lullaby",
  'Pop Goes the Weasel',
  "She'll Be Coming Round the Mountain",
  'Greensleeves',
  'Yankee Doodle',
  'Danny Boy',
  'My Bonnie Lies over the Ocean',
  'Molly Malone',
  'Scarborough Fair',
  'When the Saints Go Marching In',
  'Frere Jacques',
  'Take Me Out to the Ball Game',
  'America the Beautiful',
  'The Star-Spangled Banner',
  'Home on the Range',
  'For Elise',
  'Moonlight Sonata',
  'Canon in D',
  'Eine Kleine Nachtmusik',
  'The Blue Danube',
  'William Tell Overture',
  'In the Hall of the Mountain King',
  'Wedding March',
  'Bridal Chorus',
  'Symphony No. 5',
  'Minuet in G',
  'Habanera',
  'Can-Can',
  'Flight of the Bumblebee',
  'Dance of the Sugar Plum Fairy',
  'Swan Lake',
  'Hungarian Dance No. 5',
  'Morning Mood',
  'Ave Maria',
  'Pomp and Circumstance',
  'The Entertainer',
  'Maple Leaf Rag',
  'Stars and Stripes Forever',
  'Semper Fidelis',
  'Dixie',
  'Danse Macabre',
  'Funeral March of a Marionette',
  'The Nutcracker March',
  'Over the Rainbow',
  'Somewhere Over the Rainbow',
  'Ain\'t Misbehavin\'',
  'Sweet Caroline',
  'Hey Jude',
  'Let It Be',
  'Yesterday',
  'Singin\' in the Rain',
  'Edelweiss',
  'My Favorite Things',
  'Do-Re-Mi',
  'Supercalifragilisticexpialidocious',
  'A Spoonful of Sugar',
  'Let It Go',
  'Hakuna Matata',
  'Circle of Life',
  'Under the Sea',
  'A Whole New World',
  'Be Our Guest',
  'The Imperial March',
  'Star Wars Main Theme',
  'Mission: Impossible Theme',
  'Jaws Theme',
  'The Pink Panther Theme',
  'The Addams Family Theme',
  'Happy Days Theme',
  'Mickey Mouse Club March',
];

/** Lower case, no accents or punctuation, no leading "the". */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^(the|a|an) /, '');
}

export function slug(name: string): string {
  return normalize(name).replace(/ /g, '-');
}

/** Every tune a puzzle has, then the other names (any that match a name from the set are skipped), in one list. Built once. */
export function buildNames(): TuneName[] {
  const names: TuneName[] = PUZZLES.map((p) => ({ id: p.id, name: p.title, aka: p.aka }));
  const taken = new Set<string>();
  for (const n of names) {
    taken.add(normalize(n.name));
    for (const a of n.aka) taken.add(normalize(a));
  }
  for (const other of OTHER_TUNES) {
    const key = normalize(other);
    if (taken.has(key)) continue;
    taken.add(key);
    names.push({ id: `x-${slug(other)}`.slice(0, 40), name: other, aka: [] });
  }
  return names.sort((a, b) => normalize(a.name).localeCompare(normalize(b.name)));
}

export const NAMES: readonly TuneName[] = buildNames();

/** How many of the names are not tunes in the set. */
export const OTHER_COUNT = NAMES.length - PUZZLES.length;

export function nameOf(id: string): TuneName | undefined {
  return NAMES.find((n) => n.id === id);
}

export interface NameMatch {
  entry: TuneName;
  /** The other name that matched, when it was not the main one. */
  via: string | null;
}

/**
 * Names that match what she typed: every typed word starts a word of the name or of one of its other names.
 * Names that start with what she typed come first. An empty search gives the whole list.
 */
export function search(query: string, names: readonly TuneName[] = NAMES): NameMatch[] {
  const words = normalize(query).split(' ').filter(Boolean);
  if (words.length === 0) return names.map((entry) => ({ entry, via: null }));
  const hit = (text: string) => {
    const parts = normalize(text).split(' ');
    return words.every((w) => parts.some((p) => p.startsWith(w)));
  };
  const out: { match: NameMatch; rank: number }[] = [];
  for (const entry of names) {
    if (hit(entry.name)) {
      out.push({ match: { entry, via: null }, rank: normalize(entry.name).startsWith(words.join(' ')) ? 0 : 1 });
      continue;
    }
    const via = entry.aka.find(hit);
    if (via) out.push({ match: { entry, via }, rank: 2 });
  }
  return out.sort((a, b) => a.rank - b.rank).map((o) => o.match);
}
