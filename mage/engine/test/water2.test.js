// 물과 불 곁에서 사는 마음. 까닭이 있을 때와 없을 때를 짝으로 본다
import test from 'node:test';
import ok from 'node:assert/strict';
import { man, go } from './kit.js';
import { ground } from './kit4.js';
import { side, door } from './live.js';
import { home } from './home.js';
const body = (x) => ({ hunger: 5, thirst: 5, tired: 10, sleepy: 8, gut: 0, ...x }),
  carry = (w, key) => w.did(key).filter((d) => d.how === 'grip' && d.got.some((o) => o.like === '양동이')).length;
test('집의 물통이 비면 양동이로 길어 와 붓는다. 물까지 갈 길이 없으면 양동이를 집었다 놓기를 되풀이하지 않는다. 물통이 차 있으면 나서지 않는다', () => {
  const run = (full, shut) => {
    const w = home(
      [man(1, [0, 0, -4], { nature: { 부지런: 1 }, body: body(), at: { bed: 0 } })],
      [{ kind: '침대', at: { p: [0, 0, -5] } }, { kind: '물통', at: { p: [1.5, 0, -5] } }, { kind: '물', n: full ? 78 : 4, at: { in: 1 } }, { kind: '양동이', at: { p: [2.2, 0, -4.4] } }, ...(shut ? [...door(0, 0.01)] : [])],
      { ground: ground(() => 0, (x, z) => (z > 5 && z < 7 ? 40 : 0)) },
    );
    w.run(1500);
    const jar = w.T.all().find((o) => o.kind === '물통').k;
    return { n: w.T.all().filter((o) => o.kind === '물' && o.at.in === jar).reduce((s, o) => s + o.n, 0), took: carry(w, 1) };
  };
  const go = run(0, 0),
    shut = run(0, 1),
    full = run(1, 0);
  ok.ok(go.n > 20, JSON.stringify(go));
  ok.ok(shut.took <= 1, JSON.stringify(shut));
  ok.ok(full.took === 0, JSON.stringify(full));
});
// 화로 하나에 재 덮은 숯이 있는 집. burnt 숯이 된 만큼, ash 덮은 재(kg)
const hut = ({ live = 1, ash = 0.6, wood = 1, sky, roof = 1, out, x = {} } = {}) => {
  const Q = [0, Math.SQRT1_2, 0, Math.SQRT1_2],
    first = [
      { kind: '침대', at: { p: [0, 0, -6] } },
      { kind: '화로', at: { p: [2, 0, -5] } },
      { kind: '나뭇가지', at: { p: [1.93, 0.06, -5], q: Q }, shape: [{ block: [0, 0.02, 0], h: [0.08, 0.02, 0.08], fill: 2.6 }] },
      ...(ash ? [{ kind: '재', n: ash, at: { p: [1.93, 0.06, -5] } }] : []),
      ...(wood ? [{ kind: '나뭇가지', n: wood, at: { p: [-2, 0, -5] } }] : []),
      ...(roof ? [{ kind: '지붕널', at: { p: [0, 2.4, -5] } }, ...[-3.4, 3.4].flatMap((a) => [-7.4, -2.6].map((z) => ({ kind: '말뚝', at: { p: [a, 0, z] } })))] : []),
    ];
  /* 불씨가 곧 다할 줄로 안다 */ const w = home([man(1, [0, 0, -4], { nature: { 부지런: 1, 겁: 0.5 }, body: body(), at: { bed: 0 }, ...x })], first, {
    sky,
    ...(out ? { force: { 1: [[{ act: { do: 'pose', pose: 'stand', at: [0.9, 0, -6] } }, go(out)]] } } : {}),
    more: { kinds: { 지붕널: { mat: '나무', parts: [{ block: [0, 0.05, 0], h: [3.6, 0.05, 2.6] }] }, 말뚝: { mat: '나무', parts: [{ block: [0, 1.2, 0], h: [0.05, 1.2, 0.05] }] } }, top: { first: first.map((o) => (o.kind === '나뭇가지' && o.shape ? { s: { burnt: 0.86 } } : {})), embers: live ? [{ of: 2 }] : [] } },
  });
  w.mind(1).embers[1] = { t: 14400, until: 36600 };
  return w;
};
const flames = (w) => w.bench.from.burn.fires().filter((f) => !f.ember).length;
test('묻은 숯이 다할 때가 되면 재를 헤쳐 숯을 드러내고 땔감을 넣고 붙을 때까지 지켜본다. 숯이 죽었으면 붙었다고 여기지 않는다', () => {
  const run = (o) => {
    const w = hut(o);
    let lit = 0;
    for (let i = 0; i < 40; i++) {
      w.run(60);
      lit = Math.max(lit, flames(w));
    }
    return { lit, fed: w.did(1).filter((d) => d.how === 'lay' && d.left.some((q) => q.like === '나뭇가지')).length, m: w.mind(1).embers };
  };
  const on = run({});
  ok.equal(on.lit, 1, JSON.stringify(on));
  ok.equal(on.fed, 1);
  const dead = run({ live: 0 });
  ok.equal(dead.lit, 0);
  ok.ok(dead.fed <= 1, JSON.stringify(dead));
  const none = run({ wood: 0 });
  ok.equal(none.fed, 0);
});
test('비가 올 때 불을 지피려고 쥔 땔감을 걷을 것으로 여겨 놓았다 집었다 하지 않는다', () => {
  const w = hut({ sky: '비', wood: 3 });
  w.run(1800);
  const took = w.did(1).filter((d) => d.how === 'grip' && d.got.some((o) => o.like === '나뭇가지')).length;
  ok.ok(took >= 1 && took <= 4, String(took));
  ok.equal(flames(w), 1);
});
test('비를 맞으면 지붕 밑의 비 안 맞는 데로 가서 멈춘다. 맑은 날에는 안 간다', () => {
  for (const sky of ['비', '맑음']) {
    const w = hut({ sky, out: [0, 0, 1.5], live: 0, wood: 0 });
    let wet = 0,
      went = 0;
    for (let i = 0; i < 20; i++) {
      w.run(30);
      const p = w.at(1);
      if (i > 3 && w.bench.from.rain.at([p[0], p[1] + 1, p[2]]) > 0) wet++;
      if (w.mind(1).doing?.what === '비') went = 1;
    }
    if (sky === '비') ok.equal(wet, 0, JSON.stringify(w.at(1)));
    ok.equal(went, sky === '비' ? 1 : 0);
  }
});
test('물이 고인 데에 앉아 쉬지 않고 마른 데로 옮겨 쉰다', () => {
  const w = home([man(1, [0, 0, 0], { body: body() })], [], { ground: ground(() => 0, (x, z) => (Math.abs(x) < 1.5 && Math.abs(z) < 1.5 ? 20 : 0)) });
  w.run(300);
  const p = w.at(1);
  ok.equal(w.pose(1), 'sit');
  ok.ok(Math.max(Math.abs(p[0]), Math.abs(p[2])) > 1.4, JSON.stringify(p));
});
