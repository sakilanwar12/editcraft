import { StrictMode } from 'react';
import '@unieditor/extensions/katex.css';
import { createRoot } from 'react-dom/client';
import '@unieditor/styles/editor.css';
import './style.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
