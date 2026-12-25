// A whole party in real browser pages: one big screen, N phones, both open tables, a late guest, a phone that drops out, a reload of the big screen.
// node test/browser/party.mjs <phones> [tabs | live (the project in js/net/config.js) | host:dbPort:authPort of a running emulator]      (needs Playwright; not part of `npm test`)
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), ROOT = new URL('../../', import.meta.url).pathname, N = +process.argv[2] || 2, emu = process.argv[3] && process.argv[3] !== 'tabs' ? process.argv[3] : '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png' }, t0 = Date.now(), T = () => ((Date.now() - t0) / 1000).toFixed(1).padStart(6);
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0].replace(/\/$/, '/index.html'))); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => srv.listen(0, r)); const at = `http://localhost:${srv.address().port}/`, real = emu === 'live', net = real ? 'live' : emu ? `emu=${emu}` : 'net=tabs';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], ...(real && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost' } } : {}) }), noise = []; let bad = 0;
const ok = (c, what, more = '') => { console.log(T(), c ? 'ok  ' : 'FAIL', what, c ? '' : more); if (!c) bad++; };
const shared = await browser.newContext({ viewport: { width: 390, height: 780 } }), ctxOf = [];
async function page(name, url, ctx, w, h) { const p = await ctx.newPage(); if (real && process.env.HTTPS_PROXY) await p.addInitScript(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (!/^firebase:(host:|previous_websocket)/.test(k)) set.call(this, k, v); }; }); /* a proxy may only allow the project's own address, not the server Firebase moves it to */ if (w) await p.setViewportSize({ width: w, height: h }); p.setDefaultTimeout(9000); await p.route(/^https:\/\/fonts\./, r => r.abort()); p.on('pageerror', e => noise.push(`${name}: ${e.message}`)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|unload is not allowed/.test(m.text())) noise.push(`${name}: ${m.text().slice(0, 200)}`); }); await p.goto(at + url, { waitUntil: 'commit' }); return p; }
const host = await page('host', `?host&new&step&q=low&${net}`, shared, 640, 560); await host.waitForFunction(() => globalThis.__hg?.line?.code);
const H = f => host.evaluate(f), code = await H('__hg.line.code'); let run = true, busy = null;
/** The big screen's own clock, run by hand (faster while nothing needs a person) so a slow test machine does not matter. */
const clock = () => H(`void (globalThis.__speed = 1, setInterval(() => { for (let i = 0; i < __speed; i++) { __hg.night.tick(.1); __hg.line.tick(.1); } }, 100))`), pace = n => H(`void (globalThis.__speed = ${n})`); await clock();
const until = async (f, what, ms = 12000) => { const e = Date.now() + ms; for (;;) { if (await f()) return true; if (Date.now() > e) { ok(false, 'waited for ' + what, JSON.stringify(await state()) + noise.slice(0, 5).join('\n')); return false; } await new Promise(r => setTimeout(r, 60)); } };
const wait = async (f, what, ms = 15000) => { await pace(8); const r = await until(f, what, ms); await pace(1); return r; };
const phone = async i => { const p = await page('phone' + i, `?r=${code}&${net}&as=guest${i}`, emu ? (ctxOf[i] ??= await browser.newContext({ viewport: { width: 390, height: 780 } })) : shared, 390, 780); return p; };
const knock = async (p, i) => { await p.waitForSelector('#name'); await p.fill('#name', '客' + String.fromCharCode(0x7532 + i)); await p.click('#knock button[type=submit], #knock button:not([type=button])'); };
const inside = p => p.waitForSelector('[data-kind], #board, .lead, .tables', { timeout: 15000 });
const state = () => H(`JSON.stringify({phase:__hg.room.phase,game:__hg.room.gameId,g:__hg.room.game?.phase,round:__hg.room.game?.round,boss:__hg.room.boss,players:[...__hg.room.players.values()].map(p=>({id:p.id,uid:p.uid,name:p.name,chips:p.chips,debt:p.debt,on:p.on,seat:p.seat,bets:p.bets}))})`).then(JSON.parse);
console.log(T(), 'code', code, 'phones', N);

// everyone but the last knocks at the same moment
const P = await Promise.all(Array.from({ length: Math.max(1, N - 1) }, (_, i) => phone(i))); await Promise.all(P.map(knock)); await until(async () => (await state()).players.length === P.length, 'everyone inside');
let s = await state(); ok(s.players.length === P.length && new Set(s.players.map(p => p.seat)).size === P.length, `${P.length} came in together, each with an own seat`, JSON.stringify(s.players)); await Promise.all(P.map(p => p.waitForFunction(() => __phone.shell)));
const uidOf = p => p.evaluate(() => __phone.link.S.uid), bossUid = s.players.find(p => p.id === s.boss).uid, uids = await Promise.all(P.map(uidOf)), boss = P[uids.indexOf(bossUid)]; ok(!!boss, 'the first one in is the boss');
const others = P.filter(p => p !== boss); if (others[0]) ok(!await others[0].$('[data-act=open]'), 'nobody else can choose a table'); await new Promise(r => setTimeout(r, 1200)); // the door swings open first

// roulette: the boss opens it by touch, all bet at the same moment
await boss.click('[data-act=look][data-id=roulette]'); await boss.click('[data-act=open]'); await wait(async () => (await state()).g === 'open', 'the roulette table'); await Promise.all(P.map(p => p.waitForSelector('#rl[data-phase=open], [data-phase=open]')));
const bet = async (p, spot, chip = 100, times = 1) => { await p.click(`.stack[data-v="${chip}"]`); const b = await p.evaluate(id => { const [x, y, w, h] = [...document.querySelectorAll('#felt [data-id]')].filter(e => e.dataset.id === id).map(e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })[0] ?? []; return x === undefined ? null : [x + w / 2, y + h / 2]; }, spot) ?? await p.evaluate(() => { const r = document.querySelector('#board').getBoundingClientRect(); return [r.x + r.width * .43, r.y + r.height * .91]; }); for (let i = 0; i < times; i++) await p.mouse.click(...b); await p.click(`.stack[data-v="${chip}"]`); };
await Promise.all(P.map((p, i) => bet(p, 'red', [100, 50, 10][i % 3], 2))); await until(async () => (await state()).players.every(p => Object.keys(p.bets ?? {}).length), 'all bets'); s = await state();
ok(s.players.every(p => p.chips + Object.values(p.bets).reduce((a, b) => a + b, 0) === 1000), 'every chip is either in front of its owner or on the table', JSON.stringify(s.players.map(p => [p.chips, p.bets])));
await until(async () => (await Promise.all(P.map(p => p.evaluate(() => !__phone.link.waiting.length)))).every(Boolean), 'answers to the phones'); const shownBets = await Promise.all(P.map(p => p.$$eval('#bets .bet', l => l.map(e => +e.dataset.n).reduce((a, b) => a + b, 0)))); ok(shownBets.every((n, i) => n === Object.values(s.players.find(p => p.uid === uids[i]).bets).reduce((a, b) => a + b, 0)), 'each phone shows its own bets');

await boss.click('#more:visible'); await boss.click('[data-act=rules]'); ok(await boss.isVisible('[data-act=shut]'), 'rules and odds can be read in the middle of a round'); await boss.click('[data-act=shut]');

// someone arrives in the middle, someone else's phone dies
const late = await phone(N - 1); await knock(late, N - 1); await until(async () => (await state()).players.length === Math.max(2, N), 'the late guest'); await late.waitForSelector('#board'); ok(true, 'a late guest is let in while the table is running');
const victim = others.at(-1) ?? late, vi = others.length ? P.indexOf(victim) : N - 1, vUid = await uidOf(victim); const chipsBefore = (await state()).players.find(p => p.uid === vUid).chips; if (emu) await ctxOf[vi].setOffline(true); else await victim.goto('about:blank'); await victim.close(); await until(async () => !(await state()).players.find(p => p.uid === vUid).on, 'the big screen to notice', 20000); ok((await state()).players.find(p => p.uid === vUid).chips === chipsBefore, 'a phone that dies keeps its chips');

// the big screen itself is reloaded in the middle of a round
const kept = await state(); await host.reload({ waitUntil: 'commit' }); await host.goto(at + `?host&step&q=low&${net}`, { waitUntil: 'commit' }); await host.waitForFunction(() => globalThis.__hg?.line?.code, null, { timeout: 40000 }); await clock(); s = await state();
ok(await H('__hg.line.code') === code, 'after a reload it is the same room'); ok(JSON.stringify(s.players.map(p => [p.id, p.chips, p.bets])) === JSON.stringify(kept.players.map(p => [p.id, p.chips, p.bets])), 'with the same people, chips and bets', JSON.stringify([kept.players, s.players])); await until(async () => (await state()).players.filter(p => p.on).length === kept.players.filter(p => p.on).length, 'the phones to be heard again', 15000);
const live = [...P.filter(p => p !== victim), ...(victim === late ? [] : [late])]; await Promise.all(live.map(p => p.click('#ready').catch(() => {}))); await wait(async () => (await state()).g !== 'open', 'the wheel (nobody waits for the dead phone)'); const waiting = await state(); ok(true, 'the ball rolls without waiting for the dead phone');

// the dead phone returns
if (emu) await ctxOf[vi].setOffline(false); const again = await phone(vi); await again.waitForSelector('#board, #name', { timeout: 20000 }); ok(!!await again.$('#board'), 'reopening the page walks straight back in'); await until(async () => (await state()).players.find(p => p.uid === vUid)?.on, 'the returned phone'); ok((await state()).players.length === waiting.players.length, 'and it is the same guest, not a new one');
const all = [...live, again];
for (let r = 0; r < 8; r++) { if (!await wait(async () => { const q = await state(); return q.phase !== 'table' || q.g === 'open'; }, 'the next round', 25000)) break; if ((await state()).phase !== 'table') break; await until(async () => (await Promise.all(all.map(p => p.$('[data-phase=open]')))).every(Boolean), 'all phones to open'); await Promise.all(all.map((p, i) => bet(p, 'red', 50, 1).then(() => p.click('#ready')).catch(e => noise.push('bet: ' + e.message.slice(0, 120))))); await wait(async () => (await state()).g !== 'open', 'the wheel'); }
s = await state(); ok(s.phase === 'hall', 'after five rounds everyone is back in the hall', JSON.stringify(s)); await until(async () => (await Promise.all(all.map(p => p.evaluate(() => __phone.link.S.room.phase === 'hall')))).every(Boolean), 'phones in the hall');
const money = await Promise.all(all.map(p => p.evaluate(() => [__phone.link.S.uid, __phone.link.S.me.chips]))); ok(money.every(([u, c]) => s.players.find(p => p.uid === u).chips === c), 'phones and big screen agree on everyone\'s chips');

// same brain, answers typed on every phone at once
const boss2 = all.find((p, i) => money[i][0] === s.players.find(q => q.id === s.boss).uid); await boss2.click('[data-act=look][data-id=samebrain]'); await boss2.click('[data-act=open]'); await until(async () => (await state()).phase !== 'hall', 'the walk');
for (let q = 0; q < 9; q++) {
  if (!await wait(async () => { const x = await state(); return x.phase !== 'table' && x.phase !== 'walk' || x.g === 'ask' && x.phase === 'table'; }, 'the next question', 30000)) break; if ((await state()).phase !== 'table') { ok(q >= 5, `same brain ran ${q} questions and ended by itself`); break; }
  await Promise.all(all.map(p => p.waitForSelector('form input:not([disabled])'))); const words = ['蛋', '海膽', '蛋']; await Promise.all(all.map(async (p, i) => { await p.fill('form input', words[i % 3]); await p.press('form input', 'Enter'); }));
  await until(async () => await H('[...__hg.room.game.players.values()].filter(p=>p.answer).length') >= all.length || (await state()).g !== 'ask', 'the answers'); if (q === 0 && (await state()).g === 'ask') { const seen = await H('JSON.stringify(__hg.room.game.pub())'); ok(!/蛋|海膽/.test(seen), 'answers stay off the big screen until the lids open'); }
  await wait(async () => (await state()).g !== 'ask' || (await state()).phase !== 'table', 'the lids', 30000);
}
s = await state(); ok(s.phase === 'hall', 'back in the hall again'); ok(!noise.length, 'no errors on any page', noise.slice(0, 6).join('\n')); console.log(T(), bad ? `${bad} FAILED` : 'ALL GOOD'); await browser.close(); srv.close(); process.exit(bad ? 1 : 0);
