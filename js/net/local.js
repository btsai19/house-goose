// When the big screen and one phone share a page: same handles as a networked phone, no network.
export function openLocal(room, uid = 'me') {
  const S = { code: room.code, uid, room: null, g: null, me: null, host: true, link: true, local: true }; let rev = -1, at = 0;
  const until = o => { const { left, ...r } = o; return left === undefined ? o : { ...r, until: at + left * 1000 }; };
  const link = { S, now: () => at, waiting: [], send(m) { const r = room.action(uid, m); link.refresh(); return r; }, left: x => x?.until ? Math.max(0, (x.until - at) / 1000) : 0, close() {},
    refresh() { rev = room.rev; S.room = until(room.pub()); S.g = room.phase === 'table' && room.game ? { game: room.gameId, ...until(room.game.pub()) } : { game: null }; S.me = room.mine(uid); },
    tick(dt) { at += dt * 1000; const g = room.game; if (rev !== room.rev || (g && Math.abs((S.g?.until ?? 0) - at - g.left * 1000) > 300)) link.refresh(); } };
  return link;
}
