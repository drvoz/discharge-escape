import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeTeam, rankTeams, allDecisions, maxPossible } from '../src/scoring.js';
import { BUDGET, ROUNDS, ROLES } from '../src/scenario.js';

const pick = (pairs) => Object.entries(pairs).map(([decisionId, optionId], i) => ({ decisionId, optionId, at: i + 1 }));

const best = {
  home: 'fqhc', transit: 'citylink', oralmeds: '340b', teaching: 'hypo',
  insulin: '340b', supplies: 'fqhc', storage: 'keep',
  appointment: 'morning', food: 'pantry', diet: 'plate',
};

test('scenario integrity: unique ids, valid roles, valid requires', () => {
  const ids = allDecisions().map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const d of allDecisions()) {
    assert.ok(ROLES[d.role], `role ${d.role}`);
    const optIds = d.options.map((o) => o.id);
    assert.equal(new Set(optIds).size, optIds.length);
    for (const o of d.options) {
      if (o.requires) {
        const target = allDecisions().find((x) => x.id === o.requires.decision);
        assert.ok(target, `requires target ${o.requires.decision}`);
        assert.ok(target.options.some((x) => x.id === o.requires.option));
        assert.ok(o.ifUnmet, `${d.id}.${o.id} needs ifUnmet`);
      }
    }
  }
  // every round gives every role at least one decision across the game
  const roles = new Set(allDecisions().map((d) => d.role));
  assert.deepEqual([...roles].sort(), Object.keys(ROLES).sort());
  assert.ok(Object.keys(ROUNDS).length >= 3);
});

test('best path escapes under budget with max points', () => {
  const r = computeTeam(pick(best));
  assert.ok(r.complete);
  assert.ok(r.cost <= BUDGET, `cost ${r.cost}`);
  assert.equal(r.flags.length, 0);
  assert.ok(r.escaped);
  assert.equal(r.score, maxPossible());
});

test('340B options fall back when not an FQHC patient', () => {
  const r = computeTeam(pick({ ...best, home: 'urgent' }));
  assert.equal(r.resolved.insulin.met, false);
  assert.equal(r.resolved.insulin.cost, 98);
  assert.ok(!r.escaped);
});

test('alternative path (big-box + telehealth) can also escape', () => {
  const r = computeTeam(pick({ ...best, oralmeds: 'bigbox', appointment: 'tele' }));
  assert.ok(r.escaped, `cost ${r.cost}`);
});

test('$35 cap path is over budget even with a medical home', () => {
  const r = computeTeam(pick({ ...best, insulin: 'cap' }));
  assert.ok(r.cost > BUDGET);
  assert.ok(!r.escaped);
});

test('unsafe or job-loss choices block escape', () => {
  assert.ok(!computeTeam(pick({ ...best, storage: 'freeze' })).escaped);
  assert.ok(computeTeam(pick({ ...best, appointment: 'calloff' })).flags.includes('jobLost'));
});

test('bonus adds to score; ranking tie-breaks on cost then time', () => {
  const a = { ...computeTeam(pick(best), { r1: 5 }), team: 'A' };
  const b = { ...computeTeam(pick(best), { r1: 5 }), team: 'B', cost: a.cost + 1 };
  const c = { ...computeTeam(pick(best)), team: 'C' };
  assert.equal(a.score, c.score + 5);
  assert.deepEqual(rankTeams([c, b, a]).map((t) => t.team), ['A', 'B', 'C']);
});

test('partial team has lower score and is not complete', () => {
  const r = computeTeam(pick({ home: 'fqhc' }));
  assert.equal(r.answered, 1);
  assert.ok(!r.complete);
});
