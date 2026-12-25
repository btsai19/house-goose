// What the big screen shows while roulette is played in the cellar.
import * as T from 'three';
import { V, lathe, canvasTexture, clamp } from '../stage/util.js';
import { buildWheel } from '../stage/wheel.js';
import { CHIP } from '../stage/chips.js';
import { spotXY, DEALER } from '../stage/layout.js';
import { split } from '../stage/seats.js';
import { Z } from '../stage/parts.js';
import { SPOTS, colorOf } from '../rules/roulette.js';
import text from '../text/zh-Hant.js';

export const ROOM = 'A';
export function buildRoulette(X, R) {
  const { chips, seats, bird, sound, later, brass, tier, C } = X, wheel = buildWheel(R.group, R.files, C, { brass, tier });
  // words pressed into the felt in gold
  const gilt = canvasTexture(1024, 200, (x, w, h, a = '', b = '') => { x.fillStyle = '#f0c878'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = '900 128px "Noto Serif TC"'; x.fillText(b !== '' ? `${a}　${b}` : a, w / 2, h / 2 + 6); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(0,0,0,${.2 + (i % 5) * .12})`; x.fillRect((i * 173.3) % w, (i * 97.7) % h, 3, 2); } x.globalCompositeOperation = 'source-over'; });
  const words = new T.Mesh(new T.PlaneGeometry(.86, .168), new T.MeshStandardMaterial({ map: gilt, transparent: true, metalness: .6, roughness: .4, envMapIntensity: 1.5, polygonOffset: true, polygonOffsetFactor: -2 })); words.position.set(-.82, -.585, Z + .0006); words.receiveShadow = true; R.group.add(words); gilt.redraw(text.games.roulette);
  // brass marker for the winning number
  const marker = new T.Mesh(lathe([[0, 0], [.024, 0], [.025, .004], [.013, .012], [.009, .03], [.013, .044], [.017, .054], [.013, .066], [0, .071]], 28), brass); marker.castShadow = true; marker.visible = false; R.group.add(marker); let markerT = 0, markerZ = Z, clock = 0;
  const piles = new Map(), nearest = new T.Vector3(), jig = () => (Math.random() - .5) * .0036; let phase = 'idle', left = 0, lastSec = -1;

  function pileSpot(spot, i) { // several people on one square stand side by side
    let s = piles.get(spot); if (!s) piles.set(spot, s = new Map()); if (!s.has(i)) s.set(i, []); const k = [...s.keys()].indexOf(i), [x, y] = spotXY(spot), straight = spot[0] === 'n' || spot.startsWith('col'), o = straight ? [[0, 0], [.024, .062], [-.024, -.062], [.024, -.062], [-.024, .062]] : [[0, 0], [.072, .012], [-.072, -.012], [.14, -.008], [-.14, .01], [.036, -.062], [-.036, .062], [.108, .06]], d = o[k % o.length]; return { list: s.get(i), x: x + d[0], y: y + d[1] };
  }
  function throwChip(id, spot, value, total, quiet) {
    const seat = seats.seat(id); if (seat === undefined) return; const q = pileSpot(spot, id), c = chips.make(seat, value); if (!c) return; const s = seats.at(id).from, h = q.list.length, to = [q.x + jig(), q.y + jig(), Z + h * CHIP.H]; q.list.push(c);
    if (quiet) chips.put(c, ...to); else { c.x = s[0] + (Math.random() - .5) * .2; c.y = s[1]; c.z = Z + .10; chips.fly(c, to, { time: .52 + Math.random() * .1, arc: .16 + Math.random() * .06, land: () => sound.chip(.8) }); } seats.bank(id, total);
  }
  function takeBack(id, spot, value, total) { const l = piles.get(spot)?.get(id); const k = l ? l.findLastIndex(c => c.value === value) : -1; if (k < 0) return; const [c] = l.splice(k, 1), s = seats.at(id).from; l.forEach((q, h) => { if (h >= k) chips.put(q, q.x, q.y, Z + h * CHIP.H); }); chips.fly(c, [s[0], s[1], Z + .1], { time: .45, arc: .1, bounce: 0, done: chips.drop }); seats.bank(id, total); }
  /** Lost chips go to the dealer. Only the bottom two hold together; anything higher topples on the way. */
  function rake(list) {
    const home = () => [DEALER[0] + (Math.random() - .5) * .22, DEALER[1] + (Math.random() - .5) * .1, Z + Math.random() * .02], wait = .15 + Math.random() * .15;
    list.forEach((c, h) => {
      const slide = delay => chips.slide(c, home(), { delay, time: .65 + Math.random() * .2, done: chips.drop }); if (h < 2) return slide(wait + h * .03);
      const dx = DEALER[0] - c.x, dy = DEALER[1] - c.y, l = Math.hypot(dx, dy) || 1, d = .05 + h * .011 + Math.random() * .03, side = (Math.random() - .5) * .10;
      chips.fly(c, [c.x + dx / l * d - dy / l * side, c.y + dy / l * d + dx / l * side, Z + .001 * (h % 5)], { delay: wait + .05 + h * .018, time: .16 + h * .012, arc: .012, spin: 9, land: () => sound.chip(.45), done: () => slide(Math.random() * .1) });
    });
  }
  function payOut(result, outcomes) {
    let late = 0, swept = false;
    for (const [spot, by] of piles) {
      const win = SPOTS[spot].wins(result);
      for (const [id, list] of by) {
        const seat = seats.seat(id); if (!win || seat === undefined || !outcomes[id]) { swept = true; rake(list); continue; }
        const total = list.reduce((s, c) => s + c.value, 0), prize = split(total * SPOTS[spot].pays), at = 1.15 + late, x0 = list[0].x, y0 = list[0].y, home = seats.at(id).bank; late += .12;
        const won = prize.map((v, k) => { const c = chips.make(seat, v); if (!c) return null; c.x = DEALER[0]; c.y = DEALER[1]; c.z = Z; const col = Math.floor(k / 10); chips.fly(c, [x0 + .068 + col * .068 + jig(), y0 + jig(), Z + (k % 10) * CHIP.H], { delay: at + k * .055, time: .42, arc: .12, land: () => sound.chip(.7) }); return c; }).filter(Boolean);
        [...list, ...won].forEach(c => { later(at + prize.length * .055 + 1.0, () => chips.slide(c, [home[0] + (Math.random() - .5) * .1, home[1] + (Math.random() - .5) * .03, c.z], { delay: Math.random() * .08, time: .6, done: chips.drop })); });
        later(at + prize.length * .055 + 1.6, () => { sound.sweep(); seats.bank(id, outcomes[id].chips); seats.light(id, true); });
      }
    }
    if (swept) { later(.15, () => sound.sweep()); bird.wings(.95, .5); later(1.0, () => bird.wings(0)); } piles.clear();
  }
  const clear = () => { for (const by of piles.values()) for (const l of by.values()) l.forEach(chips.drop); piles.clear(); };
  return {
    wheel, start: 'bet',
    board: room => ({ recent: (room.game?.history ?? []).map(n => ({ n, color: colorOf(n) })) }),
    open() { clear(); marker.visible = false; wheel.hide(); gilt.redraw(text.games.roulette); },
    close() { clear(); phase = 'idle'; markerT = 0; marker.visible = false; wheel.hide(); bird.putAway(); bird.wings(0); gilt.redraw(text.games.roulette); },
    event(e, room) {
      const p = room.players.get(e.id);
      if (e.type === 'bet') return p && throwChip(e.id, e.spot, e.value, p.chips);
      if (e.type === 'undo') return p && takeBack(e.id, e.spot, e.value, p.chips);
      if (e.type === 'loan') { X.say(text.phone.loan(e.amount).replace('你', p.name)); return seats.bank(e.id, p.chips); }
      if (e.type !== 'phase') return; const table = room.game; phase = e.phase; left = e.seconds; lastSec = -1;
      if (phase === 'open') { if (e.resumed) { clear(); for (const q of room.players.values()) for (const b of q.order ?? []) throwChip(q.id, b.spot, b.value, q.chips, true); } for (const q of room.players.values()) seats.bank(q.id, q.chips); X.boards(); marker.visible = false; wheel.hide(); bird.putAway(); bird.wings(0); bird.look(-.1, .1); for (const id of seats.list.keys()) seats.light(id, false); X.shot('bet', 2.4); X.cam.follow = null; X.say(text.lines.open[table.round % 2]); sound.bell(); }
      if (phase === 'close') { gilt.redraw(text.noMoreBets); bird.wings(1.25); bird.look(0, -.12, 0, .06); sound.honk(2); X.say(text.lines.close); later(1.0, () => bird.wings(0)); }
      if (phase === 'spin') { X.shot('wheel', 2.6); wheel.spin(e.result); later(4.9, () => { if (phase === 'spin') X.shot('close', 3.4); }); X.say(''); }
      if (phase === 'result') { X.cam.follow = null; X.shot('goose', 1.7); bird.look(.78, .03, .05, .07); bird.present(e.result, e.color); gilt.redraw(text.call(e.result, e.color)); later(.75, () => sound.honk(1)); X.say(text.call(e.result, e.color)); const [x, y] = spotXY('n' + e.result); marker.position.set(x, y, Z); markerZ = Z + [...(piles.get('n' + e.result)?.values() ?? [])].reduce((m, l) => Math.max(m, l.length), 0) * CHIP.H; markerT = clock + 3.2; }
      if (phase === 'pay') { X.shot('pay', 1.8); payOut(e.result, e.outcomes); bird.look(.7, .35); later(1.2, () => bird.putAway()); later(2.4, () => X.boards()); if (!Object.values(e.outcomes).some(o => o.returned)) X.say(text.lines.nobody); }
    },
    update(dt) {
      clock += dt; left -= dt;
      if (phase === 'open') { const s = Math.max(0, Math.ceil(left)); if (s !== lastSec) { lastSec = s; gilt.redraw(text.placeBets, s); if (s === 5) X.say(text.lines.hurry); } }
      wheel.update(dt, { knock: v => sound.knock(v), roll: (v, s) => sound.rolling(v, s), land: () => { const a = wheel.ballAngle(); bird.lookAt(-.92 + .2 * Math.cos(a), .03 + .2 * Math.sin(a), .85); } });
      if (phase === 'spin') { const a = wheel.ballAngle(), r = wheel.ball.position; bird.lookAt(-.92 + .5 * Math.cos(a), .03 + .3 * Math.sin(a), .88); const p = wheel.progress(); X.cam.follow = p && p.t > p.t1 - 1.2 ? nearest.copy(V(-.92 + r.x, .03 + r.y, .862 + r.z)) : null; }
      if (markerT && clock > markerT) { marker.visible = true; const u = clamp((clock - markerT) / .28); marker.position.z = markerZ + .18 * (1 - u * u); if (u >= 1) { markerT = 0; sound.knock(.5); } }
    },
  };
}
