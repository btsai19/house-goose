// The camera has a small set of shots and moves between them like a slow crane.
import * as T from 'three';
import { V, smoother, lerp } from './util.js';

export const SHOTS = {
  far: { p: [1.15, -4.7, 2.15], l: [.55, 4, 1.35], f: 66 }, hall: { p: [.95, -3.0, 2.02], l: [.13, .75, .84], f: 74.9 },
  bet: { p: [.12, -2.02, 2.0], l: [.08, .10, .84], f: 68 }, betIn: { p: [.12, -1.80, 2.06], l: [.06, -.01, .78], f: 63 },
  wheel: { p: [-.42, -.95, 1.62], l: [-.90, .06, .86], f: 54 }, close: { p: [-.62, -.62, 1.36], l: [-.92, .02, .85], f: 40 },
  goose: { p: [-.38, -.72, 1.36], l: [-.74, .95, 1.27], f: 50 }, pay: { p: [.16, -1.94, 1.92], l: [.10, .09, .82], f: 68 },
};
export class Director {
  constructor(camera) { this.c = camera; this.a = this.#v(SHOTS.far); this.b = this.a; this.t = 1; this.d = 1; this.time = 0; this.follow = null; this.fw = 0; this.ft = null; this.cur = this.a; this.apply(0, 1.78); }
  #v = s => ({ p: V(...s.p), l: V(...s.l), f: s.f });
  cut(name) { this.a = this.b = this.cur = this.#v(SHOTS[name]); this.t = this.d = 1; this.follow = null; }
  to(name, seconds = 2) { this.a = { p: this.cur.p.clone(), l: this.cur.l.clone(), f: this.cur.f }; this.b = this.#v(SHOTS[name]); this.t = 0; this.d = seconds; this.name = name; }
  apply(dt, aspect) {
    this.time += dt; this.t = Math.min(this.d, this.t + dt); const k = smoother(this.t / this.d), a = this.a, b = this.b, t = this.time;
    const p = a.p.clone().lerp(b.p, k), l = a.l.clone().lerp(b.l, k), f = lerp(a.f, b.f, k); this.cur = { p, l, f };
    const w = 1 - Math.exp(-dt * 2.2); this.fw += ((this.follow ? .35 : 0) - this.fw) * w; if (this.follow) this.ft ? this.ft.lerp(this.follow, 1 - Math.exp(-dt * 7)) : (this.ft = this.follow.clone()); else if (this.fw < .004) this.ft = null;
    const e = this.ft ? l.clone().lerp(this.ft, this.fw) : l; // breathe a little, never shake
    this.c.position.set(p.x + .012 * Math.sin(t * .31), p.y + .009 * Math.sin(t * .43 + 1), p.z + .010 * Math.sin(t * .27 + 2)); this.c.lookAt(e);
    const h = Math.tan(f * Math.PI / 360); let v = h / (16 / 9); if (aspect < 16 / 9) v = h / aspect; this.c.fov = Math.atan(v) * 360 / Math.PI; this.c.aspect = aspect; this.c.updateProjectionMatrix();
  }
}
