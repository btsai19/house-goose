// Brass name plates and everyone's own chips. They stay on the big table of whichever room is open.
import * as T from 'three';
import { canvasTexture, smooth } from './util.js';
import { CHIP } from './chips.js';
import { seatsFor, DEALER, COLORS } from './layout.js';
import { Z } from './parts.js';
import { COLORS as SEAT_COLORS } from '../host/tables.js';

const rgb = c => `rgb(${COLORS[c].map(v => Math.round(255 * v ** (1 / 2.2))).join()})`, LIGHT = new Set(['cream', 'mint', 'sky', 'mustard', 'pink']);
export const inkOn = c => LIGHT.has(c) ? '#23150a' : '#f4ead2', paint = rgb;
/** A round badge: colour and letter together, so nobody has to tell colours apart. */
export function badge(x, p, cx, cy, r) { x.fillStyle = rgb(p.color); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.lineWidth = r * .12; x.strokeStyle = 'rgba(30,16,6,.8)'; x.stroke(); x.fillStyle = inkOn(p.color); x.font = `900 ${r * 1.2}px "Noto Serif TC"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(p.char, cx, cy + r * .08, r * 1.7); }
export const split = n => { const o = []; for (const v of n > 2600 ? [500, 100, 50, 10] : [100, 50, 10]) while (n >= v && o.length < 42) { o.push(v); n -= v; } return o; };
/** The same money as a player would keep it: some small change in front. */
const purse = n => { const small = n >= 400 ? 200 : 0, big = n - small, o = []; let left = big; if (big > 2800) while (left > 1200 && o.length < 14) { o.push(500); left -= 500; } while (left >= 100 && o.length < 30) { o.push(100); left -= 100; } if (small) { o.push(50, 50); left += 100; while (left >= 10 && o.length < 43) { const v = left > 100 ? 50 : 10; o.push(v); left -= v; } } else o.push(...split(left)); return o; };

export function buildSeats(world, { chips, brass, later, sound }) {
  const list = new Map(), geo = new T.BoxGeometry(.235, .068, .006); let layout = seatsFor(0);
  const draw = (x, w, h, p, lit = false, off = false) => {
    x.fillStyle = lit ? '#ffe9b4' : off ? '#8b7346' : '#d8b06a'; x.fillRect(0, 0, w, h); for (let k = 0; k < 260; k++) { x.fillStyle = `rgba(${k % 2 ? '255,240,200' : '70,38,8'},${.03 + (k % 7) * .012})`; x.fillRect(0, (k * 57.3) % h, w, 1); } // brushed
    x.strokeStyle = 'rgba(50,26,6,.75)'; x.lineWidth = 4; x.strokeRect(10, 10, w - 20, h - 20); for (const [a, b] of [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]]) { x.fillStyle = 'rgba(50,26,6,.8)'; x.beginPath(); x.arc(a, b, 6, 0, 7); x.fill(); }
    badge(x, p, 76, h / 2, 42); x.fillStyle = '#241204'; x.font = '900 82px "Noto Serif TC"'; x.fillText(p.name, 312, h / 2 + 5, 350);
  };
  const slot = (q, k) => { const [x, y] = layout[q.seat].bank, col = Math.floor(k / 11); return [x - .07 + col * .07, y, Z + (k % 11) * CHIP.H]; }, jig = () => (Math.random() - .5) * .0036;
  const place = q => { const s = layout[q.seat]; q.plate.position.set(s.plate[0], s.plate[1], Z + .028); };
  const api = {
    list, get layout() { return layout; }, at: id => layout[list.get(id)?.seat ?? 0], seat: id => list.get(id)?.seat,
    /** Makes the table match who is here. `quiet` skips the little entrance. */
    sync(players, { quiet = false } = {}) {
      const now = new Set(players.map(p => p.id)), top = players.reduce((m, p) => Math.max(m, p.seat + 1), 0), next = seatsFor(top), moved = next !== layout; layout = next;
      for (const [id, q] of list) if (!now.has(id)) { q.chips.forEach(chips.drop); world.remove(q.plate); q.tex.dispose(); q.plate.material[4].dispose(); list.delete(id); }
      for (const p of players) {
        let q = list.get(p.id); const look = p.name + p.char + p.on;
        if (!q) { const tex = canvasTexture(512, 148, draw); q = { id: p.id, seat: p.seat, tex, chips: [], shown: null, look: '', plate: new T.Mesh(geo, [brass, brass, brass, brass, new T.MeshStandardMaterial({ map: tex, metalness: .85, roughness: .55, envMapIntensity: 1.2 }), brass]), born: quiet ? 9 : 0 }; q.plate.rotation.x = 52 * Math.PI / 180; q.plate.castShadow = q.plate.receiveShadow = true; world.add(q.plate); list.set(p.id, q); place(q); api.bank(p.id, p.chips, { pour: !quiet }); }
        if (moved) { place(q); q.shown = null; api.bank(p.id, p.chips); } if (q.look !== look) { q.look = look; q.p = { name: p.name, char: p.char, color: p.color }; q.tex.redraw(q.p, false, !p.on); chips.letter(p.seat, p.char); }
      }
    },
    light(id, on) { const q = list.get(id); if (q) q.tex.redraw(q.p, on); },
    /** Match the chips on show to the number. */
    bank(id, total, { pour = false } = {}) {
      const q = list.get(id); if (!q || (q.shown === total && !pour)) return; q.shown = total; const want = purse(total); for (const c of q.chips) chips.drop(c);
      q.chips = want.map((v, k) => { const c = chips.make(q.seat, v); if (!c) return null; const [x, y, z] = slot(q, k), to = [x + jig(), y + jig(), z]; if (pour) { c.x = DEALER[0]; c.y = DEALER[1]; c.z = Z; chips.fly(c, to, { delay: .35 + k * .05, time: .5, arc: .2, land: () => sound.chip(.6) }); } else chips.put(c, ...to); return c; }).filter(Boolean);
    },
    update(dt) { for (const q of list.values()) if (q.born < 1) { q.born += dt * 2.2; const k = smooth(q.born); q.plate.position.z = Z + .028 + .35 * (1 - k); if (q.born >= 1) sound.knock(.35); } },
  }; return api;
}
export { SEAT_COLORS };
