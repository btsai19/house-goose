// Decides what this device is tonight: the big screen, one player's phone, or both at once for playing alone.
import config from './net/config.js';
import text from './text/zh-Hant.js';

const app = document.querySelector('#app'), q = new URLSearchParams(location.search), wide = innerWidth >= 900 && innerWidth > innerHeight;
/** Opens the line this page should use, or null when there is none. */
const wire = !config && !q.has('emu') && q.get('net') !== 'tabs' ? null : async () => q.get('net') === 'tabs' ? (await import('./net/tabs.js')).openTabs({ uid: q.get('as') ?? undefined }) : (await import('./net/firebase.js')).openFirebase({ config, emulator: q.get('emu') || undefined, fresh: q.has('fresh') });
const go = { phone: async code => (await import('./app/phone.js')).default(app, { q, wire, code, onSolo: () => go.solo() }), host: async () => (await import('./app/host.js')).default(app, { q, wire }), solo: async () => (await import('./app/solo.js')).default(app, { q }) };

function ask() { // small screens without a code
  const t = text.start; app.innerHTML = `<div id="start"><h1>${text.title}</h1><button data-go="phone">${t.phone}</button><button data-go="host">${t.screen}<small>${t.screenNote}</small></button><button data-go="solo">${t.solo}<small>${t.soloNote}</small></button><p>${text.note}</p></div>`;
  app.onclick = e => { const b = e.target.closest('[data-go]'); if (!b) return; app.onclick = null; app.innerHTML = ''; go[b.dataset.go](''); };
}
if (q.has('r') && wire) go.phone(q.get('r').toUpperCase().slice(0, 4)); else if (!wire || q.has('solo') || q.has('step') && !q.has('host')) go.solo(); else if (wire && (q.has('host') || wide)) go.host(); else ask();
