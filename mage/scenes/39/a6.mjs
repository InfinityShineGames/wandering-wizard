import { scene, say, man, rest, live, yard, one } from './k.mjs';
import { load } from '../../engine/0-land/load.js';
const { truth: B, known: K } = load('brook'), { truth: T } = load('hill');
{ // 그릇: 기둥 위에서 기둥을 치워 떨어뜨린다
  const { cracks, ...r } = B.kinds.그릇;
  for (const h of [1, 2, 4]) for (const n of ['그릇', '그릇나']) {
    const w = scene([{ kind: '굄', at: { p: [0, 0, 0] } }, { kind: n, at: { p: [0, h, 0] } }], { more: { kinds: { 굄: { mat: '돌', parts: [{ block: [0, h / 2, 0], h: [0.2, h / 2, 0.2] }] }, 그릇나: K.kinds.그릇 }, truth: { 그릇나: r } } });
    const o = w.find('굄'); w.run(2);
    w.bench.sub.submit([['things.move', o.k, 1, o.at, { p: [5, 0, 5], q: [0, 0, 0, 1] }]], 0);
    w.run(20);
    say('그릇', h + 'm', n, JSON.stringify(w.T.all().filter((x) => x.kind === n).map((x) => [w.T.at(x.k, w.own.time.read.now()).p.map((v) => +v.toFixed(2)), x.marks ?? '멀쩡', +w.T.kg(x.k).toFixed(2)])));
  }
}
{ // 빈 터의 공중에 처음부터 놓인 돌
  const w = scene([{ kind: '돌', at: { p: [0, 3, 0] } }]); w.run(200); say('공중의 돌 3m, 200초 뒤', JSON.stringify(w.show('돌')));
}
{ // 물에 떨어진 돌
  const k = await import('../../engine/test/kit4.js');
  const w = scene([{ kind: '굄', at: { p: [0, -1, 0] } }, { kind: '큰돌', at: { p: [0, 4, 0] } }, { kind: '짚단', at: { p: [1.2, 0, 0] } }], { ground: k.ground((x, z) => (Math.abs(x) < 1 && Math.abs(z) < 1 ? -100 : 0), (x, z) => (Math.abs(x) < 1 && Math.abs(z) < 1 ? 95 : 0)), more: { kinds: { 굄: { mat: '돌', parts: [{ block: [0, 2.5, 0], h: [0.3, 2.5, 0.3] }] }, 큰돌: { mat: '돌', parts: [{ block: [0, 0.35, 0], h: [0.35, 0.35, 0.35] }] } } } });
  w.run(2); const g0 = w.own.ground.read.total(), o = w.find('굄'); w.bench.sub.submit([['things.move', o.k, 1, o.at, { p: [5, 0, 5], q: [0, 0, 0, 1] }]], 0); w.run(30);
  say('물에 떨어진 돌', JSON.stringify(w.show('큰돌')), '물 무게 변화', w.own.ground.read.total() - g0, '짚 젖음', JSON.stringify(w.find('짚단').s));
}
{ // 화덕 표시만 뺀 화로
  const { hearth, ...r } = B.kinds.화로, { pit, ...kk } = K.kinds.화로;
  for (const n of ['화로', '화로나']) {
    const w = scene([{ kind: n, at: { p: [0, 0, 0] } }, { kind: '가지', at: { p: [pit.p[0], pit.p[1], pit.p[2]] } }], { light: [['가지', 0]], more: { kinds: { 화로나: kk }, truth: { 화로나: r } } });
    w.run(120); const f = w.fires()[0]; say('화덕 표시', n, 'W', f?.W, '바깥 1m 열', Math.round(w.bench.from.burn.warmth([1, 0.6, 0]).q));
  }
}
{ // 겪어 재는 도구의 세계와 진짜 땅: 숯 곁의 마 한 시간
  for (const [n, turns] of [['도구의 세계(turns 없음)', []], ['진짜 법', T.turns]]) {
    const { known: KH } = load('hill');
    const w = scene([{ kind: '마', at: { p: [0, 0, 0] } }, { kind: '나뭇가지', at: { p: [0.2, 0, 0] } }], { light: [], more: { kinds: KH.kinds, truth: T.kinds, top: { turns, why: { ...T.why, body: '몸이 씀' }, first: [{ s: {} }, { s: { burnt: 0.8 } }] } } });
    w.own.fire.do.light({ k: w.find('나뭇가지').k, t: w.own.time.read.now() });
    w.run(3600); say('숯 곁의 마 1시간', n, JSON.stringify(w.T.all().map((o) => [o.kind, +o.n.toFixed(2), Math.round(o.s.heat ?? 0), +(o.s.burnt ?? 0).toFixed(2), +(o.s.done ?? 0).toFixed(2)])));
  }
}
