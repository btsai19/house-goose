// The wheel. The number is known before it turns; the ball's path is worked out backwards from it.
import * as T from 'three';
import { lathe, mergeGeo, lin, clamp } from './util.js';
import { WHEEL } from '../rules/roulette.js';

const K = .45 / .43, TAU = Math.PI * 2, STEP = TAU / 37, s = a => a.map(([r, z]) => [r * K, z * K]);
export const WHEEL_POS = [-.92, .03, .862];
const TRACK = .343 * K, POCKET = .196 * K, BALL = .0125 * K, FLOOR = -.0335 * K + BALL, RIM = .020 * K + BALL;

export function buildWheel(world, A, C, { brass, tier }) {
  const seg = tier.seg, g = new T.Group(), rotor = new T.Group(); g.position.set(...WHEEL_POS); g.add(rotor); world.add(g);
  const oak = C.oak.clone(); oak.repeat.set(1, 1); oak.needsUpdate = true; const rough = C.oak_r.clone(); rough.repeat.set(1, 1); rough.needsUpdate = true;
  const wood = new T.MeshPhysicalMaterial({ map: oak, roughnessMap: rough, color: lin(.66, .42, .30), roughness: .5, clearcoat: tier.coat ? .7 : 0, clearcoatRoughness: .14, envMapIntensity: 1 });
  const add = (parent, geo, mat, cast) => { const m = new T.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = !!cast; parent.add(m); return m; };
  add(g, lathe(s([[.40, -.06], [.43, -.05], [.44, 0], [.437, .05], [.425, .066], [.405, .066], [.395, .055], [.388, .03], [.372, .018], [.30, -.004], [.285, -.008]]), seg * 2, { crease: 30, u: 5, v: 1.6 }), wood, true);
  const trims = [lathe(s([[.398, .0585], [.394, .0605], [.390, .058], [.390, .05]]), seg * 2), lathe(s([[.300, -.003], [.296, .001], [.288, .001], [.284, -.007]]), seg * 2)];
  for (let i = 0; i < 8; i++) { // the diamonds that knock the ball about
    const a = TAU * i / 8 + .2, d = lathe([[0, -.004], [.011, 0], [0, .005]].map(([r, z]) => [r * K, z * K]), 4, { crease: 1 }); d.scale(i % 2 ? 1 : 2, i % 2 ? 2 : 1, 1.5).rotateZ(a).translate(.335 * K * Math.cos(a), .335 * K * Math.sin(a), .0115 * K); trims.push(d);
  }
  add(g, mergeGeo(trims), brass, true);
  // rotor
  const face = lathe(s([[.283, -.010], [.226, -.016]]), 148), pockets = lathe(s([[.226, -.016], [.222, -.032], [.168, -.034], [.160, -.018]]), 148);
  for (const q of [face, pockets]) { const p = q.attributes.position, u = q.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, .5 + p.getX(i) / (.568 * K), .5 + p.getY(i) / (.568 * K)); }
  A.wheel.anisotropy = tier.aniso;
  add(rotor, face, new T.MeshPhysicalMaterial({ map: A.wheel, roughness: .32, clearcoat: tier.coat ? .5 : 0, clearcoatRoughness: .12, envMapIntensity: .9 }));
  add(rotor, pockets, new T.MeshStandardMaterial({ map: A.wheel, color: lin(.62, .62, .62), roughness: .45, envMapIntensity: .6 }));
  const metal = [lathe(s([[.229, -.0145], [.2255, -.0125], [.223, -.0165]]), 111), lathe(s([[.163, -.017], [.158, -.011], [.15, -.012]]), 96),
    lathe(s([[.046, .027], [.044, .034], [.022, .04], [.016, .06], [.024, .072], [.026, .08], [.016, .092], [.012, .11], [.02, .118], [.021, .128], [.012, .14], [0, .143]]), 40)];
  for (let i = 0; i < 37; i++) { const a = Math.PI / 2 + STEP * (i + .5), b = box(.056 * K, .0022 * K, .017 * K); b.rotateZ(a).translate(.194 * K * Math.cos(a), .194 * K * Math.sin(a), -.0245 * K); metal.push(b); }
  for (let i = 0; i < 4; i++) { const a = TAU / 4 * i, c = lathe([[.0052 * K, .008 * K], [.0052 * K, .075 * K]], 10); c.rotateY(Math.PI / 2).rotateZ(a).translate(0, 0, .082 * K); metal.push(c, lathe(s([[0, -.011], [.008, -.008], [.011, 0], [.008, .008], [0, .011]]), 16).translate(.075 * K * Math.cos(a), .075 * K * Math.sin(a), .082 * K)); }
  add(rotor, mergeGeo(metal), brass, true);
  add(rotor, lathe(s([[.152, -.012], [.10, .004], [.05, .026], [.035, .03]]), seg, { u: 3, v: 2 }), wood);
  const ball = add(g, new T.SphereGeometry(BALL, 24, 16), new T.MeshPhysicalMaterial({ color: lin(.88, .85, .77), roughness: .1, clearcoat: 1, clearcoatRoughness: .05 }), true); ball.visible = false;

  let spin = null, rot = .6, speed = -.32;
  const local = n => Math.PI / 2 - WHEEL.indexOf(n) * STEP; // where a number sits on the rotor
  return {
    group: g, ball,
    /** Plan the whole throw. Returns how long it takes until the ball is still. */
    spin(n) {
      const W0 = 10.2, k = .165, off = 3.3, t1 = Math.log(W0 / off) / k, drop = 1.05, t2 = t1 + drop, hops = [[7, .40, .062], [4, .31, .036], [-2, .22, .019], [1, .15, .008]].map(([p, d, h]) => [p + (Math.random() < .5 ? 0 : 1), d, h]);
      const rotorAt = t => { const w = -1.75, q = .055; return w * (1 - Math.exp(-q * t)) / q; }; // eases down very slowly
      const total = hops.reduce((a, h) => a + h[0], 0), ballAt = t => (t < t1 ? W0 * (1 - Math.exp(-k * t)) / k : W0 * (1 - Math.exp(-k * t1)) / k + (off * (t - t1) - (off - .9) * (t - t1) ** 2 / (2 * drop)));
      const r0 = rot, contact = local(n) - total * STEP; // rotor-relative angle at first touch
      const start = contact + r0 + rotorAt(t2) - ballAt(t2); // the throw that must lead there
      spin = { t: 0, t1, t2, hops, ballAt, rotorAt, r0, start, contact, end: t2 + hops.reduce((a, h) => a + h[1], 0), n, hits: [t1 + .30, t1 + .62], hit: 0, hop: -1 }; ball.visible = true; return spin.end;
    },
    hide() { ball.visible = false; spin = null; },
    /** World-ish angle of the ball, so the camera can follow it. */
    update(dt, on = {}) {
      if (!spin) { rot += speed * dt; rotor.rotation.z = rot; return; }
      const S = spin; S.t += dt; const t = S.t; rot = S.r0 + S.rotorAt(t); rotor.rotation.z = rot; speed = -.32;
      let a, r, z;
      if (t < S.t2) {
        a = S.start + S.ballAt(t); const q = clamp((t - S.t1) / (S.t2 - S.t1));
        if (!q) { r = TRACK + .002 * Math.sin(a * 3) * clamp(t / S.t1); z = RIM; } else {
          const e = q * q * (1.6 - .6 * q); r = TRACK + (POCKET + .012 - TRACK) * e; z = RIM + (-.004 * K + BALL - RIM) * clamp(q * 1.5) + .0;
          for (const h of S.hits) if (t > h && t < h + .30) { const u = (t - h) / .30; z += .030 * 4 * u * (1 - u); r += .016 * Math.sin(u * Math.PI); }
        }
        if (S.hit < S.hits.length && t > S.hits[S.hit]) { S.hit++; on.knock?.(1); }
        on.roll?.(clamp(1 - q * 1.3) * clamp((S.t1 + .4 - t) * 3), t / S.t1);
      } else {
        let u = t - S.t2, at = 0, i = 0; while (i < S.hops.length && u >= S.hops[i][1]) { u -= S.hops[i][1]; at += S.hops[i][0]; i++; }
        if (i !== S.hop) { S.hop = i; on.knock?.(i < S.hops.length ? .9 - i * .18 : .35); if (i === S.hops.length) on.land?.(); }
        const h = S.hops[i], f = h ? u / h[1] : 0; a = S.contact + (at + (h ? h[0] * f : 0)) * STEP + rot; const lip = i ? 0 : 1 - f; r = POCKET + .012 * lip + (h ? .012 * (1 - i / S.hops.length) * Math.sin(f * Math.PI) : 0); z = FLOOR + (BALL - .004 * K - FLOOR) * lip + (h ? h[2] * 4 * f * (1 - f) : 0); on.roll?.(0);
      }
      ball.position.set(r * Math.cos(a), r * Math.sin(a), z); ball.rotation.set(t * 31, t * 17, 0); S.a = a;
    },
    ballAngle: () => spin?.a ?? 0, progress: () => (spin ? { t: spin.t, t1: spin.t1, t2: spin.t2, end: spin.end } : null),
    /** For checks: which number is under the ball right now. */
    reads() { const a = Math.atan2(ball.position.y, ball.position.x) - rot, i = Math.round((Math.PI / 2 - a) / STEP); return WHEEL[((i % 37) + 37) % 37]; },
  };
}
export function box(x, y, z) { const g = new T.BoxGeometry(x, y, z); return g; }
