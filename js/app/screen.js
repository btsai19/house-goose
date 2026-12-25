// The big picture on any device: canvas, captions, resolution that adapts, and one clock for everything.
import { createStage, guessTier } from '../stage/stage.js';
import { Sound } from '../sound.js';
import text from '../text/zh-Hant.js';

const BUDGET = { high: 3.2e6, mid: 1.35e6, low: 6e5 };
export async function openScreen(app, { q, phone = false }) {
  const manual = q.has('step'); if (manual) globalThis.__shot = true;
  const tv = Object.assign(document.createElement('section'), { id: 'tv', innerHTML: `<canvas id="view" aria-label="${text.title}"></canvas><p id="caption" role="status"></p><p id="tap" hidden>${text.tv.tap}</p><div id="cover"><div id="lamp"><i></i><b></b></div><h1>${text.title}</h1><p id="load"></p></div>` }); app.prepend(tv);
  const $ = s => tv.querySelector(s), cover = $('#cover'), caption = $('#caption'), sound = new Sound(); let capT = 0, scale = 1, failed = false, tierName = q.get('q') || guessTier(), stage;
  try { stage = await createStage($('#view'), { sound, tier: tierName, first: q.get('at') ? [...new Set(['D', 'C', ...q.get('at').toUpperCase()])] : ['D', 'C'], onProgress: p => { if (failed) return; cover.style.setProperty('--p', p.toFixed(2)); $('#load').textContent = text.loading(Math.round(p * 100)); } }); }
  catch (e) { failed = true; console.error(e); $('#load').textContent = /webgl/i.test(e?.message ?? '') ? text.noWebgl : text.noLoad; throw e; }
  stage.onCaption = s => { if (s) caption.textContent = s; caption.classList.toggle('on', !!s); capT = 3.2; };
  function resize() { const r = tv.getBoundingClientRect(), ph = document.querySelector('#phone'), side = ph?.getBoundingClientRect(), flip = document.querySelector('#flip'), free = phone && side?.width && side.left > r.left + r.width * .5 && side.left < r.right && !flip?.offsetWidth ? side.left - r.left : r.width, w = Math.max(2, Math.round(r.width)), h = Math.max(2, Math.round(r.height)), pr = Math.min(devicePixelRatio, Math.sqrt(BUDGET[tierName] / (w * h))) * scale; stage.size(w, h, pr, Math.round(free)); }
  addEventListener('resize', resize); new ResizeObserver(resize).observe(tv);
  // keep it smooth: drop resolution when frames run long, and give it back if that did not help
  const pace = { n: 0, sum: 0, prev: 0, stuck: false };
  function measure(ms) { if (ms > 250 || manual) return; pace.sum += ms; if (++pace.n < 50) return; const avg = pace.sum / pace.n; pace.n = pace.sum = 0; if (pace.stuck || stage.busy) return; if (avg > 23 && scale > .5) { if (pace.prev && avg > pace.prev * .93) { scale = Math.min(1, scale / .8); pace.stuck = true; } else { pace.prev = avg; scale *= .8; } resize(); } }
  const parts = []; const advance = dt => { for (const f of parts) f(dt); stage.update(dt); if (capT > 0 && (capT -= dt) <= 0) caption.classList.remove('on'); };
  let last = 0, awake = null; const frame = now => { const ms = now - last; last = now; let left = Math.min(ms / 1000, 1); while (left > 1e-4) { const d = Math.min(left, .034); advance(d); left -= d; } if (!document.hidden) stage.render(Math.min(ms / 1000, .1)); measure(ms); requestAnimationFrame(frame); };
  const lock = async () => { try { if (!document.hidden && !awake) { awake = await navigator.wakeLock?.request('screen'); awake?.addEventListener('release', () => { awake = null; }); } } catch { /* not allowed here */ } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { sound.unlock(); lock(); } }); addEventListener('pointerdown', () => { sound.unlock(); $('#tap').hidden = true; lock(); }, { passive: true });
  // a hidden tab gets no frames, but the evening must go on for the phones
  setInterval(() => { if (document.hidden && !manual) { const now = performance.now(); let left = Math.min((now - last) / 1000, 5); last = now; while (left > 0) { advance(Math.min(left, .1)); left -= .1; } } }, 500);
  return {
    stage, sound, tv, caption, resize, manual, parts, advance,
    start() { resize(); advance(.001); stage.render(.016); lock(); cover.classList.add('off'); setTimeout(() => cover.remove(), 1200); if (manual) { Object.assign(globalThis, { __step(s) { for (let i = 0; i < s * 30; i++) advance(1 / 30); stage.render(1 / 30); } }); return; } requestAnimationFrame(t => { last = t; frame(t); }); (async () => { for (const id of ['A', 'B']) { await new Promise(r => setTimeout(r, 1500)); await stage.load(id).catch(e => console.warn(id, e)); } })(); },
  };
}
