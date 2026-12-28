import { scene, say, yard, live, one, rest } from './k.mjs';
import { load } from '../../engine/0-land/load.js';
import * as k4 from '../../engine/test/kit4.js';
const { truth: B, known: K } = load('brook'), { truth: T, known: KH } = load('hill');
const fling = (w, kind, p, v = [0, 0, 0]) => { const o = w.find(kind), t = w.own.time.read.now(); w.bench.sub.submit([['things.move', o.k, 1, o.at, { way: [p], from: t, v: 0, end: t + 1, q: [0, 0, 0, 1], falls: 1, go: { v, w: [0, 0, 0] } }]], 0); return o.k; };
{ // 그릇: 땅과 돌 위로 떨어뜨린다. cracks 를 뺀 쌍둥이
  const { cracks, ...r } = B.kinds.그릇;
  for (const h of [0.5, 1, 2, 4]) { const out = [];
    for (const n of ['그릇', '그릇나']) {
      const w = scene([{ kind: '너럭', at: { p: [0, 0, 0] } }, { kind: n, at: { p: [3, 0, 0] } }], { more: { kinds: { 너럭: { mat: '돌', parts: [{ block: [0, 0.1, 0], h: [0.6, 0.1, 0.6] }] }, 그릇나: K.kinds.그릇 }, truth: { 그릇나: r } } });
      const k = fling(w, n, [0, h + 0.2, 0]), Y = []; for (let i = 0; i < 6; i++) { w.run(1); const o = w.T.of(k); Y.push(o ? +w.T.at(k, w.own.time.read.now()).p[1].toFixed(2) : 'x'); }
      out.push(n + ' ' + w.T.all().filter((x) => x.kind === n).map((x) => (x.marks?.broken ? '깨짐' : '멀쩡')).join('+') + ' 높이 ' + Y.join(','));
    }
    say('그릇', h + 'm', out.join(' | '), 'cracks', cracks); }
}
{ // 물과 땅에 떨어진 돌
  const g = k4.ground((x, z) => (Math.abs(x) < 1 && Math.abs(z) < 1 ? -100 : 0), (x, z) => (Math.abs(x) < 1 && Math.abs(z) < 1 ? 95 : 0));
  const big = { mat: '돌', parts: [{ block: [0, 0.35, 0], h: [0.35, 0.35, 0.35] }] };
  const w = scene([{ kind: '큰돌', at: { p: [4, 0, 4] } }, { kind: '짚단', at: { p: [1.35, 0, 0] } }], { ground: g, more: { kinds: { 큰돌: big } } });
  const a = w.own.ground.read.water(0.2, 0.2); const k = fling(w, '큰돌', [0, 5, 0]); w.run(10);
  say('물에 떨어진 돌', JSON.stringify(w.show('큰돌')), '물 깊이', a, '→', w.own.ground.read.water(0.2, 0.2), '곁의 짚 젖음', JSON.stringify(w.find('짚단').s));
  fling(w, '큰돌', [-4, 6, 0]); const y0 = w.own.ground.read.y(-4, 0); w.run(10); say('땅에 떨어진 돌: 땅 높이', y0, '→', w.own.ground.read.y(-4, 0), JSON.stringify(w.show('큰돌')));
}
{ // 자라는 포기 위 1.5m 의 지붕. 무게만 다르다
  for (const [n, fill] of [['가벼운 지붕', 0.02], ['무거운 지붕', 0.1]]) {
    const L = yard('hill', { plants: [{ kind: '나물 포기', p: [0.2, 0, 0.2] }], grow: [{ kind: '나물', plants: [0], day: 4, wet: 4, max: 100 }], first: [{ kind: '너럭바위', at: { p: [0, 1.5, 0] } }], people: [one(1, [-5, 0, -5])] });
    L.known = { ...L.known, first: L.known.first.map((q) => ({ ...q, kind: '큰지붕' })), kinds: { ...L.known.kinds, 큰지붕: { mat: '나무', fill, parts: [{ block: [0, 0.03, 0], h: [1, 0.03, 1] }, ...[[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95]].map(([x, z]) => ({ block: [x, -0.75, z], h: [0.04, 0.75, 0.04] }))] } } };
    L.truth = { ...L.truth, kinds: { ...L.truth.kinds, 큰지붕: {} } };
    const w = live(L, { plans: { 1: [[rest(1e7)]] } }); w.run(48 * 3600); const r = w.all('큰지붕')[0];
    say('지붕 밑의 나물 이틀', n, Math.round(w.T.kg(r.k)) + 'kg', '볕가림', +w.bench.from.covers([0.2, 0.3, 0.2]).toFixed(2), '나물', w.many('나물'), '산 몫', +w.own.growth.read.all()[0].live.toFixed(2), '지붕 자리', JSON.stringify(w.T.at(r.k, w.own.time.read.now()).p));
  }
}
{ // 겪어 재는 도구의 세계와 이 땅의 법: 숯에서 몇 m 떨어진 마 두 시간
  for (const d of [0.25, 0.35, 0.45]) for (const [n, turns] of [['도구', []], ['이 땅', T.turns]]) {
    const w = scene([{ kind: '마', at: { p: [0, 0, 0] } }, { kind: '나뭇가지', at: { p: [d, 0, 0] } }], { more: { kinds: KH.kinds, truth: T.kinds, top: { turns, first: [{ s: {} }, { s: { burnt: 0.8 } }] } } });
    try { w.own.fire.do.light({ k: w.find('나뭇가지').k, t: w.own.time.read.now() }); w.run(5400); say('숯에서', d, n, JSON.stringify(w.T.all().filter((o) => o.kind !== '나뭇가지').map((o) => [o.kind, +o.n.toFixed(2), Math.round(o.s.heat ?? 0), 'done', +(o.s.done ?? 0).toFixed(2), 'burnt', +(o.s.burnt ?? 0).toFixed(2)]))); } catch (e) { say('숯에서', d, n, 'ERR', e.message.slice(0, 160)); }
  }
}
