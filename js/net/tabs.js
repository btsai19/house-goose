// A pretend network between tabs of one browser. For trying things out and for tests; nothing leaves the computer.
export async function openTabs({ channel = 'house-goose', uid } = {}) {
  const bc = new BroadcastChannel(channel), store = new Map(), subs = new Set(), drops = new Map(); let id = uid ?? sessionStorage.getItem('hg-tab'); if (!id) { id = 'tab' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('hg-tab', id); }
  const inside = (path, value) => { const cut = path.lastIndexOf('/'), up = path.slice(0, cut), old = store.get(up); if (!old || typeof old !== 'object') return false; const o = { ...old, [path.slice(cut + 1)]: value }; store.set(up, o); tell(up, o); return true; }; // like the real thing, a change inside a value is a change of that value
  const take = (path, value) => { if (inside(path, value)) return; if (value === null || value === undefined) { for (const k of [...store.keys()]) if (k === path || k.startsWith(path + '/')) { store.delete(k); tell(k, null); } } else { store.set(path, value); tell(path, value); } };
  const tell = (path, value) => { for (const s of subs) { if (s.path === path) s.cb(value); else if (s.child && path.startsWith(s.path + '/') && !path.slice(s.path.length + 1).includes('/')) s.cb(path.slice(s.path.length + 1), value); } };
  let filled; const ready = new Promise(r => { filled = r; setTimeout(r, 220); });
  bc.onmessage = ({ data: m }) => { if (m.k === 'set') take(m.path, m.value); if (m.k === 'hello' && store.size) bc.postMessage({ k: 'dump', all: [...store] }); if (m.k === 'dump') { for (const [k, v] of m.all) if (!store.has(k)) take(k, v); filled(); } };
  bc.postMessage({ k: 'hello' }); await ready;
  const set = async (path, value) => { take(path, value); bc.postMessage({ k: 'set', path, value }); };
  globalThis.addEventListener?.('pagehide', () => { for (const [p, v] of drops) bc.postMessage({ k: 'set', path: p, value: v }); });
  return {
    uid: id, kind: 'tabs', now: () => Date.now(), set, get: async p => store.get(p) ?? null, drop: async (p, v) => { drops.set(p, v); }, link(cb) { cb(true); return () => {}; },
    on(path, cb) { const s = { path, cb }; subs.add(s); cb(store.get(path) ?? null); return () => subs.delete(s); },
    onChild(path, cb) { const s = { path, cb, child: true }; subs.add(s); for (const [k, v] of [...store]) if (k.startsWith(path + '/') && !k.slice(path.length + 1).includes('/')) cb(k.slice(path.length + 1), v); return () => subs.delete(s); },
    stale: async () => [], close() { for (const [p, v] of drops) set(p, v); bc.close(); },
  };
}
