import { initializeApp } from 'firebase/app';
import {
  getAuth, signInAnonymously, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut,
  connectAuthEmulator,
} from 'firebase/auth';
import {
  getFirestore, doc, collection, setDoc, updateDoc, onSnapshot, query, where, serverTimestamp,
  getDocs, writeBatch, connectFirestoreEmulator,
} from 'firebase/firestore';
import { firebaseConfig, ADMIN_EMAILS } from '../config.js';

export function createFirebaseBackend({ emulator = false } = {}) {
  const app = initializeApp(emulator ? { apiKey: 'demo-key', projectId: 'demo-equimed', authDomain: 'localhost' } : firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  if (emulator) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }

  const S = (code) => doc(db, 'sessions', code);
  const C = (code, name) => collection(db, 'sessions', code, name);
  const D = (code, name, id) => doc(db, 'sessions', code, name, id);
  const snapMap = (qs) => Object.fromEntries(qs.docs.map((d) => [d.id, d.data()]));

  const ready = new Promise((res) => {
    const un = onAuthStateChanged(auth, () => { un(); res(); });
  });

  return {
    mode: emulator ? 'emulator' : 'firebase',
    ready,
    user: () => auth.currentUser,
    isAdmin: () => !!auth.currentUser?.email && ADMIN_EMAILS.includes(auth.currentUser.email.toLowerCase()),

    async signInStudent() {
      await ready;
      if (!auth.currentUser) await signInAnonymously(auth);
      return auth.currentUser;
    },
    async signInAdmin() {
      await ready;
      if (!auth.currentUser?.email) await signInWithPopup(auth, new GoogleAuthProvider());
      return auth.currentUser;
    },
    signOut: () => signOut(auth),

    createSession: (code, data) =>
      setDoc(S(code), { ...data, phase: 'lobby', phaseStartedAt: Date.now(), createdAt: serverTimestamp() }),
    updateSession: (code, patch) => updateDoc(S(code), patch),
    watchSession: (code, cb, err) => onSnapshot(S(code), (d) => cb(d.exists() ? d.data() : null), err),

    joinSession: (code, member) =>
      setDoc(D(code, 'members', auth.currentUser.uid), { ...member, uid: auth.currentUser.uid, joinedAt: Date.now() }),
    watchMembers: (code, cb) => onSnapshot(C(code, 'members'), (qs) => cb(snapMap(qs))),

    commitDecision: (code, d) =>
      setDoc(D(code, 'decisions', `${d.team}_${d.decisionId}`), { ...d, by: auth.currentUser.uid, at: Date.now() }),
    watchTeamDecisions: (code, team, cb) =>
      onSnapshot(query(C(code, 'decisions'), where('team', '==', team)), (qs) => cb(qs.docs.map((x) => x.data()))),
    watchAllDecisions: (code, cb) => onSnapshot(C(code, 'decisions'), (qs) => cb(qs.docs.map((x) => x.data()))),

    saveReadout: (code, team, answers) => setDoc(D(code, 'readouts', team), { team, ...answers, at: Date.now() }),
    watchTeamReadout: (code, team, cb) => onSnapshot(D(code, 'readouts', team), (d) => cb(d.exists() ? d.data() : null)),
    watchReadouts: (code, cb) => onSnapshot(C(code, 'readouts'), (qs) => cb(snapMap(qs))),

    setBonus: (code, team, round, value) => setDoc(D(code, 'bonus', team), { [round]: value }, { merge: true }),
    watchBonus: (code, cb) => onSnapshot(C(code, 'bonus'), (qs) => cb(snapMap(qs))),

    publishLeaderboard: (code, rows) => setDoc(D(code, 'public', 'leaderboard'), { rows, at: Date.now() }),
    watchLeaderboard: (code, cb) => onSnapshot(D(code, 'public', 'leaderboard'), (d) => cb(d.exists() ? d.data() : null)),

    async resetSession(code) {
      const batch = writeBatch(db);
      for (const name of ['decisions', 'bonus', 'readouts', 'public']) {
        (await getDocs(C(code, name))).forEach((d) => batch.delete(d.ref));
      }
      batch.update(S(code), { phase: 'lobby', phaseStartedAt: Date.now() });
      await batch.commit();
    },
  };
}
