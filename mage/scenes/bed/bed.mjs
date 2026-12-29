// 침대에서 한 번 누게 하거나(on) 1m 떨어져 누고 돌아와 눕게 한(off) 뒤, 그 사람이 겪은 것과 그 다음에 제가 어디서 누나. 사용자의 물음(12-29 14:22)
import { yard, name } from '../tmp/kit.mjs';
import { pose } from '../../engine/test/kit.js';
const VOID = { act: { do: 'part', how: 'drop', what: { gut: 1 } } }, H = +(process.argv[3] ?? 14);
const go = (where) => {
  const off = where === 'off', w = yard({ n: 8, food: ['익은 마', '익은 마'], h: 20, H: 0, who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }], ...(off ? { at: {}, p: [-1.7, 0, 2] } : {}), body: { hunger: 10, thirst: 10, tired: 40, sleepy: 40, gut: 80 } }, force: { 1: [off ? [VOID] : [pose('lie'), VOID]] } });
  const R = w.own.things.read, k = w.k(1), kg = () => R.gut(k).filter((o) => o.at.low).reduce((s, o) => s + R.kg(o.k), 0), know = () => { const n = w.mind(1).know; return Object.fromEntries(Object.entries(n).filter(([q]) => q.startsWith('s')).map(([q, e]) => [q, e])); };
  const bed = R.all().find((o) => o.kind === '침대').k, b = R.at(bed, 0).p; let was = kg(), top = 0; const before = JSON.stringify(know());
  for (let s = 0; s < H * 3600; s += 30) {
    w.run(30);
    const n = kg(), p = R.at(k, w.own.time.read.now()).p, g = w.own.bodies.read.of(k).g, d = Math.hypot(p[0] - b[0], p[2] - b[2]);
    if (s < 3600) top = Math.max(top, g.cold);
    if (s === 1800) console.log(where, '반 시간 뒤: 가장 추울 때', top.toFixed(0), '침대 젖음', (R.of(bed).s.wet ?? 0).toFixed(4), '냄새', JSON.stringify(Object.fromEntries(R.all().filter((o) => ['뒷거름', '오줌'].includes(o.kind) && o.at.p).map((o) => [o.kind, w.bench.from.scents?.to?.(o.k, [p[0], p[1] + 0.3, p[2]], k) ?? '-']))).slice(0, 200), '\n   앎 앞', before.slice(0, 200), '\n   앎 뒤', JSON.stringify(know()).slice(0, 300));
    if (n < was - 0.01) console.log(where, `${(s / 3600).toFixed(1)}시간`, `${((was - n) * 1000).toFixed(0)}g`, R.pose(k), `침대에서 ${d.toFixed(1)}m`, p[1] > 0.3 && d < 1.2 ? '침대 위' : '', `추위 ${g.cold.toFixed(0)}`);
    was = n;
  }
};
for (const x of (process.argv[2] ?? 'on,off').split(',')) go(x);
