import { esc, $, patch, money, phaseById, countdown, ticker, riskClass, FLAG_LABEL } from '../ui.js';
import { BUDGET, PEARLS } from '../scenario.js';

export function renderBoard(app, be, code) {
  const st = { session: undefined, board: null, members: {} };
  app.innerHTML = `<main class="board" id="main"></main>`;
  const main = $('#main', app);
  const unsubs = [];

  be.signInStudent().then(() => {
    unsubs.push(be.watchSession(code, (s) => { st.session = s; render(); }));
    unsubs.push(be.watchLeaderboard(code, (b) => { st.board = b; render(); }));
    unsubs.push(be.watchMembers(code, (m) => { st.members = m || {}; render(); }));
  });

  function render() {
    if (st.session === undefined) return;
    if (!st.session) return patch(main, `<h1>No session ${esc(code)}</h1>`);
    const p = phaseById(st.session.phase);
    const rows = st.board?.rows || [];
    const top = rows[0]?.score || 1;
    const joinUrl = `${location.origin}${location.pathname}${location.search}`;
    const joined = Object.keys(st.members).length;
    patch(main, `
      <header class="board-head">
        <div><span class="eyebrow light">UICOMP · EQUIMED · ERICA&#39;S INTERACTIVE</span><h1>${esc(p.title)}</h1></div>
        <div class="board-timer"><span id="timer"></span></div>
      </header>
      ${p.kind === 'lobby' || p.kind === 'brief' ? `<div class="board-join">
          <span>Join at <b>${esc(joinUrl)}</b> with code</span><b class="big-code">${esc(code)}</b><span>${joined} student${joined === 1 ? '' : 's'} joined</span></div>` : ''}
      <ol class="board-list">${rows.map((r, i) => `
        <li class="${r.escaped ? 'win' : ''}">
          <span class="rank">${i + 1}</span>
          <div class="bname"><b>${esc(r.name)}</b>
            <span class="small">${r.answered}/${r.total} decisions · ${money(r.cost)} of ${money(BUDGET)}
              · risk <span class="pill ${riskClass(r.risk)}">${r.risk}%</span>
              ${(r.flags || []).map((f) => `<span class="flag">${FLAG_LABEL[f]}</span>`).join(' ')}
              ${r.escaped ? '<span class="badge">ESCAPED</span>' : ''}</span>
            <div class="bbar"><i style="width:${Math.max(2, (r.score / Math.max(top, 1)) * 100)}%"></i></div></div>
          <span class="bscore">${r.score}</span>
        </li>`).join('')}</ol>
      ${p.kind === 'final' ? `<div class="pearls board-pearls">${PEARLS.map((x, i) => `<div class="pearl"><span class="num-circle">${i + 1}</span><h3>${esc(x.title)}</h3><p>${esc(x.body)}</p></div>`).join('')}</div>` : ''}
    `);
  }

  const stopTick = ticker(() => {
    const el = main.querySelector('#timer');
    if (!el || !st.session) return;
    const c = countdown(st.session);
    el.textContent = c.text;
    el.parentElement.classList.toggle('over', c.over);
  });
  return () => { unsubs.forEach((u) => u()); stopTick(); };
}
