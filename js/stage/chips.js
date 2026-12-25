// All chips on the table in one draw call. Each one flies, clacks, wobbles and settles on its own.
import * as T from 'three';
import { lathe, lin, canvasTexture, smooth, clamp } from './util.js';
import { COLORS } from './layout.js';
import { COLORS as SEAT_COLORS } from '../host/tables.js';

const R = .0315, H = .0066, MAX = 1400, M = new T.Matrix4(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), P = new T.Vector3(), S1 = new T.Vector3(1, 1, 1), X = new T.Vector3(), Zero = new T.Matrix4().makeScale(0, 0, 0), UP = new T.Vector3(0, 0, 1);
export const CHIP = { R, H };

/** `n` in a chip's info is the seat number, 0 to 13: it picks both colour and letter. */
export function buildChips(world, { tier }) {
  const seg = tier.seg > 40 ? 32 : 20, geo = lathe([[0, 0], [R * .95, 0], [R, H * .16], [R, H * .84], [R * .965, H * .97], [R * .92, H], [R * .66, H], [R * .62, H * .97], [R * .58, H], [0, H]], seg, { crease: 25 });
  const n = geo.attributes.position.count, part = new Float32Array(n), p = geo.attributes.position; for (let i = 0; i < n; i++) part[i] = Math.hypot(p.getX(i), p.getY(i)) / R; geo.setAttribute('rad', new T.BufferAttribute(part, 1));
  const info = new T.InstancedBufferAttribute(new Float32Array(MAX * 2), 2), tint = new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); geo.setAttribute('info', info); geo.setAttribute('tint', tint);
  const faces = canvasTexture(1024, 1024, (x, w, h, chars = []) => { const s = w / 4; chars.forEach((c, i) => { if (!c) return; x.font = `900 ${s * .74}px "Noto Serif TC"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(c, (i % 4 + .5) * s, (Math.floor(i / 4) + .54) * s, s * .9); }); }), chars = []; faces.redraw(chars);
  const mat = new T.MeshStandardMaterial({ roughness: .42, envMapIntensity: .8 });
  mat.onBeforeCompile = s => {
    s.uniforms.faces = { value: faces };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float rad;attribute vec2 info;attribute vec3 tint;varying vec3 vT;varying vec2 vI;varying vec3 vP;varying float vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=tint;vI=info;vP=position;vR=rad;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D faces;varying vec3 vT;varying vec2 vI;varying vec3 vP;varying float vR;')
      .replace('#include <color_fragment>', `{float a=atan(vP.y,vP.x)/6.2831853+.5;float kind=vI.y;vec3 cream=vec3(.44,.39,.29),gold=vec3(.52,.30,.06),ink=vec3(.022);vec3 edge=kind<.5?cream:kind<1.5?gold:kind<2.5?ink:vec3(.30,.022,.014);
        float cut=kind<1.5?step(.66,fract(a*8.)):step(.72,fract(a*6.));vec3 c=mix(vT,edge,cut);float r=length(vP.xy)/${R.toFixed(4)};bool top=vNormal.z>-2.&&vP.z>${(H * .9).toFixed(5)};
        if(top&&r<.60){c=kind<.5?cream:kind<1.5?gold:vec3(.05);vec2 q=vP.xy/${(R * 1.12).toFixed(4)}+.5;vec2 cell=vec2(mod(vI.x,4.),3.-floor(vI.x/4.));float g=texture2D(faces,(cell+clamp(q,0.02,.98))/4.).a;c=mix(c,kind<1.5?vT*.55+vec3(.005):gold,g);}
        else if(top&&r<.66)c=vec3(.42,.27,.09);
        float w=fract(sin(dot(floor(vP.xy*2600.),vec2(12.9898,78.233)))*43758.5);c*=.90+.14*w;diffuseColor.rgb=c;}`);
  };
  const mesh = new T.InstancedMesh(geo, mat, MAX); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let i = 0; i < MAX; i++) mesh.setMatrixAt(i, Zero); world.add(mesh);
  const free = Array.from({ length: MAX }, (_, i) => MAX - 1 - i), live = new Set(); let now = 0;
  const kindOf = v => (v >= 500 ? 3 : v >= 100 ? 2 : v >= 50 ? 1 : 0);

  function make(player, value) {
    const id = free.pop(); if (id === undefined) return null; const c = COLORS[SEAT_COLORS[player]];
    info.setXY(id, player, kindOf(value)); tint.setXYZ(id, ...c); info.needsUpdate = tint.needsUpdate = true;
    const chip = { id, player, value, x: 0, y: 0, z: 0, rot: Math.random() * 6.28, tilt: 0, dir: 0, move: null }; live.add(chip); return chip;
  }
  const put = (c, x, y, z) => { c.x = x; c.y = y; c.z = z; c.move = null; c.dirty = true; };
  function fly(c, to, { delay = 0, time = .62, arc = .22, spin = 7, bounce = 1, done, land } = {}) { c.move = { t0: now + delay, T: time, from: [c.x, c.y, c.z], to, arc, spin: spin * (Math.random() < .5 ? -1 : 1), rot: c.rot, tilt: (.35 + Math.random() * .5) * bounce, dir: Math.random() * 6.28, bounce, landed: false, done, land }; }
  function slide(c, to, { delay = 0, time = .7, done } = {}) { c.move = { t0: now + delay, T: time, from: [c.x, c.y, c.z], to, arc: 0, spin: (Math.random() - .5) * 2, rot: c.rot, tilt: 0, dir: 0, bounce: 0, landed: false, done, slide: true }; }
  const drop = c => { live.delete(c); mesh.setMatrixAt(c.id, Zero); free.push(c.id); free.sort((a, b) => b - a); mesh.instanceMatrix.needsUpdate = true; };
  function step(c) {
    const m = c.move; if (!m) return false; const t = now - m.t0; if (t < 0) return false; const u = clamp(t / m.T);
    if (u < 1) {
      const e = m.slide ? smooth(u) : u * (1.25 - .25 * u); c.x = m.from[0] + (m.to[0] - m.from[0]) * e; c.y = m.from[1] + (m.to[1] - m.from[1]) * e; c.z = m.from[2] + (m.to[2] - m.from[2]) * (m.slide ? clamp(u * 6) : u * u) + m.arc * 4 * u * (1 - u);
      c.rot = m.rot + m.spin * t; c.tilt = m.bounce ? m.tilt * (.4 + .6 * u) : 0; c.dir = m.dir + t * 5; if (c.tilt) c.z += Math.sin(c.tilt) * R * .9 * u; return true;
    }
    if (!m.landed) { m.landed = true; m.land?.(); }
    const s = t - m.T, d = Math.exp(-s * 7.5); // spinning down like a dropped coin
    c.x = m.to[0]; c.y = m.to[1]; c.rot = m.rot + m.spin * (m.T + (1 - Math.exp(-s * 6)) / 6); c.tilt = m.tilt * d; c.dir = m.dir + m.T * 5 + s * (9 + 26 * (1 - d)); c.z = m.to[2] + m.bounce * .030 * Math.abs(Math.sin(s * 13)) * Math.exp(-s * 8.5) + Math.sin(c.tilt) * R * .9;
    if (s > .75 || !m.bounce) { c.tilt = 0; c.z = m.to[2]; const f = m.done; c.move = null; f?.(c); }
    return true;
  }
  return {
    mesh, live, make, /** The letter printed on this seat's chips. */ letter(seat, c) { if (chars[seat] === c) return; chars[seat] = c; faces.redraw(chars); }, put, fly, slide, drop, get now() { return now; },
    update(dt) {
      now += dt; let any = false;
      for (const c of [...live]) { if (!step(c) && !c.dirty) continue; if (!live.has(c)) continue; c.dirty = false; any = true; Q.setFromAxisAngle(UP, c.rot); if (c.tilt) { X.set(Math.cos(c.dir), Math.sin(c.dir), 0); Q2.setFromAxisAngle(X, c.tilt); Q.premultiply(Q2); } mesh.setMatrixAt(c.id, M.compose(P.set(c.x, c.y, c.z), Q, S1)); }
      let top = 0; for (const c of live) if (c.id >= top) top = c.id + 1; mesh.count = top; // draw only the chips in play
      if (any) mesh.instanceMatrix.needsUpdate = true; return any;
    },
  };
}
