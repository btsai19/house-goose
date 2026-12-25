// What a player holds: a small felt, a rail with three stacks, brass keys.
import { SPOTS, CHIPS } from '../rules/roulette.js';
import text from '../text/zh-Hant.js';

const t = text.phone, W = 1170, X0 = 96, Y0 = 26, CW = 82, RH = 150, Y3 = Y0 + 3 * RH, HTML = document.createElement.bind(document);
/** Every spot as a rectangle on the 1170-wide drawing. */
export const RECTS = Object.fromEntries([
  ['n0', [10, Y0, 86, 3 * RH]], ...Array.from({ length: 36 }, (_, i) => ['n' + (i + 1), [X0 + Math.floor(i / 3) * CW, Y0 + (2 - i % 3) * RH, CW, RH]]),
  ...[1, 2, 3].map(i => ['col' + i, [X0 + 12 * CW, Y0 + (3 - i) * RH, 78, RH]]), ...[1, 2, 3].map(i => ['dozen' + i, [X0 + (i - 1) * 4 * CW, Y3, 4 * CW, 128]]),
  ...['low', 'even', 'red', 'black', 'odd', 'high'].map((id, i) => [id, [X0 + i * 2 * CW, Y3 + 128, 2 * CW, 130]]),
]);
export function spotAt(x, y, slack = 0) {
  let best = null, d = slack + .01;
  for (const [id, [a, b, w, h]] of Object.entries(RECTS)) { const q = Math.hypot(Math.max(a - x, 0, x - a - w), Math.max(b - y, 0, y - b - h)); if (q < d) { d = q; best = id; } }
  return best;
}

export function mountPhone(root, { send, sound }) {
  root.innerHTML = `<div id="board"><div id="hot"></div><div id="bets"></div><div id="say" role="status"></div></div><div id="rail"><div id="purse"><span><small>${t.chips}</small> <b id="chips">1,000</b></span><b id="clock"></b></div><div id="slip" hidden></div><div id="stacks">${CHIPS.map(v => `<button class="stack" type="button" data-v="${v}" aria-label="${v}"></button>`).join('')}</div><div id="keys"><button id="undo" type="button">${t.undo}</button><button id="again" type="button">${t.again}</button><button id="ready" type="button">${t.ready}</button></div></div><div id="lens"></div><div id="ghost"><img alt=""><i></i></div>`;
  const $ = s => root.querySelector(s), board = $('#board'), bets = $('#bets'), hot = $('#hot'), lens = $('#lens'), ghost = $('#ghost'), say = $('#say'), clock = $('#clock'), src = v => `assets/ui/c${v}.webp`;
  let S = { chips: 1000, bets: {}, debt: 0, phase: 'idle', left: 0, ready: false }, picked = null, shown = 1000, drag = null, sayT = 0; const piles = new Map();
  const k = () => board.clientWidth / W, open = () => S.phase === 'open';
  root.querySelectorAll('.stack').forEach(b => { const v = +b.dataset.v; for (let i = 0; i < 5; i++) { const m = HTML('img'); m.src = src(v); m.alt = ''; m.draggable = false; m.style.top = `${12 - i * 5.5}%`; m.style.setProperty('--i', i); b.append(m); } const n = HTML('i'); n.textContent = v; b.append(n); });

  const hint = (s, ms = 1300) => { say.textContent = s; say.classList.add('on'); clearTimeout(sayT); if (ms) sayT = setTimeout(() => say.classList.remove('on'), ms); };
  const glow = id => { if (!id) { hot.classList.remove('on'); lens.classList.remove('on'); return; } const [x, y, w, h] = RECTS[id], q = k(); hot.style.cssText = `left:${x * q}px;top:${y * q}px;width:${w * q}px;height:${h * q}px`; hot.classList.add('on'); };
  function label(id, x, y) { if (!id) { lens.classList.remove('on'); return; } lens.innerHTML = `${text.spot(id)}<small>${text.odds(SPOTS[id].pays)}</small>`; lens.classList.add('on'); const w = lens.offsetWidth, h = lens.offsetHeight; lens.style.transform = `translate(${Math.min(root.clientWidth - w - 4, Math.max(4, x - w / 2))}px,${Math.max(2, y - h)}px)`; }
  const refuse = r => { hint(r.why === 'limit' ? t.limit(r.limit) : r.why === 'broke' ? t.broke : t.waiting); navigator.vibrate?.([12, 40, 12]); sound.knock(.25); };
  function place(id, v) { const r = send({ type: 'bet', spot: id, value: v }); if (!r.ok) { refuse(r); return false; } sound.chip(1); navigator.vibrate?.(9); return true; }

  // piles of my chips on the small felt
  function drawBets(quiet) {
    const q = k(), size = .092 * board.clientWidth;
    for (const [id, el] of piles) if (!S.bets[id]) { el.remove(); piles.delete(id); }
    for (const [id, amount] of Object.entries(S.bets)) {
      let el = piles.get(id); if (!el) { el = HTML('div'); el.className = 'bet'; bets.append(el); piles.set(id, el); }
      if (el.dataset.n !== String(amount)) { el.dataset.n = amount; let n = amount, html = '', i = 0; for (const v of [100, 50, 10]) while (n >= v && i < 9) { html += `<img src="${src(v)}" alt="" style="top:${-i * 9}%">`; n -= v; i++; } el.innerHTML = html + `<span>${amount}</span>`; if (!quiet) el.animate([{ scale: 1.25 }, { scale: 1 }], { duration: 160, easing: 'ease-out' }); }
      const [x, y, w, h] = RECTS[id]; el.style.transform = `translate(${(x + w / 2) * q - size / 2}px,${(y + h / 2) * q - size * .5}px)`;
    }
  }

  /** The felt clears itself: lost chips go up to the dealer, winners come home. */
  function sweep(result) {
    let i = 0; for (const [id, el] of piles) { const win = SPOTS[id].wins(result), from = el.style.transform, w = board.clientWidth; if (win) { el.querySelector('span').textContent = '+' + (S.bets[id] * SPOTS[id].pays).toLocaleString('en-US'); el.classList.add('win'); }
      el.animate([{ transform: from, opacity: 1 }, { transform: win ? `translate(${w * .45}px,${w * .72}px) scale(1.1)` : `${from} translateY(${-w * .8}px)`, opacity: win ? 1 : .2 }], { duration: win ? 620 : 520, delay: win ? 1700 + 90 * i++ : 250, easing: win ? 'cubic-bezier(.5,0,.7,1)' : 'cubic-bezier(.4,0,1,.7)', fill: 'forwards' }).onfinish = () => { el.remove(); if (win) sound.sweep(); }; }
    piles.clear();
  }

  // hold, slide, let go; a quick push makes the chip glide on by itself
  const LIFT = 62;
  const local = e => { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const ghostAt = (x, y, s = 1, r = 0) => { const w = ghost.offsetWidth || 60; ghost.style.transform = `translate(${x - w / 2}px,${y - w * .47}px) scale(${s}) rotate(${r}deg)`; };
  const target = (x, y) => { const q = k(); return y < board.clientHeight + 6 ? spotAt(x / q, y / q, 26) : null; };
  function begin(e) {
    const b = e.target.closest('.stack'); if (!b || b.disabled || drag || !e.isPrimary) return; if (!open()) { refuse({}); return; }
    e.preventDefault(); const v = +b.dataset.v, [x, y] = local(e); root.setPointerCapture(e.pointerId); ghost.firstChild.src = src(v); ghost.dataset.v = ghost.lastChild.textContent = v; drag = { v, b, id: e.pointerId, x, y, sx: x, sy: y, trail: [[e.timeStamp, x, y]], moved: false, lift: 0 }; b.classList.add('pick'); sound.chip(.45);
  }
  function move(e) {
    if (!drag || e.pointerId !== drag.id) return; const [x, y] = local(e), d = drag; d.x = x; d.y = y; d.trail.push([e.timeStamp, x, y]); while (d.trail.length > 2 && e.timeStamp - d.trail[0][0] > 90) d.trail.shift();
    if (!d.moved && Math.hypot(x - d.sx, y - d.sy) > 7) { d.moved = true; ghost.style.opacity = 1; }
    if (!d.moved) return; const lift = e.pointerType === 'mouse' ? 0 : Math.min(LIFT, Math.hypot(x - d.sx, y - d.sy) * 1.2); d.gx = x; d.gy = y - lift; ghostAt(d.gx, d.gy, 1.08);
    const id = target(d.gx, d.gy); if (id !== d.over) { d.over = id; if (id) navigator.vibrate?.(4); } glow(id); label(id, d.gx, d.gy - ghost.offsetHeight * .62);
  }
  function end(e) {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; glow(null); label(null); const cancel = e.type === 'pointercancel';
    if (!d.moved) { const same = picked === d.v; root.querySelectorAll('.stack').forEach(b => b.classList.remove('pick')); picked = same || cancel ? null : d.v; if (picked) d.b.classList.add('pick'); return; }
    d.b.classList.toggle('pick', picked === d.v); const a = d.trail[0], z = d.trail.at(-1), dt = Math.max(8, e.timeStamp - a[0]), vx = (z[1] - a[1]) / dt, vy = (z[2] - a[2]) / dt, fast = Math.hypot(vx, vy);
    if (cancel) return glide(d, d.sx, d.sy, null);
    if (fast > .45 && e.timeStamp - z[0] < 60) { // px per ms: a push, carry on with friction
      let gx = d.gx + vx * 150, gy = d.gy + vy * 150; gx = Math.min(root.clientWidth - 8, Math.max(8, gx)); gy = Math.max(10, gy); const id = target(gx, gy); return id ? glide(d, gx, gy, id) : glide(d, d.sx, d.sy, null, gx, gy);
    }
    const id = target(d.gx, d.gy); id ? glide(d, d.gx, d.gy, id) : glide(d, d.sx, d.sy, null);
  }
  function glide(d, x, y, id) {
    const x0 = d.gx, y0 = d.gy, dist = Math.hypot(x - x0, y - y0), T = Math.min(420, 70 + dist * 1.5), spin = dist * .5; let start = 0; if (id) glow(id);
    const run = now => { start ||= now; const u = Math.min(1, (now - start) / T), e = 1 - (1 - u) ** 2.6; ghostAt(x0 + (x - x0) * e, y0 + (y - y0) * e, 1.08 - .5 * u * (id ? 1 : 0), spin * e * (id ? .3 : 0)); if (u < 1) return requestAnimationFrame(run); ghost.style.opacity = 0; glow(null); if (id) place(id, d.v); else sound.chip(.3); }; requestAnimationFrame(run);
  }
  root.addEventListener('pointerdown', begin); root.addEventListener('pointermove', move); root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end); root.addEventListener('contextmenu', e => e.preventDefault());
  // tap a stack, then tap the felt; also works with a keyboard for the stacks
  root.querySelectorAll('.stack').forEach(b => b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); picked = +b.dataset.v; root.querySelectorAll('.stack').forEach(q => q.classList.toggle('pick', q === b)); } }));
  board.addEventListener('pointerdown', e => { if (!open()) return; const [x, y] = local(e), id = target(x, y); if (!id) return; if (!picked) { hint(t.drag, 1600); return; } glow(id); label(id, x, y - 34); place(id, picked); setTimeout(() => { if (!drag) { glow(null); label(null); } }, 420); });
  $('#undo').onclick = () => { if (send({ type: 'undo' }).ok) sound.chip(.5); }; $('#again').onclick = () => { const r = send({ type: 'again' }); r.ok ? sound.chip(1) : refuse(r); }; $('#ready').onclick = () => { send({ type: 'ready' }); sound.knock(.3); navigator.vibrate?.(9); };
  addEventListener('resize', () => drawBets(true));

  let last = '';
  return {
    get ready() { return Promise.all([...root.querySelectorAll('img')].filter(i => i.src).map(i => i.decode?.().catch(() => {}))); },
    /** Called with my own private state only. */
    update(s) {
      const old = S; S = s; root.dataset.phase = s.phase; const staked = Object.values(s.bets).reduce((a, b) => a + b, 0), key = JSON.stringify([s.phase, s.chips, s.bets, s.ready, s.debt]);
      if (key !== last) {
        last = key; if (s.phase !== 'pay') drawBets(); $('#undo').disabled = !open() || !staked; $('#again').disabled = !open() || !s.canRepeat || staked > 0; const r = $('#ready'); r.disabled = !open(); r.classList.toggle('done', s.ready && open()); r.textContent = s.ready && open() ? t.waiting : t.ready;
        root.querySelectorAll('.stack').forEach(b => { b.disabled = s.chips < +b.dataset.v; }); if (picked > s.chips) { picked = null; root.querySelectorAll('.pick').forEach(b => b.classList.remove('pick')); }
        const slip = $('#slip'); slip.hidden = !s.debt; slip.textContent = t.debt(s.debt); if (s.debt > old.debt) hint(t.loan(s.debt - old.debt), 2600);
      }
      if (s.phase !== old.phase) {
        if (s.phase === 'close') hint(text.noMoreBets, 0); if (s.phase === 'spin') hint(t.look, 0); if (s.phase === 'result') say.classList.remove('on');
        if (s.phase === 'pay') { sweep(s.result); const n = s.net, any = s.staked > 0; hint(!any ? t.none : n > 0 ? t.won(n.toLocaleString('en-US')) : n < 0 ? t.lost((-n).toLocaleString('en-US')) : t.even, 3600); if (any) { navigator.vibrate?.(n > 0 ? [20, 60, 20, 60, 60] : 20); if (n > 0) sound.bell(); } }
        if (s.phase === 'open' && s.debt === old.debt) say.classList.remove('on');
        if (s.phase !== 'open' && drag) { drag.b.classList.remove('pick'); drag = null; ghost.style.opacity = 0; glow(null); label(null); }
      }
    },
    tick(dt) { // rolling digits
      if (shown !== S.chips) { const step = Math.max(10, Math.round(Math.abs(S.chips - shown) * dt * 7 / 10) * 10); shown = shown < S.chips ? Math.min(S.chips, shown + step) : Math.max(S.chips, shown - step); $('#chips').textContent = shown.toLocaleString('en-US'); }
      const s = open() ? t.seconds(Math.max(0, Math.ceil(S.left))) : ''; if (clock.textContent !== s) { clock.textContent = s; clock.classList.toggle('late', open() && S.left <= 5); }
    },
  };
}
