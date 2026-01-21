import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import MagicProvider from './hooks/MagicProvider';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MagicProvider>
      <App />
    </MagicProvider>
  </StrictMode>
);
