import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../shared/theme.css';
import './game.css';
import { MemoryApp } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MemoryApp />
  </StrictMode>,
);
