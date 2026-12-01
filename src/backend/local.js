// Demo backend: same interface as firebase.js, stored in localStorage and
// synced across tabs of the same browser. Lets you rehearse the whole game
// (six teams in six tabs + facilitator + projector) with no Firebase project.

const PREFIX = 'equimed-escape:';
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('equimed-escape') : null;
const listeners = new Set();

function uid() {
  let id = sessionStorage.getItem(PREFIX + 'uid');
  if (!id) {
    id = 'demo-' + Math.random().toString(36).slice(2, 10);
    sessionStorage.setItem(PREFIX + 'uid', id);
  }
  return id;
}

const key = (...parts) => PREFIX + parts.join('/');
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
function write(k, v) {
  if (v === undefined) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v));
  notify();
  channel?.postMessage('change');
}
function list(prefix) {
  const out = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k.startsWith(prefix)) out[k.slice(prefix.length)] = read(k);
  }
  return out;
}
function notify() { listeners.forEach((fn) => fn()); }
channel && (channel.onmessage = notify);
window.addEventListener('storage', (e) => e.key?.startsWith(PREFIX) && notify());

function watch(getter, cb) {
  let last;
  const run = () => {
    const v = getter();
    const s = JSON.stringify(v);
    if (s !== last) { last = s; cb(v); }
  };
  listeners.add(run);
  queueMicrotask(run);
  return () => listeners.delete(run);
}

export function createLocalBackend() {
  const col = (code, name) => key('sessions', code, name) + '/';
  let adminName = sessionStorage.getItem(PREFIX + 'admin');
  return {
    mode: 'demo',
    ready: Promise.resolve(),
    user: () => ({ uid: uid(), email: adminName || null }),
    isAdmin: () => !!adminName,
    async signInStudent() { return { uid: uid() }; },
    async signInAdmin() {
      adminName = 'facilitator@demo';
      sessionStorage.setItem(PREFIX + 'admin', adminName);
      return { uid: uid(), email: adminName };
    },
    async signOut() { adminName = null; sessionStorage.removeItem(PREFIX + 'admin'); },

    async createSession(code, data) { write(key('sessions', code), { ...data, phase: 'lobby', phaseStartedAt: Date.now() }); },
    async updateSession(code, patch) { write(key('sessions', code), { ...read(key('sessions', code)), ...patch }); },
    watchSession: (code, cb) => watch(() => read(key('sessions', code)), cb),

    async joinSession(code, m) { write(col(code, 'members') + uid(), { ...m, uid: uid(), joinedAt: Date.now() }); },
    watchMembers: (code, cb) => watch(() => list(col(code, 'members')), cb),

    async commitDecision(code, d) {
      const k = col(code, 'decisions') + `${d.team}_${d.decisionId}`;
      if (read(k)) throw new Error('Already committed');
      const s = read(key('sessions', code));
      if (s?.phase !== d.round) throw new Error('This round is closed');
      write(k, { ...d, by: uid(), at: Date.now() });
    },
    watchTeamDecisions: (code, team, cb) =>
      watch(() => Object.values(list(col(code, 'decisions'))).filter((d) => d.team === team), cb),
    watchAllDecisions: (code, cb) => watch(() => Object.values(list(col(code, 'decisions'))), cb),

    async saveReadout(code, team, a) { write(col(code, 'readouts') + team, { team, ...a, at: Date.now() }); },
    watchTeamReadout: (code, team, cb) => watch(() => read(col(code, 'readouts') + team), cb),
    watchReadouts: (code, cb) => watch(() => list(col(code, 'readouts')), cb),

    async setBonus(code, team, round, value) {
      const k = col(code, 'bonus') + team;
      write(k, { ...(read(k) || {}), [round]: value });
    },
    watchBonus: (code, cb) => watch(() => list(col(code, 'bonus')), cb),

    async publishLeaderboard(code, rows) { write(col(code, 'public') + 'leaderboard', { rows, at: Date.now() }); },
    watchLeaderboard: (code, cb) => watch(() => read(col(code, 'public') + 'leaderboard'), cb),

    async resetSession(code) {
      for (const name of ['decisions', 'bonus', 'readouts', 'public']) {
        Object.keys(list(col(code, name))).forEach((id) => localStorage.removeItem(col(code, name) + id));
      }
      await this.updateSession(code, { phase: 'lobby', phaseStartedAt: Date.now() });
    },
  };
}
