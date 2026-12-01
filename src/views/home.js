import { header, $ } from '../ui.js';
import { PATIENT } from '../scenario.js';

export function renderHome(app) {
  app.innerHTML = `${header()}
  <main class="home">
    <section class="hero">
      <div class="hero-text">
        <span class="eyebrow light">M1 · M2 LUNCH AND LEARN · PEORIA, IL</span>
        <h1>Keep Darnell out of the ED for 30 days.</h1>
        <p>${PATIENT.summary}. $45 a month. No car. No insurance for 60 days. Six teams of three — best plan wins.</p>
      </div>
    </section>
    <section class="home-cards">
      <form class="card join-card" id="join">
        <h2 class="bar">Join your team</h2>
        <label>Session code<input id="code" maxlength="5" autocomplete="off" placeholder="e.g. K7P2Q" required /></label>
        <button class="btn primary" type="submit">Enter</button>
      </form>
      <a class="card link-card" href="#/host">
        <h2 class="bar">Facilitator console</h2>
        <p>Start a session, run the clock, open the envelopes, award bonus points.</p>
      </a>
      <form class="card link-card" id="board">
        <h2 class="bar">Projector leaderboard</h2>
        <label>Session code<input id="bcode" maxlength="5" autocomplete="off" required /></label>
        <button class="btn" type="submit">Show leaderboard</button>
      </form>
    </section>
  </main>`;
  $('#join').onsubmit = (e) => { e.preventDefault(); location.hash = `#/play/${$('#code').value.trim().toUpperCase()}`; };
  $('#board').onsubmit = (e) => { e.preventDefault(); location.hash = `#/board/${$('#bcode').value.trim().toUpperCase()}`; };
  $('#code').focus();
}
