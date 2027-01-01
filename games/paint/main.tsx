import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../shared/theme.css';
import './game.css';
import { PaintApp } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PaintApp />
  </StrictMode>,
);
