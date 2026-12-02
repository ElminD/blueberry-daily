// Every game in Lemon's Arcade, in the order the cards show. To add a game: build it in its own
// folder under src/arcade/ with a default-exported component that takes ArcadeGameProps, then give
// its entry here a `component`. An entry without one shows as a "coming soon" card.
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { StorageLike } from '../daily/progress';

/** What the arcade hands every game. */
export interface ArcadeGameProps {
  /** Where the game may keep its own save (under its own key). Null means this session only. */
  storage: StorageLike | null;
  /** Back to the arcade's list of games. */
  onExit: () => void;
}

export interface ArcadeGame {
  readonly id: string;
  readonly name: string;
  /** One short line for the card. */
  readonly blurb: string;
  /** Loaded only when she opens the game. Leave it out for a game that is not built yet. */
  readonly component?: LazyExoticComponent<ComponentType<ArcadeGameProps>>;
}

export const ARCADE_GAMES: readonly ArcadeGame[] = [
  {
    id: 'lemonade',
    name: "Lemon's Lemonade Stand",
    blurb: 'Squeeze, sweeten and serve a line of thirsty cats.',
    component: lazy(() => import('./lemonade')),
  },
  {
    id: 'salon',
    name: "Lemon's Salon",
    blurb: 'Wigs, cuts and color for the fanciest cats in town.',
    component: lazy(() => import('./SalonEntry')),
  },
];
