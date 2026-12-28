import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App.tsx';
import './main.css';

const root = document.getElementById('root');
if (!root) throw new Error('The page has no #root element to draw in.');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
