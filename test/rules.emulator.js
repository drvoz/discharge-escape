// Firestore security-rules tests. Run with:  npm run test:rules
// (starts the Firestore emulator; needs Java 11+ on your machine)
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, getDocs, collection, query, where, updateDoc } from 'firebase/firestore';

let env;
const S = 'ABCDE';
const admin = () => env.authenticatedContext('admin', { email: 'john@drvoz.com' }).firestore();
const stu = (uid) => env.authenticatedContext(uid).firestore();

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-equimed',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
after(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, 'sessions', S), { phase: 'r1', phaseStartedAt: 0 });
    await setDoc(doc(db, 'sessions', S, 'members', 'a'), { uid: 'a', team: 't1', role: 'navigator', name: 'A' });
    await setDoc(doc(db, 'sessions', S, 'members', 'b'), { uid: 'b', team: 't2', role: 'navigator', name: 'B' });
  });
});

const dec = (team, id, round = 'r1', by = 'a') => ({ team, decisionId: id, optionId: 'fqhc', round, by, note: '' });

test('only admins write the session doc', async () => {
  await assertFails(updateDoc(doc(stu('a'), 'sessions', S), { phase: 'c1' }));
  await assertSucceeds(updateDoc(doc(admin(), 'sessions', S), { phase: 'c1' }));
});

test('students join as themselves only', async () => {
  await assertSucceeds(setDoc(doc(stu('c'), 'sessions', S, 'members', 'c'), { team: 't3', role: 'clinician', name: 'C' }));
  await assertFails(setDoc(doc(stu('c'), 'sessions', S, 'members', 'z'), { team: 't3', role: 'clinician', name: 'Z' }));
  await assertFails(setDoc(doc(stu('d'), 'sessions', S, 'members', 'd'), { team: 't9', role: 'clinician', name: 'D' }));
});

test('team switch blocked after round 1 starts', async () => {
  await assertFails(setDoc(doc(stu('a'), 'sessions', S, 'members', 'a'), { team: 't2', role: 'navigator', name: 'A' }));
  await assertSucceeds(setDoc(doc(stu('a'), 'sessions', S, 'members', 'a'), { team: 't1', role: 'pharmacy', name: 'A' }));
});

test('commit own team, open round, once', async () => {
  const ref = doc(stu('a'), 'sessions', S, 'decisions', 't1_home');
  await assertSucceeds(setDoc(ref, dec('t1', 'home')));
  await assertFails(setDoc(ref, dec('t1', 'home'))); // overwrite = update → denied
  await assertFails(setDoc(doc(stu('a'), 'sessions', S, 'decisions', 't2_home'), dec('t2', 'home')));
  await assertFails(setDoc(doc(stu('a'), 'sessions', S, 'decisions', 't1_insulin'), dec('t1', 'insulin', 'c1')));
  await assertFails(setDoc(doc(stu('a'), 'sessions', S, 'decisions', 't1_transit'), dec('t1', 'transit', 'r1', 'b')));
});

test('teams read only their own decisions; admin reads all', async () => {
  await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'sessions', S, 'decisions', 't2_home'), dec('t2', 'home', 'r1', 'b')));
  await assertFails(getDoc(doc(stu('a'), 'sessions', S, 'decisions', 't2_home')));
  await assertSucceeds(getDocs(query(collection(stu('a'), 'sessions', S, 'decisions'), where('team', '==', 't1'))));
  await assertFails(getDocs(collection(stu('a'), 'sessions', S, 'decisions')));
  await assertSucceeds(getDocs(collection(admin(), 'sessions', S, 'decisions')));
});

test('bonus and leaderboard are admin-write, everyone-read', async () => {
  await assertFails(setDoc(doc(stu('a'), 'sessions', S, 'bonus', 't1'), { r1: 10 }));
  await assertSucceeds(setDoc(doc(admin(), 'sessions', S, 'bonus', 't1'), { r1: 10 }));
  await assertSucceeds(getDoc(doc(stu('a'), 'sessions', S, 'bonus', 't1')));
  await assertFails(setDoc(doc(stu('a'), 'sessions', S, 'public', 'leaderboard'), { rows: [] }));
});

test('readouts: own team, readout phase only', async () => {
  await assertFails(setDoc(doc(stu('a'), 'sessions', S, 'readouts', 't1'), { workaround: 'x' }));
  await env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), 'sessions', S), { phase: 'readout' }));
  await assertSucceeds(setDoc(doc(stu('a'), 'sessions', S, 'readouts', 't1'), { workaround: 'x' }));
  await assertFails(setDoc(doc(stu('a'), 'sessions', S, 'readouts', 't2'), { workaround: 'x' }));
});
