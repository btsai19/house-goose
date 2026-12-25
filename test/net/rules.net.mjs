// Runs the real Firebase client against the official emulators, so the security rules are tested as they will be used.
//   npm run test:net
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openFirebase } from '../../js/net/firebase.js';
import { openHost, IDLE, LETTERS } from '../../js/net/host.js';
import { openPhone } from '../../js/net/phone.js';
import { Room } from '../../js/host/room.js';
const EMU = '127.0.0.1:9000:9099', open = []; let k = 0;
const wire = async () => { const w = await openFirebase({ emulator: EMU, fresh: true, name: 'c' + k++ }); open.push(w); return w; };
const no = async (p, why) => assert.rejects(async () => { await p(); }, e => /permission/i.test(e.code ?? e.message), why);
const wait = ms => new Promise(r => setTimeout(r, ms)), until = async (f, ms = 6000) => { for (let t = 0; t < ms; t += 25) { if (f()) return; await wait(25); } assert.ok(f(), 'timed out: ' + f); };
const night = async (o = {}) => { const w = await wire(), room = new Room({ ...o }), host = await openHost({ wire: w, room }); const t = setInterval(() => { room.tick(.05); host.tick(.05); }, 50); open.push({ close: () => clearInterval(t) }); return { w, room, host, stop: () => clearInterval(t) }; };
const phone = async (code, name, w) => { w ??= await wire(); const p = await openPhone({ wire: w, code }); if (p && name) { p.send({ t: 'join', name }); await until(() => p.S.me?.id || p.S.me?.err); } return Object.assign(p ?? {}, { w }); };
const admin = (path, body) => fetch(`http://127.0.0.1:9000/${path}.json?ns=demo-goose-default-rtdb`, { method: body === undefined ? 'GET' : 'PUT', headers: { Authorization: 'Bearer owner' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }).then(r => r.json());
after(async () => { for (const o of open.reverse()) await o.close(); });
await fetch('http://127.0.0.1:9000/.settings/rules.json?ns=demo-goose-default-rtdb', { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: readFileSync(new URL('../../database.rules.json', import.meta.url)) }).then(async r => assert.equal(r.status, 200, await r.text()));

test('codes are four easy letters', async () => { const { host } = await night(); assert.match(host.code, new RegExp(`^[${LETTERS}]{4}$`)); });
test('a phone joins, plays and sees only its own secrets', async () => {
  const { room, host } = await night(), a = await phone(host.code, '阿德'), b = await phone(host.code, '小美'); assert.equal(a.S.me.id, 'p1'); assert.equal(b.S.me.id, 'p2'); a.send({ t: 'pick', id: 'samebrain' }); await until(() => room.phase === 'walk'); room.left = 0; await until(() => room.game); room.game.left = 0; await until(() => a.S.g?.phase === 'ask' && b.S.g?.phase === 'ask');
  a.send({ t: 'play', type: 'answer', text: '牛奶' }); await until(() => a.S.me.answer === '牛奶'); await wait(200); assert.ok(!JSON.stringify(b.S).includes('牛奶')); await no(() => b.w.get(`rooms/${host.code}/me/${a.w.uid}`), 'other private state'); await no(() => b.w.get(`rooms/${host.code}/in/${a.w.uid}`), 'other messages'); await no(() => b.w.get(`rooms/${host.code}/in`), 'all messages');
});
test('a phone cannot pretend to be the host or anyone else', async () => {
  const { host, room } = await night(), a = await phone(host.code, '阿德'), c = `rooms/${host.code}`; await no(() => a.w.set(c + '/pub/room', '{}')); await no(() => a.w.set(c + '/host', { uid: a.w.uid, on: true, seen: 'now' })); await no(() => a.w.set(c + '/host/on', false)); await no(() => a.w.set(`${c}/me/${a.w.uid}`, '{"chips":999999}')); await no(() => a.w.set(`${c}/in/someone`, { q: '[]' })); await no(() => a.w.set(`${c}/who/someone`, { on: false })); await no(() => a.w.set(c, null)); await no(() => a.w.get('rooms')); await no(() => a.w.get('seen')); await no(() => a.w.set('other', 1)); assert.equal(room.of(a.w.uid).chips, 1000);
});
test('messages have a size limit and a shape', async () => { const { host } = await night(), a = await phone(host.code, '阿德'), c = `rooms/${host.code}`; await no(() => a.w.set(`${c}/in/${a.w.uid}`, { q: 'x'.repeat(2001) })); await no(() => a.w.set(`${c}/in/${a.w.uid}`, { q: '[]', extra: 1 })); await no(() => a.w.set(`${c}/who/${a.w.uid}`, { on: true, email: 'x' })); await no(() => a.w.set(`rooms/TOOLONG/host`, { uid: a.w.uid, on: true, seen: 'now' })); });
test('a code nobody opened leads nowhere, and nothing can be left there', async () => { const w = await wire(); assert.equal(await openPhone({ wire: w, code: 'QQQQ' }), null); const v = await wire(); await no(() => v.set(`rooms/QQQQ/in/${v.uid}`, { q: '[]' })); });
test('dropping the line is noticed, and the seat is still there afterwards', async () => { const { room, host } = await night(), a = await phone(host.code, '阿德'), b = await phone(host.code, '小美'); room.players.get('p2').chips = 640; await b.w.close(); open.splice(open.indexOf(b.w), 1); await until(() => !room.players.get('p2').on); await until(() => a.S.room.players.find(p => p.id === 'p2').on === 0); const c = await phone(host.code, '小美'); assert.equal(c.S.me.id, 'p2'); assert.equal(c.S.me.chips, 640); });
test('twenty quick chips arrive once each and in order', async () => {
  const { room, host } = await night(), a = await phone(host.code, '阿德'); a.send({ t: 'pick', id: 'roulette' }); await until(() => room.phase === 'walk'); room.left = 0; await until(() => a.S.g?.phase === 'open'); for (let i = 0; i < 20; i++) { a.send({ t: 'play', type: 'bet', spot: 'n' + (i + 1), value: 10 }); if (i % 5 === 4) await wait(30); } await until(() => a.S.me.order?.split(' ').length === 20); assert.equal(a.S.me.order, Array.from({ length: 20 }, (_, i) => `n${i + 1}:10`).join(' ')); assert.equal(room.of(a.w.uid).chips, 800); assert.equal(a.waiting.length, 0);
});
test('the big screen reloads: same code, same chips, bets still on the table', async () => {
  let kept; const n1 = await night({ save: t => { kept = t; } }), a = await phone(n1.host.code, '阿德'); a.send({ t: 'pick', id: 'roulette' }); await until(() => n1.room.phase === 'walk'); n1.room.left = 0; await until(() => a.S.g?.phase === 'open'); a.send({ t: 'play', type: 'bet', spot: 'red', value: 50 }); await until(() => a.S.me.order === 'red:50'); await wait(700); n1.stop();
  a.send({ t: 'play', type: 'bet', spot: 'red', value: 10 }); await wait(150); // sent while nobody was listening
  const r2 = new Room({}); assert.ok(r2.load(kept)); const h2 = await openHost({ wire: n1.w, room: r2 }), t = setInterval(() => { r2.tick(.05); h2.tick(.05); }, 50); open.push({ close: () => clearInterval(t) }); assert.equal(h2.code, n1.host.code); await until(() => a.S.me.order === 'red:50 red:10'); assert.equal(a.S.me.chips, 940);
});
test('only rooms left alone for six hours can be found, taken over or cleared', async () => {
  const old = Date.now() - IDLE - 60000; await admin('rooms/ZZ99', { host: { uid: 'ghost', on: false, seen: old }, pub: { room: '{}' }, me: { ghost: '{}' } }); await admin(`seen/${old}-ZZ99`, 'ZZ99'); await admin('rooms/ZZ88', { host: { uid: 'ghost', on: true, seen: Date.now() } }); await admin(`seen/${old}-ZZ88`, 'ZZ88'); await admin(`seen/${Date.now()}-ZZ88`, 'ZZ88');
  const w = await wire(); assert.deepEqual((await w.stale(IDLE)).map(e => e[1]).sort(), ['ZZ88', 'ZZ99']); await no(() => w.stale(1000)); await no(() => w.remove('rooms/ZZ88')); await no(() => w.set('rooms/ZZ88/host', { uid: w.uid, on: true, seen: 'now' })); await no(() => w.set(`seen/${Date.now()}-ZZ88`, 'ZZ88')); assert.equal(await openPhone({ wire: w, code: 'ZZ99' }), null);
  const { host } = await night(); await host.tidied; assert.equal(await admin('rooms/ZZ99'), null); assert.notEqual(await admin('rooms/ZZ88'), null, 'a room in use stays'); assert.ok(Object.keys(await admin('seen')).every(k => +k.slice(0, 13) > old));
});
for (const n of [2, 4, 8, 14]) test(n + ' phones send at the same moment and every chip lands', async () => {
  const { room, host } = await night(), all = await Promise.all(Array.from({ length: n }, (_, i) => phone(host.code, '客' + 'ABCDEFGHIJKLMN'[i]))); assert.equal(room.players.size, n); const boss = all.find(p => p.S.me.id === room.boss); boss.send({ t: 'pick', id: 'roulette' }); await until(() => room.phase === 'walk'); room.left = 0; await until(() => all.every(p => p.S.g?.phase === 'open'));
  for (const p of all) for (const spot of ['red', 'odd', 'n7']) p.send({ t: 'play', type: 'bet', spot, value: 10 }); await until(() => all.every(p => p.S.me.order === 'red:10 odd:10 n7:10')); assert.ok([...room.players.values()].every(p => p.chips === 970));
  for (const p of all) p.send({ t: 'play', type: 'ready' }); await until(() => room.game.left <= 1.2 || room.game.phase !== 'open');
});
