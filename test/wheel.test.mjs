// Follow the ball for every number: it must end in the right pocket with no jumps on the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
const V = new URL('../vendor/three/', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){if(s==='three')return{url:'${V}three.module.js',shortCircuit:true};if(s.startsWith('three/addons/'))return{url:'${V}addons/'+s.slice(13),shortCircuit:true};return n(s,c)}`));
const T = await import('../vendor/three/three.module.js'), { buildWheel } = await import('../js/stage/wheel.js'), { WHEEL } = await import('../js/rules/roulette.js');
const tex = () => new T.Texture(), w = buildWheel(new T.Group(), { wheel: tex() }, { oak: tex(), oak_r: tex() }, { brass: new T.MeshBasicMaterial(), tier: { seg: 32, coat: true, aniso: 1 } }), dt = 1 / 240;
test('the ball always reaches the number that was drawn, without jumping', () => {
  for (let k = 0; k < 6; k++) for (const n of WHEEL) {
    const end = w.spin(n); let p = null, v = null; w.update(0);
    for (let t = 0; t < end + 1; t += dt) { w.update(dt); const q = w.ball.position.clone(); if (p) { const s = q.distanceTo(p) / dt; if (v !== null) assert.ok(Math.abs(s - v) < 1.1, `jolt at ${t.toFixed(2)} s for ${n}`); v = s; } p = q; }
    assert.equal(w.reads(), n);
  }
});
