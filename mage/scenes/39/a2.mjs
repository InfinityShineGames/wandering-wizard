// 까닭을 뒤집은 짝: 썩기 · 자라기 · 지치기 · 자면 덜 춥기 · 끓는 물 · 달군 돌
import { yard, live, one, say, rest, go, gulp, scene, man, pose, carry, grip, world, wild, ground, force } from './k.mjs';
import { load } from '../../engine/0-land/load.js';
const H = 3600, rot = (o) => +(o?.s.rot ?? 0).toFixed(4);
{ // 2 자라기: 볕을 막은 데와 한데, 겨울과 여름, 바짝 마른 땅
  const kinds = Object.keys(load('hill').known.plants.reduce((s, q) => ((s[q.kind] = 1), s), {}));
  say('포기', kinds.join(','));
  const roof = { kind: '너럭바위', at: { p: [0, 1.5, 0] } };
  for (const [n, o] of [['한데', {}], ['지붕 밑', { roof: 1 }], ['영하 15도', { cold: 1 }], ['물에 심음 30cm', { water: [[0.25, 0.25, 30], [-0.25, 0.25, 30], [0.25, -0.25, 30], [-0.25, -0.25, 30]] }], ['뒤에 잠김 30cm', { dips: [[0.25, 0.25, 30], [-0.25, 0.25, 30], [0.25, -0.25, 30], [-0.25, -0.25, 30]], flood: 1 }]]) {
    const L = yard('hill', { plants: [{ kind: '나물 포기', p: [0.2, o.water || o.dips ? -0.3 : 0, 0.2] }], grow: [{ kind: '나물', plants: [0], day: 4, wet: 4, max: 100 }], first: o.roof ? [roof] : [], people: [one(1, [-5, 0, -5])], ...o });
    L.known = { ...L.known, first: L.known.first.map((q) => (q.kind === '너럭바위' ? { ...q, kind: '큰지붕' } : q)), kinds: { ...L.known.kinds } }; L.truth = { ...L.truth, kinds: { ...L.truth.kinds } };
    L.known.kinds.큰지붕 = { mat: '나무', parts: [{ block: [0, 0.03, 0], h: [3, 0.03, 3] }, ...[[-2.9, -2.9], [2.9, -2.9], [-2.9, 2.9], [2.9, 2.9]].map(([x, z]) => ({ block: [x, -0.75, z], h: [0.08, 0.75, 0.08] }))] };
    L.truth.kinds.큰지붕 = {};
    if (o.cold) L.truth.sky.air = { day: -15, night: -15, rain: 0 };
    try {
      const w = live(L, { plans: { 1: [[rest(1e7)]] } });
      const c = w.own.ground.read.cellOf(0.2, 0.2), kg0 = w.own.ground.read.total();
      if (o.flood) for (const [x, z] of [[0.25, 0.25], [-0.25, 0.25], [0.25, -0.25], [-0.25, -0.25]]) w.bench.sub.submit([['ground.pour', w.own.ground.read.cellOf(x, z), 75, L.truth.why.rain]], 0);
      w.run(12 * H);
      const a = w.own.growth.read.all()[0];
      w.run(36 * H);
      const g = w.own.growth.read.all()[0];
      say('2 자라기 이틀', n, '나물', w.many('나물'), '산 몫 12h', +a.live.toFixed(2), '48h', +g.live.toFixed(2), 'wades', g.wades, '물', +w.own.ground.read.water(0.2, 0.2).toFixed(2), '볕가림', w.bench.from.covers([0.2, 0.3, 0.2]).toFixed(2));
    } catch (e) { say('2', n, 'ERR', e.message.slice(0, 300)); }
  }
}
