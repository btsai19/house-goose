// The whole house on one canvas: four places, one goose, one camera. Turns what happens in the room into things you see and hear.
import * as T from 'three';
import { V, lin, loadAll, readPanorama, canvasTexture, clamp, glyphs } from './util.js';
import * as a from './rooms/a.js';
import * as b from './rooms/b.js';
import * as c from './rooms/c.js';
import * as d from './rooms/d.js';
import { buildChips } from './chips.js';
import { buildGoose } from './goose.js';
import { buildPost } from './post.js';
import { buildSeats } from './seats.js';
import { Director, SHOTS, WAY } from './director.js';
import { standCard } from './paper.js';
import { TOP } from './parts.js';
import { buildRoulette } from '../shows/roulette.js';
import { buildSameBrain } from '../shows/samebrain.js';
import text from '../text/zh-Hant.js';

export const TIERS = {
  high: { name: 'high', seg: 64, shadow: 1536, msaa: 4, bloom: .5, haze: true, coat: true, aniso: 8, dpr: 2, atlas: 'props' },
  mid: { name: 'mid', seg: 48, shadow: 1024, msaa: 4, bloom: .5, haze: true, coat: true, aniso: 4, dpr: 1.5, atlas: 'props_m' },
  low: { name: 'low', seg: 32, shadow: 512, msaa: 0, bloom: .25, haze: true, coat: false, aniso: 2, dpr: 1, atlas: 'props_m' },
};
export function guessTier() { const m = Math.min(screen.width, screen.height), mem = navigator.deviceMemory ?? 8; if (mem <= 3) return 'low'; return m < 700 || matchMedia('(pointer:coarse)').matches ? 'mid' : 'high'; }
const DEFS = { A: a, B: b, C: c, D: d }, SHOWS = { roulette: ['A', buildRoulette], samebrain: ['C', buildSameBrain] };
/** Where the little sign stands when the boss looks at a table: x, y, z, turn. */
const SIGNS = { blackjack: ['A', -2.05, 3.22, .868, -.45], horses: ['A', 1.95, 3.62, .788, .3], holdem: ['B', .1, -.05, TOP, 0], auction: ['B', -.45, 5.5, .80, .35], masks: ['B', 1.85, 4.15, .80, .3], dice: ['C', -1.75, 3.05, .745, -.35], painter: ['C', .55, -.1, TOP, .1], bar: ['C', 1.25, 5.62, .02, .2] };
const say_ = text.tv, ease = t => 1 - (1 - t) ** 3;

export async function createStage(canvas, { sound, tier: tierName, base = 'assets/', onProgress = () => {}, first = ['D', 'C'] }) {
  const tier = TIERS[tierName]; await Promise.race([glyphs(text.title + JSON.stringify([text.tv, text.hall, text.brain, text.lines, text.games, text.rules.samebrain, text.color]) + '0123456789'), new Promise(r => setTimeout(r, 4000))]);
  const share = first.length + 1; let got = Array(share).fill(0); const prog = i => p => { got[i] = p; onProgress(got.reduce((x, y) => x + y) / share); };
  const C = await loadAll(base + 'common/', ['geo.json', 'oak.jpg', 'oak_r.jpg', 'fibre.jpg'], prog(0));
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!globalThis.__shot }); renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), world = new T.Group(), camera = new T.PerspectiveCamera(50, 16 / 9, .05, 40); world.rotation.x = -Math.PI / 2; scene.add(world); scene.background = lin(.002, .002, .003); scene.fog = new T.FogExp2(lin(.03, .024, .017), .035);
  const brass = new T.MeshStandardMaterial({ color: lin(.66, .42, .15), metalness: 1, roughness: .24, envMapIntensity: 1.35 }), post = buildPost(renderer, scene, camera, tier), cam = new Director(camera);
  // three lamps for every place; they only ever move, so nothing has to be rebuilt between rooms
  const lamps = [0, 1, 2].map(i => { const s = new T.SpotLight(0xffffff, 1, 2.35, 1, i < 2 ? .55 : .6, 2); s.castShadow = i < 2; if (i < 2) { s.shadow.mapSize.setScalar(tier.shadow); s.shadow.camera.near = .3; s.shadow.bias = -.0004; s.shadow.normalBias = .002; s.shadow.radius = 5; } world.add(s, s.target); return s; });
  const setLight = (s, o) => { s.position.set(...o.p); s.target.position.set(...o.l); s.intensity = o.i; s.color.copy(lin(...(o.c ?? [1, .80, .58]))); s.angle = (o.a ?? 17.2) * Math.PI / 180; s.distance = o.d ?? (o.a ? 2.35 : 1.9); s.target.updateMatrixWorld(); };

  // a small to-do list on stage time, so pausing or stepping stays in order
  let clock = 0, todo = []; const later = (s, f, keep = false) => todo.push({ at: clock + s, f, keep });
  let spoken = ''; const say = t => { spoken = t; stage.onCaption?.(t); };
  const X = { T, world, C, brass, tier, sound, later, say, cam }, chips = X.chips = buildChips(world, { tier }), bird = X.bird = buildGoose(world, C, { tier, brass }), seats = X.seats = buildSeats(world, X);
  // ---- places
  const R = {}, shows = {}; let here = null, busy = false, room = null, link = { url: '', code: '', site: '' };
  function load(id, progress) {
    if (R[id]) return R[id].ready; const def = DEFS[id], pic = def.ONE_ATLAS ? null : tier.atlas, r = R[id] = { id, group: new T.Group(), up: false };
    r.ready = loadAll(`${base}${id.toLowerCase()}/`, [...def.FILES, ...(pic ? [pic + '.jpg'] : [])], progress).then(async files => {
      r.files = files; r.group.visible = false; world.add(r.group); const pm = new T.PMREMGenerator(renderer), pano = readPanorama(files.env.image, files['range.json'].env); r.env = pm.fromEquirectangular(pano).texture; pm.dispose(); pano.dispose(); files.env.dispose();
      Object.assign(r, def.build(r.group, files, C, { tier, brass, props: pic })); for (const [k, [at, make]] of Object.entries(SHOWS)) if (at === id) shows[k] = make(X, r); r.up = true; link.url && r.paper?.redraw(link); drawBoards(); await warm(r);
    }); r.ready.catch(e => { console.warn('room', id, e); if (R[id] === r) delete R[id]; }); return r.ready; // a failed download can be tried again
  }
  /** Builds a room's shaders and sends its pictures to the graphics card before anyone walks in. */
  async function warm(r) { const seen = here && R[here].group; r.group.visible = true; r.group.updateMatrixWorld(true); const m = new Set(); r.group.traverse(o => { for (const q of [o.material].flat()) if (q) for (const v of Object.values(q)) if (v?.isTexture) m.add(v); }); if (seen) seen.visible = true; const wait = renderer.compileAsync ? renderer.compileAsync(r.group, camera, scene) : renderer.compile(scene, camera); if (here !== r.id) r.group.visible = false; await wait; for (const t of m) { renderer.initTexture(t); if (here) await new Promise(q => setTimeout(q, 4)); } }

  // the menu card on the hall table, and the sign the goose puts down on a table nobody can play yet
  const card = canvasTexture(900, 640, standCard), stand = new T.Group(), plastic = new T.MeshStandardMaterial({ map: card, color: lin(.52, .52, .55), roughness: .4, envMapIntensity: .5 }), dull = new T.MeshStandardMaterial({ color: lin(.16, .13, .09), roughness: .7 });
  { const m = new T.Mesh(new T.BoxGeometry(.66, .47, .006), [dull, dull, dull, dull, plastic, dull]); m.rotation.x = 74 * Math.PI / 180; m.position.set(0, 0, .232); m.castShadow = m.receiveShadow = true; const leg = new T.Mesh(new T.BoxGeometry(.60, .44, .004), dull); leg.rotation.x = 112 * Math.PI / 180; leg.position.set(0, .14, .21); leg.castShadow = true; stand.add(m, leg); stand.position.set(.16, .08, TOP); stand.visible = false; world.add(stand); }
  const note = canvasTexture(640, 320, (x, w, h, a = '', b = '') => { x.fillStyle = '#f3e6c4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8d2316'; x.lineWidth = 12; x.strokeRect(16, 16, w - 32, h - 32); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#23150a'; x.font = '900 112px "Noto Serif TC"'; x.fillText(a, w / 2, 118, w - 70); x.fillStyle = '#8d2316'; x.font = '84px Iansui, "Noto Serif TC"'; x.fillText(b, w / 2, 236, w - 70); });
  const sign = new T.Group(); { const m = new T.Mesh(new T.PlaneGeometry(.52, .26), new T.MeshStandardMaterial({ map: note, roughness: .8, emissive: 0xffffff, emissiveMap: note, emissiveIntensity: .10 })); m.rotation.x = 72 * Math.PI / 180; m.position.set(0, 0, .126); m.castShadow = true; const back = new T.Mesh(new T.PlaneGeometry(.52, .26), dull); back.rotation.set(108 * Math.PI / 180, 0, 0); back.position.set(0, .082, .126); back.material.side = T.DoubleSide; sign.add(m, back); sign.visible = false; world.add(sign); }

  function enter(id, { shot, look = null } = {}) { // everything that depends on where we are
    here = id; const r = R[id]; for (const q of Object.values(R)) q.group.visible = q === r; scene.environment = r.env; scene.fog.color.copy(lin(...r.fog[0])); scene.fog.density = r.fog[1]; const s = look && shows[look] && SHOWS[look][0] === id && shows[look].lights ? shows[look] : r;
    shows.samebrain?.show(look === 'samebrain'); r.lights.forEach((l, i) => setLight(lamps[i], (s.lights ?? r.lights)[i])); setLight(lamps[2], s.key ?? r.key); bird.stand(s.goose ?? r.goose); for (const q of seats.list.values()) q.plate.visible = id !== 'D'; chips.mesh.visible = id !== 'D'; stand.visible = (id === 'B' || id === 'C') && !!link.url; sign.visible = false; if (shot) cam.cut(SHOTS[id][shot]); say_place(id);
  }
  const say_place = id => stage.onPlace?.(id);
  /** Light and goose move to a table inside the same room. */
  function settle(game) { shows.samebrain?.show(game === 'samebrain'); const r = R[here], s = game && shows[game]?.lights ? shows[game] : r; s.lights.forEach((l, i) => setLight(lamps[i], l)); setLight(lamps[2], s.key ?? r.key); bird.stand(s.goose ?? r.goose); }
  const shot = X.shot = (name, secs = 2) => { if (SHOTS[here]?.[name]) cam.to(SHOTS[here][name], secs); };
  const drawBoards = X.boards = () => { if (!room) return; const rows = room.ranking().map(p => ({ name: p.name, chips: p.chips, debt: p.debt })); for (const r of Object.values(R)) if (r.up && r.board && r.id === here) r.board.draw({ rows, code: link.code, ...(r.id === 'A' && room.gameId === 'roulette' ? shows.roulette?.board(room) : {}) }); };

  // ---- walking: fly at the secret door, a breath of dark, and out of the other side
  let fade = 1, fadeTo = 1, fadeSpeed = 1; const dark = (v, s) => { fadeTo = v; fadeSpeed = 1 / s; };
  let trip = 0;
  function walk(path, target, o = {}) {
    const { game = null, seconds = 4, from = here, done } = o, me = ++trip;
    if (here !== from) { // chosen while the iron door was still opening, or before this room had loaded: skip ahead to where everyone is
      busy = true; return load(from).then(() => { if (me !== trip) return; enter(from, { shot: 'hall' }); R.D?.shut?.(); drawBoards(); dark(1, .5); walk(path, target, o); }, () => { if (me === trip) later(2, () => { if (me === trip) walk(path, target, o); }, true); });
    }
    const go = (t, f) => later(t, () => { if (me === trip) f(); }); busy = true; sign.visible = false; todo = todo.filter(t => t.keep); let rest = seconds;
    const arrive = () => { cam.to(SHOTS[here][target] ?? SHOTS[here].hall, Math.max(1.6, path.length ? rest : Math.min(rest, 2.6))); busy = false; done?.(); };
    if (!path.length) { if (game && shows[game]?.lights) go(.5, () => settle(game)); else settle(null); return arrive(); }
    const leg = i => {
      const t = i ? 4.4 : 2.8, next = path[i]; load(next).catch(() => {}); cam.follow = null; cam.to(WAY[here], t); sound.creak(); bird.look(-.5, .05); go(t - .55, () => dark(0, .5));
      const through = () => { enter(next, { shot: 'enter', look: i === path.length - 1 ? game : null }); drawBoards(); dark(1, .7); rest -= t; sound.knock(.6); i < path.length - 1 ? leg(i + 1) : arrive(); };
      go(t, () => { if (R[next]?.up) return through(); say(text.lighting); const again = n => load(next).then(() => { if (me === trip) through(); }, () => { if (me !== trip) return; i < path.length - 1 ? leg(i + 1) : go(Math.min(n, 5), () => again(n + 1)); }); again(1); });
    }; leg(0);
  }
  function putSign(id) { const s = SIGNS[id]; if (!s || s[0] !== here) return; sign.position.set(s[1], s[2], s[3]); sign.rotation.z = s[4]; sign.visible = true; note.redraw(text.games[id], text.hall.closed); }

  /** The iron door: a slot, a pair of eyes, a pause, and in you go. */
  function doorOpens(fast) {
    const D = R.D, me = ++trip, at = (t, f) => later(t, () => { if (me === trip) f(); }, true); busy = true; if (fast || !R.C?.up || here !== 'D') { load('C').then(() => { if (me !== trip) return; enter('C', { shot: 'hall' }); drawBoards(); busy = false; }); return; }
    cam.to(SHOTS.D.door, 1.5); [0, .16, .32].forEach(t => at(t, () => sound.knock(1))); bird.look(1.05, .06); at(.9, () => { D.slot(1); sound.latch(); }); at(1.5, () => bird.look(-1.05, .06)); at(2.2, () => bird.look(0, .02));
    at(2.7, () => { D.slot(0); sound.honk(1); }); at(3.1, () => { sound.latch(); sound.creak(); D.door(1, 1.15); }); at(3.5, () => { cam.to(WAY.D, 1.35, t => t * t); }); at(4.3, () => dark(0, .5));
    at(4.85, () => { enter('C', { shot: 'enter' }); D.shut(); drawBoards(); dark(1, .8); cam.to(SHOTS.C.hall, 3.4, ease); busy = false; bird.wings(1.1); sound.honk(2); say(say_.welcome); later(1.1, () => bird.wings(0)); });
  }
  let idle = 0, spot = 0;
  const stage = {
    renderer, scene, camera, cam, chips, goose: bird, tier, post, rooms: R, shows, seats, X, SHOTS, onCaption: null, onPlace: null, quick: false,
    get here() { return here; }, get busy() { return busy; }, get spoken() { return spoken; },
    load, enter, dark,
    /** The way in, printed on the poster, the menu card and the boards. */
    invite(o) { link = o; card.redraw(o); R.D?.paper?.redraw(o); stand.visible = (here === 'B' || here === 'C') && !!o.url; drawBoards(); },
    street() { enter('D', { shot: 'far' }); cam.to(SHOTS.D.street, 6); },
    event(e, r) {
      room = r; const all = () => seats.sync([...r.players.values()], { quiet: stage.quick || e.quiet || here === 'D' }), name = r.players.get(e.id)?.name;
      if (e.game && shows[e.game] && e.type !== 'open' && e.type !== 'closed') { if (busy && e.type === 'phase') { trip++; busy = false; fade = fadeTo = 1; } if (here === SHOWS[e.game][0]) return shows[e.game].event(e, r); return; }
      if (e.type === 'join' || e.type === 'rename' || e.type === 'leave' || e.type === 'back' || e.type === 'gone') { all(); drawBoards(); if (stage.quick || e.quiet || here === 'D') return; if (e.type === 'join') { say(say_.opened(name)); sound.latch(); later(.4, () => sound.honk(1), true); } if (e.type === 'back') { say(say_.came(name)); sound.honk(1); } return; }
      if (e.type === 'boss' && name && !stage.quick) return say(say_.boss(name));
      if (e.type === 'last' && e.on) { sound.bell(); return say(say_.last); }
      if (e.type === 'look') { const t = e.table; return walk(e.path, { roulette: 'bet', samebrain: 'party' }[t.id] ?? t.id, { from: e.from, game: SHOWS[t.id] ? t.id : null, seconds: e.path.length ? 3.2 + e.path.length * 4.4 : 2, done: () => { if (!t.open) putSign(t.id); say(t.open ? text.games[t.id] : `${text.games[t.id]}：${say_.soon}`); } }); }
      if (e.type === 'walk') { say(say_.walk(text.games[e.table.id])); sound.bell(); return walk(e.path, { roulette: 'bet', samebrain: 'brain' }[e.table.id] ?? 'hall', { from: e.from, game: e.table.id, seconds: e.seconds }); }
      if (e.type === 'open') { const id = e.game, at = SHOWS[id][0], go = () => { if (here !== at) { trip++; busy = false; fade = fadeTo = 1; enter(at, { shot: shows[id].start, look: id }); } else settle(id); all(); stand.visible = false; sign.visible = false; shows[id].open(r); drawBoards(); }; if (R[at]?.up) return go(); load(at).then(() => { go(); shows[id].event({ type: 'phase', phase: r.game?.phase, seconds: r.game?.left, resumed: true, n: r.game?.n, steps: r.game?.steps, result: r.game?.result }, r); }); return; }
      if (e.type === 'closed') { todo = todo.filter(t => t.keep); shows[e.game]?.close(); for (const q of [...chips.live]) chips.drop(q); for (const [id, q] of seats.list) { q.chips = []; q.shown = null; seats.bank(id, r.players.get(id)?.chips ?? 0); seats.light(id, false); } const top = r.ranking()[0]; if (top) later(1.2, () => say(`${say_.champ}：${top.name}`), true); return; }
      if (e.type === 'room') {
        if (e.phase === 'hall') { if (here === 'D') return doorOpens(stage.quick); if (here && R[r.at]?.up) { if (here !== r.at) enter(r.at, { shot: 'hall' }); else settle(null); stand.visible = here !== 'A' && !!link.url; shot('board', 1.8); later(4.2, () => { if (r.phase === 'hall' && !busy) shot('hall', 2.6); }, true); drawBoards(); } return; }
        if (e.phase === 'door') { trip++; busy = false; seats.sync([]); R.D.shut?.(); stage.street(); return; }
        if (e.phase === 'end') { settle(null); drawBoards(); shot('board', 2.4); sound.bell(); say(text.end.title); bird.wings(1.2); later(1.2, () => { bird.wings(0); say(text.end.first(r.ranking()[0]?.name ?? '')); sound.honk(3); }, true); }
      }
    },
    /** `free` is the width not covered by the phone; shots are framed inside it. */
    size(w, h, pr, free = w) { renderer.setPixelRatio(pr); renderer.setSize(w, h, false); post.size(w, h, pr); this.aspect = free / h; const up = clamp((1.6 - free / h) * .25, 0, .13); /* tall windows: show more room, less floor */ free < w || up ? camera.setViewOffset(free, h, 0, -h * up, w, h) : camera.clearViewOffset(); }, aspect: 16 / 9,
    update(dt) {
      clock += dt; todo.sort((p, q) => p.at - q.at); while (todo.length && todo[0].at <= clock) todo.shift().f(); if (fade !== fadeTo) fade += Math.sign(fadeTo - fade) * Math.min(Math.abs(fadeTo - fade), dt * fadeSpeed); post.finish.fade.value = fade * fade;
      R[here]?.update(clock, dt); for (const k in shows) if (SHOWS[k][0] === here) shows[k].update(dt); seats.update(dt); chips.update(dt); bird.update(dt, clock);
      if (room?.phase === 'hall' && !busy && here !== 'D' && (idle += dt) > 9) { idle = 0; bird.look((Math.random() - .5) * 1.5, Math.random() * .3, (Math.random() - .5) * .4); if (++spot % 5 === 0) { bird.wings(.9, .3); later(.7, () => bird.wings(0)); sound.honk(1); } } cam.apply(dt, this.aspect);
    },
    render(dt) { post.render(dt); },
  };
  await Promise.all(first.map((id, i) => load(id, prog(i + 1)))); return stage;
}
