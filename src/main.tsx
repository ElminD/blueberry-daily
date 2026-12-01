import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/jersey-15/400.css';
import './ui/theme.css';
import App from './App';
import { isMapPreview } from './map/route';
import { registerServiceWorker } from './pwa/register';
import { isShowRoute, ShowRoute } from './show/ShowRoute';

// ?word (or ?word=<day>): Blueberry's Word on its own, for testing (#79).
const WordPreview = lazy(() => import('./word/WordPreview'));
const wordPreview = new URLSearchParams(window.location.search).has('word');

// ?map opens "Where's Blueberry?" on its own until it is on the home screen (issue #77).
const MapPreview = lazy(() => import('./map/MapPreview'));
const mapPreview = isMapPreview(window.location.search);

function Root() {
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
