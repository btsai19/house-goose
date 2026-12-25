// The big screen's evening: the room, its computer guests, and a memory that survives a reload.
import { Room } from '../host/room.js';
import { Bots } from '../games/bots.js';
export const KEY = 'hg-night', FRESH = 6 * 3600e3;
export function openNight({ onEvent = () => {}, remember = true, rng } = {}) {
  let bots; const room = new Room({ rng, emit: e => { try { onEvent(e, room); } catch (x) { console.error('stage', x); } bots?.on(e); } /* a slip on the stage never stops the night */, save: remember ? t => { try { localStorage.setItem(KEY, t); } catch { /* storage is full or off */ } } : undefined }); bots = new Bots(room);
  const kept = () => { try { const t = localStorage.getItem(KEY), s = t && JSON.parse(t); return s && Date.now() - s.saved < FRESH && s.players.some(p => !p.bot) ? t : null; } catch { return null; } };
  if (remember && globalThis.addEventListener) addEventListener('pagehide', () => { if (room.players.size) room.saveText(room.save()); }); // nothing done in the last half second gets lost
  return { room, bots, resume: () => { const t = remember && kept(); return !!t && room.load(t); }, forget: () => { try { localStorage.removeItem(KEY); } catch { /* nothing to forget */ } }, tick(dt) { bots.tick(dt); room.tick(dt); } };
}
