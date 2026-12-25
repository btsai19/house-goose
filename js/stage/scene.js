// Puts the room, table and people together and turns table events into things you can see and hear.
import * as T from 'three';
import { V, lin, loadAll, readPanorama, lathe, canvasTexture, clamp } from './util.js';
import * as room from './room.js';
import { buildWheel } from './wheel.js';
import { buildChips, CHIP } from './chips.js';
import * as goose from './goose.js';
import { buildPost } from './post.js';
import { Director } from './director.js';
import { spotXY, SEATS, DEALER, COLORS } from './layout.js';
import { SPOTS, colorOf } from '../rules/roulette.js';
import text from '../text/zh-Hant.js';

export const TIERS = {
  high: { name: 'high', seg: 64, shadow: 1536, msaa: 4, bloom: .5, haze: true, coat: true, aniso: 8, dpr: 2, atlas: 'props' },
  mid: { name: 'mid', seg: 48, shadow: 1024, msaa: 4, bloom: .5, haze: true, coat: true, aniso: 4, dpr: 1.5, atlas: 'props_m' },
  low: { name: 'low', seg: 32, shadow: 512, msaa: 0, bloom: .25, haze: true, coat: false, aniso: 2, dpr: 1, atlas: 'props_m' },
};
export function guessTier() { const m = Math.min(screen.width, screen.height), mem = navigator.deviceMemory ?? 8; if (mem <= 3) return 'low'; return m < 700 || matchMedia('(pointer:coarse)').matches ? 'mid' : 'high'; }
const Z = room.TOP + .001;

export async function createStage(canvas, { players, sound, tier: tierName, base = 'assets/a/', onProgress }) {
  const tier = TIERS[tierName];
  await Promise.all(['900 40px "Noto Serif TC"', '80px Iansui'].map(f => document.fonts.load(f, '今晚排行紅黑單雙零請下注停止最近開出欠秒0123456789' + players.map(p => p.name + p.char).join('')).catch(() => {})));
  const A = await loadAll(base, [...room.FILES, 'wheel.png', tier.atlas + '.jpg'], onProgress);
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!globalThis.__shot }); renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), world = new T.Group(), camera = new T.PerspectiveCamera(50, 16 / 9, .05, 40); world.rotation.x = -Math.PI / 2; scene.add(world); scene.background = lin(.002, .002, .003); scene.fog = new T.FogExp2(lin(.030, .024, .017), .035);
  const pano = readPanorama(A.env.image, A['range.json'].env), pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(pano).texture; pm.dispose(); pano.dispose(); A.env.dispose();
  const R = room.buildRoom(world, A, { propsMap: A[tier.atlas], tier }), wheel = buildWheel(world, A, { brass: R.brass, tier }), chips = buildChips(world, { players, tier }), bird = goose.buildGoose(world, A, { tier, brass: R.brass }), post = buildPost(renderer, scene, camera, tier), cam = new Director(camera);
  const index = new Map(players.map((p, i) => [p.id, i]));

  // name plates
  const plates = players.map((p, i) => {
    const s = SEATS[i], tex = canvasTexture(512, 148, (x, w, h, lit = false) => { x.fillStyle = lit ? '#ffe9b4' : '#d8b06a'; x.fillRect(0, 0, w, h); for (let k = 0; k < 260; k++) { x.fillStyle = `rgba(${k % 2 ? '255,240,200' : '70,38,8'},${.03 + (k % 7) * .012})`; x.fillRect(0, (k * 57.3) % h, w, 1); } /* brushed */ x.strokeStyle = 'rgba(50,26,6,.75)'; x.lineWidth = 4; x.strokeRect(10, 10, w - 20, h - 20); for (const [a, b] of [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]]) { x.fillStyle = 'rgba(50,26,6,.8)'; x.beginPath(); x.arc(a, b, 6, 0, 7); x.fill(); } x.fillStyle = `rgb(${COLORS[p.color].map(c => Math.round(255 * c ** (1 / 2.2))).join()})`; x.beginPath(); x.arc(76, h / 2, 40, 0, 7); x.fill(); x.lineWidth = 5; x.strokeStyle = '#2a1706'; x.stroke(); x.fillStyle = '#f4ead2'; x.font = '900 48px "Noto Serif TC"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(p.char, 76, h / 2 + 3); x.fillStyle = '#241204'; x.font = '900 82px "Noto Serif TC"'; x.fillText(p.name, 312, h / 2 + 5, 350); }); tex.redraw();
    const m = new T.Mesh(new T.BoxGeometry(.235, .068, .006), [R.brass, R.brass, R.brass, R.brass, new T.MeshStandardMaterial({ map: tex, metalness: .85, roughness: .55, envMapIntensity: 1.2 }), R.brass]); m.rotation.x = 52 * Math.PI / 180; m.position.set(s.plate[0], s.plate[1], Z + .028); m.castShadow = m.receiveShadow = true; world.add(m); return { m, tex };
  });
  // words pressed into the felt in gold
  const gilt = canvasTexture(1024, 200, (x, w, h, a = '', b = '') => { x.fillStyle = '#f0c878'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = '900 128px "Noto Serif TC"'; x.fillText(b ? `${a}　${b}` : a, w / 2, h / 2 + 6); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(0,0,0,${.2 + (i % 5) * .12})`; x.fillRect((i * 173.3) % w, (i * 97.7) % h, 3, 2); } x.globalCompositeOperation = 'source-over'; });
  const words = new T.Mesh(new T.PlaneGeometry(.86, .168), new T.MeshStandardMaterial({ map: gilt, transparent: true, metalness: .6, roughness: .4, envMapIntensity: 1.5, polygonOffset: true, polygonOffsetFactor: -2 })); words.position.set(-.82, -.585, Z + .0006); words.receiveShadow = true; world.add(words);
  // brass marker for the winning number
  const marker = new T.Mesh(lathe([[0, 0], [.024, 0], [.025, .004], [.013, .012], [.009, .03], [.013, .044], [.017, .054], [.013, .066], [0, .071]], 28), R.brass); marker.castShadow = true; marker.visible = false; world.add(marker); let markerT = 0, markerZ = Z;

  // where chips are standing: banks per player, bets per spot
  const banks = players.map(() => []), piles = new Map();
  const split = n => { const o = []; for (const v of [100, 50, 10]) while (n >= v && o.length < 42) { o.push(v); n -= v; } return o; };
  const slot = (i, k) => { const [x, y] = SEATS[i].bank, col = Math.floor(k / 11); return [x - .07 + col * .07, y, Z + (k % 11) * CHIP.H]; };
  const jig = () => (Math.random() - .5) * .0036;
  function setBank(i, total) { // match the chips on show to the number, touching only the difference
    const want = split(total), b = banks[i]; const same = b.length === want.length && b.every((c, k) => c.value === want[k]); if (same) return;
    for (const c of b) chips.drop(c); banks[i] = want.map((v, k) => { const c = chips.make(i, v); if (!c) return null; const [x, y, z] = slot(i, k); chips.put(c, x + jig(), y + jig(), z); return c; }).filter(Boolean);
  }
  function pileSpot(spot, i) { // several people on one square stand side by side
    let s = piles.get(spot); if (!s) piles.set(spot, s = new Map()); if (!s.has(i)) s.set(i, []); const k = [...s.keys()].indexOf(i), [x, y] = spotXY(spot), straight = spot[0] === 'n' || spot.startsWith('col'), o = straight ? [[0, 0], [.024, .062], [-.024, -.062], [.024, -.062], [-.024, .062]] : [[0, 0], [.072, .012], [-.072, -.012], [.14, -.008], [-.14, .01], [.036, -.062], [-.036, .062], [.108, .06]], d = o[k % o.length]; return { list: s.get(i), x: x + d[0], y: y + d[1] };
  }
  function throwChip(id, spot, value, total) {
    const i = index.get(id), q = pileSpot(spot, i), c = chips.make(i, value); if (!c) return; const s = SEATS[i].from; c.x = s[0] + (Math.random() - .5) * .2; c.y = s[1]; c.z = Z + .10; const h = q.list.length; q.list.push(c);
    chips.fly(c, [q.x + jig(), q.y + jig(), Z + h * CHIP.H], { time: .52 + Math.random() * .1, arc: .16 + Math.random() * .06, land: () => sound.chip(.8) }); setBank(i, total);
  }
  function takeBack(id, spot, value, total) { const i = index.get(id), l = piles.get(spot)?.get(i); let k = l ? l.findLastIndex(c => c.value === value) : -1; if (k < 0) return; const [c] = l.splice(k, 1), s = SEATS[i].from; l.forEach((q, h) => { if (h >= k) chips.put(q, q.x, q.y, Z + h * CHIP.H); }); chips.fly(c, [s[0], s[1], Z + .1], { time: .45, arc: .1, bounce: 0, done: chips.drop }); setBank(i, total); }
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
      for (const [i, list] of by) {
        if (!win) { swept = true; rake(list); continue; }
        const total = list.reduce((s, c) => s + c.value, 0), prize = split(total * SPOTS[spot].pays), at = 1.15 + late, x0 = list[0].x, y0 = list[0].y; late += .12;
        const won = prize.map((v, k) => { const c = chips.make(i, v); if (!c) return null; c.x = DEALER[0]; c.y = DEALER[1]; c.z = Z; const col = Math.floor(k / 10); chips.fly(c, [x0 + .068 + col * .068 + jig(), y0 + jig(), Z + (k % 10) * CHIP.H], { delay: at + k * .055, time: .42, arc: .12, land: () => sound.chip(.7) }); return c; }).filter(Boolean);
        const home = SEATS[i].from; [...list, ...won].forEach((c, k) => { later(at + prize.length * .055 + 1.0, () => chips.slide(c, [SEATS[i].bank[0] + (Math.random() - .5) * .1, SEATS[i].bank[1] + (Math.random() - .5) * .03, c.z], { delay: Math.random() * .08, time: .6, done: chips.drop })); });
        later(at + prize.length * .055 + 1.6, () => { sound.sweep(); setBank(i, outcomes[players[i].id].chips); plates[i].tex.redraw(true); });
      }
    }
    if (swept) { later(.15, () => sound.sweep()); bird.wings(.95, .5); later(1.0, () => bird.wings(0)); } piles.clear();
  }
  // a small to-do list on stage time, so pausing or stepping stays in order
  let clock = 0; const todo = []; const later = (s, f) => todo.push({ at: clock + s, f });

  const caption = { text: '', set(t) { this.text = t; stage.onCaption?.(t); } };
  const nearest = new T.Vector3(); let phase = 'idle', left = 0, lastSec = -1, view = 'intro';
  const stage = {
    renderer, scene, camera, cam, wheel, chips, goose: bird, tier, post, R,
    onCaption: null,
    intro() { view = 'intro'; cam.cut('far'); cam.to('hall', 4.2); later(4.6, () => { if (view === 'intro') { view = 'table'; if (phase === 'open' || phase === 'idle') cam.to('bet', 2.6); } }); },
    skipIntro() { view = 'table'; cam.cut('bet'); },
    setBanks(list) { list.forEach(p => setBank(index.get(p.id), p.chips)); },
    setRanking(rows, recent) { R.board.redraw(rows.map(p => ({ name: p.name, chips: p.chips, debt: p.debt })), recent.map(n => ({ n, color: colorOf(n) }))); },
    event(e, table) {
      if (e.type === 'bet') return throwChip(e.id, e.spot, e.value, table.players.get(e.id).chips);
      if (e.type === 'undo') return takeBack(e.id, e.spot, e.value, table.players.get(e.id).chips);
      if (e.type === 'loan') return setBank(index.get(e.id), table.players.get(e.id).chips);
      if (e.type !== 'phase') return;
      phase = e.phase; left = e.seconds; lastSec = -1;
      if (phase === 'open') { stage.setBanks([...table.players.values()]); stage.setRanking(table.ranking(), table.history); marker.visible = false; wheel.hide(); bird.putAway(); bird.wings(0); bird.look(-.1, .1); plates.forEach(p => p.tex.redraw(false)); if (view !== 'intro') cam.to('bet', 2.4); cam.follow = null; caption.set(text.lines.open[table.round % 2]); sound.bell(); }
      if (phase === 'close') { gilt.redraw(text.noMoreBets); bird.wings(1.25); bird.look(0, -.12, 0, .06); sound.honk(2); caption.set(text.lines.close); view = 'table'; later(1.0, () => bird.wings(0)); }
      if (phase === 'spin') { cam.to('wheel', 2.6); wheel.spin(e.result); later(4.9, () => { if (phase === 'spin') cam.to('close', 3.4); }); caption.set(''); }
      if (phase === 'result') { cam.follow = null; cam.to('goose', 1.7); bird.look(.78, .03, .05, .07); bird.present(e.result, e.color); gilt.redraw(text.call(e.result, e.color)); later(.75, () => sound.honk(1)); caption.set(text.call(e.result, e.color)); const [x, y] = spotXY('n' + e.result); marker.position.set(x, y, Z); markerZ = Z + [...(piles.get('n' + e.result)?.values() ?? [])].reduce((m, l) => Math.max(m, l.length), 0) * CHIP.H; markerT = clock + 3.2; }
      if (phase === 'pay') { cam.to('pay', 1.8); payOut(e.result, e.outcomes); bird.look(.7, .35); later(1.2, () => bird.putAway()); later(2.4, () => stage.setRanking(table.ranking(), table.history)); if (!Object.values(e.outcomes).some(o => o.returned)) caption.set(text.lines.nobody); }
    },
    /** `free` is the width not covered by the phone; shots are framed inside it. */
    size(w, h, pr, free = w) { renderer.setPixelRatio(pr); renderer.setSize(w, h, false); post.size(w, h, pr); this.aspect = free / h; const up = clamp((1.6 - free / h) * .25, 0, .13); /* tall windows: show more room, less floor */ free < w || up ? camera.setViewOffset(free, h, 0, -h * up, w, h) : camera.clearViewOffset(); }, aspect: 16 / 9,
    update(dt) {
      clock += dt; left -= dt; todo.sort((a, b) => a.at - b.at); while (todo.length && todo[0].at <= clock) todo.shift().f();
      if (phase === 'open') { const s = Math.max(0, Math.ceil(left)); if (s !== lastSec) { lastSec = s; gilt.redraw(text.placeBets, s); if (s === 5) caption.set(text.lines.hurry); } }
      wheel.update(dt, { knock: v => sound.knock(v), roll: (v, s) => sound.rolling(v, s), land: () => { const a = wheel.ballAngle(); bird.lookAt(-.92 + .2 * Math.cos(a), .03 + .2 * Math.sin(a), .85); } });
      if (phase === 'spin') { const a = wheel.ballAngle(), r = wheel.ball.position; bird.lookAt(-.92 + .5 * Math.cos(a), .03 + .3 * Math.sin(a), .88); const p = wheel.progress(); cam.follow = p && p.t > p.t1 - 1.2 ? nearest.copy(V(-.92 + r.x, .03 + r.y, .862 + r.z)) : null; }
      if (markerT && clock > markerT) { marker.visible = true; const u = clamp((clock - markerT) / .28); marker.position.z = markerZ + .18 * (1 - u * u); if (u >= 1) { markerT = 0; sound.knock(.5); } }
      chips.update(dt); bird.update(dt, clock); R.update(clock); cam.apply(dt, this.aspect);
    },
    render(dt) { post.render(dt); }, setExposure(v) { post.finish.fade.value = v; },
  };
  return stage;
}
