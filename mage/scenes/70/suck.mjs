// 검토 70: 겉이 물을 빠는 것. 물에 담근 나무와 옷이 때의 제곱근으로 젖나, 재는 간격을 바꿔도 같나, 든 물이 나간 물과 맞나
import { scene, ground } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
const mats = { 가라앉는나무: { ...load('brook').truth.mats.나무, dens: 1300 } };
const kinds = { 토막: { mat: '가라앉는나무', parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.05] }] } };
for (const step of [60, 600]) {
  const w = scene([{ kind: '토막', at: { p: [0, -0.5, 0] } }], { ground: ground((x, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? -50 : 0), (x, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? 45 : 0)), more: { kinds, mats } }), L = [];
  for (const T of [600, 2400, 9600, 38400]) { while (w.own.time.read.now() - (w.t0 ??= w.own.time.read.now()) < T) w.run(step); L.push(`${T}초 ${(w.find('토막')?.s.wet ?? 0).toFixed(5)}`); }
  console.log(`${step}초씩 재면`, L.join(' · '), '| 무게 어긋남', w.even().toExponential(1));
}
// 물속에 줄곧 잠겨 있나: 물의 깊이와 나무의 자리, 온도를 함께
{
  const w = scene([{ kind: '토막', at: { p: [0, -0.5, 0] } }], { ground: ground((x, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? -50 : 0), (x, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? 45 : 0)), more: { kinds, mats } }), G = w.own.ground.read;
  for (let i = 0; i <= 12; i++) { const o = w.find('토막'), p = w.T.at(o.k, w.own.time.read.now()).p; console.log(`${i * 40}분 물 깊이 ${(G.water(0, 0) ?? 0).toFixed(3)}m, 나무 밑 ${p[1].toFixed(2)}, 젖은 몫 ${(o.s.wet ?? 0).toFixed(5)}, 온도 ${o.s.heat === undefined ? '공기와 같음' : o.s.heat.toFixed(1)}`); w.run(2400); }
}
