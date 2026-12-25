// 同一個腦袋 on the big screen: a hand-written banner, one order slip per person, and steamers whose lids come off one by one.
import * as T from 'three';
import { lathe, lin, canvasTexture, fitText, lerp, smooth, clamp, mergeGeo } from '../stage/util.js';
import { softTexture } from '../stage/parts.js';
import { badge } from '../stage/seats.js';
import text from '../text/zh-Hant.js';

export const ROOM = 'C';
const C0 = [1.85, 4.1], H = .745, HAND = 'Iansui, "Noto Serif TC"', SERIF = '"Noto Serif TC"', W = 2200, HH = 770, RED = '#b3261c', INK = '#1a120c', N = 14, B = text.brain, TV = text.tv;
const TURN = -.315, FRONT = -Math.PI / 2 - .33; // where on the table "nearest the camera" is

/** Brush lettering: the hand font, thickened so it still reads from across a room. */
function ink(x, s, cx, cy, size, color = INK, { align = 'center', fat = .045 } = {}) { x.font = `${size}px ${HAND}`; x.textAlign = align; x.textBaseline = 'middle'; x.fillStyle = x.strokeStyle = color; x.lineWidth = size * fat; x.lineJoin = 'round'; x.strokeText(s, cx, cy); x.fillText(s, cx, cy); }
function bigInk(x, s, cx, cy, w, h, o = {}) { const { size, lines } = fitText(x, s, z => `${z}px ${HAND}`, w, h, { max: o.max ?? 290, lines: o.lines ?? 2 }); lines.forEach((l, i) => ink(x, l, cx, cy + (i - (lines.length - 1) / 2) * size * 1.12, size, o.color)); }
function bunMark(x, cx, cy, r) { x.fillStyle = '#fff8e6'; x.strokeStyle = '#b08a52'; x.lineWidth = r * .12; x.beginPath(); x.moveTo(cx - r, cy + r * .62); x.bezierCurveTo(cx - r * 1.1, cy - r * .5, cx - r * .3, cy - r * .9, cx, cy - r * .95); x.bezierCurveTo(cx + r * .3, cy - r * .9, cx + r * 1.1, cy - r * .5, cx + r, cy + r * .62); x.quadraticCurveTo(cx, cy + r * .95, cx - r, cy + r * .62); x.fill(); x.stroke(); for (const k of [-.5, 0, .5]) { x.beginPath(); x.moveTo(cx, cy - r * .8); x.quadraticCurveTo(cx + k * r * .6, cy - r * .5, cx + k * r, cy - r * .05); x.stroke(); } }

const PAGE = {
  title(x, { duo }) { x.fillStyle = RED; x.fillRect(0, 0, 610, HH); x.save(); x.translate(305, HH / 2); bigInk(x, duo ? text.brain.duoTitle : text.brain.title, 0, 0, 520, 640, { color: '#fff3d4', lines: 3, max: 168 }); x.restore(); (duo ? text.rules.duo : text.rules.samebrain).forEach((l, i) => { const { size, lines } = fitText(x, l, z => `${z}px ${HAND}`, 1400, 190, { max: 92, lines: 2 }); lines.forEach((q, k) => ink(x, q, 760, 150 + i * 236 + (k - (lines.length - 1) / 2) * size * 1.1, size, INK, { align: 'left', fat: .025 })); badge(x, { color: 'red', char: String(i + 1) }, 690, 150 + i * 236, 40); }); },
  ask(x, { ask, n, of, note }) { ink(x, B.of(n, of), 90, 92, 74, RED, { align: 'left', fat: .03 }); x.fillStyle = RED; x.fillRect(90, 148, W - 180, 7); bigInk(x, ask, W / 2, note ? 385 : 455, W - 260, note ? 400 : 500); if (note) ink(x, note, W / 2, 660, 84, RED, { fat: .03 }); },
  group(x, { ask, item, buns, who, duo }) {
    ink(x, ask, 90, 82, Math.min(70, 1400 / [...ask].length), RED, { align: 'left', fat: .03 }); x.fillStyle = RED; x.fillRect(90, 134, W - 180, 6); bigInk(x, item.text, W / 2, 330, W - 300, 330, { lines: 1, max: 300 });
    const r = 54, step = Math.min(142, 1180 / who.length), x0 = 110 + r; who.forEach((p, i) => badge(x, p, x0 + i * step, 640, r)); x.textAlign = 'right'; const right = duo ? B.duoYes : `${TV.groups(who.length)}`; ink(x, right, W - 470, 642, 96, INK, { align: 'right', fat: .03 }); if (!duo) { bunMark(x, W - 330, 636, 74); ink(x, `×${buns}`, W - 230, 642, 130, RED, { align: 'left' }); } else ink(x, `+1`, W - 300, 642, 130, RED, { align: 'left' });
  },
  lone(x, { ask, items, duo }) {
    ink(x, ask, 90, 82, Math.min(70, 1400 / [...ask].length), RED, { align: 'left', fat: .03 }); x.fillStyle = RED; x.fillRect(90, 134, W - 180, 6); ink(x, duo ? B.duoNo : TV.alone, W - 90, 82, 78, INK, { align: 'right', fat: .03 });
    const n = items.length, cols = n <= 2 ? n : n <= 6 ? 2 : n <= 9 ? 3 : 4, rows = Math.ceil(n / cols), cw = (W - 180) / cols, ch = 580 / rows, r = Math.min(66, ch * .34);
    items.forEach((it, i) => { const cx = 90 + (i % cols) * cw, cy = 160 + ch * (Math.floor(i / cols) + .5); if (it.p) badge(x, it.p, cx + r + 8, cy, r); const w = cw - r * 2 - 60, s = fitText(x, it.text, z => `${z}px ${HAND}`, w, ch * .8, { max: Math.min(170, ch * .62), lines: 1, min: 40 }).size; ink(x, it.text, cx + r * 2 + 34, cy + 4, s, INK, { align: 'left', fat: .03 }); });
  },
  none(x, { ask }) { ink(x, ask, 90, 82, 66, RED, { align: 'left', fat: .03 }); bigInk(x, TV.none, W / 2, 430, W - 300, 400); },
  recap(x, { ask, steps, note }) {
    ink(x, ask, 90, 82, Math.min(70, 1300 / [...ask].length), RED, { align: 'left', fat: .03 }); x.fillStyle = RED; x.fillRect(90, 134, W - 180, 6); if (note) ink(x, note, W - 90, 82, 78, INK, { align: 'right', fat: .03 });
    const list = steps.flatMap(s => s.items.map(t => ({ t: t.text, n: t.ids.length }))).sort((a, b) => b.n - a.n).slice(0, 8), cols = list.length > 4 ? 2 : 1, rows = Math.ceil(list.length / cols), ch = Math.min(200, 590 / rows), cw = (W - 180 - (cols - 1) * 80) / cols;
    list.forEach((q, i) => { const x0 = 90 + Math.floor(i / rows) * (cw + 80), cy = 165 + ch * (i % rows + .5), s = fitText(x, q.t, z => `${z}px ${HAND}`, cw * .66, ch, { max: ch * .66, lines: 1, min: 36 }).size; ink(x, q.t, x0, cy, s, INK, { align: 'left', fat: .03 }); ink(x, TV.groups(q.n), x0 + cw, cy, ch * .5, q.n > 1 ? RED : '#7a6a55', { align: 'right', fat: .02 }); });
  },
  end(x, { list }) {
    x.fillStyle = RED; x.fillRect(0, 0, W, 168); ink(x, TV.prize, W / 2, 90, 128, '#fff3d4'); const cols = list.length > 4 ? 2 : 1, rows = Math.ceil(list.length / cols), ch = Math.min(150, 580 / rows), cw = (W - 180 - (cols - 1) * 90) / cols, r = ch * .36;
    list.forEach((q, i) => { const x0 = 90 + Math.floor(i / rows) * (cw + 90), cy = 178 + ch * (i % rows + .5); badge(x, q, x0 + r, cy, r); ink(x, q.name, x0 + r * 2 + 28, cy, ch * .56, INK, { align: 'left', fat: .025 }); ink(x, `+${q.prize}`, x0 + cw, cy, ch * .62, RED, { align: 'right', fat: .03 }); });
  },
};

export function buildSameBrain(X, R) {
  const { bird, sound, later, tier, brass } = X, g = new T.Group(); R.group.add(g);
  const add = (parent, geo, mat, cast = true) => { const m = new T.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };
  // ---- the banner on its rack
  const rack = new T.Group(); rack.position.set(2.06, 5.2, 0); rack.rotation.z = TURN; g.add(rack);
  const steel = new T.MeshStandardMaterial({ color: lin(.42, .42, .41), metalness: 1, roughness: .35 }), rod = (r, l) => lathe([[r, 0], [r, l]], 12), poles = [];
  for (const s of [-1, 1]) { poles.push(rod(.014, 1.98).translate(s * 1.17, 0, 0)); poles.push(rod(.013, .56).rotateX(Math.PI / 2).translate(s * 1.17, .28, .03)); }
  poles.push(rod(.013, 2.34).rotateY(Math.PI / 2).translate(-1.17, .0, 1.965), rod(.006, 2.34).rotateY(Math.PI / 2).translate(-1.17, 0, 1.115)); add(rack, mergeGeo(poles), steel);
  const page = canvasTexture(W, HH, (x, w, h, kind = 'title', o = {}) => { x.fillStyle = '#f4e8c8'; x.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(${i % 3 ? '140,104,56' : '255,252,240'},${.015 + (i % 7) * .006})`; x.fillRect((i * 193.7) % w, (i * 89.3) % h, 4 + (i % 23) * 5, 2); } PAGE[kind](x, o); x.strokeStyle = RED; x.lineWidth = 16; x.strokeRect(24, 24, w - 48, h - 48); });
  const paperGeo = (w, h, sag, nx, ny) => { const q = new T.PlaneGeometry(w, h, nx, ny), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w * 2, v = .5 - p.getY(i) / h; p.setZ(i, sag * (Math.sin(u * 5.2 + .7) * v * .8 + Math.sin(u * 11) * v * .25)); } q.computeVertexNormals(); return q.rotateX(Math.PI / 2); };
  const paperMat = map => new T.MeshStandardMaterial({ map, roughness: .92, envMapIntensity: .55, side: T.DoubleSide });
  const banner = add(rack, paperGeo(2.2, .77, .012, 48, 4), paperMat(page)); banner.position.set(0, -.022, 1.545);
  const clip = lathe([[0, 0], [.011, 0], [.011, .03], [0, .03]], 10).rotateX(Math.PI / 2), clips = new T.InstancedMesh(clip, brass, 6 + N), M4 = new T.Matrix4(); for (let i = 0; i < 6; i++) clips.setMatrixAt(i, M4.makeTranslation(-1.0 + i * .4, .0, 1.93)); rack.add(clips);
  // kitchen timer: a round face clipped to the banner's corner
  const face = canvasTexture(320, 320, (x, w, h, n = '', late = false) => { x.fillStyle = late ? RED : '#fbf6e8'; x.beginPath(); x.arc(160, 160, 158, 0, 7); x.fill(); x.lineWidth = 16; x.strokeStyle = late ? '#7a150d' : RED; x.beginPath(); x.arc(160, 160, 146, 0, 7); x.stroke(); x.fillStyle = late ? '#fff3d4' : INK; x.font = `900 ${String(n).length > 1 ? 176 : 206}px ${SERIF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 160, 170); });
  const timer = new T.Group(); timer.position.set(1.0, -.05, 1.78); add(timer, lathe([[0, 0], [.118, 0], [.122, .012], [.118, .03], [0, .03]], 40).rotateX(Math.PI / 2), steel); const dial = add(timer, new T.CircleGeometry(.114, 40).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ map: face, roughness: .5 }), false); dial.position.y = -.032; rack.add(timer); timer.visible = false;
  // ---- order slips, one per person, on the wire below
  const slipGeo = paperGeo(.172, .243, .004, 4, 4), drawSlip = (x, w, h, p, o = {}) => {
    x.fillStyle = o.off ? '#b9ad92' : o.win ? '#ffe9a8' : '#fbf4de'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(179,38,28,.8)'; x.fillRect(0, 0, w, 14); x.fillStyle = 'rgba(60,90,130,.18)'; for (let y = 214; y < h; y += 38) x.fillRect(12, y, w - 24, 3); if (!p) return; badge(x, p, w / 2, 80, 56); x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 54px ${SERIF}`; x.fillText(p.name, w / 2, 176, w - 14);
    if (o.buns !== undefined) { bunMark(x, 60, 254, 36); ink(x, String(o.buns), 148, 256, o.buns > 9 ? 80 : 92, RED, { fat: .05 }); } else if (o.done) { x.strokeStyle = RED; x.lineWidth = 17; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(62, 250); x.lineTo(94, 282); x.lineTo(152, 218); x.stroke(); }
  };
  const slips = Array.from({ length: N }, () => { const tex = canvasTexture(212, 300, drawSlip), m = add(rack, slipGeo, paperMat(tex)); m.visible = false; return { tex, m, key: '', swing: 0 }; });
  // ---- the turntable and the steamers
  const tray = new T.Group(); tray.position.set(...C0, H); g.add(tray);
  add(tray, lathe([[0, 0], [.10, 0], [.11, .012], [.09, .03], [0, .03]], 32), steel); add(tray, lathe([[0, .03], [.575, .03], [.582, .036], [.575, .042], [0, .042]], 72), new T.MeshPhysicalMaterial({ color: lin(.10, .15, .135), roughness: .13, clearcoat: tier.coat ? .6 : 0, envMapIntensity: 1.2 }));
  const weave = canvasTexture(256, 256, x => { x.fillStyle = '#c79a58'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = (i + j) % 2 ? '#d9b070' : '#a97c40'; x.fillRect(i * 16 + 1, j * 16 + 1, 14, 14); x.fillStyle = 'rgba(70,40,14,.35)'; (i + j) % 2 ? x.fillRect(i * 16, j * 16 + 14, 16, 2) : x.fillRect(i * 16 + 14, j * 16, 2, 16); } }); weave.redraw(); weave.wrapS = weave.wrapT = T.RepeatWrapping;
  const strips = canvasTexture(256, 64, x => { x.fillStyle = '#c79552'; x.fillRect(0, 0, 256, 64); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${i % 2 ? '90,52,18' : '240,205,140'},${.08 + (i % 5) * .04})`; x.fillRect(0, (i * 13.7) % 64, 256, 1.5); } x.fillStyle = '#6d431a'; x.fillRect(0, 14, 256, 2); x.fillRect(0, 48, 256, 2); }); strips.redraw(); strips.wrapS = T.RepeatWrapping;
  const bamboo = new T.MeshStandardMaterial({ map: strips, roughness: .62, envMapIntensity: .6, side: T.DoubleSide }), wovenM = new T.MeshStandardMaterial({ map: weave, roughness: .7, envMapIntensity: .5, side: T.DoubleSide }), r = .138;
  const wallGeo = mergeGeo([lathe([[r, 0], [r, .062], [r - .010, .062], [r - .010, .012]], 48, { u: 8, v: 14 }), lathe([[r + .004, .010], [r + .004, .022]], 48, { u: 8, v: 14 }), lathe([[r + .004, .046], [r + .004, .058]], 48, { u: 8, v: 14 })]), flat = q => { const p = q.attributes.position, u = q.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * 7, p.getY(i) * 7); return q; };
  const floorGeo = flat(lathe([[r - .008, .014], [0, .014]].reverse(), 40)), domeGeo = flat(lathe([[r + .006, .012], [r * .82, .034], [r * .5, .047], [0, .052]], 48, { crease: 80 })), lidWall = lathe([[r + .009, -.012], [r + .010, .016], [r + .002, .018]], 48, { u: 8, v: 14 }), knob = new T.TorusGeometry(.022, .0055, 8, 20).rotateX(Math.PI / 2).translate(0, 0, .066);
  const pots = Array.from({ length: 9 }, () => { const p = new T.Group(), lid = new T.Group(); add(p, wallGeo, bamboo); add(p, floorGeo, wovenM); add(lid, domeGeo, wovenM); add(lid, lidWall, bamboo); add(lid, knob, bamboo); p.add(lid); p.visible = false; tray.add(p); return { p, lid, open: 0, to: 0 }; });
  // buns: pleats twisted into a point
  const bunGeo = lathe([[0, 0], [.024, .001], [.0325, .010], [.034, .021], [.029, .034], [.018, .043], [.008, .046], [.004, .044], [0, .040]], 42, { crease: 80 }); { const p = bunGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.hypot(x, y), a = Math.atan2(y, x), k = smooth(clamp((z - .012) / .03)); p.setXY(i, x * (1 + .10 * k * Math.sin(14 * a + z * 60)), y * (1 + .10 * k * Math.sin(14 * a + z * 60))); if (q > .003) p.setZ(i, z - .0025 * k * (1 + Math.sin(14 * a + z * 60))); } bunGeo.computeVertexNormals(); }
  const buns = new T.InstancedMesh(bunGeo, new T.MeshPhysicalMaterial({ color: lin(.78, .72, .60), roughness: .55, sheen: tier.coat ? .3 : 0, sheenColor: lin(.5, .45, .35), envMapIntensity: .5, emissive: lin(.03, .024, .016) }), 130); buns.castShadow = buns.receiveShadow = true; buns.frustumCulled = false; buns.count = 0; tray.add(buns);
  const steam = Array.from({ length: 22 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: softTexture(), color: lin(.2, .19, .17), blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.visible = false; s.renderOrder = 7; g.add(s); return { s, t: 9, life: 1, x: 0, y: 0, k: 0 }; }); let nextPuff = 0;
  function puffUp(n, power = 1) { const a = FRONT, cx = C0[0] + ring() * Math.cos(a), cy = C0[1] + ring() * Math.sin(a); for (let i = 0; i < n; i++) { const q = steam[nextPuff++ % steam.length]; Object.assign(q, { t: -i * .05, life: 1.3 + Math.random() * .9, x: cx + (Math.random() - .5) * .16, y: cy + (Math.random() - .5) * .16, k: (.7 + Math.random() * .6) * power, d: (Math.random() - .5) * .12 }); } }

  let turn = 0, turnTo = 0, used = 0, phase = 'idle', left = 0, sec = -1, clock = 0, idleSteam = 0, open = -1;
  const ring = () => used <= 1 ? .18 : used <= 4 ? .33 : .415, angle = i => i / Math.max(used, 1) * Math.PI * 2;
  function setPots(n) { used = n; pots.forEach((q, i) => { q.p.visible = i < n; q.open = q.to = 0; if (i < n) q.p.position.set(ring() * Math.cos(angle(i)), ring() * Math.sin(angle(i)), .042); }); buns.count = 0; }
  function fill(steps) { // one bun in the steamer for every person who wrote it
    let k = 0; const M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), P = new T.Vector3(), UP = new T.Vector3(0, 0, 1);
    steps.forEach((s, i) => { if (s.kind !== 'group') return; const n = s.items[0].ids.length, c = pots[i].p.position; for (let j = 0; j < n; j++) { const low = Math.min(n, 7), inner = n > 6 && j === 6, up = j > 6, m = up ? n - 7 : low - (n > 6 ? 1 : 0), a = (up ? j - 7 : j) / Math.max(m, 1) * 6.283 + i, rr = n === 1 || inner ? 0 : up ? (m > 1 ? .045 : 0) : n === 2 ? .044 : n < 6 ? .062 : .078, z = up ? .049 : .014, size = n > 5 ? 1 : 1.18; buns.setMatrixAt(k++, M.compose(P.set(c.x + rr * Math.cos(a), c.y + rr * Math.sin(a), c.z + z), Q.setFromAxisAngle(UP, a * 3), S.setScalar(size))); } });
    buns.count = k; buns.instanceMatrix.needsUpdate = true;
  }
  /** Buns whose lid is still on stay a secret. */
  const bunsNow = (game, p) => { const i = game?.steps.findIndex(s => s.kind === 'group' && s.items[0].ids.includes(p.id)) ?? -1; return (p.buns ?? 0) - (phase === 'reveal' && i > open ? p.got ?? 0 : 0); };
  const people = room => [...room.players.values()].sort((a, b) => a.seat - b.seat), who = (room, id) => room.players.get(id);
  function setSlips(room, mode, extra = {}) {
    const l = people(room).slice(0, N), step = Math.min(.205, 2.26 / Math.max(l.length, 1)), k = Math.min(1, step / .176); slips.forEach((q, i) => { const p = l[i]; q.m.visible = !!p; if (!p) return; const o = { off: !p.on, ...(mode === 'ask' ? { done: !!p.answer } : { buns: bunsNow(room.game, p), win: extra.win?.includes(p.id) }) }, key = p.id + p.name + p.char + JSON.stringify(o); q.m.position.set((i - (l.length - 1) / 2) * step, -.012, 1.115 - .124 * k); q.m.scale.setScalar(k); if (key === q.key) return; if (q.key) q.swing = 1; q.key = key; q.tex.redraw({ name: p.name, char: p.char, color: p.color }, o); clips.setMatrixAt(6 + i, M4.makeTranslation(q.m.position.x, -.002, 1.112)); }); for (let i = l.length; i < N; i++) clips.setMatrixAt(6 + i, M4.makeScale(0, 0, 0)); clips.instanceMatrix.needsUpdate = true;
  }
  const dial_ = n => { sec = n; timer.visible = n !== null; if (n !== null) face.redraw(n, n <= 5); };
  function step(e, room, quiet = false) {
    const s = e.step, i = e.i, lone = s.kind === 'lone', game = room.game; open = i; turnTo = nearestTurn(FRONT - angle(i)); const ask = game.prompt.ask, off = quiet ? 0 : .55;
    const show = () => { if (s.kind === 'none') page.redraw('none', { ask }); else if (lone) page.redraw('lone', { ask, duo: game.duo, items: s.items.map(t => ({ text: t.text, p: slim(who(room, t.ids[0])) })) }); else page.redraw('group', { ask, item: { text: s.items[0].text }, buns: s.buns, who: s.items[0].ids.map(id => slim(who(room, id))).filter(Boolean), duo: game.duo }); };
    later(off, () => { pots[i].to = 1; sound.lid(); sound.steam(lone ? .6 : 1); puffUp(lone ? 6 : 12, lone ? .7 : 1.15); show(); if (s.kind === 'group') { setSlips(room, 'buns', { win: s.items[0].ids }); s.items[0].ids.forEach((_, k) => later(.25 + k * .07, () => sound.pop())); } const all = s.kind === 'group' && s.items[0].ids.length === room.players.size && room.players.size > 2; if (all) { bird.wings(1.2); sound.honk(3); X.say(TV.allSame); later(1.6, () => bird.wings(0)); } else if (lone || s.kind === 'none') { bird.look(0, .25, .35); later(.35, () => sound.honk(1)); } else bird.look(.72, .34); });
  }
  const slim = p => p && ({ color: p.color, char: p.char, name: p.name }), nearestTurn = a => { while (a - turn > Math.PI) a -= Math.PI * 2; while (a - turn < -Math.PI) a += Math.PI * 2; return a; };
  const api = {
    start: 'brain', goose: { p: [.73, 4.22, .58], rz: -Math.PI / 2 + .30 }, key: { p: [.55, 2.55, 2.25], l: [.72, 4.0, 1.5], i: 6.5, a: 20 },
    lights: [{ p: [1.80, 3.85, 1.99], l: [1.80, 4.0, 0], i: 7.5, c: [1, .77, .50], a: 60, d: 2.6 }, { p: [1.30, 3.05, 2.45], l: [2.04, 5.15, 1.40], i: 15, c: [1, .86, .68], a: 34, d: 5 }],
    board: () => ({}),
    /** Rolled in when this table is chosen, out of the way otherwise. */
    show(on) { rack.visible = on; }, open(room) { rack.visible = true; setPots(5); turn = turnTo = 0; page.redraw('title', { duo: room.players.size === 2 }); setSlips(room, 'ask'); dial_(null); phase = 'idle'; },
    close() { phase = 'idle'; dial_(null); slips.forEach(q => { q.m.visible = false; q.key = ''; }); for (let i = 0; i < N; i++) clips.setMatrixAt(6 + i, M4.makeScale(0, 0, 0)); clips.instanceMatrix.needsUpdate = true; page.redraw('title', {}); setPots(5); bird.wings(0); },
    event(e, room) {
      const game = room.game, ask = game?.prompt?.ask ?? '';
      if (e.type === 'answer') { setSlips(room, 'ask'); if (!e.again) { sound.chip(.8); bird.look(-.1 + Math.random() * .8, .1); } return; }
      if (e.type === 'step') return step(e, room);
      if (e.type === 'blot') { const s = game.steps[open]; if (s && phase === 'reveal') { pots[open].to = 1; step({ i: open, step: s }, room, true); } else if (phase === 'score') score(room); return; }
      if (e.type !== 'phase') return; phase = e.phase; left = e.seconds ?? 0;
      if (phase === 'rules') { page.redraw('title', { duo: game.duo }); setPots(5); setSlips(room, 'ask'); X.shot('brain', 2.4); bird.look(.1, .05); X.say(''); }
      if (phase === 'ask') { page.redraw('ask', { ask, n: e.n, of: game.questions }); setPots(5); turnTo = turn + .8; open = -1; setSlips(room, 'ask'); X.shot('brain', 1.8); bird.look(1.15, -.12); later(3.5, () => bird.look(.2, .1)); sound.bell(); X.say(''); }
      if (phase === 'judge') { dial_(null); page.redraw('ask', { ask, n: e.n, of: game.questions, note: B.judging }); bird.look(.5, .2, .2); }
      if (phase === 'reveal') { dial_(null); open = -1; setPots(e.steps.length); fill(e.steps); turn = turnTo = turn; setSlips(room, 'buns'); X.shot('lid', 1.5); }
      if (phase === 'score') { dial_(null); score(room); X.shot('brain', 1.6); bird.look(-.1, .08); }
      if (phase === 'end') { dial_(null); const l = people(room).map(p => ({ ...slim(p), prize: p.prize })).sort((a, b) => b.prize - a.prize); page.redraw('end', { list: l }); setSlips(room, 'buns'); X.shot('party', 2.2); bird.wings(1.1); sound.honk(2); later(1.4, () => bird.wings(0)); l.slice(0, 5).forEach((_, i) => later(.4 + i * .16, () => sound.sweep())); }
    },
    update(dt) {
      clock += dt; left -= dt; if (phase === 'ask') { const s = Math.max(0, Math.ceil(left)); if (s !== sec) { dial_(s); if (s <= 5 && s > 0) sound.knock(.45); } }
      turn = lerp(turn, turnTo, 1 - Math.exp(-dt * 5.5)); tray.rotation.z = turn;
      for (const [i, q] of pots.entries()) { if (!q.p.visible) continue; q.open = clamp(q.open + Math.sign(q.to - q.open) * dt * 1.9); const k = smooth(q.open); q.lid.position.set(0, 0, .062 + .20 * Math.sin(Math.min(k, .999) * Math.PI) * 1.1 + k * .070); q.lid.rotation.set(0, 0, 0); const a = -tray.rotation.z + FRONT + Math.PI; /* away from the camera */ q.lid.position.x += Math.cos(a) * .185 * k; q.lid.position.y += Math.sin(a) * .185 * k; q.lid.rotation.order = 'ZYX'; q.lid.rotation.z = a; q.lid.rotation.y = 1.12 * k; /* the hollow side faces us */ }
      if ((idleSteam -= dt) < 0 && phase !== 'idle') { idleSteam = .55; const q = steam[nextPuff++ % steam.length], a = Math.random() * 6.28; Object.assign(q, { t: 0, life: 2.4, x: C0[0] + ring() * Math.cos(a), y: C0[1] + ring() * Math.sin(a), k: .34, d: (Math.random() - .5) * .1 }); }
      for (const q of steam) { q.t += dt; const u = q.t / q.life; q.s.visible = u > 0 && u < 1; if (!q.s.visible) continue; q.s.position.set(q.x + q.d * u + .02 * Math.sin(q.t * 3 + q.x * 9), q.y, H + .10 + .62 * u * (1.4 - .4 * u)); q.s.scale.setScalar(.16 + .42 * u); const v = Math.sin(Math.min(1, u * 1.25) * Math.PI) * q.k * .16; q.s.material.color.setRGB(v, v * .95, v * .86); }
      for (const q of slips) if (q.swing > 0) { q.swing = Math.max(0, q.swing - dt * 1.1); q.m.rotation.x = .28 * q.swing * Math.sin(clock * 11); }
    },
  };
  function score(room) { const game = room.game; setSlips(room, 'buns'); page.redraw('recap', { ask: game.prompt?.ask ?? '', steps: game.steps.map(s => ({ items: s.items })), note: game.duo && game.streak > 1 ? B.streak(game.streak) : !game.steps.some(s => s.kind === 'group') ? TV.nobodySame : '' }); }
  api.close(); rack.visible = false; return api;
}
