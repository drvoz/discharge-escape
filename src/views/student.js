import { esc, $, patch, header, money, phaseById, phaseIndex, countdown, ticker, toast, riskClass, FLAG_LABEL } from '../ui.js';
import { PATIENT, ROLES, ROUNDS, PHASES, BUDGET, READOUT_PROMPTS, PEARLS } from '../scenario.js';
import { computeTeam, resolveOption } from '../scoring.js';
import { TEAM_IDS, DEFAULT_TEAM_NAMES } from '../config.js';

export function renderStudent(app, be, code) {
  const st = { session: undefined, members: {}, decisions: [], bonus: {}, readout: null, board: null };
  const drafts = {}; // decisionId -> { optionId, note, confirm }
  const unsubs = [];
  let teamUnsubs = [];
  let watchedTeam = null;

  app.innerHTML = `${header(`<span class="code-chip">Session ${esc(code)}</span>`)}<main id="main"><p class="muted center">Connecting…</p></main>`;
  const main = $('#main', app);

  const teamName = (t) => st.session?.teamNames?.[TEAM_IDS.indexOf(t)] || DEFAULT_TEAM_NAMES[TEAM_IDS.indexOf(t)];
  const me = () => st.members[be.user()?.uid];
  const teammates = (t) => Object.values(st.members).filter((m) => m.team === t);

  be.signInStudent().then(() => {
    unsubs.push(be.watchSession(code, (s) => { st.session = s; render(); }, (e) => fail(e)));
    unsubs.push(be.watchMembers(code, (m) => { st.members = m || {}; ensureTeamWatch(); render(); }));
    unsubs.push(be.watchBonus(code, (b) => { st.bonus = b || {}; render(); }));
    unsubs.push(be.watchLeaderboard(code, (b) => { st.board = b; render(); }));
  }).catch(fail);

  function fail(e) {
    console.error(e);
    main.innerHTML = `<div class="card narrow"><h2 class="bar">Can't connect</h2><p>${esc(e.message || e)}</p><a class="btn" href="#/">Back</a></div>`;
  }

  function ensureTeamWatch() {
    const t = me()?.team;
    if (t === watchedTeam) return;
    teamUnsubs.forEach((u) => u());
    teamUnsubs = [];
    watchedTeam = t;
    if (!t) return;
    teamUnsubs.push(be.watchTeamDecisions(code, t, (d) => { st.decisions = d || []; render(); }));
    teamUnsubs.push(be.watchTeamReadout(code, t, (r) => { st.readout = r; render(); }));
  }

  // ---------- render ----------
  function render() {
    if (st.session === undefined) return;
    if (st.session === null) {
      patch(main, `<div class="card narrow"><h2 class="bar">No session "${esc(code)}"</h2><p>Check the code on the projector.</p><a class="btn" href="#/">Back</a></div>`);
      return;
    }
    const m = me();
    if (!m || st.editing) return renderJoin();
    if (!main.querySelector('.play')) {
      main.__html = null;
      main.innerHTML = `<div class="play">
        <div class="play-head" id="phead"></div>
        <div class="play-grid">
          <section id="stage"></section>
          <aside id="side"></aside>
        </div></div>`;
    }
    renderHead(m);
    renderSide(m);
    renderStage(m);
  }

  function renderJoin() {
    if (main.querySelector('#joinform')) return refreshJoinRoles();
    const m = me();
    const name = m?.name || localStorage.getItem('equimed-escape:name') || '';
    main.__html = null;
    main.innerHTML = `<form class="card narrow" id="joinform">
      <h2 class="bar">Join a team</h2>
      <label>Your name<input name="name" maxlength="40" required value="${esc(name)}" /></label>
      <fieldset><legend>Team</legend><div class="team-pick" id="teams"></div></fieldset>
      <fieldset><legend>Your role</legend><div class="role-pick" id="roles"></div></fieldset>
      <p class="muted small">Each decision belongs to one role. Only that teammate can lock it in — so talk it through together first. If a role is empty, anyone on the team can cover it.</p>
      <button class="btn primary" type="submit">Join</button>
    </form>`;
    const f = $('#joinform', main);
    f.__team = m?.team || '';
    f.__role = m?.role || '';
    f.addEventListener('change', (e) => {
      if (e.target.name === 'team') f.__team = e.target.value;
      if (e.target.name === 'role') f.__role = e.target.value;
      refreshJoinRoles();
    });
    f.onsubmit = async (e) => {
      e.preventDefault();
      const nm = f.name.value.trim();
      if (!f.__team || !f.__role) return toast('Pick a team and a role', 'bad');
      localStorage.setItem('equimed-escape:name', nm);
      try {
        await be.joinSession(code, { name: nm, team: f.__team, role: f.__role });
        st.editing = false;
        main.innerHTML = '';
        render();
      } catch (err) { toast(err.code === 'permission-denied' ? 'Teams are locked once Round 1 starts' : err.message, 'bad'); }
    };
    refreshJoinRoles();
  }

  function refreshJoinRoles() {
    const f = $('#joinform', main);
    if (!f) return;
    const uid = be.user()?.uid;
    const locked = phaseIndex(st.session.phase) >= phaseIndex('r1') && me();
    patch($('#teams', f), TEAM_IDS.map((t) => {
      const n = teammates(t).filter((x) => x.uid !== uid).length;
      const dis = locked && me().team !== t;
      return `<label class="pick ${f.__team === t ? 'on' : ''} ${dis ? 'dis' : ''}"><input type="radio" name="team" value="${t}" ${f.__team === t ? 'checked' : ''} ${dis ? 'disabled' : ''}/>
        <b>${esc(teamName(t))}</b><span class="muted small">${n} joined</span></label>`;
    }).join(''));
    const taken = {};
    if (f.__team) teammates(f.__team).filter((x) => x.uid !== uid).forEach((x) => { (taken[x.role] ||= []).push(x.name); });
    patch($('#roles', f), Object.entries(ROLES).map(([id, r]) => `
      <label class="pick ${f.__role === id ? 'on' : ''}"><input type="radio" name="role" value="${id}" ${f.__role === id ? 'checked' : ''}/>
        <b>${r.name}</b><span class="small">${r.blurb}</span>
        ${taken[id] ? `<span class="taken">Taken by ${esc(taken[id].join(', '))}</span>` : ''}</label>`).join(''));
  }

  function renderHead(m) {
    const p = phaseById(st.session.phase);
    patch($('#phead', main), `
      <div><span class="eyebrow">${esc(teamName(m.team))} · ${esc(ROLES[m.role]?.name)}</span>
        <h1 class="phase-title">${esc(p.title)}</h1></div>
      <div class="head-right"><span class="timer" id="timer"></span>
        <button class="btn ghost small" id="editme">Change role</button></div>`);
    $('#editme', main).onclick = () => { st.editing = true; main.innerHTML = ''; main.__html = null; render(); };
  }

  function renderSide(m) {
    const r = computeTeam(st.decisions, st.bonus[m.team]);
    const pct = Math.min(100, (r.cost / BUDGET) * 100);
    const mates = teammates(m.team);
    patch($('#side', main), `
      <div class="card status">
        <h3 class="mini">Darnell's 30-day plan</h3>
        <div class="meter-label"><span>Budget used</span><b class="${r.underBudget ? '' : 'badtxt'}">${money(r.cost)} / ${money(BUDGET)}</b></div>
        <div class="meter"><i class="${r.underBudget ? 'good' : 'bad'}" style="width:${pct}%"></i></div>
        <div class="meter-label"><span>ED readmission risk</span><b>${r.risk}%</b></div>
        <div class="meter"><i class="${riskClass(r.risk)}" style="width:${r.risk}%"></i></div>
        <div class="stat-row"><div><b>${r.answered}/${r.total}</b><span>decisions</span></div><div><b>${r.score}</b><span>score</span></div></div>
        ${r.flags.length ? `<div class="flags">${r.flags.map((f) => `<span class="flag">${FLAG_LABEL[f] || f}</span>`).join('')}</div>` : ''}
        ${r.escaped ? '<div class="escaped">ESCAPED · +25</div>' : ''}
      </div>
      <div class="card">
        <h3 class="mini">Your team</h3>
        <ul class="mates">${mates.map((x) => `<li><b>${esc(x.name)}</b> <span class="role-tag ${x.role}">${esc(ROLES[x.role]?.name)}</span></li>`).join('')}</ul>
      </div>
      <details class="card casefile" ${phaseIndex(st.session.phase) <= phaseIndex('brief') ? 'open' : ''}>
        <summary>Case file · ${esc(PATIENT.name)}</summary>${caseFile()}
      </details>`);
  }

  function caseFile() {
    return `<p><b>${esc(PATIENT.summary)}</b></p><p>${esc(PATIENT.discharge)}</p><p>${esc(PATIENT.work)}</p>
      <p>${esc(PATIENT.transport)}</p><p><b>${esc(PATIENT.budget)}</b></p>
      <h4>Discharge orders (30-day supply)</h4><ol>${PATIENT.orders.map((o) => `<li>${esc(o)}</li>`).join('')}</ol>`;
  }

  function renderStage(m) {
    const stage = $('#stage', main);
    const p = phaseById(st.session.phase);
    if (stage.__phase !== p.id) {
      stage.__phase = p.id;
      stage.__html = null;
      stage.innerHTML = '';
    }
    if (p.kind === 'lobby') {
      return patch(stage, `<div class="card"><h2 class="bar">You're in, ${esc(m.name)}.</h2>
        <p>Waiting for the facilitator to start. Find your teammates and sit together.</p>
        <div class="roles-explain">${Object.values(ROLES).map((r) => `<div><b>${r.name}</b><span>${r.blurb}</span></div>`).join('')}</div></div>`);
    }
    if (p.kind === 'brief') {
      return patch(stage, `<div class="card mission"><span class="eyebrow">MISSION</span><h2>${esc(PATIENT.mission)}</h2></div>
        <div class="card">${caseFile()}<p class="muted small">You may use live web tools: Google Maps transit layer, GoodRx, the Heartland Health Services website, Peoria County resources.</p></div>`);
    }
    if (p.kind === 'round') return renderRound(stage, p.id, m);
    if (p.kind === 'readout') return renderReadout(stage, m);
    if (p.kind === 'final') return renderFinal(stage, m);
  }

  function renderRound(stage, roundId, m) {
    const round = ROUNDS[roundId];
    if (!stage.querySelector('.round')) {
      stage.innerHTML = `<div class="round">
        ${round.envelope ? `<div class="envelope card"><span class="eyebrow red">${esc(round.envelope)} · READ ALOUD TO YOUR TEAM</span><p>${esc(round.intro)}</p></div>`
          : `<div class="card intro"><p>${esc(round.intro)}</p></div>`}
        ${round.decisions.map((d) => `<div class="dec" data-dec="${d.id}"></div>`).join('')}
        <div id="earlier"></div></div>`;
      stage.onchange = onStageInput;
      stage.oninput = onStageInput;
      stage.onclick = onStageClick;
    }
    const picks = Object.fromEntries(st.decisions.map((d) => [d.decisionId, d.optionId]));
    const mates = teammates(m.team);
    for (const d of round.decisions) {
      const el = stage.querySelector(`[data-dec="${d.id}"]`);
      patch(el, decisionCard(d, m, mates, picks));
    }
    // Earlier rounds, read-only summary
    const earlier = PHASES.filter((p) => ROUNDS[p.id] && phaseIndex(p.id) < phaseIndex(roundId));
    patch($('#earlier', stage), earlier.length ? `<details class="card"><summary>Earlier decisions</summary>${earlier.map((p) =>
      ROUNDS[p.id].decisions.map((d) => {
        const c = st.decisions.find((x) => x.decisionId === d.id);
        if (!c) return `<p class="small"><b>${esc(d.prompt)}</b><br><span class="badtxt">Not decided — round closed.</span></p>`;
        const r = resolveOption(d, c.optionId, picks);
        return `<p class="small"><b>${esc(d.prompt)}</b><br>${esc(r.label)} · ${money(r.cost)} · ${r.points} pts</p>`;
      }).join('')).join('')}</details>` : '');
  }

  function decisionCard(d, m, mates, picks) {
    const committed = st.decisions.find((x) => x.decisionId === d.id);
    const owners = mates.filter((x) => x.role === d.role);
    const mine = d.role === m.role || owners.length === 0;
    const roleName = ROLES[d.role].name;
    const ownerTxt = owners.length ? owners.map((o) => esc(o.name)).join(', ') : 'unclaimed — anyone can cover';
    if (committed) {
      const r = resolveOption(d, committed.optionId, picks);
      const by = st.members[committed.by]?.name || committed.byName || '';
      return `<div class="card decision done">
        <div class="dec-top"><span class="role-tag ${d.role}">${roleName}</span><span class="lock">Locked by ${esc(by)}</span></div>
        <h3>${esc(d.prompt)}</h3>
        <div class="chosen"><b>${esc(r.label)}</b></div>
        <div class="result ${r.points < 0 ? 'neg' : r.points >= 10 ? 'pos' : ''}">
          <span>${money(r.cost)}</span><span>${r.points > 0 ? '+' : ''}${r.points} pts</span>${(r.flags || []).map((f) => `<span class="flag">${FLAG_LABEL[f]}</span>`).join('')}
        </div>
        <p class="feedback">${esc(r.feedback)}</p>
        ${committed.note ? `<p class="note">“${esc(committed.note)}”</p>` : ''}
      </div>`;
    }
    const dr = drafts[d.id] || {};
    return `<div class="card decision ${mine ? 'mine' : ''}">
      <div class="dec-top"><span class="role-tag ${d.role}">${roleName}</span><span class="small muted">${mine ? 'Your call' : `${ownerTxt} decides`}</span></div>
      <h3>${esc(d.prompt)}</h3>
      <div class="options">${d.options.map((o) => `
        <label class="opt ${dr.optionId === o.id ? 'on' : ''}"><input type="radio" name="opt-${d.id}" value="${o.id}" ${dr.optionId === o.id ? 'checked' : ''} ${mine ? '' : 'disabled'}/>
        <span>${esc(o.label)}</span></label>`).join('')}</div>
      ${mine ? `<label class="small">Justify it — name the exact resource, route, hours or dose (facilitator bonus)
        <textarea data-note="${d.id}" maxlength="600" rows="2">${esc(dr.note || '')}</textarea></label>
        <div class="dec-actions">${dr.confirm
          ? `<span class="small">Locks for the whole team. Sure?</span><button class="btn ghost small" data-cancel="${d.id}">Back</button><button class="btn primary small" data-confirm="${d.id}">Lock it in</button>`
          : `<button class="btn primary small" data-commit="${d.id}" ${dr.optionId ? '' : 'disabled'}>Commit</button>`}</div>`
        : '<p class="small muted">Discuss with your team — the role owner locks it in.</p>'}
    </div>`;
  }

  function onStageInput(e) {
    const t = e.target;
    if (t.type === 'radio' && t.name.startsWith('opt-')) {
      const id = t.name.slice(4);
      drafts[id] = { ...(drafts[id] || {}), optionId: t.value, confirm: false };
      render();
    } else if (t.dataset.note) {
      drafts[t.dataset.note] = { ...(drafts[t.dataset.note] || {}), note: t.value };
    }
  }

  async function onStageClick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    const set = (id, v) => { drafts[id] = { ...(drafts[id] || {}), confirm: v }; render(); };
    if (b.dataset.commit) set(b.dataset.commit, true);
    if (b.dataset.cancel) set(b.dataset.cancel, false);
    if (b.dataset.confirm) {
      const id = b.dataset.confirm;
      const m = me();
      b.disabled = true;
      try {
        await be.commitDecision(code, {
          team: m.team, decisionId: id, optionId: drafts[id].optionId, round: st.session.phase,
          note: (drafts[id].note || '').trim(), byName: m.name,
        });
      } catch (err) {
        console.error(err);
        toast(err.code === 'permission-denied' ? 'Already locked, or the round has closed.' : err.message, 'bad');
        set(id, false);
      }
    }
  }

  function renderReadout(stage, m) {
    if (!stage.querySelector('#readout')) {
      stage.innerHTML = `<form class="card" id="readout"><h2 class="bar">Lightning readout</h2>
        <p>90 seconds if you're called on. Write it down here — the facilitator reads these to award the readout bonus.</p>
        ${READOUT_PROMPTS.map((q) => `<label>${esc(q.label)}<textarea name="${q.id}" rows="3" maxlength="800"></textarea></label>`).join('')}
        <div class="dec-actions"><span class="small muted" id="saved"></span><button class="btn primary" type="submit">Save</button></div></form>
        <div id="summary"></div>`;
      const f = $('#readout', stage);
      READOUT_PROMPTS.forEach((q) => { f[q.id].value = st.readout?.[q.id] || ''; });
      let timer;
      const save = async () => {
        const data = Object.fromEntries(READOUT_PROMPTS.map((q) => [q.id, f[q.id].value.trim()]));
        try { await be.saveReadout(code, m.team, { ...data, byName: m.name }); $('#saved', f).textContent = 'Saved'; }
        catch (err) { toast(err.message, 'bad'); }
      };
      f.oninput = () => { $('#saved', f).textContent = '…'; clearTimeout(timer); timer = setTimeout(save, 1200); };
      f.onsubmit = (e) => { e.preventDefault(); save(); };
    }
    patch($('#summary', stage), planSummary(m));
  }

  function planSummary(m) {
    const r = computeTeam(st.decisions, st.bonus[m.team]);
    const rows = Object.values(ROUNDS).flatMap((R) => R.decisions).map((d) => {
      const x = r.resolved[d.id];
      return `<tr><td>${esc(d.prompt)}</td><td>${x ? esc(x.label) : '<span class="badtxt">—</span>'}</td><td class="num">${x ? money(x.cost) : ''}</td></tr>`;
    }).join('');
    return `<div class="card"><h3 class="mini">Your escape plan</h3><table class="plan">${rows}
      <tr class="total"><td colspan="2">Total monthly cost (must be ≤ ${money(BUDGET)})</td><td class="num ${r.underBudget ? '' : 'badtxt'}">${money(r.cost)}</td></tr></table></div>`;
  }

  function renderFinal(stage, m) {
    const r = computeTeam(st.decisions, st.bonus[m.team]);
    const rank = (st.board?.rows || []).findIndex((x) => x.team === m.team) + 1;
    patch(stage, `<div class="card result-card ${r.escaped ? 'win' : ''}">
        <span class="eyebrow">${r.escaped ? 'DARNELL STAYED HOME' : 'DARNELL IS BACK IN THE ED'}</span>
        <h2>${r.escaped ? 'You escaped.' : 'Not this time.'}</h2>
        <div class="stat-row big"><div><b>${r.score}</b><span>score</span></div><div><b>${rank || '—'}</b><span>rank</span></div><div><b>${money(r.cost)}</b><span>monthly cost</span></div><div><b>${r.risk}%</b><span>readmission risk</span></div></div>
        ${r.flags.length ? `<div class="flags">${r.flags.map((f) => `<span class="flag">${FLAG_LABEL[f]}</span>`).join('')}</div>` : ''}
      </div>
      <h2 class="bar">Three clinical pearls</h2>
      <div class="pearls">${PEARLS.map((p, i) => `<div class="card pearl"><span class="num-circle">${i + 1}</span><h3>${esc(p.title)}</h3><p>${esc(p.body)}</p></div>`).join('')}</div>
      <div class="card"><p><b>Before you go:</b> share one workflow fix a Peoria clinic could adopt tomorrow — and hold onto it for your capstone.</p></div>
      ${planSummary(m)}`);
  }

  const stopTick = ticker(() => {
    const el = main.querySelector('#timer');
    if (!el || !st.session) return;
    const c = countdown(st.session);
    el.textContent = c.text;
    el.classList.toggle('over', c.over);
  });

  return () => { unsubs.forEach((u) => u()); teamUnsubs.forEach((u) => u()); stopTick(); };
}
