// The big screen's side of the line: owns the room, tells phones only what they may know, and works through what they send, in order, once.
export const LETTERS = 'ACDEFGHJKLMNPQRTUVWXY3479', IDLE = 6 * 3600e3, BEAT = 5 * 60e3;
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), b => LETTERS[b % LETTERS.length]).join('');
const PACE = .1; // seconds between updates to phones

export async function openHost({ wire, room, onLink = () => {} }) {
  const claim = async code => { try { const h = await wire.get(`rooms/${code}/host`); if (h && h.uid !== wire.uid && wire.now() - h.seen < IDLE) return false; await wire.set(`rooms/${code}/host`, { uid: wire.uid, on: true, seen: wire.kind === 'firebase' ? 'now' : wire.now() }); if (h && h.uid !== wire.uid) for (const k of ['pub', 'me', 'in', 'who']) await wire.set(`rooms/${code}/${k}`, null); return true; } catch { return false; } };
  let code = room.code; if (!code || !await claim(code)) { let tries = 0; do code = newCode(); while (!await claim(code) && ++tries < 12); if (tries >= 12) throw new Error('no room'); room.code = code; }
  const base = `rooms/${code}/`, beat = () => wire.set(base + 'host/seen', wire.kind === 'firebase' ? 'now' : wire.now()); let diaryT = 0;
  const diary = () => wire.set(`seen/${Math.round(wire.now())}-${code}`, code).catch?.(e => console.warn('diary', e.code ?? e)); diary(); // a list of when rooms were in use, so old ones can be found and cleared
  const tidy = async () => { try { for (const [key, old] of await wire.stale(IDLE)) { const h = old === code ? null : await wire.get(`rooms/${old}/host`); if (h && wire.now() - h.seen > IDLE + 5000) await wire.remove('rooms/' + old); await wire.remove('seen/' + key); } } catch (e) { console.warn('cleaning', e.code ?? e); } }; const tidied = tidy(); // the next host clears up after the last
  room.acks ??= {}; const off = [], told = new Map(), errs = new Map(), here = new Set(); let linked = true, wait = 0, beatT = 0, first = true;
  off.push(wire.link(on => { linked = on; onLink(on); if (on) { wire.drop(base + 'host/on', false); if (!first) wire.set(base + 'host/on', true); first = false; } }));
  off.push(wire.onChild(base + 'who', (uid, w) => { here[w?.on ? 'add' : 'delete'](uid); room.online(uid, !!w?.on); }));
  off.push(wire.onChild(base + 'in', (uid, box) => {
    if (!box?.q) return; let list; try { list = JSON.parse(box.q); } catch { return; } if (!Array.isArray(list)) return;
    for (const [n, m] of list) { if (!(n > (room.acks[uid] ?? 0)) || !Number.isSafeInteger(n)) continue; const r = room.action(uid, m); room.acks[uid] = n; if (m?.t === 'join') errs.set(uid, r.ok ? '' : r.why); if (m?.t === 'join' && r.ok) here.add(uid); told.delete('me/' + uid); }
  }));
  /** Sends a value only when it says something new. Time left counts as new only when it jumped. */
  function tell(path, o) {
    const { left, ...rest } = o, key = JSON.stringify(rest), old = told.get(path), now = wire.now(); if (old && old.key === key && (left === undefined || Math.abs(old.until - (now + left * 1000)) < 450)) return;
    told.set(path, { key, until: now + (left ?? 0) * 1000 }); wire.set(base + path, JSON.stringify(left === undefined ? rest : { ...rest, until: Math.round(now + left * 1000) })).catch?.(e => console.warn(path, e.code ?? e));
  }
  return {
    code, tidied, get linked() { return linked; },
    tick(dt) {
      if ((beatT += dt) > BEAT / 1000) { beatT = 0; beat(); } if ((diaryT += dt) > IDLE / 2000) { diaryT = 0; diary(); } if ((wait += dt) < PACE) return; wait = 0;
      tell('pub/room', room.pub()); tell('pub/g', room.phase === 'table' && room.game ? { game: room.gameId, ...room.game.pub() } : { game: null });
      for (const uid of new Set([...here, ...room.byUid.keys()])) if (!uid.startsWith('bot:')) tell('me/' + uid, { ...(room.mine(uid) ?? { err: errs.get(uid) || undefined }), ack: room.acks[uid] ?? 0 });
    },
    async close() { off.forEach(f => f()); await wire.set(base + 'host/on', false); wire.close?.(); },
  };
}
