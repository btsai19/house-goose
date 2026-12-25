// The real network: Firebase Realtime Database with anonymous sign-in. Only the free plan is needed.
import { initializeApp, deleteApp } from '../../vendor/firebase/firebase-app.js';
import { initializeAuth, signInAnonymously, connectAuthEmulator, indexedDBLocalPersistence, browserLocalPersistence, inMemoryPersistence } from '../../vendor/firebase/firebase-auth.js';
import { getDatabase, connectDatabaseEmulator, ref, set, get, remove, onValue, onChildAdded, onChildChanged, onChildRemoved, onDisconnect, serverTimestamp, query, orderByKey, endAt, limitToFirst } from '../../vendor/firebase/firebase-database.js';

/** `emulator` is "host:databasePort:authPort"; `fresh` signs in as someone new and forgets it on reload. */
export async function openFirebase({ config, emulator, fresh = false, name = 'goose' }) {
  const app = initializeApp(emulator ? { apiKey: 'demo', projectId: 'demo-goose', databaseURL: 'https://demo-goose-default-rtdb.firebaseio.com' } : config, name);
  const auth = initializeAuth(app, { persistence: fresh ? inMemoryPersistence : [indexedDBLocalPersistence, browserLocalPersistence] }), db = getDatabase(app); if (emulator) { const [h, d, a] = emulator.split(':'); connectDatabaseEmulator(db, h, +d); connectAuthEmulator(auth, `http://${h}:${a}`, { disableWarnings: true }); }
  await auth.authStateReady(); const user = auth.currentUser ?? (await signInAnonymously(auth)).user; let offset = 0, gone; const at = p => ref(db, p);
  onValue(at('.info/serverTimeOffset'), s => { offset = s.val() || 0; });
  const val = v => v && typeof v === 'object' && 'seen' in v && v.seen === 'now' ? { ...v, seen: serverTimestamp() } : v;
  return {
    uid: user.uid, kind: 'firebase', now: () => Date.now() + offset, set: (p, v) => set(at(p), v === 'now' ? serverTimestamp() : val(v)), get: async p => (await get(at(p))).val(), drop: (p, v) => onDisconnect(at(p)).set(v), link: cb => onValue(at('.info/connected'), s => cb(!!s.val())),
    on: (p, cb) => onValue(at(p), s => cb(s.val()), e => { console.warn(p, e.code); cb(null); }),
    onChild(p, cb) { const r = at(p), f = s => cb(s.key, s.val()), off = [onChildAdded(r, f), onChildChanged(r, f), onChildRemoved(r, s => cb(s.key, null))]; return () => off.forEach(o => o()); },
    /** Diary entries older than `age` ms: [key, code]. */
    async stale(age) { const s = await get(query(at('seen'), orderByKey(), endAt(String(Date.now() + offset - age - 2000)), limitToFirst(10))); return Object.entries(s.val() ?? {}); },
    remove: p => remove(at(p)), close: () => (gone ||= deleteApp(app).catch(() => {})),
  };
}
