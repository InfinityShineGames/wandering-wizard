// 바람 · 산 것 · 깨짐 : 이름만 다른 쌍둥이
import { scene, man, say, rest, world, wild, ground } from './k.mjs';
import { load } from '../../engine/0-land/load.js';
const straw = { mat: '마른풀', parts: [{ block: [0, 0.1, 0], h: [0.3, 0.1, 0.2], fill: 0.05 }] };
{ // 1 바람: air 칸이 있는 짚과 없는 짚
  const sky = { start: '바람', rain: { start: 0, stop: 0, fogAfter: 0, mm: [{ of: 1, from: 1, to: 1 }] }, fog: { from: 0, to: 0, start: 0, clears: 24, stop: 0 }, wind: { start: 0, stop: 0, strong: [{ of: 1, times: 2.5 }] }, spell: { days: 8, times: [1] }, air: { day: 22, night: 12, rain: -3 } };
  const w = scene([{ kind: '짚가', at: { p: [-3, 0, 0] } }, { kind: '짚나', at: { p: [3, 0, 0] } }], { sky: '맑음', more: { kinds: { 짚가: straw, 짚나: straw }, truth: { 짚가: { rub: 0.5, air: 0.05 }, 짚나: { rub: 0.5 } }, top: { sky } } });
  w.run(3 * 3600);
  for (const n of ['짚가', '짚나']) say('1 바람', n, w.show(n), '바람', w.own.sky.read.wind());
}
{ // 2 산 것: 불 곁과 비
  const w = scene([{ kind: '짚단', at: { p: [0, 0, 0] } }, { kind: '풀가', at: { p: [0.62, 0, 0] } }, { kind: '풀나', at: { p: [-0.62, 0, 0] } }], { light: [['짚단', 0]], more: { kinds: { 풀가: straw, 풀나: straw }, truth: { 풀가: { rub: 0.5, alive: 1 }, 풀나: { rub: 0.5 } } } });
  w.run(1200); say('2 불 곁 20분. 산 표시', w.show('풀가').length, w.find('풀가')?.s, '없음', w.show('풀나').length);
  const v = scene([{ kind: '풀가', at: { p: [2, 0, 0] } }, { kind: '풀나', at: { p: [-2, 0, 0] } }], { sky: '비', more: { kinds: { 풀가: straw, 풀나: straw }, truth: { 풀가: { rub: 0.5, alive: 1 }, 풀나: { rub: 0.5 } } } });
  v.run(3600); say('2 비 한 시간 젖음. 산 표시', v.find('풀가').s, '없음', v.find('풀나').s);
}
{ // 3 깨짐: 그릇과 이름만 다른 그릇
  const { truth: B, known: K } = load('brook');
  const { cracks, ...r } = B.kinds.그릇;
  for (const h of [0.3, 1, 2, 4]) {
    const o = [];
    for (const n of ['그릇', '그릇나']) {
      const w = scene([{ kind: '돌', at: { p: [0, 0, 0] } }, { kind: n, at: { p: [0, 0.2, 0] } }], { more: { kinds: { 그릇나: K.kinds.그릇 }, truth: { 그릇나: r } } });
      const k = w.find(n).k, a = w.T.of(k).at;
      w.bench.sub.submit([['things.move', k, 1, a, { way: [[0, h + 0.2, 0]], from: w.own.time.read.now(), v: 0, end: w.own.time.read.now() + 1, q: [0, 0, 0, 1], falls: 1, go: { v: [0, 0, 0], w: [0, 0, 0] } }]], 0);
      w.run(20);
      o.push(n + ' ' + JSON.stringify(w.show(n).map((x) => x[1].p)) + w.T.all().filter((x) => x.kind === n).map((x) => x.marks?.broken ? '깨짐' : '멀쩡').join('+'));
    }
    say('3 그릇', h + 'm', o.join(' · '), 'cracks', cracks);
  }
}
{ // 4 벽: 돌 768kg 을 던져 맞힌다. stiff·tear 가 적힌 벽과 재질만 있는 벽
  const wall = { mat: '나무', parts: [{ block: [0, 1, 0], h: [1.5, 1, 0.04] }] }, big = { mat: '돌', parts: [{ block: [0, 0.4, 0], h: [0.4, 0.4, 0.4] }] };
  for (const [n, t] of [['벽가', { stiff: 2e5, tear: 9000 }], ['벽나', { stiff: 2e5, tear: 1e12 }], ['벽다', {}]]) {
    const w = scene([{ kind: n, at: { p: [0, 0, 0] } }, { kind: '큰돌', at: { p: [0, 0, 3] } }], { more: { kinds: { [n]: wall, 큰돌: big }, truth: { [n]: t }, } });
    const k = w.find('큰돌').k, a = w.T.of(k).at, N = w.own.time.read.now();
    w.bench.sub.submit([['things.move', k, 1, a, { way: [[0, 0.6, 2]], from: N, v: 0, end: N + 1, q: [0, 0, 0, 1], falls: 1, go: { v: [0, 1, -8], w: [0, 0, 0] } }]], 0);
    try { w.run(20); say('4 벽', n, JSON.stringify(w.T.all().filter((x) => x.kind === n).map((x) => [w.T.at(x.k, w.own.time.read.now()).p.map((v) => +v.toFixed(2)), x.marks, Math.round(w.T.kg(x.k))]))); } catch (e) { say('4 벽', n, 'ERR', e.message.slice(0, 200)); }
  }
}
