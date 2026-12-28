// 검토 70: 제출의 양(붓기 · 나눠 옮기기) · 번호를 바꾼 열매와 바람 · 뜬 것의 차례
import { scene, ground } from '../../engine/test/kit4.js';
import { steady } from '../../engine/test/skies.js';
const say = (n, f) => { try { console.log(`[${n}]`, f()); } catch (e) { console.log(`[${n}] 멈춤:`, e.message.slice(0, 220)); } };
const kg = (w, k) => w.T.in(k).reduce((s, o) => s + o.n, 0);
// 물 한 덩이를 한 제출에서 두 양동이와 땅으로 나눈다
for (const [n, a, b] of [[30, 5, 5], [30, 15, 15], [30, 11, 11], [30, 0, 30], [1e5, 5, 5], [30, 20, 5]]) say(`물 ${n} 가운데 ${a}과 ${b}를 두 양동이에`, () => {
  const w = scene([0, 1].map((x) => ({ kind: '양동이', at: { p: [x, 0, 0] } })), {}), B = w.T.all().filter((o) => o.kind === '양동이').map((o) => o.k), S = w.bench.sub;
  S.submit([['things.gain', { kind: '물', n }, { p: [3, 0.5, 0] }, '재어 봄']], 0);
  const o = w.find('물'), ops = [[a, B[0]], [b, B[1]]].filter(([m]) => m > 0).map(([m, k]) => ['things.move', o.k, m, o.at, { in: k }]);
  const before = w.T.total(), r = S.submit(ops, 0); return `${r} 담긴 ${kg(w, B[0]).toFixed(2)} ${kg(w, B[1]).toFixed(2)} 달라진 무게 ${(w.T.total() - before).toFixed(6)}`;
});
say('같은 양동이에 두 줄로 8과 8(하나로는 못 담는 양)', () => {
  const w = scene([{ kind: '양동이', at: { p: [0, 0, 0] } }], {}), b = w.find('양동이').k, S = w.bench.sub;
  S.submit([['things.gain', { kind: '물', n: 30 }, { p: [3, 0.5, 0] }, '재어 봄']], 0);
  const o = w.find('물'); return `${S.submit([['things.move', o.k, 8, o.at, { in: b }], ['things.move', o.k, 8, o.at, { in: b }]], 0)} 담긴 ${kg(w, b)}`;
});
say('두 덩이가 저마다 8씩 같은 양동이로(한 제출)', () => {
  const w = scene([{ kind: '양동이', at: { p: [0, 0, 0] } }], {}), b = w.find('양동이').k, S = w.bench.sub, L9 = w.T.cave(b).L;
  for (const x of [3, 5]) S.submit([['things.gain', { kind: '물', n: 8 }, { p: [x, 0.5, 0] }, '재어 봄']], 0);
  const O = w.T.all().filter((o) => o.kind === '물'); return `${S.submit(O.map((o) => ['things.move', o.k, 8, o.at, { in: b }]), 0)} 담긴 ${kg(w, b)} (속은 ${L9.toFixed(2)})`;
});
