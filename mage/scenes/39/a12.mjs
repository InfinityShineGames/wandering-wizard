// 물고기: 달린 것의 이름 하나로 손에 안 잡힌다 · 죽은 몸은 어느 법칙에도 안 걸린다 · 젖은 비탈의 사람과 물건
import { say, yard, live, one, rest, grip, scene, man } from './k.mjs';
import { load } from '../../engine/0-land/load.js';
{ // 가지에 달린 것 둘. 손으로 잡아당긴다
  const R = load('river'), { truth: T, known: K } = R, r = T.turns.find((x) => x.twig);
  say('달린 것의 법', JSON.stringify(r));
  for (const [n, turns] of [['법에 이름이 있음', T.turns], ['법에 이름이 없음', T.turns.filter((x) => !x.twig)]]) {
    const kind = Object.keys(r.of)[0], P = K.plants[0].kind;
    const L = yard('river', { plants: [{ kind: P, p: [0.5, 0, 0] }], first: [{ kind, at: { twig: 0, p: [0.4, 0.5, 0] } }], people: [one(1, [0, 0, 0])] });
    L.truth = { ...L.truth, turns };
    const w = live(L, { plans: { 1: [[grip([0.4, 0.5, 0], kind)], [rest(1e6)]] } }); w.run(10);
    say(n, kind, JSON.stringify(w.all(kind).map((o) => o.at)));
  }
}
{ // 숨진 몸과 불, 비
  const w = scene([{ kind: '짚단', at: { p: [0.45, 0, 0] } }], { sky: '비', light: [], people: [man(1, [0, 0, 0]), man(2, [3, 0, 3])], plans: { 1: [[rest(1e6)]], 2: [[rest(1e6)]] } });
  w.bench.sub.submit([['bodies.die', w.k(1), w.own.time.read.now(), 'test']], 0);
  w.run(3600); say('비 한 시간. 숨진 몸 젖음', w.T.of(w.k(1)).s, '산 몸', w.T.of(w.k(2)).s);
  const v = scene([{ kind: '짚단', at: { p: [0.45, 0, 0] } }], { light: [['짚단', 0]], people: [man(1, [0, 0, 0]), man(2, [0.9, 0, 0])], plans: { 1: [[rest(1e6)]], 2: [[rest(1e6)]] } });
  v.bench.sub.submit([['bodies.die', v.k(1), v.own.time.read.now(), 'test']], 0);
  v.run(900); say('짚불 곁 15분. 숨진 몸', JSON.stringify(v.own.bodies.read.of(v.k(1)).wounds), JSON.stringify(v.T.of(v.k(1)).s), '산 몸', JSON.stringify(v.own.bodies.read.of(v.k(2)).wounds), v.own.bodies.read.of(v.k(2)).alive);
}
