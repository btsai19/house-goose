// The answer slip: one question, one line to write on. Flat and quick.
import text from '../text/zh-Hant.js';
const t = text.brain, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const bun = (n = 1) => `<svg class="bun" viewBox="0 0 48 40" aria-hidden="true"><path d="M4 30c0-14 9-23 20-23s20 9 20 23c0 5-4 7-20 7S4 35 4 30z"/><path d="M24 7c-2 5-7 7-12 9M24 7c0 5-1 8-2 11M24 7c2 5 6 7 11 9" fill="none"/></svg>${n > 1 ? `<b>×${n}</b>` : ''}`;

export function mountBrain(root, { play, sound, menu }) {
  root.innerHTML = `<div class="strip"><span id="q-n"></span><b id="q-clock"></b><button id="more" type="button" aria-label="${text.menu.title}"><i></i><i></i><i></i></button></div><h2 id="q"></h2><form id="slipform" autocomplete="off"><input id="answer" type="text" enterkeyhint="send" autocapitalize="off" autocorrect="off" spellcheck="false" aria-labelledby="q" placeholder="${t.type}"><button type="submit">${t.send}</button></form><div id="told" aria-live="polite"></div><div id="bosswork"></div>`;
  const $ = s => root.querySelector(s), input = $('#answer'), form = $('#slipform'), told = $('#told'), work = $('#bosswork'), clock = $('#q-clock'); $('#more').onclick = menu;
  let S = {}, last = '', n = -1, sent = '', left = 0;
  form.onsubmit = e => { e.preventDefault(); const v = input.value.trim(); if (!v || S.phase !== 'ask') return input.focus(); if (!play({ type: 'answer', text: v }).ok) return; sent = v; input.blur(); sound.knock(.4); navigator.vibrate?.(12); draw(true); };
  input.onfocus = () => { form.classList.remove('sent'); root.classList.add('typing'); setTimeout(() => { root.scrollTop = 0; scrollTo(0, 0); }, 60); }; input.onblur = () => { root.classList.remove('typing'); draw(true); };
  work.onclick = e => { const b = e.target.closest('button'); if (!b) return; sound.chip(.4); if (b.dataset.act === 'swap') play({ type: 'swap' }); if (b.dataset.act === 'judge') play({ type: 'judge', i: +b.dataset.i, yes: b.dataset.yes === '1' }); if (b.dataset.act === 'blot') play({ type: 'blot', key: b.dataset.key }); if (b.dataset.act === 'ready') { play({ type: 'ready' }); b.disabled = true; } };

  function draw(force) {
    const { phase, me, boss, players } = S, key = JSON.stringify([phase, S.n, S.ask, S.done?.length, S.steps?.length, me, boss, players]); if (!force && key === last) return; last = key; root.dataset.phase = phase;
    const mine = me?.answer || sent, ask = phase === 'ask'; $('#q-n').textContent = S.n ? t.of(S.n, S.of) : text.games.samebrain; $('#q').textContent = phase === 'rules' ? text.games.samebrain : phase === 'end' ? t.total(me?.buns ?? 0) : S.ask ?? '';
    form.hidden = !ask; form.classList.toggle('sent', ask && !!mine && document.activeElement !== input); form.querySelector('button').textContent = mine ? t.change : t.send;
    if (phase === 'rules') told.innerHTML = rules(S.duo ? 'duo' : 'samebrain') + (me?.ready ? '' : `<button class="big" type="button" id="got">${text.skip}</button>`);
    else if (ask) told.innerHTML = `<p class="soft">${t.count(S.done?.length ?? 0, players)}</p>`;
    else if (phase === 'judge') told.innerHTML = `<p class="soft">${boss ? t.judge : t.judging}</p>`;
    else if (phase === 'end') told.innerHTML = `<p class="gain">${t.prize(me?.prize ?? 0)}</p>`;
    else { const got = me?.got, no = !mine; told.innerHTML = `<p class="soft">${t.mine}</p><p class="mine">${esc(mine || '—')}</p>` + (got === null || got === undefined ? `<p class="soft">${no ? t.none : t.look}</p>` : S.duo ? `<p class="gain">${got ? t.duoYes : t.duoNo}</p>` : got ? `<p class="gain">${bun(got)}</p><p class="soft">${t.same(got)}</p>` : `<p class="soft">${no ? t.none : t.alone}</p>`); }
    work.innerHTML = !boss ? '' : ask ? `<button type="button" data-act="swap">${t.swap}</button>` : phase === 'judge' && me?.pairs ? me.pairs.map((p, i) => `<div class="pair"><p>${esc(p.t[0])}<i>／</i>${esc(p.t[1])}</p><button type="button" data-act="judge" data-i="${i}" data-yes="1"${p.yes === true ? ' class="on"' : ''}>${t.yes}</button><button type="button" data-act="judge" data-i="${i}" data-yes="0"${p.yes === false ? ' class="on"' : ''}>${t.no}</button></div>`).join('') : phase === 'score' || phase === 'reveal' ? `<ul class="answers">${(S.steps ?? []).flatMap(s => s.items).filter(i => !i.text.startsWith('█')).map(i => `<li><span>${esc(i.text)}</span><button type="button" data-act="blot" data-key="${esc(i.key)}">${t.blot}</button></li>`).join('')}</ul>` : '';
    $('#got')?.addEventListener('click', e => { play({ type: 'ready' }); e.target.disabled = true; sound.knock(.3); });
  }
  return {
    update(s) { S = s; left = s.left; if (s.n !== n || (s.phase === 'ask' && s.ask !== this.ask)) { n = s.n; this.ask = s.ask; sent = ''; input.value = s.me?.answer ?? ''; } if (s.phase !== 'ask' && document.activeElement === input) { if (!sent && input.value.trim()) sent = ''; input.blur(); } draw(); },
    /** Whatever is on the line when time runs out still counts. */
    tick(dt) { left = Math.max(0, left - dt); const ask = S.phase === 'ask', v = input.value.trim(); if (ask && left < .7 && v && v !== (S.me?.answer || sent)) { sent = v; play({ type: 'answer', text: v }); } const s = ask || S.phase === 'judge' ? String(Math.ceil(left)) : ''; if (clock.textContent !== s) { clock.textContent = s; clock.classList.toggle('late', ask && left <= 5); if (ask && left <= 5 && s !== '0' && !(S.me?.answer || sent)) navigator.vibrate?.(8); } },
  };
}
/** The rules of a table: one picture, three sentences. */
export function rules(id) {
  const slip = (x, w, hit) => `<g transform="translate(${x} ${hit ? 8 : 26})"><path d="M0 0h84v64H0z" fill="${hit ? '#f6ead0' : '#b9a88a'}"/><text x="42" y="32" dy=".36em" font-size="30" fill="#23150a" text-anchor="middle">${w}</text></g>`;
  const pic = id === 'roulette' ? `<svg viewBox="0 0 300 100" aria-hidden="true"><circle cx="62" cy="50" r="42" fill="#7a4a22"/><circle cx="62" cy="50" r="34" fill="#17120e"/>${Array.from({ length: 12 }, (_, i) => `<path d="M62 50L${62 + 33 * Math.cos(i * Math.PI / 6)} ${50 + 33 * Math.sin(i * Math.PI / 6)}A33 33 0 0 1 ${62 + 33 * Math.cos((i + 1) * Math.PI / 6)} ${50 + 33 * Math.sin((i + 1) * Math.PI / 6)}z" fill="${i % 2 ? '#c43c2d' : '#17120e'}"/>`).join('')}<circle cx="62" cy="50" r="16" fill="#e3ad4e"/><circle cx="88" cy="32" r="6" fill="#fff"/><path d="M122 50h34m-10-9l10 9-10 9" fill="none" stroke="#e3ad4e" stroke-width="5"/><rect x="176" y="18" width="44" height="64" rx="20" fill="#c43c2d"/><text x="198" y="50" dy=".36em" font-size="28" fill="#f6ead0" text-anchor="middle">17</text><text x="262" y="50" dy=".36em" font-size="34" fill="#e3ad4e" text-anchor="middle">×35</text></svg>`
    : `<svg viewBox="0 0 300 100" aria-hidden="true">${slip(2, '蛋', true)}${slip(98, '蛋', true)}${id === 'duo' ? `<text x="246" y="46" dy=".36em" font-size="44" fill="#e3ad4e" text-anchor="middle">✓</text>` : slip(212, '海膽')}<g fill="#f6ead0" stroke="#7a4a22" stroke-width="2"><path d="M30 94c0-9 6-14 14-14s14 5 14 14z"/><path d="M126 94c0-9 6-14 14-14s14 5 14 14z"/></g></svg>`;
  return `<div class="rules">${pic}<ol>${text.rules[id].map(s => `<li>${s}</li>`).join('')}</ol></div>`;
}
