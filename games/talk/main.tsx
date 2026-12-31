import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../shared/theme.css';
import '../../shared/talk.css';
import './game.css';
import { TalkApp } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TalkApp />
  </StrictMode>,
);
