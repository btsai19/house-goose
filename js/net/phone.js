// One phone's side of the line. It keeps every message until the host says it has dealt with it.
import { IDLE } from './host.js';
export const FULL = 1800;

export async function openPhone({ wire, code, onChange = () => {} }) {
  const base = `rooms/${code}/`, host = await wire.get(base + 'host'); if (!host || wire.now() - host.seen > IDLE) { wire.close?.(); return null; }
  const S = { code, uid: wire.uid, room: null, g: null, me: null, host: !!host.on, link: true }, off = []; let n = 0, queue = [], due = 0, known;
  const heard = new Promise(r => { known = r; }), read = s => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
  const here = () => { wire.drop(base + `who/${wire.uid}/on`, false); wire.set(base + `who/${wire.uid}`, { on: true }); };
  const flush = () => { due = 0; if (queue.length) wire.set(base + 'in/' + wire.uid, { q: JSON.stringify(queue) }).catch?.(e => console.warn('in', e.code ?? e)); };
  off.push(wire.link(on => { S.link = on; if (on) here(); onChange(S); }));
  off.push(wire.on(base + 'host', h => { S.host = !!h?.on; S.gone = !h; onChange(S); }));
  for (const [k, p] of [['room', 'pub/room'], ['g', 'pub/g'], ['me', 'me/' + wire.uid]]) off.push(wire.on(base + p, s => { S[k] = read(s); if (k === 'me') { const a = S.me?.ack ?? 0; n = Math.max(n, a); queue = queue.filter(q => q[0] > a); known(); } onChange(S); }));
  await Promise.race([heard, new Promise(r => setTimeout(r, 2500))]);
  return {
    S, now: () => wire.now(), /** Messages sent but not yet answered. */ get waiting() { return queue.map(q => q[1]); },
    send(m) { const next = [...queue, [n + 1, m]]; if (JSON.stringify(next).length > FULL) return { ok: false, why: 'busy' }; n++; queue = next; if (!due) due = setTimeout(flush, 40); return { ok: true, n }; },
    left: x => x?.until ? Math.max(0, (x.until - wire.now()) / 1000) : 0,
    async close() { off.forEach(f => f()); await wire.set(base + `who/${wire.uid}/on`, false); wire.close?.(); },
  };
}
