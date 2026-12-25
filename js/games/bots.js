// Computer players for solo testing. They bet by habit, not by knowing anything.
const pick = a => a[Math.floor(Math.random() * a.length)];
const HABITS = {
  lucky: b => [['n' + b.lucky, 10], ['n' + b.lucky, 50], [pick(['red', 'black']), 10]],
  colour: () => { const s = pick(['red', 'black', 'odd', 'even']); return [[s, 50], [s, 50], [s, 10]]; },
  spray: () => Array.from({ length: 4 }, () => ['n' + Math.floor(Math.random() * 37), 10]),
  dozens: () => { const d = pick([1, 2, 3]); return [['dozen' + d, 50], ['dozen' + (d % 3 + 1), 10], ['col' + pick([1, 2, 3]), 10]]; },
  brave: () => [[pick(['red', 'black', 'low', 'high']), 100], [pick(['red', 'black', 'low', 'high']), 100], ['n' + Math.floor(Math.random() * 37), 50]],
};
export class Bots {
  constructor(table, list) { this.t = table; this.list = list; this.q = []; }
  onPhase(phase) {
    if (phase !== 'open') { this.q = []; return; }
    this.q = this.list.flatMap(b => { let at = 1 + Math.random() * 7; return [...HABITS[b.habit](b).map(([spot, value]) => ({ at: (at += .35 + Math.random() * 2.2), id: b.id, m: { type: 'bet', spot, value } })), { at: at + 1, id: b.id, m: { type: 'ready' } }]; }).sort((a, b) => a.at - b.at);
    this.time = 0;
  }
  tick(dt) { this.time += dt; while (this.q.length && this.q[0].at < this.time) { const a = this.q.shift(); this.t.action(a.id, a.m); } }
}
