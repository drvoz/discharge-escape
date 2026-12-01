import './style.css';
import { getBackend } from './backend/index.js';
import { renderHome } from './views/home.js';
import { renderStudent } from './views/student.js';
import { renderHost } from './views/host.js';
import { renderBoard } from './views/board.js';

const app = document.getElementById('app');
let cleanup = null;
const backend = await getBackend();

function route() {
  cleanup?.();
  cleanup = null;
  app.innerHTML = '';
  const [, view, code] = location.hash.replace(/^#/, '').split('/');
  const C = (code || '').toUpperCase();
  if (view === 'play' && C) cleanup = renderStudent(app, backend, C);
  else if (view === 'host') cleanup = renderHost(app, backend, C);
  else if (view === 'board' && C) cleanup = renderBoard(app, backend, C);
  else cleanup = renderHome(app, backend);
  if (backend.mode !== 'firebase') {
    const b = document.createElement('div');
    b.className = 'mode-banner';
    b.textContent = backend.mode === 'demo'
      ? 'DEMO MODE · data stays in this browser · open several tabs to rehearse'
      : 'EMULATOR MODE';
    app.appendChild(b);
  }
}
window.addEventListener('hashchange', route);
route();
