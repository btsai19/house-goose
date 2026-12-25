// One device, one person: big screen above, their phone below, computer guests around the table.
import { openScreen } from './screen.js';
import { openNight } from './night.js';
import { openLocal } from '../net/local.js';
import { mountShell, mountDoor } from '../phone/shell.js';
import text from '../text/zh-Hant.js';

export default async function solo(app, { q }) {
  app.className = 'split'; app.innerHTML = `<section id="phone"></section><button id="flip" type="button" hidden>${text.phoneTab}</button>`; if (q.has('tv')) app.classList.add('tv'); app.dataset.state = 'loading';
  const root = app.querySelector('#phone'), flip = app.querySelector('#flip'), side = matchMedia('(max-height:559px) and (orientation:landscape)'), fit = () => { flip.hidden = !side.matches || q.has('tv'); if (!side.matches) app.classList.remove('flip'); }; side.addEventListener('change', fit); fit(); flip.onclick = () => app.classList.toggle('flip');
  const s = await openScreen(app, { q, phone: true }), night = openNight({ remember: false, onEvent: (e, r) => s.stage.event(e, r) }), { room, bots } = night, link = openLocal(room, 'me'); let shell = null, name = '你'; try { name = localStorage.getItem('hg-name') ?? '你'; } catch { /* private window */ }
  const guests = Math.min(13, Math.max(1, +(q.get('bots') ?? 6))), arrive = () => { const left = Array.from({ length: guests }, (_, i) => i); let t = 1.2; s.parts.push(dt => { if (!left.length) return; if ((t -= dt) < 0 && s.stage.here !== 'D' && !s.stage.busy) { t = .55; left.shift(); bots.add(guests - left.length); } }); };
  s.stage.street(); app.dataset.state = 'playing';
  const enter = () => { shell = mountShell(root, { link, sound: s.sound }); link.refresh(); shell.draw(); };
  mountDoor(root, { code: '----', name, sound: s.sound, async onKnock(_, n) { try { localStorage.setItem('hg-name', n); } catch { /* private window */ } const r = room.action('me', { t: 'join', name: n }); if (r.ok) arrive(); return { ...r, enter }; } });
  s.parts.push(dt => { night.tick(dt); link.tick(dt); if (shell) { shell.draw(); shell.tick(dt); } }); s.start();
  globalThis.__hg = { ...s, room, bots, link, get shell() { return shell; }, step: globalThis.__step };
}
