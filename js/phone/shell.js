// Everything a phone shows between and around the games: the door, the hall, the boss's list, menus and lost lines.
import { mountRoulette } from './roulette.js';
import { mountBrain, rules } from './samebrain.js';
import { play as playBets, readBets } from '../rules/roulette.js';
import { TABLES } from '../host/tables.js';
import text from '../text/zh-Hant.js';

export const PAINT = { red: ['#c43c2d', '#fff4dc'], teal: ['#1f8a86', '#fff4dc'], mustard: ['#dba63d', '#23150a'], navy: ['#2f4a94', '#fff4dc'], pink: ['#e48f9b', '#23150a'], olive: ['#7f8f35', '#17120e'], cream: ['#f0e2c0', '#23150a'], orange: ['#e2752b', '#23150a'], purple: ['#7d4a94', '#fff4dc'], black: ['#17120e', '#f2c970'], sky: ['#7cbbd6', '#17120e'], brown: ['#8a5a34', '#fff4dc'], mint: ['#93d0a5', '#17120e'], grey: ['#8d8f8c', '#17120e'] };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), num = n => n.toLocaleString('en-US');
export const badge = p => `<i class="badge" style="background:${PAINT[p.color][0]};color:${PAINT[p.color][1]}">${esc(p.char)}</i>`;
const DOTS = `<i></i><i></i><i></i>`, H = text.hall, M = text.menu;

export function mountShell(root, { link, sound, onLeave = () => {} }) {
  root.innerHTML = `<header id="bar"></header><div id="screen"></div><p id="toast" role="status"></p><p id="line" role="status" hidden></p><div id="sheet" hidden></div>`;
  const $ = s => root.querySelector(s), screen = $('#screen'), bar = $('#bar'), sheet = $('#sheet'), lineEl = $('#line'); let kind = '', view = null, key = '', picked = null, toastT = 0, wake = null, leaving = false;
  const S = link.S, me = () => S.me, room = () => S.room, isBoss = () => !!room() && room().boss === me()?.id, mine = () => room()?.players.find(p => p.id === me()?.id);
  const toast = (s, ms = 1800) => { const e = $('#toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); };
  const send = m => { const r = link.send(m); if (!r.ok) toast(r.why === 'few' ? H.need(r.need) : text.link.host); return r; };
  const names = () => room().players.toSorted((a, b) => (b.chips - b.debt) - (a.chips - a.debt));
  const row = (p, i, extra = '') => `<li${p.on ? '' : ' class="off"'}>${i !== null ? `<em>${i + 1}</em>` : ''}${badge(p)}<span>${esc(p.name)}${p.id === room().boss ? `<small>${H.boss}</small>` : ''}${p.bot ? `<small>${H.robot}</small>` : p.on ? '' : `<small>${H.away}</small>`}</span>${extra || `<b>${num(p.chips)}${p.debt ? `<small>${text.owes} ${num(p.debt)}</small>` : ''}</b>`}</li>`;

  // ---- menu and rules
  function open(html) { sheet.innerHTML = `<div class="card">${html}<button type="button" class="plain" data-act="shut">${M.close}</button></div>`; sheet.hidden = false; sheet.querySelector('button')?.focus({ preventScroll: true }); }
  const shut = () => { sheet.hidden = true; sheet.innerHTML = ''; };
  const showRules = id => open(`<h3>${text.games[id]}</h3>${rules(id === 'samebrain' && room()?.players.length === 2 ? 'duo' : id)}${id === 'roulette' ? `<table>${text.odd.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>` : ''}`);
  function menu() {
    const r = room(), g = r?.game; open(`<h3>${M.title}</h3>${g ? `<button type="button" data-act="rules" data-id="${g}">${M.rules}</button>` : ''}<button type="button" data-act="mute">${sound.on ? text.sound.on : text.sound.off}</button>${isBoss() && r.phase === 'table' ? `<button type="button" data-act="stop">${M.stop}</button>` : ''}
      <h4>${M.people}</h4><ul class="people">${names().map((p, i) => row(p, i, isBoss() && p.id !== me().id ? `<button type="button" data-act="kick" data-id="${p.id}">${M.kick}</button>` : '')).join('')}</ul>${S.local ? '' : `<button type="button" class="warn" data-act="leave">${M.leave}</button>`}`);
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const a = b.dataset.act, id = b.dataset.id; sound.unlock(); sound.chip(.4);
    if (a === 'menu') menu(); if (a === 'shut') shut(); if (a === 'rules') showRules(id); if (a === 'mute') b.textContent = sound.toggle() ? text.sound.on : text.sound.off;
    if (a === 'stop') { send({ t: 'stop' }); shut(); } if (a === 'kick') { send({ t: 'kick', id }); shut(); } if (a === 'last') send({ t: 'last', on: !room().last }); if (a === 'finish') send({ t: 'finish' }); if (a === 'again') send({ t: 'again' });
    if (a === 'leave') { if (!leaving) { leaving = true; b.textContent = M.leaveSure; setTimeout(() => { leaving = false; }, 3000); return; } leaving = false; shut(); send({ t: 'leave' }); setTimeout(onLeave, 250); }
    if (a === 'look') { picked = id; send({ t: 'look', id }); draw(true); } if (a === 'open') { const t = TABLES.find(q => q.id === picked); if (t?.open) { send({ t: 'pick', id: picked }); } }
  });
  sheet.addEventListener('click', e => { if (e.target === sheet) shut(); });

  // ---- screens
  const HALL = () => {
    const r = room(), p = mine(), n = r.players.length, boss = isBoss(), g = r.gains?.[p.id], seat = `<section class="seat">${badge(p)}<div><b>${esc(p.name)}</b><span>${text.phone.chips} ${num(p.chips)}${p.debt ? `　${text.owes} ${num(p.debt)}` : ''}</span></div>${g !== undefined && g !== null ? `<strong>${H.gain(g)}</strong>` : ''}</section>`;
    const lead = (t, o = '') => `<p class="lead">${t}${o}</p>`; if (!boss) return `${seat}<p class="lead">${H.wait(esc(r.players.find(q => q.id === r.boss)?.name ?? ''))}</p><ol class="people">${names().map((q, i) => row(q, i)).join('')}</ol>`;
    const groups = ['C', 'A', 'B'].map(k => `<section class="room" data-room="${k}"><h3>${text.rooms[k]}</h3>${TABLES.filter(t => t.room === k).sort((a, b) => !!b.open - !!a.open).map(t => { const need = t.min - n, ok = t.open && need <= 0; return `<button type="button" data-act="look" data-id="${t.id}"${ok ? '' : ' class="dark"'} aria-pressed="${picked === t.id}"><b>${text.games[t.id]}</b><small>${!t.open ? H.closed : need > 0 ? H.need(need) : text.blurb[t.id]}</small></button>`; }).join('')}</section>`).join('');
    const t = TABLES.find(q => q.id === picked), ready = t?.open && n >= t.min; return `${lead(H.youBoss, g !== undefined && g !== null ? `<strong>${H.gain(g)}</strong>` : '')}<div class="tables">${groups}</div><div class="foot"><label><input type="checkbox" data-act="last"${r.last ? ' checked' : ''}>${H.last}</label><button type="button" class="big" data-act="open"${ready ? '' : ' disabled'}>${H.open}</button></div>${r.played ? `<button type="button" class="plain" data-act="finish">${H.end}</button>` : ''}`;
  };
  const END = () => { const l = names(); return `<h2>${text.end.title}</h2><p class="lead">${text.end.first(esc(l[0]?.name))}</p><ol class="people">${l.map((q, i) => row(q, i)).join('')}</ol>${isBoss() ? `<button type="button" class="big" data-act="again">${text.end.again}</button>` : `<p class="soft">${text.end.wait}</p>`}`; };
  const WALK = () => { const id = room().game; return `<p class="lead">${text.walk(text.games[id])}</p>${rules(id === 'samebrain' && room().players.length === 2 ? 'duo' : id)}`; };

  const play = m => link.send({ t: 'play', ...m });
  /** What my chips look like right now: the last word from the big screen plus whatever I have sent since. */
  function bets() { const g = S.g, q = { chips: me().chips, order: readBets(me().order), last: readBets(me().last), ready: !!me().ready, bets: {} }; for (const b of q.order) q.bets[b.spot] = (q.bets[b.spot] ?? 0) + b.value; if (g.phase === 'open') for (const m of link.waiting) if (m.t === 'play') playBets(q, m, g.level); return q; }
  const placing = m => { const g = S.g; if (g.phase !== 'open' || link.left(g) <= .15) return { ok: false, why: 'closed' }; const r = playBets(bets(), m, g.level); if (!r.ok) return r; const s = play(m); if (s.ok) draw(); return s; };

  function draw(force) {
    const r = room(), m = me(); lineEl.hidden = S.link && S.host && !S.gone; if (!lineEl.hidden) lineEl.textContent = S.gone ? text.link.gone : !S.link ? text.link.lost : text.link.host;
    if (!r || !m?.id || !mine()) return; let want = r.phase === 'table' ? S.g?.game : r.phase; if (r.phase === 'table' && !want) return; root.style.setProperty('--mine', PAINT[mine().color][0]);
    if (want !== kind) { kind = want; view = null; key = ''; root.dataset.screen = kind; screen.className = ''; screen.scrollTop = 0; delete screen.dataset.phase; if (r.phase !== 'hall') picked = null; if (kind === 'roulette') view = mountRoulette(screen, { play: placing, sound, menu }); if (kind === 'samebrain') view = mountBrain(screen, { play, sound, menu }); if (r.phase !== 'door') { sound.knock(.4); navigator.vibrate?.(15); } }
    bar.hidden = !!view; const p = mine(), barKey = p.name + p.chips; if (!view && bar.dataset.k !== barKey) { bar.dataset.k = barKey; bar.innerHTML = `${badge(p)}<b>${esc(p.name)}</b><span>${num(p.chips)}</span><button id="more" type="button" data-act="menu" aria-label="${M.title}">${DOTS}</button>`; }
    if (kind === 'roulette') { const q = bets(), g = S.g; view.update({ ...q, debt: m.debt, net: m.net, staked: q.order.reduce((s, b) => s + b.value, 0), canRepeat: q.last.length > 0, phase: g.phase, left: link.left(g), result: g.result, history: g.history, round: g.round, rounds: g.rounds, limits: g.level }); }
    else if (kind === 'samebrain') view.update({ ...S.g, me: m, boss: isBoss(), players: r.players.filter(q => q.on).length, left: link.left(S.g) });
    else { const k = JSON.stringify([kind, r.players, r.boss, r.last, r.gains, r.played, r.game, picked]); if (force || k !== key) { key = k; const y = screen.scrollTop; screen.innerHTML = kind === 'hall' ? HALL() : kind === 'end' ? END() : kind === 'walk' ? WALK() : ''; screen.scrollTop = y; } }
  }
  // ---- the screen stays awake while you sit at a table
  const awake = async () => { try { if (!document.hidden && !wake) { wake = await navigator.wakeLock?.request('screen'); wake?.addEventListener('release', () => { wake = null; }); } } catch { /* not allowed here */ } }; document.addEventListener('visibilitychange', awake); root.addEventListener('pointerdown', () => { sound.unlock(); awake(); }, { passive: true });
  return { draw, toast, menu, tick(dt) { view?.tick(dt); }, get kind() { return kind; } };
}

/** The iron door: knock, someone looks through the slot, and it opens. */
export function mountDoor(root, { code = '', name = '', onKnock, onSolo, sound }) {
  const D = text.door; root.dataset.screen = 'door';
  root.innerHTML = `<div id="iron"><svg viewBox="0 0 300 340" aria-hidden="true"><rect width="300" height="340" fill="#1f463f"/><g fill="#2a5a51">${[18, 150, 306].map(y => `<rect x="10" y="${y}" width="280" height="16"/>`).join('')}<rect x="10" y="18" width="18" height="304"/><rect x="272" y="18" width="18" height="304"/></g><g fill="#163630">${[26, 158, 314].flatMap(y => [40, 84, 128, 172, 216, 260].map(x => `<circle cx="${x}" cy="${y}" r="4"/>`)).join('')}</g><rect x="72" y="66" width="156" height="58" rx="5" fill="#8a4a2b"/><clipPath id="hole"><rect x="80" y="74" width="140" height="42"/></clipPath><g id="slot" clip-path="url(#hole)"><rect x="80" y="74" width="140" height="42" rx="3" fill="#0d0906"/><g id="eyes"><path d="M96 74h108v42H96z" fill="#f3efe4"/><path d="M128 100h44l-22 16z" fill="#e3752b"/><g id="pupils"><circle cx="122" cy="93" r="7" fill="#17120e"/><circle cx="178" cy="93" r="7" fill="#17120e"/></g></g><rect id="lid" x="80" y="74" width="140" height="42" rx="3" fill="#6e3a21"/></g><circle cx="250" cy="236" r="11" fill="#e3ad4e"/></svg></div>
    <form id="knock" autocomplete="off">${code ? '' : `<label for="code">${D.code}</label><input id="code" inputmode="text" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="4" value="">`}<label for="name">${D.name}</label><input id="name" type="text" enterkeyhint="go" autocorrect="off" spellcheck="false" value="${esc(name)}"><button class="big" type="submit">${D.knock}</button><p id="why" role="status"></p>${onSolo ? `<button type="button" class="plain" id="solo">${D.alone}</button>` : ''}<p class="soft">${D.tidy}</p></form>`;
  const $ = s => root.querySelector(s), why = $('#why'); $('#solo')?.addEventListener('click', onSolo);
  $('#code')?.addEventListener('input', e => { const v = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); if (v !== e.target.value) e.target.value = v; if (v.length === 4) $('#name').focus(); });
  $('#knock').onsubmit = async e => {
    e.preventDefault(); sound.unlock(); const c = (code || $('#code').value).toUpperCase(), n = $('#name').value.trim(); if (c.length !== 4) { why.textContent = D.code; return $('#code').focus(); } if (!n) { why.textContent = D.bad; return $('#name').focus(); }
    document.activeElement?.blur(); why.textContent = D.wait; root.classList.add('peek'); for (let i = 0; i < 3; i++) setTimeout(() => sound.knock(.9), i * 160); const t0 = performance.now(), r = await onKnock(c, n); await new Promise(q => setTimeout(q, Math.max(0, 1500 - (performance.now() - t0))));
    if (r.ok) { why.textContent = ''; root.classList.add('open'); sound.honk(1); setTimeout(() => { root.classList.remove('peek', 'open'); r.enter(); }, 620); } else { root.classList.remove('peek'); why.textContent = { taken: D.taken, full: D.full, name: D.bad, room: D.noRoom }[r.why] ?? D.slow; }
  };
}
