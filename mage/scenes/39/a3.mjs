import { say, rest, go, gulp, scene, man, pose, carry, world, ground, force, wild } from './k.mjs';
import { load } from '../../engine/0-land/load.js';
const { truth: B, known: K } = load('brook');
const g = (w, k = 1) => Object.fromEntries(Object.entries(w.own.bodies.read.of(w.k(k)).g).map(([n, v]) => [n, +v.toFixed(2)]));
const wide = (n) => Array.from({ length: n }, (_, i) => [i % 2 ? 6 : -6, 0, i % 2 ? 2 : -2]);
{ // 3 지치기: 짐을 지고 30분 걷기와 빈 몸
  for (const f of [0, 0.25, 0.5]) {
    const w = scene([{ kind: '짐', at: { p: [0, 0, 3] } }], { people: [man(1, [0, 0, 0])], plans: { 1: [[go(...wide(200))]] }, more: { kinds: { 짐: { mat: '돌', parts: [{ block: [0, 0.16, 0], h: [0.16, 0.16, 0.16] }], fill: f || 0.5 } } } });
    if (f) { const o = w.find('짐'); w.bench.sub.submit([['things.move', o.k, 1, o.at, { back: w.k(1) }]], 0); }
    const a = g(w); w.run(1800); const b = g(w);
    say('3 걷기 30분', '등짐 ' + Math.round(w.T.back(w.k(1)).reduce((s, o) => s + w.T.kg(o.k), 0)) + 'kg', '고단 +' + (b.tired - a.tired).toFixed(3), '허기 +' + (b.hunger - a.hunger).toFixed(3), '걷는 중', !!w.own.bodies.read.of(w.k(1)).feet);
  }
}
