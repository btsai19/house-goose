// The night itself: who is here, whose chips are whose, which table is open. Runs only on the big screen.
import { RouletteTable } from '../games/roulette.js';
import { SameBrain } from '../games/samebrain.js';
import PROMPTS from '../text/prompts.zh-Hant.js';
import { TABLES, COLORS } from './tables.js';
export { TABLES, COLORS };

export const START = 1000, MAX = 14, GRACE = 25; // seconds before someone who dropped out loses the boss's chair
const NEXT = { C: 'A', A: 'B', B: 'C' }; // fridge, cask, bookcase
export const route = (from, to) => { const r = []; for (let x = from; x !== to; x = NEXT[x]) r.push(NEXT[x]); return r; };
export const WALK = { same: 3.4, door: 4.6 };
const walkTime = (from, to) => WALK.same + route(from, to).length * WALK.door;

const units = s => { const S = globalThis.Intl?.Segmenter; return S ? [...new S('zh', { granularity: 'grapheme' }).segment(s)].map(x => x.segment) : [...s]; };
export const cleanName = s => { let out = '', w = 0; for (const c of units(String(s ?? '').normalize('NFC').replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu, c => c === '\u200d' ? c : '').replace(/\s+/g, ' ').trim())) { w += /^[\x20-\x7e]$/.test(c) ? 1 : 2; if (w > 12) break; out += c; } return out.trim(); };
function badge(name, taken) { const u = units(name).filter(c => c.trim()); for (const c of [...u.slice(-1), ...u]) { const q = c.toUpperCase(); if (!taken.has(q)) return q; } for (let i = 2; ; i++) if (!taken.has(String(i))) return String(i); }

export class Room {
  /** emit(e) feeds the stage; `save(text)` stores the night so a reload can carry on. */
  constructor({ emit = () => {}, save = () => {}, code = '', rng, prompts = PROMPTS } = {}) {
    Object.assign(this, { emit, saveText: save, code, rng, prompts }); this.players = new Map(); this.byUid = new Map(); this.phase = 'door'; this.at = 'C'; this.look = null; this.left = 0; this.game = null; this.gameId = null; this.played = 0; this.last = false; this.used = []; this.counts = {}; this.time = 0; this.next = 1; this.rev = 0; this.unsaved = false; this.gains = null; this.acks = {};
  }
  // ---- people
  /** A phone knocks. The same phone, or the same name after someone dropped out, gets its old seat back. */
  join(uid, name, extra = {}) {
    name = cleanName(name); let p = this.of(uid);
    if (p) { if (name && name !== p.name && ![...this.players.values()].some(q => q !== p && q.name === name)) { p.name = name; p.char = badge(name, this.#chars(p)); this.emit({ type: 'rename', id: p.id }); } this.online(uid, true); return { ok: true, id: p.id, back: true }; }
    if (!name) return { ok: false, why: 'name' };
    const same = [...this.players.values()].find(q => q.name === name);
    if (same && (same.on || same.bot)) return { ok: false, why: 'taken' };
    if (same) { this.byUid.delete(same.uid); same.uid = uid; this.byUid.set(uid, same.id); this.online(uid, true); return { ok: true, id: same.id, back: true }; }
    if (this.players.size >= MAX) { const bot = [...this.players.values()].findLast(q => q.bot); if (!bot) return { ok: false, why: 'full' }; this.leave(bot.id); } // a real guest always beats a computer one
    const used = new Set([...this.players.values()].map(q => q.seat)); let seat = 0; while (used.has(seat)) seat++;
    p = { id: 'p' + this.next++, uid, name, char: badge(name, this.#chars()), color: COLORS[seat], seat, chips: START, debt: 0, on: true, off: 0, ...extra }; this.players.set(p.id, p); this.byUid.set(uid, p.id);
    this.emit({ type: 'join', id: p.id }); if (this.game) this.game.join(p); if (this.phase === 'door') this.#set('hall'); this.#dirty(); return { ok: true, id: p.id };
  }
  #chars(but) { return new Set([...this.players.values()].filter(q => q !== but).map(q => q.char)); }
  of(uid) { return this.players.get(this.byUid.get(uid)); }
  online(uid, on) { const p = this.of(uid); if (!p || p.on === on) return; p.on = on; p.off = 0; this.emit({ type: on ? 'back' : 'gone', id: p.id }); this.game?.online?.(); this.#dirty(); }
  leave(id) { const p = this.players.get(id); if (!p) return; this.game?.leave(id); this.players.delete(id); this.byUid.delete(p.uid); this.emit({ type: 'leave', id, seat: p.seat }); this.#dirty(); if (this.game && ![...this.players.values()].some(q => !q.bot)) this.#close(); if (!this.players.size && this.phase === 'hall') this.#set('door'); }
  /** The first guest is the boss; if they drop out for a while the next one looks after the place. */
  get boss() { const h = [...this.players.values()].filter(p => !p.bot); return (h.find(p => p.on || p.off < GRACE) ?? h[0])?.id ?? null; }
  ranking() { return [...this.players.values()].sort((a, b) => (b.chips - b.debt) - (a.chips - a.debt) || a.seat - b.seat); }
  // ---- messages from phones
  action(uid, m) {
    if (!m || typeof m !== 'object') return { ok: false, why: 'what' };
    if (m.t === 'join') return this.join(uid, m.name);
    const p = this.of(uid); if (!p) return { ok: false, why: 'who' }; const boss = p.id === this.boss;
    if (m.t === 'leave') { this.leave(p.id); return { ok: true }; }
    if (m.t === 'play') { const r = this.phase === 'table' && this.game ? this.game.action(p.id, m, boss) : { ok: false, why: 'closed' }; if (r.ok) this.#dirty(); return r; }
    if (!boss) return { ok: false, why: 'boss' };
    if (m.t === 'look') { if (this.phase !== 'hall') return { ok: false, why: 'closed' }; const t = TABLES.find(q => q.id === m.id); if (!t) return { ok: false, why: 'what' }; if (this.look !== t.id) { this.look = t.id; this.#dirty(); this.emit({ type: 'look', table: t, from: this.at, path: route(this.at, t.room) }); this.at = t.room; } return { ok: true }; }
    if (m.t === 'pick') return this.pick(m.id);
    if (m.t === 'last') { this.last = !!m.on; this.emit({ type: 'last', on: this.last }); this.#dirty(); return { ok: true }; }
    if (m.t === 'stop') { if (this.phase !== 'table') return { ok: false, why: 'closed' }; this.#stop(); return { ok: true }; }
    if (m.t === 'finish') { if (this.phase !== 'hall') return { ok: false, why: 'closed' }; this.#set('end'); return { ok: true }; }
    if (m.t === 'again') { if (this.phase !== 'end') return { ok: false, why: 'closed' }; for (const q of this.players.values()) Object.assign(q, { chips: START, debt: 0 }); this.played = 0; this.counts = {}; this.last = false; this.gains = null; this.#set('hall'); return { ok: true }; }
    if (m.t === 'kick') { const q = this.players.get(m.id); if (!q || q === p) return { ok: false, why: 'what' }; this.leave(q.id); return { ok: true }; }
    return { ok: false, why: 'what' };
  }
  pick(id) {
    const t = TABLES.find(q => q.id === id); if (this.phase !== 'hall') return { ok: false, why: 'closed' }; if (!t?.open) return { ok: false, why: 'built' }; if (this.players.size < t.min) return { ok: false, why: 'few', need: t.min - this.players.size };
    const from = this.at, path = route(from, t.room), seconds = this.look === t.id ? 2.4 : walkTime(from, t.room); this.gameId = id; this.at = t.room; this.look = null; this.before = Object.fromEntries([...this.players.values()].map(p => [p.id, p.chips - p.debt]));
    this.emit({ type: 'walk', table: t, from, path, seconds }); this.#set('walk', seconds); return { ok: true };
  }
  #set(phase, seconds = 0) { this.phase = phase; this.left = seconds; this.emit({ type: 'room', phase, seconds }); this.#dirty(); }
  #make(id) {
    const list = [...this.players.values()], emit = e => { this.#dirty(); if (e.type === 'over') return this.#close(); this.emit({ ...e, game: id }); };
    if (id === 'roulette') return new RouletteTable(list, emit, { rounds: 5, level: Math.min(2, Math.floor(this.played / 2)), ...(this.rng ? { draw: () => this.rng(37) } : {}) });
    return new SameBrain(list, emit, { prompts: this.prompts, used: this.used, first: !this.counts.samebrain, ...(this.rng ? { pick: this.rng } : {}) });
  }
  #open() { this.game = this.#make(this.gameId); this.#set('table'); this.emit({ type: 'open', game: this.gameId }); this.game.start(); }
  /** The boss calls it off: open bets go back, then everyone returns to the hall. */
  #stop() { const g = this.game; if (g.phase === 'open') for (const p of this.players.values()) while (p.order?.length) g.action(p.id, { type: 'undo' }); this.#close(); }
  #close() {
    if (!this.game) return; const id = this.gameId, g = this.game; if (id === 'roulette' && (g.phase === 'spin' || g.phase === 'result')) { g.phase = 'result'; g.left = 0; g.emit = () => {}; g.tick(1); } // a number already drawn is still paid
    this.game = null; this.gameId = null; this.played++; this.counts[id] = (this.counts[id] ?? 0) + 1; this.gains = Object.fromEntries([...this.players.values()].map(p => [p.id, p.chips - p.debt - (this.before?.[p.id] ?? START)]));
    this.emit({ type: 'closed', game: id, gains: this.gains }); this.#set(this.last ? 'end' : 'hall');
  }
  tick(dt) {
    this.time += dt; const was = this.boss; for (const p of this.players.values()) if (!p.on) p.off += dt; if (this.boss !== was) { this.emit({ type: 'boss', id: this.boss }); this.#dirty(); }
    if (this.phase === 'walk' && (this.left -= dt) <= 0) this.#open();
    if (this.phase === 'table') this.game?.tick(dt);
    if (this.unsaved && (this.wait = (this.wait ?? 0) + dt) > .5) { this.wait = 0; this.unsaved = false; this.saveText(this.save()); }
  }
  #dirty() { this.rev++; this.unsaved = true; }
  // ---- what phones are told
  pub() {
    return { phase: this.phase, left: this.phase === 'walk' ? this.left : 0, game: this.gameId, at: this.at, look: this.look, boss: this.boss, last: this.last, played: this.played, gains: this.phase === 'hall' || this.phase === 'end' ? this.gains : null,
      players: [...this.players.values()].map(p => ({ id: p.id, name: p.name, char: p.char, color: p.color, chips: p.chips, debt: p.debt, on: p.on ? 1 : 0, bot: p.bot ? 1 : 0 })) };
  }
  mine(uid) { const p = this.of(uid); return p ? { id: p.id, chips: p.chips, debt: p.debt, ...(this.phase === 'table' ? this.game?.mine(p.id, p.id === this.boss) : {}) } : null; }
  // ---- surviving a reload
  save() {
    const keep = this.game?.constructor.KEEP ?? []; return JSON.stringify({ v: 1, code: this.code, at: this.at, phase: this.phase, gameId: this.gameId, played: this.played, last: this.last, used: this.used, counts: this.counts, next: this.next, before: this.before, gains: this.gains, game: this.game?.save() ?? null, acks: this.acks, saved: Date.now(),
      players: [...this.players.values()].map(({ id, uid, name, char, color, seat, chips, debt, bot, habit, lucky, ...rest }) => ({ id, uid, name, char, color, seat, chips, debt, bot, habit, lucky, keep: Object.fromEntries(keep.map(k => [k, rest[k]])) })) });
  }
  /** Returns true when the night was picked up where it stopped. */
  load(text) {
    let s; try { s = JSON.parse(text); } catch { return false; } if (s?.v !== 1 || !s.players?.length) return false; const kept = {};
    Object.assign(this, { code: s.code, at: s.at, played: s.played, last: s.last, used: s.used, counts: s.counts, next: s.next, before: s.before, gains: s.gains, acks: s.acks ?? {} });
    for (const { keep, ...p } of s.players) { kept[p.id] = keep; this.players.set(p.id, { ...p, on: !!p.bot, off: 0 }); this.byUid.set(p.uid, p.id); this.emit({ type: 'join', id: p.id, quiet: true }); }
    if (s.phase === 'table' && s.game) { this.gameId = s.gameId; this.game = this.#make(s.gameId); this.phase = 'table'; this.emit({ type: 'room', phase: 'table', seconds: 0, resumed: true }); this.emit({ type: 'open', game: s.gameId, resumed: true }); this.game.load(s.game, kept); }
    else if (s.phase === 'walk') { this.gameId = s.gameId; this.#set('walk', 3); } else this.#set(s.phase === 'end' ? 'end' : 'hall');
    this.#dirty(); return true;
  }
}
