// Computer players. They bet by habit and answer by common sense, with no peeking at anything a real player could not see.
const pick = a => a[Math.floor(Math.random() * a.length)];
const HABITS = {
  lucky: b => [['n' + b.lucky, 10], ['n' + b.lucky, 50], [pick(['red', 'black']), 10]],
  colour: () => { const s = pick(['red', 'black', 'odd', 'even']); return [[s, 50], [s, 50], [s, 10]]; },
  spray: () => Array.from({ length: 4 }, () => ['n' + Math.floor(Math.random() * 37), 10]),
  dozens: () => { const d = pick([1, 2, 3]); return [['dozen' + d, 50], ['dozen' + (d % 3 + 1), 10], ['col' + pick([1, 2, 3]), 10]]; },
  brave: () => [[pick(['red', 'black', 'low', 'high']), 100], [pick(['red', 'black', 'low', 'high']), 100], ['n' + Math.floor(Math.random() * 37), 50]],
};
export const GUESTS = [
  { name: '阿明', habit: 'lucky', lucky: 17 }, { name: '小魚', habit: 'spray' }, { name: '大頭', habit: 'brave' }, { name: '佩佩', habit: 'dozens' }, { name: '老王', habit: 'colour' }, { name: '阿嬤', habit: 'lucky', lucky: 8 }, { name: 'Kevin', habit: 'brave' },
  { name: '建宏', habit: 'spray' }, { name: '阿寶', habit: 'colour' }, { name: '妞妞', habit: 'dozens' }, { name: '豆花', habit: 'lucky', lucky: 3 }, { name: '阿凱', habit: 'spray' }, { name: '小玉', habit: 'colour' }, { name: '雞排', habit: 'dozens' },
];
export class Bots {
  /** Feed it the same events the stage gets. */
  constructor(room) { this.r = room; this.q = []; this.time = 0; }
  add(n) { for (const g of GUESTS.slice(0, n)) this.r.join('bot:' + g.name, g.name, { bot: true, habit: g.habit, lucky: g.lucky }); }
  on(e) {
    if (e.type === 'phase' || e.type === 'closed') this.q = []; if (e.type !== 'phase') return; const list = [...this.r.players.values()].filter(p => p.bot), g = this.r.game, say = (at, b, m) => this.q.push({ at: this.time + at, uid: b.uid, m: { t: 'play', ...m } });
    if (e.game === 'roulette' && e.phase === 'open') for (const b of list) { let at = 1 + Math.random() * 7; for (const [spot, value] of HABITS[b.habit](b)) say(at += .35 + Math.random() * 2.2, b, { type: 'bet', spot, value }); say(at + 1, b, { type: 'ready' }); }
    if (e.game === 'samebrain' && e.phase === 'ask') { const sets = g.prompt.sets, w = sets.map((_, i) => 1 / (i + 1.4)), sum = w.reduce((a, b) => a + b); for (const b of list) { let r = Math.random() * sum, i = 0; while ((r -= w[i]) > 0 && i < sets.length - 1) i++; say(3 + Math.random() * 11, b, { type: 'answer', text: pick(sets[i]) }); } }
    this.q.sort((a, b) => a.at - b.at);
  }
  tick(dt) { this.time += dt; while (this.q.length && this.q[0].at < this.time) { const a = this.q.shift(); this.r.action(a.uid, a.m); } }
}
