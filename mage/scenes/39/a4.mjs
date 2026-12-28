// 이름만 다른 쌍둥이: 씻는 물 · 반죽의 문턱 · 솜씨의 이름 · 죽은 몸
import { yard, live, one, say, rest, force, scene, man, world } from './k.mjs';
import { load } from '../../engine/0-land/load.js';
const { truth: B, known: K } = load('hill');
{ // 1 물과 이름만 다른 물로 몸 씻기
  for (const n of ['샘물', '샘물나']) {
    const L = yard('hill', { first: [{ kind: '양동이', at: { p: [0.5, 0, 0] } }, { kind: '샘물', n: 5, at: { in: 0 } }], people: [one(1, [0, 0, 0], { body: { dirt: 60 } })] });
    L.known = { ...L.known, first: L.known.first.map((q) => (q.kind === '샘물' ? { ...q, kind: n } : q)), kinds: { ...L.known.kinds, 샘물나: { ...K.kinds.샘물, use: [] } } }; L.truth = { ...L.truth, kinds: { ...L.truth.kinds, 샘물나: B.kinds.샘물 } };
    const w = live(L, { plans: { 1: [[{ act: { do: 'join', how: 'lay', what: { p: [0.5, 0.1, 0], like: n }, to: { self: 1 }, n: 1 } }, rest(1e6)]] } });
    w.run(60); const b = w.own.bodies.read.of(w.k(1));
    say('1 씻기', n, '때', +b.g.dirt.toFixed(1), '젖음', +(w.T.of(w.k(1)).s.wet ?? 0).toFixed(3), '안 됨', JSON.stringify(w.did(1)).slice(0, 160));
  }
}
{ // 2 반죽: 메밀과 물의 몫. 문턱 0.6
  for (const f of [0.55, 0.59, 0.61, 0.79, 0.81]) {
    const L = yard('hill', { first: [{ kind: '대야', at: { p: [0.5, 0, 0] } }, { kind: '메밀', n: f, at: { in: 0 } }, { kind: '샘물', n: 1 - f, at: { in: 0 } }], people: [one(1, [0, 0, 0], { skill: { 굽기: 1 } })] });
    const w = live(L, { plans: { 1: [[force({ p: [0.5, 0.05, 0], like: '메밀' }, [0, -1, 0], 1, 3600, { with: undefined })], [rest(1e6)]] } });
    w.run(3600);
    say('2 반죽 메밀 몫', f, '반죽', w.many('반죽'), '메밀', w.many('메밀'), '물', w.many('샘물'), JSON.stringify(w.did(1)).slice(0, 120));
  }
}
{ // 3 같은 손놀림(비비기)인데 솜씨 이름이 다르다: 화관을 천 번 엮은 손과 끈
  for (const sk of [{}, { '화관 엮기': 1 }, { '끈 꼬기': 1 }]) {
    const L = yard('hill', { first: [{ kind: '억새', n: 1, at: { p: [0.5, 0, 0] } }], people: [one(1, [0, 0, 0], { skill: sk })] });
    const w = live(L, { plans: { 1: [[{ act: { do: 'force', with: null, on: { p: [0.5, 0.02, 0], like: '억새' }, dir: [1, 0, 0], size: 1 }, for: 120 }], [rest(1e6)]] } });
    w.run(130);
    say('3 억새 비비기 2분. 솜씨', JSON.stringify(sk), JSON.stringify(w.all('억새').map((o) => o.s)), '끈', w.many('끈'), '못 쓸 것', w.many('못 쓸 것'));
  }
}
{ // 4 숨진 몸 열흘과 날것
  const L = yard('hill', { first: [{ kind: '마', at: { p: [2, 0, 2] } }], people: [one(1, [0, 0, 0]), one(2, [4, 0, 4])] });
  const w = live(L, { plans: { 1: [[rest(1e7)]], 2: [[rest(1e7)]] } });
  w.bench.sub.submit([['bodies.die', w.k(1), w.own.time.read.now(), 'test']], 0);
  w.run(10 * 86400 / 10); say('4 숨진 몸 하루', JSON.stringify(w.T.of(w.k(1)).s), '산 것 아님', w.own.bodies.read.of(w.k(1)).alive, '마', JSON.stringify(w.all('마').map((o) => o.s)));
}
