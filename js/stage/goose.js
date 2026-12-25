// The croupier. One bend function drives neck, bill, eyes and hat, so nothing comes apart.
import * as T from 'three';
import { readMesh, lin, lathe, canvasTexture, lerp, smooth, clamp } from './util.js';
import text from '../text/zh-Hant.js';

const PIVOT = new T.Vector3(.255, 0, .56);
const BEND = `attribute float side;uniform vec4 uHead;uniform vec2 uWing;
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
void bend(inout vec3 p,inout vec3 n){if(abs(side)>.5){float a=side>0.?uWing.x:uWing.y;vec3 o=vec3(.06,side*.09,.50);float w=smoothstep(.02,.0,p.z-.53);mat3 m=rz(-side*a*.35)*rx(side*a);p=o+m*(p-o);n=m*n;return;}
 float w=smoothstep(.50,.93,p.z)*step(.12,p.x);if(w<=0.)return;vec3 o=vec3(.255,0.,.56);mat3 m=rz(uHead.x*w)*ry(uHead.y*w)*rx(uHead.z*w);p=o+m*((p-o)*vec3(1.,1.,1.+uHead.w*w));n=m*n;}`;

export function buildGoose(world, A, { tier, brass }) {
  const g = new T.Group(), u = { uHead: { value: new T.Vector4() }, uWing: { value: new T.Vector2() } }; world.add(g);
  const patch = m => { m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BEND).replace('#include <beginnormal_vertex>', 'vec3 bp=position,bn=normal;bend(bp,bn);vec3 objectNormal=bn;').replace('#include <begin_vertex>', 'vec3 transformed=bp;'); if (m.userData.feather) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <color_fragment>', 'float fe=sin(vQ.x*150.+sin(vQ.z*70.)*1.6)*sin(vQ.z*105.+vQ.y*60.);diffuseColor.rgb*=.93+.07*fe;'), s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('vec3 transformed=bp;', 'vec3 transformed=bp;vQ=position;'); }; return m; };
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); depth.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BEND).replace('#include <begin_vertex>', 'vec3 bp=position,bn=vec3(0.,0.,1.);bend(bp,bn);vec3 transformed=bp;'); };
  const mats = { white: patch(Object.assign(new T.MeshPhysicalMaterial({ color: lin(.70, .66, .58), roughness: .8, sheen: tier.coat ? .4 : 0, sheenRoughness: .5, sheenColor: lin(.6, .55, .45), envMapIntensity: .3, emissive: lin(.016, .011, .007) }), { userData: { feather: true } })), orange: patch(new T.MeshStandardMaterial({ color: lin(.72, .24, .03), roughness: .34 })), black: patch(new T.MeshStandardMaterial({ color: lin(.004, .004, .005), roughness: .06, envMapIntensity: 1.6 })), band: patch(new T.MeshStandardMaterial({ color: lin(.32, .022, .022), roughness: .8 })), hat: patch(new T.MeshStandardMaterial({ color: lin(.11, .055, .028), roughness: .88 })) };
  for (const k of Object.keys(mats)) { const m = new T.Mesh(readMesh(A['geo.json']['goose_' + k]), mats[k]); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = depth; m.frustumCulled = false; g.add(m); }

  // the paddle that announces the number, carried in the bill
  const face = canvasTexture(768, 768, (x, w, h, n = 0, c = 'green') => {
    x.fillStyle = '#b7a27c'; x.beginPath(); x.arc(384, 384, 384, 0, 7); x.fill(); x.fillStyle = { red: '#8a1f16', black: '#14110f', green: '#24563a' }[c]; x.beginPath(); x.arc(384, 384, 340, 0, 7); x.fill(); x.strokeStyle = 'rgba(233,223,200,.8)'; x.lineWidth = 7; x.beginPath(); x.arc(384, 384, 312, 0, 7); x.stroke();
    x.fillStyle = '#d9caa4'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${n > 9 ? 372 : 420}px "Noto Serif TC"`; x.fillText(n, 384, 350); x.font = '900 92px "Noto Serif TC"'; x.fillText(n ? `${text.color[c]}・${n % 2 ? '單' : '雙'}` : text.color.green, 384, 596);
  }); face.redraw();
  const paddle = new T.Group(), disc = new T.Mesh(lathe([[0, -.006], [.168, -.006], [.172, 0], [.168, .006], [0, .006]], 64), new T.MeshStandardMaterial({ color: lin(.2, .1, .045), roughness: .5 }));
  const front = new T.Mesh(new T.CircleGeometry(.1645, 64), new T.MeshStandardMaterial({ map: face, roughness: .62, envMapIntensity: .3 })); front.position.z = .0068; const stick = new T.Mesh(lathe([[.0075, -.122], [.0085, .002]], 14), brass); stick.rotation.x = Math.PI / 2; disc.castShadow = front.receiveShadow = true;
  const turn = new T.Group(); turn.add(disc, front); turn.quaternion.setFromAxisAngle(new T.Vector3(1, 1, 1).normalize(), Math.PI * 2 / 3); /* face forward, text upright */ const inner = new T.Group(); inner.add(turn); paddle.add(inner, stick); paddle.visible = false; g.add(paddle);

  const st = { yaw: 0, pitch: 0, roll: 0, up: 0, wl: 0, wr: 0 }, goal = { ...st }; let show = 0, showGoal = 0, blinkAt = 2;
  const e = new T.Euler(), q = new T.Quaternion(), v = new T.Vector3();
  return {
    group: g, state: st, /** Stand somewhere else; the head snaps along. */ stand({ p, rz }) { g.position.set(...p); g.rotation.z = rz; Object.assign(st, { yaw: 0, pitch: 0, roll: 0, up: 0 }); Object.assign(goal, { yaw: 0, pitch: 0, roll: 0, up: 0, wl: 0, wr: 0 }); show = showGoal = 0; paddle.visible = false; },
    look(yaw, pitch = 0, roll = 0, up = 0) { Object.assign(goal, { yaw, pitch, roll, up }); },
    /** Turn toward a point given in room coordinates. */
    lookAt(x, y, z) { v.set(x, y, z).sub(g.position).applyAxisAngle(new T.Vector3(0, 0, 1), -g.rotation.z).sub(PIVOT); goal.yaw = clamp(Math.atan2(v.y, v.x), -1.9, 1.9); goal.pitch = clamp(Math.atan2(.42 - v.z, Math.hypot(v.x, v.y)) * .75, -.3, .8); goal.roll = 0; goal.up = 0; },
    wings(l, r = l) { goal.wl = l; goal.wr = r; },
    present(n, c) { face.redraw(n, c); paddle.visible = true; showGoal = 1; }, putAway() { showGoal = 0; },
    update(dt, t) {
      const f = 1 - Math.exp(-dt * 6), fw = 1 - Math.exp(-dt * 10); for (const k of ['yaw', 'pitch', 'roll', 'up']) st[k] = lerp(st[k], goal[k], f); st.wl = lerp(st.wl, goal.wl, fw); st.wr = lerp(st.wr, goal.wr, fw);
      const yaw = st.yaw + .035 * Math.sin(t * .7), pitch = st.pitch + .02 * Math.sin(t * 1.3), roll = st.roll + .02 * Math.sin(t * .9 + 1), up = st.up + .012 * Math.sin(t * 1.9);
      u.uHead.value.set(yaw, pitch, roll, up); u.uWing.value.set(st.wl + .02 * Math.sin(t * 1.9), st.wr + .02 * Math.sin(t * 1.9)); g.scale.z = 1 + .006 * Math.sin(t * 1.9);
      show = lerp(show, showGoal, 1 - Math.exp(-dt * 7)); if (!showGoal && show < .01) paddle.visible = false;
      if (paddle.visible) { // rigid copy of the head's bend
        q.setFromEuler(e.set(0, 0, yaw)).multiply(new T.Quaternion().setFromEuler(new T.Euler(0, pitch, 0))).multiply(new T.Quaternion().setFromEuler(new T.Euler(roll, 0, 0)));
        v.set(.200, 0, .415 * (1 + up)); paddle.position.copy(v.applyQuaternion(q).add(PIVOT)); paddle.quaternion.copy(q); const k = smooth(show); inner.position.set(.012, .27, .02); inner.rotation.set((1 - k) * -2.6, 0, -yaw * .85); inner.scale.setScalar(.05 + .95 * k); stick.position.set(.004, -.055, .004); stick.scale.setScalar(k);
      }
    },
  };
}
