import { BUDGET, ESCAPE_BONUS, BASE_RISK, ROUNDS, PHASES } from './scenario.js';

export function allDecisions() {
  const out = [];
  for (const phase of PHASES) {
    const round = ROUNDS[phase.id];
    if (!round) continue;
    for (const d of round.decisions) out.push({ ...d, round: phase.id });
  }
  return out;
}

export function findDecision(id) {
  return allDecisions().find((d) => d.id === id);
}

function requirementMet(req, picks) {
  if (!req) return true;
  const want = Array.isArray(req.option) ? req.option : [req.option];
  return want.includes(picks[req.decision]);
}

/** Resolve an option given the team's other picks (applies requires/ifUnmet). */
export function resolveOption(decision, optionId, picks) {
  const opt = decision.options.find((o) => o.id === optionId);
  if (!opt) return null;
  const met = requirementMet(opt.requires, picks);
  const base = { cost: 0, points: 0, risk: 0, flags: [], ...opt };
  return met ? { ...base, met: true } : { ...base, ...opt.ifUnmet, flags: opt.ifUnmet?.flags || [], met: false };
}

/**
 * Compute a team's state.
 * @param {Array<{decisionId, optionId, at}>} decisions committed decisions for one team
 * @param {Record<string, number>} bonus facilitator bonus by round id
 */
export function computeTeam(decisions = [], bonus = {}) {
  const picks = {};
  for (const d of decisions) picks[d.decisionId] = d.optionId;

  const all = allDecisions();
  let cost = 0;
  let points = 0;
  let risk = BASE_RISK;
  const flags = new Set();
  const resolved = {};

  for (const dec of all) {
    if (!(dec.id in picks)) continue;
    const r = resolveOption(dec, picks[dec.id], picks);
    if (!r) continue;
    resolved[dec.id] = r;
    cost += r.cost || 0;
    points += r.points || 0;
    risk += r.risk || 0;
    (r.flags || []).forEach((f) => flags.add(f));
  }

  const complete = all.every((d) => d.id in picks);
  const underBudget = cost <= BUDGET;
  const escaped = complete && underBudget && flags.size === 0;
  const bonusTotal = Object.values(bonus || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  const score = points + (escaped ? ESCAPE_BONUS : 0) + bonusTotal;
  const lastAt = decisions.reduce((m, d) => Math.max(m, toMillis(d.at)), 0);

  return {
    picks,
    resolved,
    cost,
    points,
    bonusTotal,
    score,
    risk: Math.max(5, Math.min(95, risk)),
    flags: [...flags],
    complete,
    underBudget,
    escaped,
    answered: Object.keys(picks).length,
    total: all.length,
    lastAt,
  };
}

function toMillis(t) {
  if (!t) return 0;
  if (typeof t === 'number') return t;
  if (typeof t.toMillis === 'function') return t.toMillis();
  if (t.seconds) return t.seconds * 1000;
  return 0;
}

/** Rank teams: score desc, then lower cost, then earlier last decision. */
export function rankTeams(rows) {
  return [...rows].sort(
    (a, b) => b.score - a.score || a.cost - b.cost || (a.lastAt || Infinity) - (b.lastAt || Infinity),
  );
}

export function maxPossible() {
  const pts = allDecisions().reduce((s, d) => s + Math.max(...d.options.map((o) => o.points || 0)), 0);
  return pts + ESCAPE_BONUS;
}
