import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/jersey-15/400.css';
import './ui/theme.css';
import App from './App';
import { registerServiceWorker } from './pwa/register';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

registerServiceWorker();
