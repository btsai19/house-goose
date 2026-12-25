// The big screen of a real party: phones join over the network.
import { openScreen } from './screen.js';
import { openNight } from './night.js';
import { openHost } from '../net/host.js';
import text from '../text/zh-Hant.js';

export default async function host(app, { q, wire }) {
  app.className = 'big'; app.innerHTML = ''; const s = await openScreen(app, { q }), night = openNight({ onEvent: (e, r) => s.stage.event(e, r) }), { room } = night; let line = null;
  s.stage.street(); s.stage.quick = true; const back = !q.has('new') && night.resume(); s.stage.quick = false; app.dataset.state = 'playing';
  const invite = () => { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('r', line.code); for (const k of ['net', 'emu']) if (q.has(k)) u.searchParams.set(k, q.get(k)); const site = u.host + u.pathname.replace(/index\.html$/, '').replace(/\/$/, ''); s.stage.invite({ url: u.href, code: line.code, site }); };
  s.parts.push(dt => { night.tick(dt); line?.tick(dt); }); s.start();
  const bar = Object.assign(document.createElement('div'), { id: 'corner', innerHTML: `<button data-b="full">${text.tv.full}</button><button data-b="mute">${text.sound.on}</button>` }); s.tv.append(bar); bar.onclick = e => { const b = e.target.closest('[data-b]')?.dataset.b; if (b === 'full') document.fullscreenElement ? document.exitFullscreen() : s.tv.requestFullscreen?.(); if (b === 'mute') e.target.textContent = s.sound.toggle() ? text.sound.on : text.sound.off; };
  s.tv.querySelector('#tap').hidden = false; addEventListener('keydown', e => { if (e.key === 'f') s.tv.requestFullscreen?.(); });
  const connect = async () => { const slow = setInterval(() => s.stage.onCaption(text.link.lost), 9000); for (let wait = 1; ; wait = Math.min(wait * 2, 20)) try { line = await openHost({ wire: await wire(), room, onLink: on => { if (!on) s.stage.onCaption(text.link.lost); } }); clearInterval(slow); return invite(); } catch (e) { console.warn('host', e); s.stage.onCaption(text.link.lost); await new Promise(r => setTimeout(r, wait * 1000)); } }; await connect();
  if (q.has('bots')) { const n = Math.min(13, +q.get('bots') || 6); let on = back; s.parts.push(() => { if (!on && [...room.players.values()].some(p => !p.bot)) { on = true; night.bots.add(n); } }); } // computer guests follow the first real one in
  Object.assign(globalThis, { __hg: { ...s, room, night, get line() { return line; }, step: globalThis.__step } });
}
