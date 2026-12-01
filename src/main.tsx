import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/jersey-15/400.css';
import './ui/theme.css';
import App from './App';
import { registerServiceWorker } from './pwa/register';

// ?word (or ?word=<day>): Blueberry's Word on its own, for testing (#79).
const WordPreview = lazy(() => import('./word/WordPreview'));
const wordPreview = new URLSearchParams(window.location.search).has('word');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {wordPreview ? <Suspense fallback={null}><WordPreview /></Suspense> : <App />}
  </StrictMode>,
);

registerServiceWorker();
