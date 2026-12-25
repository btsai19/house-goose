// One player's phone. Never loads any 3D.
import { openPhone } from '../net/phone.js';
import { mountShell, mountDoor } from '../phone/shell.js';
import { Sound } from '../sound.js';
import text from '../text/zh-Hant.js';

const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private window */ } } };
export default async function phone(app, { q, wire, code, onSolo }) {
  app.className = 'solo-phone'; app.dataset.state = 'playing'; app.innerHTML = '<section id="phone"></section>'; const root = app.querySelector('#phone'), sound = new Sound({ quiet: true }); let link = null, shell = null, last = 0, opened = '';
  const settled = ok => new Promise(r => { const t0 = performance.now(), i = setInterval(() => { if (ok() || performance.now() - t0 > 7000) { clearInterval(i); r(ok()); } }, 40); });
  const changed = () => { if (shell) { if (link.S.me && !link.S.me.id && !link.waiting.length && link.S.room) return out(); shell.draw(); } };
  let trying = null; // one attempt at a time: a slow one goes on in the background and a second knock joins it
  function connect(c) { if (link && opened === c) return Promise.resolve(true); if (trying?.c === c) return trying.p; const p = (async () => { await trying?.p.catch(() => {}); link?.close(); link = null; opened = ''; link = await openPhone({ wire: await wire(), code: c, onChange: () => link && changed() }); opened = link ? c : ''; return !!link; })(); trying = { c, p }; p.catch(() => {}).finally(() => { if (trying?.p === p) trying = null; }); return p; }
  const patient = (p, s) => Promise.race([p, new Promise((_, no) => setTimeout(no, s * 1000, new Error('slow line')))]);
  function enter() { const u = new URL(location.href); u.searchParams.set('r', opened); u.searchParams.delete('solo'); history.replaceState(null, '', u); shell = mountShell(root, { link, sound, onLeave: () => out() }); shell.draw(); }
  function out() { shell = null; root.innerHTML = ''; door(opened || code); }
  function door(c) { mountDoor(root, { code: c, name: store.get('hg-name') ?? '', sound, onSolo: c ? null : onSolo, async onKnock(cc, name) {
    try { if (!await patient(connect(cc), 12)) return { ok: false, why: 'room' }; } catch (e) { console.warn(e); return { ok: false, why: 'slow' }; }
    link.S.me = link.S.me?.id ? link.S.me : null; link.send({ t: 'join', name }); if (!await settled(() => !link.waiting.length && (link.S.me?.id || link.S.me?.err) && link.S.room)) return { ok: false, why: 'slow' }; if (link.S.me.err) return { ok: false, why: link.S.me.err }; store.set('hg-name', name); return { ok: true, enter };
  } }); }
  let slow = false;
  if (code) { root.dataset.screen = 'door'; root.innerHTML = `<p class="dialing" role="status">${text.link.dial}</p>`; const p = connect(code); // a reload walks straight back in
    try { if (await patient(p, 8) && link.S.me?.id) enter(); } catch (e) { console.warn(e); slow = true; p.then(ok => { if (ok && !shell && link.S.me?.id && !root.classList.contains('peek')) enter(); }, () => {}); } }
  if (!shell) door(link || slow || !code ? code : ''), (slow || !link && code) && (root.querySelector('#why').textContent = slow ? text.link.slow : text.door.noRoom);
  const frame = now => { const dt = Math.min(.25, (now - last) / 1000 || 0); last = now; if (shell) { if (shell.kind === 'roulette' || shell.kind === 'samebrain') shell.draw(); shell.tick(dt); } requestAnimationFrame(frame); }; requestAnimationFrame(frame);
  Object.assign(globalThis, { __phone: { get link() { return link; }, get shell() { return shell; } } });
}
