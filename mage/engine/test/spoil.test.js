// @kind 까닭을 뒤집은 짝(큰 법칙 9): 곰팡이와 세균은 옮은 만큼에서 시작해 먹은 만큼 늘고, 끓이면 죽고, 드러나면 다시 옮는다. 산 것은 스스로 막는다. 익고 누레지고 숯이 되는 것은 온도와 빠르기 하나로 간다
import test from 'node:test';
import ok from 'node:assert/strict';
import { yard, live } from './yard.js';
const DAY = 86400,
  AIR = { day: 22, night: 22, rain: 0 },
  wall = (c, h) => ({ block: c, h }),
  /* 입이 막힌 통과 트인 통. 벽과 바닥은 같다 */ box = (lid) => [wall([0, 0.01, 0], [0.2, 0.01, 0.2]), wall([-0.19, 0.12, 0], [0.01, 0.1, 0.2]), wall([0.19, 0.12, 0], [0.01, 0.1, 0.2]), wall([0, 0.12, -0.19], [0.2, 0.1, 0.01]), wall([0, 0.12, 0.19], [0.2, 0.1, 0.01]), ...(lid ? [wall([0, 0.23, 0], [0.2, 0.01, 0.2])] : [])],
  KINDS = { 닫힌통: [{ mat: '질그릇', parts: box(1) }, {}], 트인통: [{ mat: '질그릇', parts: box(0) }, {}] },
  rotOf = (w, kind) => w.all(kind).map((o) => o.s.rot ?? 0);
// 속에 든 채소가 날마다 얼마나 썩었나. boiled 끓인 것
const keep = (pot, boiled, days, then) => {
  const w = live(yard('sky', { air: AIR, kinds: KINDS, first: [{ kind: pot, at: { p: [0, 0, 0] } }, { kind: '채소', n: 1, at: { in: 0 }, s: boiled ? { set: 1, dead: 1, clean: 1 } : { dead: 1 } }] }), { plans: {} });
  const L = [];
  for (let d = 0; d < days; d++) w.run(DAY), L.push(rotOf(w, '채소')[0]);
  if (then) {
    const o = w.all('채소')[0];
    w.bench.sub.submit([['things.move', o.k, o.n, o.at, { p: [2, 0, 2] }]], 0);
    for (let d = 0; d < then; d++) w.run(DAY), L.push(rotOf(w, '채소')[0]);
  }
  return L;
};
test('끓여 봉한 것은 오래가고, 열면 다시 옮아 썩는다. 날것은 봉해도 썩고, 끓인 것도 드러나 있으면 썩는다', () => {
  const shut = keep('닫힌통', 1, 8, 4),
    say = JSON.stringify(shut);
  ok.ok(shut[7] < 1e-6 && shut[11] > 0.5, say);
  ok.ok(keep('닫힌통', 0, 5)[4] > 0.5 && keep('트인통', 1, 5)[4] > 0.5);
});
test('처음에는 모르게 늘다가 하루 이틀 사이에 확 상한다. 사흘이면 못 먹는다', () => {
  const L = keep('트인통', 0, 4),
    say = JSON.stringify(L);
  ok.ok(L[0] < 0.05 && L[2] > 0.4 && L[3] > 0.9 && L[2] - L[1] > 3 * (L[1] - L[0]), say);
});
test('데우면 죽는다: 반쯤 상한 것도 끓이면 거기서 멈췄다가 드러난 데서 다시 시작한다', () => {
  const run = (hot) => {
    const w = live(yard('sky', { air: AIR, first: [{ kind: '채소', at: { p: [0, 0, 0] }, s: { rot: 0.3, dead: 1 } }] }), { plans: {} });
    if (hot) for (let i = 0; i < 10; i++) ((o) => (w.own.things.do.turn(o.k, { heat: 95 - (o.s.heat ?? 0), core: 95 - (o.s.core ?? 0) }), w.run(60)))(w.all('채소')[0]);
    w.run(20 * 3600 - (w.own.time.read.now() % 3600));
    return rotOf(w, '채소')[0];
  };
  const [raw, hot] = [run(0), run(1)];
  ok.ok(raw > 0.8 && hot < 0.35 && hot >= 0.3, `${raw} ${hot}`);
});
test('가지에 달린 산 열매는 스스로 막고, 얼어 죽은 것과 죽은 줄기에 달린 것은 땅의 것과 똑같이 썩는다', () => {
  const run = (s, p) => {
    const w = live(yard('brook', { air: AIR, first: [{ kind: '열매나무', at: { p: [0, 0, 0] } }, { kind: '산열매', n: 1, at: p ? { p } : { twig: 0, p: [0.8, 1.6, 0] }, s }], plants: [{ kind: '열매나무', p: [0, 0, 0], of: 0, bears: ['산열매'] }], grow: [] }), { plans: {} });
    w.run(5 * DAY);
    return Math.max(...rotOf(w, '산열매'));
  };
  const [live1, dead, down] = [run({}), run({ dead: 1 }), run({ dead: 1 }, [3, 0, 3])];
  ok.equal(live1, 0);
  ok.ok(dead > 0.9 && Math.abs(dead - down) < 0.1, `${dead} ${down}`);
});
// 한 온도에 붙들어 두면 [익은 몫, 누런 만큼, 탄 몫]
const held = (kind, T, min, land = 'sky') => {
  const w = live(yard(land, { first: [{ kind, at: { p: [0, 0, 0] } }], air: AIR }), { plans: {} }),
    k = w.all(kind)[0].k;
  /* 그 온도에 온 것이면 거기서 녹는 기름은 벌써 녹았다 */ w.own.things.do.turn(k, { thaw: w.T.thaws(k).reduce((s, q) => s + (!q.ice && q.at < T ? q.J : 0), 0) / w.T.form(k).kg });
  for (let i = 0; i < min; i++) {
    const o = w.all(kind)[0];
    if (!o) return [1, 3, 1];
    w.own.things.do.turn(o.k, { heat: T - (o.s.heat ?? 0), core: T - (o.s.core ?? 0) });
    w.run(60);
  }
  const { set = 0, brown = 0, burnt = 0 } = w.all(kind)[0]?.s ?? { set: 1, brown: 3, burnt: 1 };
  return [set, brown, burnt].map((v) => Math.round(v * 1e4) / 1e4);
};
test('온도가 모자라면 안 바뀌고, 넘으면 넘은 만큼 빨리 바뀐다. 달걀은 60도 남짓에서 굳기 시작한다', () => {
  const egg = [55, 64, 70, 80, 95].map((T) => held('달걀', T, 10, 'river')[0]),
    say = JSON.stringify(egg);
  ok.ok(egg[0] === 0 && egg[1] < 0.15 && egg[2] > 0.2 && egg.every((v, i) => !i || v >= egg[i - 1]) && egg[4] > 0.95, say);
});
test('마른 나무도 불 없이 뜨거우면 겉부터 숯이 된다. 200도에서는 거의 그대로다', () => {
  const L = [200, 260, 320].map((T) => held('나뭇가지', T, 20, 'brook')[2]);
  ok.ok(L[0] < 0.01 && L[1] > L[0] && L[2] > 3 * L[1] && L[2] <= 0.8 + 1e-6, JSON.stringify(L));
});
test('따뜻했던 동안만큼 는다. 정각에 따뜻했는지는 상관없다', () => {
  /* 5도에 둔 고기를 한 시간에 몇 분씩 36도로 데운다. from 그 시각의 몇 분째부터 */ const run = (from, min) => {
    const w = live(yard('river', { start: 36060, air: { day: 5, night: 5, rain: 0 }, first: [{ kind: '물고기', at: { p: [0, 0, 0] }, s: { dead: 1 } }] }), { plans: {} });
    for (let i = 1; i <= 12 * 60; i++) {
      const o = w.all('물고기')[0],
        hot = min && (i - from + 60) % 60 < min,
        T = hot ? 36 : 5;
      w.own.things.do.turn(o.k, { heat: T - (o.s.heat ?? 0), core: T - (o.s.core ?? 0) });
      w.run(60);
    }
    return rotOf(w, '물고기')[0];
  };
  const [cold, most, few] = [run(0, 0), run(1, 58), run(58, 4)],
    say = JSON.stringify([cold, most, few]);
  ok.ok(most > 20 * few && few > cold && few < 3 * cold, say);
});
test('바뀌는 빠르기에 턱이 없다. 온도가 조금 다르면 조금 다르게 익는다', () => {
  const L = [59, 61, 63, 65, 67, 69].map((T) => held('메밀', T, 60, 'hill')[0]),
    say = JSON.stringify(L);
  ok.ok(L[0] === 0 && L.every((v, i) => !i || (v >= L[i - 1] && v - L[i - 1] < 0.2)) && L[5] > 0.35, say);
});
test('닫힌 통에서도 함께 든 것에서 옮는다. 함께 든 것이 끓인 것이면 안 옮는다', () => {
  const run = (s) => {
    const w = live(yard('sky', { air: AIR, kinds: KINDS, first: [{ kind: '닫힌통', at: { p: [0, 0, 0] } }, { kind: '채소', at: { in: 0 }, s: { set: 1, dead: 1, clean: 1 } }, { kind: '채소', at: { in: 0 }, s: { dead: 1, ...s } }] }), { plans: {} });
    w.run(2.5 * DAY);
    return Math.min(...rotOf(w, '채소'));
  };
  const [foul, clean] = [run({ rot: 0.9 }), run({ set: 1, clean: 1, rot: 0.02 })];
  ok.ok(foul > 0.05 && clean < 1e-6, `${foul} ${clean}`);
});
test('제 온도로 붙들린 것에는 볕을 다시 더하지 않는다. 그늘에서든 볕에서든 같다', () => {
  const run = (roof, hot) => {
    const w = live(yard('sky', { start: 10 * 3600, air: AIR, kinds: { 덮개: [{ mat: '돌', parts: [{ block: [0, 1.03, 0], h: [1.5, 0.03, 1.5] }, ...[-1.4, 1.4].map((x) => ({ block: [x, 0.5, 0], h: [0.05, 0.5, 1.5] }))] }, {}] }, first: [{ kind: '채소', at: { p: [0, 0, 0] }, s: { dead: 1, rot: 0.01 } }, ...(roof ? [{ kind: '덮개', at: { p: [0, 0, 0] } }] : [])] }), { plans: {} });
    for (let i = 0; i < 180; i++) {
      const o = w.all('채소')[0];
      if (hot) w.own.things.do.turn(o.k, { heat: 72 - (o.s.heat ?? 0), core: 72 - (o.s.core ?? 0), ...(o.s.clean ? { clean: -o.s.clean } : {}) });
      w.run(60);
    }
    return rotOf(w, '채소')[0] - 0.01;
  };
  const [shade, sun, warm, hot] = [run(1, 1), run(0, 1), run(1, 0), run(0, 0)],
    say = [shade, sun, warm, hot].join(' ');
  /* 붙들지 않은 것은 볕에서 더 빨리 썩는다 */ ok.ok(Math.abs(sun - shade) < 0.02 * warm && shade < 0.02 * warm && hot > 1.5 * warm, say);
});
