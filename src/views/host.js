import { esc, $, patch, header, money, phaseById, phaseIndex, countdown, ticker, toast, genCode, riskClass, FLAG_LABEL } from '../ui.js';
import { PHASES, ROLES, ROUNDS, BUDGET, BONUS_ROUNDS, MAX_FACILITATOR_BONUS, READOUT_PROMPTS } from '../scenario.js';
import { computeTeam, rankTeams, resolveOption, maxPossible } from '../scoring.js';
import { TEAM_IDS, DEFAULT_TEAM_NAMES, ADMIN_EMAILS } from '../config.js';

const LAST = 'equimed-escape:lastSession';

export function renderHost(app, be, codeArg) {
  let unsubs = [];
  const st = { session: undefined, members: {}, decisions: [], bonus: {}, readouts: {}, open: null };
  app.innerHTML = `${header('<span id="who"></span>')}<main id="main"></main>`;
  const main = $('#main', app);

  be.ready.then(() => (be.isAdmin() ? start() : signInScreen()));

  function signInScreen() {
    main.innerHTML = `<div class="card narrow"><h2 class="bar">Facilitator sign-in</h2>
      <p>Sign in with an approved Google account${be.mode === 'demo' ? ' (demo mode: any click works)' : ''}.</p>
      <button class="btn primary" id="signin">Sign in with Google</button><p class="small muted" id="err"></p></div>`;
    $('#signin', main).onclick = async () => {
      try {
        await be.signInAdmin();
        if (!be.isAdmin()) {
          $('#err', main).textContent = `${be.user()?.email} is not on the facilitator list (${ADMIN_EMAILS.join(', ')}).`;
          await be.signOut();
          return;
        }
        start();
      } catch (e) { $('#err', main).textContent = e.message; }
    };
  }

  function start() {
    $('#who', app).innerHTML = `<span class="small">${esc(be.user()?.email || '')}</span>`;
    const code = codeArg || localStorage.getItem(LAST);
    if (code && !codeArg) { location.hash = `#/host/${code}`; return; }
    if (!code) return setupScreen();
    localStorage.setItem(LAST, code);
    watch(code);
  }

  function setupScreen() {
    main.innerHTML = `<form class="card narrow" id="setup"><h2 class="bar">New session</h2>
      <p>Name the six teams (you can edit them until Round 1).</p>
      ${TEAM_IDS.map((t, i) => `<label>Team ${i + 1}<input name="${t}" value="${esc(DEFAULT_TEAM_NAMES[i])}" maxlength="30" /></label>`).join('')}
      <button class="btn primary" type="submit">Create session</button>
      <hr/><label>…or reopen a session code<input id="reopen" maxlength="5" /></label><button class="btn" type="button" id="reopenbtn">Open</button></form>`;
    const f = $('#setup', main);
    f.onsubmit = async (e) => {
      e.preventDefault();
      const code = genCode();
      try {
        await be.createSession(code, { teamNames: TEAM_IDS.map((t) => f[t].value.trim() || t), createdBy: be.user()?.email || '' });
        location.hash = `#/host/${code}`;
      } catch (err) { toast(err.message, 'bad'); }
    };
    $('#reopenbtn', f).onclick = () => { const c = $('#reopen', f).value.trim().toUpperCase(); if (c) location.hash = `#/host/${c}`; };
  }

  function watch(code) {
    main.innerHTML = `<div class="host">
      <div class="card host-bar" id="bar"></div>
      <div class="card"><div class="table-wrap" id="teams"></div></div>
      <div id="detail"></div>
    </div>`;
    unsubs.push(be.watchSession(code, (s) => { st.session = s; render(code); }));
    unsubs.push(be.watchMembers(code, (m) => { st.members = m || {}; render(code); }));
    unsubs.push(be.watchAllDecisions(code, (d) => { st.decisions = d || []; render(code); }));
    unsubs.push(be.watchBonus(code, (b) => { st.bonus = b || {}; render(code); }));
    unsubs.push(be.watchReadouts(code, (r) => { st.readouts = r || {}; render(code); }));

    main.onclick = (e) => onClick(e, code);
    main.onchange = (e) => onChange(e, code);
  }

  let lastPublished = '';
  function rows() {
    return rankTeams(TEAM_IDS.map((t, i) => ({
      team: t,
      name: st.session?.teamNames?.[i] || DEFAULT_TEAM_NAMES[i],
      ...computeTeam(st.decisions.filter((d) => d.team === t), st.bonus[t]),
    })));
  }

  function render(code) {
    if (st.session === undefined) return;
    if (st.session === null) {
      main.innerHTML = `<div class="card narrow"><h2 class="bar">No session ${esc(code)}</h2><a class="btn" href="#/host" id="new">Start a new one</a></div>`;
      localStorage.removeItem(LAST);
      return;
    }
    const s = st.session;
    const p = phaseById(s.phase);
    const i = phaseIndex(s.phase);
    const joinUrl = `${location.origin}${location.pathname}${location.search}#/play/${code}`;
    patch($('#bar', main), `
      <div class="host-code"><span class="eyebrow">JOIN CODE</span><b>${esc(code)}</b><span class="small muted">${esc(joinUrl)}</span></div>
      <div class="host-phase"><span class="eyebrow">PHASE ${i + 1} / ${PHASES.length}</span><b>${esc(p.title)}</b><span class="timer" id="timer"></span></div>
      <div class="host-actions">
        <button class="btn ghost" data-act="prev" ${i <= 0 ? 'disabled' : ''}>◀ Back</button>
        <button class="btn primary" data-act="next" ${i >= PHASES.length - 1 ? 'disabled' : ''}>${i < PHASES.length - 1 ? `Start: ${esc(PHASES[i + 1].title)} ▶` : 'Done'}</button>
        <button class="btn ghost" data-act="restart">Restart clock</button>
        <a class="btn ghost" href="#/board/${code}" target="_blank">Projector ↗</a>
        <button class="btn ghost danger" data-act="reset">Reset game</button>
        <button class="btn ghost" data-act="newsession">New session</button>
      </div>`);

    const R = rows();
    const max = maxPossible();
    const teamsEl = $('#teams', main);
    const focused = document.activeElement;
    const typing = focused?.tagName === 'INPUT' && teamsEl.contains(focused);
    if (typing) {
      // Don't clobber a bonus/team-name field mid-edit; re-render when it loses focus
      focused.addEventListener('blur', () => setTimeout(() => render(code), 0), { once: true });
    } else patch(teamsEl, `<table class="teams">
      <thead><tr><th>#</th><th>Team</th><th>Members</th><th>Done</th><th>Cost</th><th>Risk</th><th>Flags</th><th>Pts</th>
        ${BONUS_ROUNDS.map((b) => `<th title="Facilitator bonus 0–${MAX_FACILITATOR_BONUS}">${b.label}</th>`).join('')}<th>Score</th><th></th></tr></thead>
      <tbody>${R.map((r, k) => {
        const ms = Object.values(st.members).filter((m) => m.team === r.team);
        return `<tr class="${r.escaped ? 'win' : ''}">
          <td>${k + 1}</td>
          <td>${phaseIndex(s.phase) < phaseIndex('r1')
            ? `<input class="tname" data-tname="${r.team}" value="${esc(r.name)}" maxlength="30" />`
            : `<b>${esc(r.name)}</b>`}${r.escaped ? ' <span class="badge">ESCAPED</span>' : ''}</td>
          <td class="small">${ms.map((m) => `${esc(m.name)} <span class="role-tag ${m.role}">${esc(ROLES[m.role]?.name?.split(' ')[0])}</span>`).join('<br>') || '<span class="muted">—</span>'}</td>
          <td>${r.answered}/${r.total}</td>
          <td class="${r.underBudget ? '' : 'badtxt'}">${money(r.cost)}</td>
          <td><span class="pill ${riskClass(r.risk)}">${r.risk}%</span></td>
          <td class="small">${r.flags.map((f) => `<span class="flag">${FLAG_LABEL[f]}</span>`).join(' ')}</td>
          <td>${r.points}</td>
          ${BONUS_ROUNDS.map((b) => `<td><input type="number" class="bonus" min="0" max="${MAX_FACILITATOR_BONUS}" data-team="${r.team}" data-round="${b.id}" value="${st.bonus[r.team]?.[b.id] ?? ''}" /></td>`).join('')}
          <td><b>${r.score}</b></td>
          <td><button class="btn ghost small" data-open="${r.team}">${st.open === r.team ? 'Hide' : 'Review'}</button></td></tr>`;
      }).join('')}</tbody></table>
      <p class="small muted">Score = option points + ${max - Object.values(ROUNDS).flatMap((x) => x.decisions).reduce((s, d) => s + Math.max(...d.options.map((o) => o.points)), 0)} escape bonus (all decisions, ≤ ${money(BUDGET)}, no flags) + your bonus. Max before bonus: ${max}. Ties: lower cost, then earlier finish.</p>`);

    patch($('#detail', main), st.open ? detail(st.open) : '');

    // Publish the leaderboard for the projector (only when it changes)
    const pub = R.map(({ team, name, score, cost, risk, escaped, answered, total, flags }) => ({ team, name, score, cost, risk, escaped, answered, total, flags }));
    const sig = JSON.stringify(pub);
    if (sig !== lastPublished) {
      lastPublished = sig;
      be.publishLeaderboard(code, pub).catch((e) => console.error(e));
    }
  }

  function detail(team) {
    const ds = st.decisions.filter((d) => d.team === team);
    const picks = Object.fromEntries(ds.map((d) => [d.decisionId, d.optionId]));
    const name = st.session.teamNames?.[TEAM_IDS.indexOf(team)];
    const ro = st.readouts[team];
    return `<div class="card"><h2 class="bar">${esc(name)} — decisions & justifications</h2>
      ${Object.entries(ROUNDS).map(([rid, R]) => `<h3 class="mini">${esc(phaseById(rid).title)}</h3>
        <table class="plan">${R.decisions.map((d) => {
          const c = ds.find((x) => x.decisionId === d.id);
          const r = c && resolveOption(d, c.optionId, picks);
          return `<tr><td><span class="role-tag ${d.role}">${ROLES[d.role].name}</span><br>${esc(d.prompt)}</td>
            <td>${r ? `<b>${esc(r.label)}</b><br><span class="small">${money(r.cost)} · ${r.points} pts${r.met === false ? ' · prerequisite not met' : ''}</span>` : '<span class="muted">—</span>'}</td>
            <td class="note">${c?.note ? esc(c.note) : ''}<br><span class="small muted">${c ? esc(c.byName || '') : ''}</span></td></tr>`;
        }).join('')}</table>`).join('')}
      <h3 class="mini">Readout</h3>
      ${ro ? READOUT_PROMPTS.map((q) => `<p><b>${esc(q.label)}:</b> ${esc(ro[q.id] || '—')}</p>`).join('') : '<p class="muted">Not submitted yet.</p>'}
    </div>`;
  }

  async function onClick(e, code) {
    const b = e.target.closest('button, a');
    if (!b) return;
    const act = b.dataset.act;
    const i = phaseIndex(st.session?.phase);
    try {
      if (act === 'next') await be.updateSession(code, { phase: PHASES[i + 1].id, phaseStartedAt: Date.now() });
      if (act === 'prev') await be.updateSession(code, { phase: PHASES[i - 1].id, phaseStartedAt: Date.now() });
      if (act === 'restart') await be.updateSession(code, { phaseStartedAt: Date.now() });
      if (act === 'reset' && prompt('Type RESET to clear all decisions, bonus points and readouts (team members stay joined).') === 'RESET') {
        await be.resetSession(code);
        toast('Game reset');
      }
      if (act === 'newsession') { localStorage.removeItem(LAST); location.hash = '#/host'; codeArg = ''; }
      if (b.dataset.open) { st.open = st.open === b.dataset.open ? null : b.dataset.open; render(code); }
    } catch (err) { toast(err.message, 'bad'); }
  }

  async function onChange(e, code) {
    const t = e.target;
    try {
      if (t.classList.contains('bonus')) {
        const v = Math.max(0, Math.min(MAX_FACILITATOR_BONUS, Number(t.value) || 0));
        await be.setBonus(code, t.dataset.team, t.dataset.round, v);
      }
      if (t.dataset.tname) {
        const names = [...(st.session.teamNames || DEFAULT_TEAM_NAMES)];
        names[TEAM_IDS.indexOf(t.dataset.tname)] = t.value.trim() || t.dataset.tname;
        await be.updateSession(code, { teamNames: names });
      }
    } catch (err) { toast(err.message, 'bad'); }
  }

  const stopTick = ticker(() => {
    const el = main.querySelector('#timer');
    if (!el || !st.session) return;
    const c = countdown(st.session);
    el.textContent = c.text;
    el.classList.toggle('over', c.over);
  });

  return () => { unsubs.forEach((u) => u()); stopTick(); };
}
