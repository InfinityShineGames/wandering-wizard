// 70-1을 다시 봄: scenes/70/raft.mjs 는 이제 사람이 뗏목에 안 실려 가서(물이 -20cm이고 뗏목이 끝까지 가기 앞에 사람이 내린다) 끝을 넘는 일이 안 일어난다. 끝 가까이에서 띄워 정말 넘는지까지 적는다
// 짝: 물이 안 흐르면 뗏목도 사람도 그대로 있어야 한다. node scenes/V/raft.mjs
import { scene, ground } from '../../engine/test/kit4.js';
import { man, rest } from '../../engine/test/kit.js';
const water = (flow) => ({ rain: '물', waters: [{ kind: '물', top: -20, ...(flow ? { flows: [0, 0, 1] } : {}), runs: Array.from({ length: 32 }, (_, j) => [j * 32 + 18, 8]) }] }),
  STREAM = { ground: { stream: { q: 3, slope: 0.0004, rough: 0.04, plain: 0.07, m2: 1e6, keep: 5, lag: 0.02, bears: { deep: 1.15, fast: 0.8, both: 0.8 } } } },
  kinds = { 뗏목: { mat: '나무', parts: [{ block: [0, 0.15, 0], h: [1.0, 0.15, 1.2] }] } };
for (const [flow, z] of [[1, 0], [1, 5], [0, 5]]) for (const dead of [0, 1]) {
  const river = ground((x) => (x > 1 && x < 5 ? -150 : 0), (x) => (x > 1 && x < 5 ? 130 : 0), water(flow)),
    w = scene([{ kind: '뗏목', at: { p: [3, -0.4, z] } }], { ground: river, more: { ...STREAM, kinds }, people: [man(1, [-3, 0, 0])], plans: { 1: [[rest(1e6)]] } }),
    b = w.find('뗏목').k, k = w.k(1), L = [];
  w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, { on: b, p: [0, 0.3, 0] }]], 0);
  if (dead) w.bench.sub.submit([['bodies.die', k, 0, '재어 봄']], 0);
  let gone = null, i = 0;
  try {
    for (; i < 40; i++) {
      const o = w.T.of(b), q = w.T.of(k);
      if (!o && gone === null) gone = i * 10;
      if (i % 4 === 0) L.push(`${i * 10}초 뗏목 ${o ? w.T.at(b, w.own.time.read.now()).p.map((v) => v.toFixed(1)) : '없음'} 사람 ${q ? w.T.at(k, w.own.time.read.now()).p.map((v) => v.toFixed(1)) : '없음'}${q?.at.on === b ? '(탐)' : ''}`);
      w.run(10);
    }
    console.log(`${flow ? '흐르는 물' : '안 흐르는 물'} z ${z} ${dead ? '숨진 이' : '산 이'}: 안 멈춤 · 뗏목이 끝을 넘은 때 ${gone ?? '안 넘음'} · 사람 ${w.T.of(k) ? '남음' : '없음'} · 몸의 장부 ${w.own.bodies.read.of(k) ? '있음' : '없음'} · 무게 어긋남 ${w.even().toExponential(1)}`);
  } catch (e) { console.log(`${flow ? '흐르는 물' : '안 흐르는 물'} z ${z} ${dead ? '숨진 이' : '산 이'}: ${i * 10}초 뒤 세계가 선다`, e.stack.split('\n').slice(0, 4).join(' | ')); }
  console.log('   ' + L.slice(0, process.argv[2] ? 99 : 4).join('\n   '));
}
