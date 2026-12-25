// The camera has a set of shots in every room and moves between them like a slow crane.
import * as T from 'three';
import { V, smoother, lerp } from './util.js';

export const SHOTS = {
  A: {
    enter: { p: [1.15, -4.7, 2.15], l: [.55, 4, 1.35], f: 66 }, hall: { p: [.95, -3.0, 2.02], l: [.13, .75, .84], f: 74.9 },
    bet: { p: [.12, -2.02, 2.0], l: [.08, .10, .84], f: 68 }, wheel: { p: [-.42, -.95, 1.62], l: [-.90, .06, .86], f: 54 }, close: { p: [-.62, -.62, 1.36], l: [-.92, .02, .85], f: 40 },
    goose: { p: [-.38, -.72, 1.36], l: [-.74, .95, 1.27], f: 50 }, pay: { p: [.16, -1.94, 1.92], l: [.10, .09, .82], f: 68 },
    board: { p: [1.35, .1, 1.62], l: [2.45, 2.25, 1.46], f: 46 }, blackjack: { p: [-1.1, 1.3, 1.75], l: [-2.25, 3.45, .9], f: 50 }, horses: { p: [1.15, 1.6, 1.75], l: [2.1, 4.1, .9], f: 50 },
  },
  B: {
    enter: { p: [.9, -4.6, 2.05], l: [.6, 4, 1.35], f: 66 }, hall: { p: [.75, -3.0, 2.1], l: [.35, .85, .92], f: 73 }, holdem: { p: [.1, -2.1, 2.0], l: [.05, .3, .86], f: 66 }, board: { p: [1.4, .1, 1.66], l: [2.55, 2.35, 1.56], f: 46 },
    auction: { p: [.45, 3.6, 1.75], l: [-.55, 6.0, .95], f: 50 }, masks: { p: [1.0, 2.1, 1.75], l: [2.05, 4.6, .95], f: 50 },
  },
  C: {
    enter: { p: [.6, -4.6, 1.95], l: [.4, 3, 1.25], f: 66 }, hall: { p: [.62, -2.75, 2.02], l: [.42, .85, .98], f: 73 }, board: { p: [1.05, .15, 1.66], l: [2.3, 2.45, 1.58], f: 50 },
    brain: { p: [1.03, 2.02, 1.92], l: [1.94, 4.75, 1.27], f: 55 }, lid: { p: [1.10, 2.15, 1.98], l: [1.94, 4.75, 1.09], f: 62 }, party: { p: [1.0, 1.9, 1.80], l: [1.80, 4.5, 1.22], f: 53 },
    dice: { p: [-.95, 1.6, 1.7], l: [-1.95, 3.6, .9], f: 50 }, painter: { p: [1.25, .6, 1.7], l: [2.35, 2.45, 1.5], f: 52 }, bar: { p: [.2, 3.4, 1.7], l: [1.6, 6.4, 1.1], f: 54 },
  },
  D: {
    street: { p: [.16, -2.95, 1.62], l: [-.12, 1.5, 1.62], f: 62 }, far: { p: [.75, -4.6, 1.8], l: [.05, 1.5, 1.6], f: 56 }, door: { p: [-.40, .28, 1.50], l: [-.55, 1.6, 1.44], f: 46 },
  },
};
/** The way out of each room: past the tables and through the secret door. */
export const WAY = {
  A: [{ p: [.35, 1.6, 1.62], l: [1.0, 6, 1.35], f: 66 }, { p: [.95, 5.4, 1.40], l: [1.05, 9, 1.28], f: 62 }, { p: [1.05, 8.6, 1.28], l: [1.05, 12, 1.2], f: 60 }],
  B: [{ p: [.55, 2.2, 1.62], l: [.8, 7, 1.4], f: 66 }, { p: [.80, 6.4, 1.45], l: [.85, 9, 1.4], f: 62 }, { p: [.85, 9.4, 1.42], l: [.85, 12, 1.4], f: 60 }],
  C: [{ p: [.15, 2.0, 1.60], l: [.95, 6, 1.3], f: 64 }, { p: [.98, 4.9, 1.45], l: [1.175, 7.5, 1.2], f: 60 }, { p: [1.17, 6.9, 1.30], l: [1.175, 9.5, 1.15], f: 58 }],
  D: [{ p: [-.50, .55, 1.46], l: [-.55, 2.6, 1.40], f: 50 }],
};
const crv = a => a.length > 2 ? new T.CatmullRomCurve3(a, false, 'centripetal') : new T.LineCurve3(a[0], a[1]);
export class Director {
  constructor(camera) { this.c = camera; this.time = 0; this.follow = null; this.fw = 0; this.ft = null; this.cut(SHOTS.D.far); this.apply(0, 1.78); }
  #v = s => ({ p: V(...s.p), l: V(...s.l), f: s.f });
  cut(shot) { const v = this.cur = this.#v(shot); this.path = { p: [v.p, v.p], l: [v.l, v.l], f: [v.f, v.f] }; this.cp = crv(this.path.p); this.cl = crv(this.path.l); this.t = this.d = 1; this.follow = null; this.ease = smoother; }
  /** Moves from wherever the camera is now, through one or more shots. */
  to(shots, seconds = 2, ease = smoother) { const v = [shots].flat().map(this.#v), c = this.cur, all = [{ p: c.p.clone(), l: c.l.clone(), f: c.f }, ...v]; this.cp = crv(all.map(q => q.p)); this.cl = crv(all.map(q => q.l)); this.fs = all.map(q => q.f); this.t = 0; this.d = seconds; this.ease = ease; }
  apply(dt, aspect) {
    this.time += dt; const t = this.time; if (this.t < this.d) { this.t = Math.min(this.d, this.t + dt); const k = this.ease(this.t / this.d), i = Math.min(this.fs.length - 2, Math.floor(k * (this.fs.length - 1))); this.cur = { p: this.cp.getPoint(k), l: this.cl.getPoint(k), f: lerp(this.fs[i], this.fs[i + 1], k * (this.fs.length - 1) - i) }; }
    const { p, l, f } = this.cur, w = 1 - Math.exp(-dt * 2.2); this.fw += ((this.follow ? .35 : 0) - this.fw) * w; if (this.follow) this.ft ? this.ft.lerp(this.follow, 1 - Math.exp(-dt * 7)) : (this.ft = this.follow.clone()); else if (this.fw < .004) this.ft = null;
    const e = this.ft ? l.clone().lerp(this.ft, this.fw) : l; // breathe a little, never shake
    this.c.position.set(p.x + .012 * Math.sin(t * .31), p.y + .009 * Math.sin(t * .43 + 1), p.z + .010 * Math.sin(t * .27 + 2)); this.c.lookAt(e);
    const h = Math.tan(f * Math.PI / 360); let v = h / (16 / 9); if (aspect < 16 / 9) v = h / aspect; this.c.fov = Math.atan(v) * 360 / Math.PI; this.c.aspect = aspect; this.c.updateProjectionMatrix();
  }
}
