// 검토 76. 그릇에 고인 물이 받고 튄다: 언 물, 속에 든 것, 물의 양 열 배와 십분의 일, 무게와 열이 맞나. node scenes/76/pot.mjs
import { scene } from '../../engine/test/kit4.js';
import { tub } from '../../engine/test/kit.js';
const kinds = { 큰통: { mat: '나무', holds: 600, opens: 1, parts: tub([0.6, 0.35, 0.6], 0.03) }, 작은통: { mat: '나무', holds: 12, opens: 1, parts: tub([0.15, 0.14, 0.15], 0.01) }, 큰돌: { mat: '돌', parts: [{ block: [0, 0.2, 0], h: [0.2, 0.2, 0.2] }] }, 돌멩이: { mat: '돌', parts: [{ block: [0, 0.04, 0], h: [0.04, 0.04, 0.04] }] }, 짚: { mat: '마른풀', parts: [{ block: [0, 0.2, 0], h: [0.2, 0.2, 0.2], fill: 0.4 }] }, 토막: { mat: '나무', parts: [{ block: [0, 0.05, 0], h: [0.12, 0.05, 0.12] }] } };
const by = (name, { kg = 600, T = 20, high = 4, pot = '큰통', hit = '큰돌', inn = [], split = 1 }) => {
  const w = scene([{ kind: pot, at: { p: [0, 0, 0] } }, ...Array.from({ length: split }, () => ({ kind: '물', n: kg / split, at: { in: 0 }, s: { heat: T } })), ...inn.map((kind) => ({ kind, at: { in: 0 } })), { kind: '짚', at: { p: [1.1, 0, 0] } }, { kind: hit, at: { p: [0, high, 0] } }], { more: { kinds } }), T_ = w.own.things.read, k = w.find(pot).k, J = [], N = [];
  const ice = T_.in(k).filter((o) => o.kind === '물').map((o) => `${o.n.toFixed(1)}kg 언 열 ${(o.s.thaw ?? 0).toFixed(0)}`).join(), visc = T_.in(k).filter((o) => o.kind === '물').map((o) => T_.visc(o.k));
  for (let i = 0; i < 4; i++) { w.run(1); J.push(...w.own.blows.read.all().filter((b) => b.on === k || b.pot).map((b) => `${b.on === k ? '통' : '물'} ${b.J.toFixed(0)}J`)); }
  const W = T_.all().filter((o) => o.kind === '물'), left = W.filter((o) => o.at.in === k).reduce((s, o) => s + o.n, 0);
  console.log(`${name}: 놓을 때 물 ${ice} 묽기 ${visc}. 통에 남은 물 ${left.toFixed(2)}, 나온 덩이 ${W.filter((o) => o.at.in !== k).slice(0, 6).map((o) => `${o.n.toFixed(2)}kg ${JSON.stringify(o.at).slice(0, 60)} ${(o.s.heat ?? 0).toFixed(1)}도`).join(' / ')}, 짚 젖음 ${(w.find('짚')?.s.wet ?? 0).toFixed(3)}, 속의 것 ${inn.map((n) => (w.find(n)?.s.wet ?? 0).toFixed(3))}, 어긋난 무게 ${w.even().toExponential(1)}, 맞은 것 ${J.slice(0, 6).join(' ')}`);
};
by('여느 물', {});
by('언 물', { T: -10 });
by('뜨거운 물', { T: 90 });
by('물이 셋으로 나뉘어 담김', { split: 3 });
by('속에 토막이 뜸', { inn: ['토막'] });
by('물 십분의 일', { kg: 60 });
by('작은 통에 돌멩이', { pot: '작은통', kg: 12, hit: '돌멩이', high: 2 });
by('작은 통에 큰돌', { pot: '작은통', kg: 12, hit: '큰돌', high: 2 });
