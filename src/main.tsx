import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/jersey-15/400.css';
import './ui/theme.css';
import App from './App';
import { isMapPreview } from './map/route';
import { registerServiceWorker } from './pwa/register';
import { isShowRoute } from './show/route';

// Test routes that open one Game on its own, under their own save keys. Each loads lazily,
// like the Games on the home screen, so the main bundle stays small.
// ?word (or ?word=<day>): Blueberry's Word (#79).
const WordPreview = lazy(() => import('./word/WordPreview'));
const wordPreview = new URLSearchParams(window.location.search).has('word');

// ?map (or ?map=<day>): Where's Blueberry? (#77).
const MapPreview = lazy(() => import('./map/MapPreview'));
const mapPreview = isMapPreview(window.location.search);

// ?show (or ?show=<day>): The Blueberry Show (#88).
const ShowRoute = lazy(() => import('./show/ShowRoute').then((m) => ({ default: m.ShowRoute })));

// ?game=<id>&puzzle=<n>: one of the games in src/games/.
const GamePreview = lazy(() => import('./games/GamePreview'));
const gamePreview = new URLSearchParams(window.location.search).has('game');

function Root() {
  if (gamePreview) return <GamePreview />;
  if (wordPreview) return <WordPreview />;
  if (mapPreview) return <MapPreview />;
  if (isShowRoute(window.location.search)) return <ShowRoute />;
  return <App />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}>
      <Root />
    </Suspense>
  </StrictMode>,
);

registerServiceWorker();
