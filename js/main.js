// Start-up: one page acts as both the big screen and one phone. Networking comes later behind `send`.
import { RouletteTable } from './games/roulette.js';
import { Bots } from './games/bots.js';
import { createStage, guessTier } from './stage/scene.js';
import { mountPhone } from './phone/roulette.js';
import { Sound } from './sound.js';
import text from './text/zh-Hant.js';

const $ = s => document.querySelector(s), app = $('#app'), q = new URLSearchParams(location.search), manual = q.has('step');
if (manual) globalThis.__shot = true;
const PLAYERS = [
  { id: 'me', name: '你', char: '你', color: 'red' }, { id: 'b1', name: '阿明', char: '明', color: 'teal', habit: 'lucky', lucky: 17 }, { id: 'b2', name: '小魚', char: '魚', color: 'mustard', habit: 'spray' },
  { id: 'b3', name: '大頭', char: '頭', color: 'navy', habit: 'brave' }, { id: 'b4', name: '佩佩', char: '佩', color: 'pink', habit: 'dozens' }, { id: 'b5', name: '老王', char: '王', color: 'olive', habit: 'colour' }, { id: 'b6', name: '阿嬤', char: '嬤', color: 'cream', habit: 'lucky', lucky: 8 },
];
const sound = new Sound(), tierName = q.get('q') || guessTier(), BUDGET = { high: 3.2e6, mid: 1.35e6, low: 6e5 };
let stage, table, bots, scale = 1;

if (q.has('tv')) app.classList.add('tv'); // big screen only
const flip = $('#flip');
const phone = mountPhone($('#phone'), { sound, send: m => table?.action('me', m) ?? { ok: false } });
const caption = $('#caption'); let capT = 0;
const say = s => { caption.textContent = s || caption.textContent; caption.classList.toggle('on', !!s); capT = 2.6; };

function resize() { if (!stage) return; const r = $('#tv').getBoundingClientRect(), side = $('#phone').getBoundingClientRect(), free = side.width && side.left > r.left + r.width * .5 && side.left < r.right && !flip.offsetWidth ? side.left - r.left : r.width, w = Math.max(2, Math.round(r.width)), h = Math.max(2, Math.round(r.height)), pr = Math.min(devicePixelRatio, Math.sqrt(BUDGET[tierName] / (w * h))) * scale; stage.size(w, h, pr, Math.round(free)); }
addEventListener('resize', resize);

// keep it smooth: drop resolution when frames run long, and give it back if that did not help
const pace = { n: 0, sum: 0, prev: 0, stuck: false };
function measure(ms) {
  if (ms > 250 || manual) return; pace.sum += ms; if (++pace.n < 50) return; const avg = pace.sum / pace.n; pace.n = pace.sum = 0;
  if (pace.stuck) return;
  if (avg > 23 && scale > .5) { if (pace.prev && avg > pace.prev * .93) { scale = Math.min(1, scale / .8); pace.stuck = true; } else { pace.prev = avg; scale *= .8; } resize(); }
}
function advance(dt) {
  table.tick(dt); bots.tick(dt); stage.update(dt); phone.update(mine()); phone.tick(dt);
  if (capT > 0 && (capT -= dt) <= 0) caption.classList.remove('on');
}
const mine = () => { const p = table.players.get('me'); return { ...table.privateState('me'), staked: p.order.reduce((s, b) => s + b.value, 0) }; };

function begin() {
  sound.unlock(); app.dataset.state = 'playing'; stage.intro(); setTimeout(() => $('#door')?.remove(), 1300); table.start();
  if (manual) return; let last = performance.now();
  const frame = now => { const ms = now - last; last = now; let left = Math.min(ms / 1000, .25); while (left > 1e-4) { const d = Math.min(left, .034); advance(d); left -= d; } stage.render(ms / 1000); measure(ms); requestAnimationFrame(frame); };
  requestAnimationFrame(t => { last = t; frame(t); });
}

const mute = Object.assign(document.createElement('button'), { id: 'mute', type: 'button', textContent: text.sound.on }); mute.onclick = () => { mute.textContent = sound.toggle() ? text.sound.on : text.sound.off; }; $('#tv').append(mute);
const side = matchMedia('(max-height:559px) and (orientation:landscape)'), fit = () => { flip.hidden = !side.matches || q.has('tv'); if (!side.matches) app.classList.remove('flip'); }; side.addEventListener('change', fit); fit(); flip.onclick = () => app.classList.toggle('flip');
document.addEventListener('visibilitychange', () => { if (!document.hidden) sound.unlock(); });

(async () => {
  const enter = $('#enter'), door = $('#door');
  try {
    stage = await createStage($('#view'), { players: PLAYERS, sound, tier: tierName, onProgress: p => { door.style.setProperty('--p', p.toFixed(2)); enter.textContent = text.loading(Math.round(p * 100)); } });
    stage.onCaption = say; table = new RouletteTable(PLAYERS, e => { stage.event(e, table); if (e.type === 'phase') bots?.onPhase(e.phase); }); bots = new Bots(table, PLAYERS.filter(p => p.habit));
    stage.setBanks([...table.players.values()]); stage.setRanking(table.ranking(), []); resize(); stage.skipIntro(); stage.update(.016); stage.renderer.compile(stage.scene, stage.camera); stage.render(.016); // build every shader while the door is shut
    enter.textContent = text.enter; enter.disabled = false; enter.onclick = begin; app.dataset.state = 'ready';
    if (manual) Object.assign(globalThis, { __b1: { stage, table, bots, phone, advance, step(s) { for (let i = 0; i < s * 30; i++) advance(1 / 30); stage.render(1 / 30); } } });
  } catch (err) { console.error(err); enter.textContent = text.noWebgl; }
})();
