// 산 몸은 성분의 그릇이다. 들고 난 것이 맞고, 배고픔도 목마름도 힘도 거기 든 것에서 나온다
import test from 'node:test';
import ok from 'node:assert/strict';
import { man, rest, pose } from './kit.js';
import { scene } from './kit4.js';
/* 바람 없는 따뜻한 밤. 땀도 떨림도 없다 */ const CALM = { sky: { air: { day: 26, night: 26 }, wind: 0 }, more: { top: { start: 75600 } } },
  who = (x = {}, b = {}) => man(1, [0, 0, 0], { ...x, clad: [{ kind: '옷' }], body: { hunger: 20, thirst: 20, tired: 5, sleepy: 5, gut: 0, ...b } }),
  VOID = { act: { do: 'part', how: 'drop', what: { gut: 1 } } };
const lab = (x, b, { first = [], acts = [], more = {}, hours } = {}) => {
  const w = scene(first, { ...CALM, more: { ...CALM.more, ...more }, people: [who(x, b)], plans: { 1: [[pose('sit'), ...(hours ? [rest(3600 * hours), VOID] : []), ...acts, rest(1e8)]] } }),
    k = w.k(1);
  let n = 0;
  return Object.assign(w, {
    b: () => w.own.bodies.read.of(k),
    f: () => w.bench.from.flesh.now(k),
    swallow: (th) => w.bench.sub.submit([['things.gain', th, { gut: k }, '넣음']], 'x' + n++),
    /* 큰창자를 지나는 중인 것(low 2)은 볼일을 보아도 남는다 */ gut: () => w.T.gut(k).filter((o) => o.at.low !== 2).reduce((s, o) => s + w.T.kg(o.k), 0),
  });
};
/* 볼일은 오줌과 똥 둘이다 */ const LEFT = (o) => ['뒷거름', '오줌'].includes(o.kind) && o.at.gut === undefined;
const near = (a, b, e = 1e-6) => ok.ok(Math.abs(a - b) <= e, `${a} ${b}`);
test('마신 물은 몸에 남거나 오줌과 숨으로 나간다. 몸과 배와 땅과 하늘의 무게를 더하면 그대로다', () => {
  const w = lab({}, { thirst: 60 }, { first: [{ kind: '양동이', at: { p: [0, 0, 0.35] } }], hours: 6 }),
    was = w.f();
  w.swallow({ kind: '물', n: 1.5 });
  w.run(5.9 * 3600);
  /* 숨과 살로 스며 나간 것은 가만히 있는 어른이 여섯 시간에 0.2kg 안팎이다 */ const air = was.kg + 1.5 - w.f().kg - w.gut();
  ok.ok(w.b().g.thirst < 35 && w.gut() > 0.05 && w.b().g.full < 100 && air > 0.1 && air < 0.5, JSON.stringify([w.b().g, w.gut(), air]));
  w.run(0.3 * 3600);
  /* 볼일을 보면 배에 있던 만큼이 몸 밖에 있다 */ const dung = w.T.all().filter(LEFT).reduce((s, o) => s + w.T.kg(o.k), 0);
  ok.ok(dung > 0.05 && w.gut() < 0.05 && w.b().g.full < 20, JSON.stringify([dung, w.gut(), w.b().g.full]));
  ok.ok(w.even() < 1e-6);
});
test('참을 수 있는 끝을 넘은 볼일은 저절로 나오고, 그 사람은 제가 놓았을 때와 똑같이 겪는다. 짝: 덜 찼으면 배에 있고 겪은 것도 없다', () => {
  const run = (gut, acts = []) => {
      const w = lab({}, { gut }, { acts });
      w.run(5400);
      return [w.T.all().some(LEFT), w.did(1).filter((d) => d.do === 'part' && d.act.what.gut).length];
    };
  ok.deepEqual([run(100), run(40), run(40, [VOID])], [[true, 1], [false, 0], [true, 1]]);
});
test('볼일을 보면 마렵던 것이 풀린다. 곧은창자가 조금만 찼어도 그렇다. 짝: 큰창자를 지나는 중인 것은 안 마렵고 그대로 남는다', () => {
  const run = (low) => {
    const w = lab({}, {}, { acts: [rest(60), VOID] });
    w.own.things.do.gain({ kind: '뒷거름', n: 0.07, s: { heat: 37 } }, { gut: w.k(1), low }, 777);
    w.run(30);
    const full = w.b().g.full;
    w.run(120);
    return [full, w.b().g.full, w.T.gut(w.k(1)).filter((o) => o.kind === '뒷거름' && o.at.low === low).reduce((v, o) => v + w.T.kg(o.k), 0)];
  };
  const [[was, now, left], [calm, , stays]] = [run(1), run(2)];
  ok.ok(was > 4 && was < 40 && now < 1 && left < 0.002, JSON.stringify([was, now, left]));
  ok.ok(calm < 1 && stays > 0.06, JSON.stringify([calm, stays]));
});
test('굶으면 가벼워지고 힘이 준다. 넘치게 먹은 기운은 기름이 되고, 먹은 것과 태운 것과 는 것이 맞는다', () => {
  const rice = { of: { 물: 0.5, 당: 0.5 }, leak: 0, guard: 1 },
    run = (n) => {
      const w = lab({}, { hunger: 10 }, { more: { kinds: { 떡: { mat: '날것', flows: 1 } }, truth: { 떡: rice } } }),
        [e, f] = [w.fuel(1), w.f()];
      if (n) for (let i = 0; i < 4; i++) w.swallow({ kind: '떡', n: n / 4 }), w.run(3 * 3600);
      for (let i = n ? 720 : 0; i < 1440; i++) w.run(60);
      return { d: w.fuel(1) - e, fat: w.f().A.store - f.A.store, meat: w.f().A.meat - f.A.meat, kg: w.f().kg - f.kg, left: w.T.gut(w.k(1)).reduce((s, o) => s + w.T.meal(o).kcal * o.n, 0), might: w.f().might };
    },
    [none, some] = [run(0), run(2)];
  ok.ok(none.fat < 0 && none.meat < 0 && none.kg < -0.5 && none.might < 1, JSON.stringify(none));
  ok.ok(some.fat > 0.1, JSON.stringify(some));
  /* 4000kcal 이 하나도 사라지지 않는다: 두 몸이 태운 것은 같다 */ near(some.d + some.left - none.d, 4000, 60);
});
test('살이 반으로 준 몸과 물이 많이 빠진 몸은 가만히 있어도 숨이 모자라 숨진다. 짝: 그보다 덜 준 몸은 산다', () => {
  const run = (of) => {
    const w = lab(),
      { A, kg } = w.f(),
      L = w.bench.from.flesh.lives();
    w.own.things.do.turn(w.k(1), { of: Object.fromEntries(Object.entries(of({ A, kg })).map(([n, v]) => [n === 'water' ? L.sap : L[n], v])) });
    w.run(2400);
    return w.b().alive;
  };
  const thin = (x) => ({ A }) => ({ meat: -x * A.meat, water: -x * A.meat * (0.64 / 0.17) }),
    dry = (x) => ({ kg }) => ({ water: -x * kg });
  ok.deepEqual([run(thin(0.3)), run(thin(0.49)), run(dry(0.05)), run(dry(0.145))], [1, 0, 1, 0]);
});
test('여윈 살은 한 끼에 도로 붙지 않는다. 하루에 짓는 끝이 있고, 목마르면 덜 붙고, 성한 몸에는 안 붙는다', () => {
  const beans = { of: { 물: 0.05, 당: 0.55, 단백질: 0.4 }, leak: 0, guard: 1 },
    run = (thin, water) => {
      const w = lab({}, { hunger: 0, thirst: water ? 0 : 50 }, { more: { kinds: { 콩떡: { mat: '날것', flows: 1 } }, truth: { 콩떡: beans } } }),
        full = w.f().A.meat;
      /* 살이 여위면 그 살에 딸린 물도 함께 준다 */ if (thin) ((L) => w.own.things.do.turn(w.k(1), { of: { [L.meat]: -thin * full, [L.sap]: -thin * full * L.wet } }))(w.bench.from.flesh.lives());
      const was = w.f().A.meat;
      /* 살감 0.4kg. 끝이 없으면 하루에 0.02가 넘게 붙는다 */ for (let i = 0; i < 4; i++) w.swallow({ kind: '콩떡', n: 0.25 }), water && w.swallow({ kind: '물', n: 1.2 }), w.run(6 * 3600);
      return (w.f().A.meat - was) / full;
    },
    [thin, dry, whole] = [run(0.2, 1), run(0.2, 0), run(0, 1)];
  ok.ok(thin > 0.008 && thin <= 0.0151 && dry < thin * 0.8 && whole < 1e-4, JSON.stringify([thin, dry, whole]));
});
test('같은 독이면 몸의 물이 적은 몸이 그만큼 더 앓는다. 이름만 바꾼 독떡도 같다', () => {
  const run = (x, kind) => {
    const w = lab(x, {}, { more: { kinds: { 독떡: { mat: '날것', flows: 1 }, 새떡: { mat: '날것', flows: 1 } }, truth: Object.fromEntries(['독떡', '새떡'].map((n) => [n, { of: { 물: 0.5, 당: 0.496, '떫은 것': 0.004 }, leak: 0, guard: 1 }])) } });
    w.swallow({ kind, n: 0.1 });
    let most = 0;
    for (let i = 0; i < 16; i++) w.run(1800), (most = Math.max(most, w.b().sick));
    return most;
  };
  const [kid, big, name] = [run({ kg: 15, tall: 1, age: 4 }, '독떡'), run({ kg: 90, tall: 1.8 }, '독떡'), run({ kg: 15, tall: 1, age: 4 }, '새떡')];
  ok.ok(kid > 3 * big && big > 0.5, [kid, big].join());
  ok.equal(kid, name);
});
test('몸을 지나온 돌은 다시 삼켜도 배를 채운다', () => {
  const w = lab({}, {}, { first: [], more: { kinds: { 조약돌: { mat: '돌', parts: [{ block: [0, 0.01, 0], h: [0.01, 0.01, 0.01] }] } } }, hours: 46 });
  /* 곧은창자가 마려울 만큼(69mL)은 되어야 나온다. 열 개가 80mL */ w.swallow({ kind: '조약돌', n: 10 });
  const full = w.T.fed(w.k(1));
  /* 큰창자를 지나는 데 스물세 시간이 더 든다 */ w.run(46.2 * 3600);
  const s = w.find('조약돌');
  ok.ok(full > 0.01 && s.at.gut === undefined && !(s.s.spent > 0), JSON.stringify(s));
  w.bench.sub.submit([['things.move', s.k, s.n, s.at, { gut: w.k(1) }]]);
  near(w.T.fed(w.k(1)), full, 0.05);
});
test('안 삭은 것은 큰창자를 지나며 삭고 마르고, 마려움은 뛰지 않고 이어져 는다. 짝: 익으면 거의 안 남고, 모래는 그대로 나온다', () => {
  const run = (of, s = {}) => {
    const w = lab({}, {}, { more: { kinds: { 덩이: { mat: '날것', flows: 1 } }, truth: { 덩이: { of, leak: 0, guard: 1 } } } }),
      dung = () => w.T.gut(w.k(1)).filter((o) => o.kind === '뒷거름').reduce((v, o) => v + w.T.kg(o.k), 0),
      b0 = dung();
    let top = 0,
      jump = 0;
    w.swallow({ kind: '덩이', n: 0.5, s });
    for (let i = 0, was = w.b().g.full; i < 1440; i++) {
      w.run(60);
      const v = w.b().g.full;
      jump = Math.max(jump, v - was);
      top = Math.max(top, dung() - b0);
      was = v;
      ok.ok(w.even() < 1e-7);
    }
    return { top, jump, end: dung() - b0 + w.T.all().filter((o) => o.kind === '뒷거름' && o.at.gut === undefined).reduce((v, o) => v + w.T.kg(o.k), 0) };
  };
  const [raw, done, sand] = [run({ 물: 0.7, 전분: 0.3 }), run({ 물: 0.7, 전분: 0.3 }, { set: 1 }), run({ 물: 0.7, 전분: 0.25, 광물: 0.05 }, { set: 1 })];
  ok.ok(raw.top > 0.15 && raw.end < raw.top * 0.6 && done.top < 0.02 && sand.end > 0.05, JSON.stringify([raw, done, sand]));
  for (const x of [raw, done, sand]) ok.ok(x.jump < 3, JSON.stringify(x));
});
