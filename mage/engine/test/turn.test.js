// 무엇이 무엇이 되나: 받은 일 · 열 · 볕 · 물기. 이름을 부르는 데는 없고 땅 자료의 몫과 받은 만큼뿐이다
import test from 'node:test';
import ok from 'node:assert/strict';
import { yard, one, live } from './yard.js';
import { load } from '../0-land/load.js';
const near = (a, b, e = 1e-6) => ok.ok(Math.abs(a - b) <= e, `${a} ${b}`);
const push = (like, dir = [0, -1, 0], p = [0, 0, 0]) => ({ act: { do: 'force', with: null, on: { p, like }, dir, size: 1 } }),
  rest = (n) => ({ act: { do: 'rest' }, for: n });
const bowl = (more = [], n = 2.4, w = 1, s) => [{ kind: '대야', at: { p: [0, 0, 0] } }, ...(n ? [{ kind: '메밀', n, at: { in: 0 }, ...(s ? { s } : {}) }] : []), ...(w ? [{ kind: '샘물', n: w, at: { in: 0 } }] : []), ...more],
  two = [one(1, [0, 0, 0.6], { dir: [0, -1], skill: { 굽기: 1 } }), one(2, [0, 0, -0.6], { skill: { 굽기: 1 } })];
// 받은 일을 바로 건넨다: 누가 무엇으로 했는지는 힘의 법칙이 정한다
const give = (w, kind, work) => {
  w.bench.sub.submit([['things.turn', w.all(kind)[0].k, { work }]], 0, '대역');
};
test('변하는 법은 앞뒤 무게가 맞고, 하는 법의 양은 그 몫 안에 든다', () => {
  for (const l of ['brook', 'hill', 'river', 'sky']) {
    const { known, truth } = load(l),
      w = live(yard(l, {})),
      kg = (k, n) => (known.kinds[k].flows ? n : n * w.T.formOf(k).kg);
    for (const r of truth.turns) {
      if (r.to) {
        const s = Object.values(r.to).reduce((a, b) => a + b, 0);
        ok.ok(s <= 1 + 1e-9 && (s > 1 - 1e-6 || truth.why[r.loss]), `${l} ${r.as}`);
        for (const k in r.to) ok.ok(known.kinds[k], k);
      }
      for (const k in r.of) ok.ok(known.kinds[k], k);
    }
  }
});
// 덩이로 섰나
const lump = (w, kind) => !!w.all(kind)[0].shape,
  FINE = { fine: 126700 };
test('빻은 것에 물이 알맞게 섞이고 치대져야 덩이로 선다. 물이 없거나 넘치거나, 안 빻았거나, 붙는 것이 안 들었으면 아무리 쳐도 아니다', () => {
  const run = (kind, n, w, J, s = FINE) => {
    const a = live(yard('hill', { first: [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind, n, at: { in: 0 }, s }, ...(w ? [{ kind: '샘물', n: w, at: { in: 0 } }] : [])] }), { plans: {} }),
      kg = a.kg();
    give(a, kind, { knead: J });
    a.run(1);
    near(a.kg(), kg);
    return lump(a, kind);
  };
  ok.equal(run('메밀', 2.4, 1, 34000), true);
  ok.equal(run('메밀', 2.4, 1, 3000), false);
  ok.equal(run('메밀', 2.4, 0, 99999), false);
  ok.equal(run('메밀', 2.4, 4, 99999), false);
  ok.equal(run('메밀', 2.4, 1, 34000, {}), false);
  /* 흙에는 점토가 들어 이겨지고, 재에는 붙는 것이 없다 */ ok.equal(run('흙', 2, 0.3, 40000, {}), true);
  ok.equal(run('재', 2, 0.3, 40000, {}), false);
});
test('엉긴 덩이는 물을 더 부어 치대면 도로 풀리고, 마르면 단단해진다', () => {
  const a = live(yard('hill', { first: bowl([], 1.2, 0.5, FINE) }), { plans: {} });
  give(a, '메밀', { knead: 20000 });
  a.run(1);
  const k = () => a.all('메밀')[0].k,
    soft = a.T.firm(k());
  /* 물이 가루의 4할인 된 반죽이다. 엄지로 누르면(2㎠에 10N, 5만 Pa) 들어간다 */ ok.ok(lump(a, '메밀') && soft < 5e4, String(soft));
  a.own.things.do.turn(k(), { sere: 0.8 });
  ok.ok(a.T.firm(k()) > 10 * soft, String(a.T.firm(k())));
  a.own.things.do.turn(k(), { sere: -a.all('메밀')[0].s.sere });
  a.bench.sub.submit([['things.gain', { kind: '샘물', n: 2 }, a.all('메밀')[0].at, '하늘이 내림']], 0);
  give(a, '메밀', { knead: 90000 });
  a.run(1);
  ok.equal(lump(a, '메밀'), false);
});
test('빻는 일은 무엇으로 했든 하나로 쌓이고, 덜어 가도 잘아진 만큼은 그대로다. 젖은 낟알은 으깨질 뿐 잘아지지 않는다', () => {
  const w = live(yard('sky', { first: [{ kind: '밀', n: 2, at: { p: [0, 0, 0] } }] }), { plans: {} }),
    size = (o) => w.T.grain(o.k);
  give(w, '밀', { crush: 100000 });
  w.run(1);
  const o = w.all('밀')[0],
    half = size(o);
  ok.ok(half < 0.001 && half > 0.0002, String(half));
  w.own.things.do.move(o.k, 1, o.at, { p: [2, 0, 0] }, 777);
  for (const x of w.all('밀')) near(size(x), half, 1e-9);
  give(w, '밀', { crush: 80000 });
  w.run(1);
  ok.ok(size(w.all('밀')[0]) < 0.00016, String(size(w.all('밀')[0])));
  const press = (wet) => {
    const a = live(yard('sky', { first: [{ kind: '밀', n: 1, at: { p: [0.6, 0, 0] }, s: { wet } }] }), { plans: {} }),
      k = a.all('밀')[0].k;
    return a.bench.from.works.loose(k).crush > 0;
  };
  ok.deepEqual([press(0), press(1)], [true, false]);
});
test('하다 만 일은 그 재료에 남아, 다음 사람이 거기서 잇는다', () => {
  const run = (P, sec) => {
    const w = live(yard('hill', { first: bowl([], 2.4, 1, FINE), people: two }), { plans: P });
    w.run(sec);
    return w;
  };
  const till = { ...push('메밀'), till: { give: 0 } },
    alone = run({ 1: [[till]] }, 4000).did(1)[0].sec,
    w = run({ 1: [[{ ...push('메밀'), for: 200 }, rest(9999)]], 2: [[rest(560), till, rest(9)]] }, 4000);
  ok.ok(alone > 400 && lump(w, '메밀'), String(alone));
  near(w.did(2).find((d) => d.do === 'force').sec, alone - 200, 0.05 * alone);
});
test('하면 손에 밴다. 서툴러도 다 치댄 것은 덩이다: 우연이 결과를 정하지 않는다', () => {
  for (const i of [1, 5, 9]) {
    const w = live(yard('hill', { first: bowl([], 2.4, 1, FINE), people: [one(i, [0, 0, 0.6], { face: 0, dir: [0, -1] })] }), { plans: { [i]: [[push('메밀'), rest(9)]] } });
    w.run(3000);
    ok.ok(w.own.bodies.read.all()[0].skill.굽기 > 0);
    ok.ok(lump(w, '메밀'));
  }
});
test('세운 통나무를 도끼로 내리치면 결을 따라 거듭 쪼개지고, 누인 것을 내리치면 짧은 도막이 난다. 날이 없으면 아무것도 안 된다', () => {
  const run = (up, tool = '도끼') => {
    const q = up ? [-0.7071067811865476, 0, 0, 0.7071067811865476] : undefined,
      p = [0, up ? 0.578 : 0, 0],
      w = live(yard('sky', { first: [{ kind: '통나무', at: { p, ...(q ? { q } : {}) } }, { kind: tool, at: { p: [0.6, 0, 0.6] } }], people: [one(1, [0, 0, 0.7], { dir: [0, -1], skill: { '장작 패기': 1 } })] }), { plans: { 1: [[{ act: { do: 'join', how: 'grip', what: { p: [0.6, 0, 0.6], like: tool }, n: 1 } }, ...Array(3).fill({ act: { do: 'force', with: { hand: 0 }, on: { p, like: '통나무' }, dir: [0, -1, 0], size: 1 }, till: { give: 0 }, for: 3000 }), rest(9)]] } }),
      kg = w.kg();
    w.run(9100);
    near(w.kg(), kg, 1e-5);
    return [w.many('통나무') > 3, w.many('장작') === 0, w.all('통나무').every((o) => o.shape && Math.max(...o.shape[0].plate ? [o.shape[0].a] : [0]) > 0.5), w.many('통나무')];
  };
  /* 긴 채로 여럿이 된다 */ ok.deepEqual(run(1).slice(0, 3), [true, true, true]);
  ok.ok(run(0)[3] > 1 && !run(0)[2]);
  ok.equal(run(1, '그릇')[3], 1);
});
test('맷돌을 맨손으로 돌리면 그 위의 밀이 갈린다. 둘이 돌리면 절반이다. 내리누르거나, 밀만 비비거나, 위에 없으면 안 갈린다', () => {
  const run = ({ n = 1, dir = [1, 0, 0], on = '맷돌', x = 0 } = {}) => {
    const top = [x, x ? 0 : 0.9, 0.37],
      L = [one(1, [x, 0, 1], { dir: [0, -1], skill: { 빻기: 1 } }), one(2, [0.6, 0, 0.9], { dir: [0, -1], skill: { 빻기: 1 } })].slice(0, n),
      push = (at) => ({ act: { do: 'force', with: null, on: on === '맷돌' ? { p: [0, 0, 0], like: on, at } : { p: top, like: on }, dir, size: 1 }, till: { give: 0 }, for: 9000 }),
      w = live(yard('sky', { first: [{ kind: '맷돌', at: { p: [0, 0, 0] } }, { kind: '밀', n: 1, at: { p: top } }], people: L }), { plans: { 1: [[push([0, 0.9, 0.5]), rest(9)]], 2: [[push([0.3, 0.9, 0.4]), rest(9)]] } }),
      kg = w.kg();
    w.run(6000);
    near(w.kg(), kg, 1e-5);
    return [w.T.grain(w.all('밀')[0].k) * 1000, ...L.map((q) => w.did(q.key).find((d) => d.do === 'force').sec)];
  };
  const [flour, a] = run(),
    [both, b, c] = run({ n: 2 });
  /* 알갱이(mm). 돌로 간 가루는 0.15 */ near(flour, 0.15, 0.001);
  near(both, 0.15, 0.001);
  ok.equal(b, c);
  near(b, a / 2, 0.03 * a);
  near(run({ dir: [0, -1, 0] })[0], 3, 0.1);
  near(run({ on: '밀' })[0], 3, 0.1);
  near(run({ x: 2 })[0], 3, 0.1);
});
test('두 손으로 비비는 억새는 그 자리에서 꼬인다. 같은 힘으로 민 걸상은 밀려난다', () => {
  const run = (kind) => {
    const w = live(yard(kind === '걸상' ? 'sky' : 'brook', { first: [{ kind, at: { p: [0, 0, 0] } }], people: [one(1, [0, 0, 0.7], { dir: [0, -1], skill: { '끈 꼬기': 1 } })] }), { plans: { 1: [[{ ...push(kind, [0, 0, -1]), for: 60 }, rest(9)]] } });
    w.run(70);
    const o = w.all(kind)[0];
    return [w.T.at(o.k, 0).p[2] < -0.1, Object.entries(o.s.work ?? {}).some(([n, v]) => n.startsWith('twist:') && v > 500)];
  };
  ok.deepEqual(run('억새'), [false, true]);
  ok.deepEqual(run('걸상'), [true, false]);
});
// 화로 위의 솥. 땔감은 간밤의 숯 위에 길이대로 밀어 넣는다. 뜨거움은 불의 법칙이 준다
const stove = (more, fuel = 1) => [{ kind: '화로', at: { p: [0, 0, 0] } }, { kind: '솥', at: { p: [-0.065, 0.619, 0] } }, ...more, ...(fuel ? [{ kind: '나뭇가지', n: fuel, at: { p: [-0.25, 0.08, 0], q: [0, 0.7071067811865476, 0, 0.7071067811865476] } }] : [])];
/* 바람 없는 날이다. 드러난 물낯과 솥의 겉이 바람에 열을 뺏기므로, 바람 부는 한데서는 이 불로 안 끓는다 */ const CALM = { sky: { wind: 0.3 } };
test('불 위의 마는 이름을 그대로 두고 익는다. 오래 두면 검게 타고, 불이 없으면 날것 그대로다. 준 무게는 김이다', () => {
  const run = (sec, lit, fuel) => {
    const w = live(yard('brook', { bare: 1, ...CALM, first: stove([{ kind: '마', n: 4, at: { in: 1 } }], fuel) }), { plans: {}, lit }),
      kg = w.kg();
    w.run(sec);
    near(w.kg(), kg, 1e-5);
    const o = w.all('마')[0];
    return { ...o.s, n: o.n, kg: w.T.kg(o.k) };
  };
  const raw = run(3600, 0),
    /* 솥이 통째로 데워지므로(1도에 2.2kJ이던 것이 6.2kJ) 그만큼 늦고 땔감이 더 든다 */ done = run(6600, 1),
    /* 물이 다 김으로 나간 뒤라야 100도를 넘어 탄다. 김이 열을 가져가는 만큼 땔감이 더 든다(가지 셋이던 것이 여섯) */ black = run(18000, 1, 6);
  ok.ok(raw.n === 4 && !raw.set && raw.kg > 1.99, JSON.stringify(raw));
  ok.ok(done.n === 4 && done.set > 0.99 && done.kg < 1.75 && done.kg > 1.3, JSON.stringify(done));
  ok.ok(black.brown > 2.9 && black.kg < done.kg, JSON.stringify(black));
});
// 숯(다 탄 가지 넷)에서 d m 떨어진 데에 마 하나
const beside = (d, n = 4) => {
  const w = live(yard('brook', { bare: 1, first: [{ kind: '마', at: { p: [0, 0, 0] } }, { kind: '나뭇가지', n, s: { burnt: 0.895 }, at: { p: [0.118 + d, 0, 0] } }] }), { plans: {}, lit: 1 });
  w.own.fire.do.light({ k: w.all('나뭇가지')[0].k, t: w.own.time.read.now(), ember: 1, W: 0 });
  return w;
};
test('숯 곁의 마: 붙여 두면 속이 익는 사이에 겉이 타고, 조금 떼어 두면 겉이 타기 전에 속까지 익고, 한 뼘 밖이면 날것이다', () => {
  /* [속이 다 익은 때(분), 그때 겉이 탄 만큼, 누레진 만큼] */ const run = (d, n) => {
    const w = beside(d, n);
    for (let i = 5; i <= 60; i += 5) {
      w.run(300);
      const s = w.all('마')[0]?.s;
      if (!s || s.set > 0.9) return [i, s?.burnt ?? 0, s?.brown ?? 0];
    }
    return [Infinity, 0, 0];
  };
  const [hot, near, far, out] = [0.001, 0.03, 0.05, 0.2].map((d) => run(d)),
    say = JSON.stringify([hot, near, far, out]);
  ok.ok(hot[1] > 0 && hot[2] === 3, say);
  ok.ok(near[0] <= 30 && near[1] === 0 && near[2] < 1, say);
  ok.ok(far[0] > near[0] && far[0] <= 60 && far[1] === 0, say);
  ok.equal(out[0], Infinity);
  /* 숯이 적으면 같은 데서도 늦거나 안 익는다 */ ok.ok(run(0.05, 1)[0] > far[0]);
});
test('같은 불 곁에서 두꺼운 것일수록 늦게 속까지 익는다. 물이 남은 동안은 속도 100도를 못 넘는다', () => {
  const dough = (h) => [{ mat: '날것', parts: [{ block: [0, h, 0], h: [h, h, 0.12] }], fill: 1 }, { of: { 물: 0.45, 전분: 0.45, 단백질: 0.05, 섬유: 0.04, 광물: 0.01 }, guard: 0.1, leak: 0.1 }],
    done = (h) => {
      const w = live(yard('brook', { bare: 1, kinds: { 덩이: dough(h) }, first: [{ kind: '덩이', at: { p: [0, 0, 0] } }, { kind: '나뭇가지', n: 4, s: { burnt: 0.895 }, at: { p: [h + 0.1, 0, 0] } }] }), { plans: {}, lit: 1 });
      w.own.fire.do.light({ k: w.all('나뭇가지')[0].k, t: w.own.time.read.now(), ember: 1, W: 0 });
      for (let i = 1; i < 24; i++) {
        w.run(300);
        const { s } = w.all('덩이')[0] ?? { s: {} };
        ok.ok(!((s.sere ?? 0) < 0.9) || !(s.core > 100.01), JSON.stringify(s));
        if (s.set > 0.9) return i;
      }
      return Infinity;
    },
    L = [0.012, 0.024, 0.04].map(done);
  ok.ok(L[0] <= L[1] && L[1] < L[2] && L[0] < Infinity, L.join());
});
test('불에서 멀어질수록 받는 열이 이어져 줄고, 포갠 땔감은 많을수록 세다', () => {
  const q = (d, n) => {
      const w = beside(d, n),
        k = w.all('마')[0].k;
      w.run(60);
      return w.bench.from.burn.warmth(w.T.at(k, 0).p, w.T.form(k).reach, k, w.T.boxes(k, 0)).q;
    },
    L = Array.from({ length: 25 }, (_, i) => q(0.01 + i * 0.01));
  /* 불에 다 싸인 데에서는 더 가까이 가도 같다 */ L.forEach((v, i) => i && ok.ok((v < L[i - 1] || (i < 4 && v === L[0])) && v > 0.6 * L[i - 1], `${i}cm ${L.map(Math.round)}`));
  ok.ok(q(0.05, 1) < q(0.05, 2) && q(0.05, 2) < q(0.05, 4));
});
test('물이 든 솥은 끓는 데서 멈추고 나물이 그 안에서 익는다. 물이 없으면 누렇게 탄다. 놓아둔 물은 졸아든다', () => {
  /* 숯에 댄 가지가 온 겉에 붙기까지 스무 분쯤 걸린다 */ const run = (water, sec = 4500, fuel = 1, air = CALM) => {
    const w = live(yard('brook', { bare: 1, ...air, first: stove([{ kind: '나물', n: 3, at: { in: 1 } }, ...(water ? [{ kind: '개울물', n: water, at: { in: 1 } }] : [])], fuel) }), { plans: {}, lit: 1 });
    w.run(sec);
    return [w.all('나물')[0].s, w.many('개울물')];
  };
  const [soup, left] = run(3);
  ok.ok(soup.set > 0.99 && !soup.brown && soup.heat <= 100 && left > 1 && left < 3, `${JSON.stringify(soup)} ${left}`);
  /* 센 불이면 끓는 데서 멈춘다. 바람이 불면 같은 불로도 덜 뜨겁다 */ ok.equal(run(3, 5400, 4)[0].heat, 100);
  ok.ok(run(3, 4500, 1, { sky: { wind: 6 } })[0].heat < soup.heat - 15);
  const later = run(3, 6300)[1];
  ok.ok(later < left - 0.3, `${left} ${later}`);
  ok.ok(run(0, 5400, 3)[0].brown > 0.05);
});
test('볕에 넌 나물은 마르고, 비가 오면 안 마르고, 그릇에 담기면 입으로만 더디 마른다', () => {
  const run = (rain, sack) => {
    const w = live(yard('river', { sky: rain ? '비' : '맑음', first: [{ kind: '자루', at: { p: [0, 0, 0] } }, { kind: '나물', n: 4, at: sack ? { in: 0 } : { p: [1, 0, 0] } }] }), { plans: {} });
    w.run(21600);
    return w.all('나물')[0].s.sere ?? 0;
  };
  const sun = run(0);
  ok.ok(sun > 0.05, String(sun));
  ok.ok(run(1) < 0.01 && run(0, 1) < 0.5 * sun, `${run(1)} ${run(0, 1)}`);
});
test('드러난 물은 어디에 있든 김의 압력 차이와 바람과 볕만큼 나간다: 머금은 물도, 품은 물도, 고인 물도 같다', () => {
  const run = (kind, o = {}, hours = 3) => {
      const { n = 1, s, shape, pot, up, ...x } = o,
        w = live(yard('brook', { ...x, start: 36000, first: [...(pot ? [{ kind: pot, at: { p: [0, 0, 0] } }] : []), { kind, n, at: pot ? { in: 0 } : { p: [0, up ?? 0, 0] }, ...(s ? { s } : {}), ...(shape ? { shape } : {}) }] }), { plans: {} }),
        k = w.all(kind)[0].k,
        kg = w.kg(),
        was = w.T.kg(k);
      w.run(hours * 3600);
      near(w.kg(), kg);
      return was - (w.T.of(k) ? w.T.kg(k) : 0);
    },
    wet = { s: { wet: 1 } },
    /* 같은 무게를 넓게 편 것 */ spread = { shape: [{ block: [0, 0.0015, 0], h: [0.8, 0.0015, 0.55], fill: 1 }] },
    /* 낮의 기온과 이슬이 맺히는 온도 */ air = (day, damp) => ({ air: { day, night: day }, damp });
  const folded = run('옷', wet),
    flat = run('옷', { ...wet, ...spread });
  ok.ok(flat > 3 * folded, `편 것 ${flat} 뭉친 것 ${folded}`);
  /* 공기에 든 물이 같으면 더울수록, 기온이 같으면 공기가 축축할수록 */ const hot = run('옷', { ...wet, ...spread, ...air(30, 5) }, 1),
    cool = run('옷', { ...wet, ...spread, ...air(12, 5) }, 1),
    damp = run('옷', { ...wet, ...spread, ...air(30, 29) }, 1),
    rain = run('옷', { ...wet, ...spread, sky: '비' }, 1);
  /* 비구름 아래에도 고른 빛은 온다(240W/㎡쯤) */ ok.ok(hot > cool && hot > damp && rain < cool / 10, `${hot} ${cool} ${damp} ${rain}`);
  /* 고인 물도 같은 공기에서 함께 준다. 입이 넓은 그릇에서 더 많이 */ const pool = (pot, o) => run('개울물', { n: 2, pot, ...o }, 12);
  ok.ok(pool('대야') > pool('양동이') && pool('대야', air(30, 5)) > pool('대야', air(12, 5)) && pool('대야') > 0.005, `${pool('대야')} ${pool('양동이')}`);
  /* 물에 담긴 것은 마르지 않는다 */ const w = live(yard('brook', { first: [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '개울물', n: 3, at: { in: 0 } }, { kind: '옷', at: { in: 0 }, s: { wet: 1 } }] }), { plans: {} });
  w.run(7200);
  /* 뜬 천은 물 밖에 나온 데가 조금 마른다 */ ok.ok(w.all('옷')[0].s.wet > 0.99, String(w.all('옷')[0].s.wet));
});
test('흙 묻은 옷을 물에 담그면 흙이 물로 가고, 물이 없으면 그대로다', () => {
  const run = (water) => {
    const w = live(yard('brook', { first: [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '옷', n: 1, at: { in: 0 } }, ...(water ? [{ kind: '개울물', n: 1.5, at: { in: 0 } }] : [])] }), { plans: {} }),
      o = w.all('옷')[0].k;
    w.own.things.do.gain({ kind: '흙', n: 0.02 }, { smear: o }, 1234567);
    const kg = w.kg();
    w.run(600);
    if (!water) near(w.kg(), kg);
    return w.T.kept(o).reduce((s, x) => s + x.n, 0);
  };
  ok.ok(run(1) < 0.002, String(run(1)));
  near(run(0), 0.02);
});
test('땅에서 묻은 흙은 그때의 공기가 아니라 땅의 온도로 묻는다', () => {
  const run = (night, day) => {
    const w = live(yard('brook', { air: { night, day }, kinds: { 널: [{ mat: '나무', parts: [{ block: [0, 0.05, 0], h: [0.2, 0.05, 0.2] }] }, { rub: 0.6 }] }, first: [{ kind: '널', at: { p: [0, 0, 0] }, s: { wet: 1 } }] }), { plans: {} }),
      k = w.all('널')[0].k;
    w.run(0.01);
    const o = w.T.of(k);
    w.bench.sub.submit([['things.move', k, 1, o.at, { ...o.at, p: [0.5, 0, 0] }]]);
    w.run(0.01);
    const L = w.T.kept(k).filter((q) => q.at.smear === k);
    ok.equal(L.length, 1, '장면이 틀렸다: 묻은 것이 없다');
    return L[0].s.heat;
  };
  /* 옛 셈은 그때의 공기를 받아 30 · 20 · 10이었다 */ ok.deepEqual([run(10, 30), run(20, 20), run(0, 10)], [20, 20, 5]);
});
test('묻는 것은 담겼든 놓였든 같다. 젖은 만큼 묻고, 한 켜가 차면 아무리 오래 있어도 그친다', () => {
  const kinds = { 덩이: [{ mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.05] }] }, {}] },
    on = (w, kind, what) => w.T.kept(w.all(kind)[0].k).reduce((s, o) => (o.at.smear !== undefined && o.kind === what ? s + 1000 * o.n : s), 0),
    pot = (what, wet, sec = 180) => {
      const w = live(yard('sky', { kinds, first: [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: what, n: 1, at: { in: 0 }, ...(wet ? { s: { wet } } : {}) }, { kind: '덩이', at: { in: 0 } }] }), { plans: {} }),
        kg = w.kg(),
        was = w.T.kg(w.all('대야')[0].k);
      w.run(sec);
      ok.ok(was > 0 && w.all('덩이').length === 1);
      return [on(w, '대야', what), on(w, '덩이', what), w.kg() - kg];
    };
  for (const n of ['뒷거름', '재']) {
    const [bowl, stone] = pot(n, n === '재' ? 1 : 0),
      long = pot(n, n === '재' ? 1 : 0, 7200);
    ok.ok(bowl > 1 && stone > 0.3, `${n} ${bowl} ${stone}`);
    ok.ok(long[0] < 1.5 * bowl && long[1] < 1.5 * stone, `${n} ${bowl} ${stone} ${long}`);
  }
  /* 마른 가루는 마른 겉에 안 묻는다 */ ok.deepEqual(pot('재', 0).slice(0, 2), [0, 0]);
  /* 비 온 땅에 놓인 채인 것도, 그 뒤에 옮긴 것도 밑에 같은 켜가 묻는다 */ const lies = (sky, move) => {
    const w = live(yard('sky', { kinds, sky, mm: 20, first: [{ kind: '덩이', at: { p: [0, 0, 0] } }] }), { plans: {} }),
      k = w.all('덩이')[0].k;
    w.run(3600);
    const o = w.T.of(k);
    if (move) w.bench.sub.submit([['things.move', k, 1, o.at, { ...o.at, p: [0.5, o.at.p[1], 0] }]]);
    w.run(60);
    return on(w, '덩이', '흙');
  };
  const [still, gone, dry] = [lies('비'), lies('비', 1), lies('맑음')];
  ok.ok(still > 0.5 && Math.abs(still - gone) < 0.1 * still && dry < still, `${still} ${gone} ${dry}`);
});
test('같은 것 둘을 한 그릇에 담으면 묻은 것이 있어도 한 더미가 되고, 묻은 것도 다 남는다', () => {
  const w = live(yard('brook', { first: [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '마', n: 1, at: { p: [1, 0, 0] } }, { kind: '마', n: 1, at: { p: [2, 0, 0] } }] }), { plans: {} }),
    pot = w.all('대야')[0].k,
    L = w.all('마').map((o) => o.k);
  L.forEach((k, i) => w.own.things.do.gain({ kind: '재', n: 0.01 }, { smear: k }, 1000 + i));
  for (const k of L) ((o) => w.bench.sub.submit([['things.move', k, 1, o.at, { in: pot }]]))(w.T.of(k));
  ok.deepEqual(w.all('마').map((o) => o.n), [2]);
  near(w.T.kept(w.all('마')[0].k).reduce((s, o) => s + (o.kind === '재' ? o.n : 0), 0), 0.02);
});
test('이 빠진 날은 달궈 쇠를 덧대 두드려야 도로 선다. 차가우면 아무리 쳐도 안 된다', () => {
  const run = (heat) => {
    const w = live(yard('sky', { first: [/* 눕힌 도끼. 쇠를 자루 끝에 대는 까닭: 만드는 법이 「곁」을 날이 아니라 물건의 원점에서 잰다(고칠 것, 1-world/2-from/turns.js) */ { kind: '도끼', at: { p: [0, 0.018, 0], q: [0, 0, 0.7071067811865476, 0.7071067811865476] }, marks: { chip: 1 } }, { kind: '쇠', at: { p: [0.12, 0, 0.1] } }] }), { plans: {} });
    for (const k of ['도끼', '쇠']) w.own.things.do.turn(w.all(k)[0].k, { heat });
    give(w, '도끼', { press: 180000 });
    w.run(1);
    return [w.many('쇠'), w.all('도끼')[0]?.marks?.chip ?? 0];
  };
  ok.deepEqual(run(20), [1, 1]);
  ok.equal(run(950)[0], 0);
});
test('저장해 이어도, 번호를 새로 매겨도 같다', () => {
  const L = yard('brook', { bare: 1, first: stove([{ kind: '마', n: 4, at: { in: 1 } }, { kind: '억새', at: { p: [2, 0, 2] } }]), people: [one(1, [2, 0, 2.6], { dir: [0, -1] })] }),
    P = () => ({ plans: { 1: [[push('억새', [0, 0, -1], [2, 0, 2]), rest(9)]] }, lit: 1 }),
    a = live(L, P());
  a.run(1300);
  const b = live(L, { ...P(), saved: a.save() });
  a.run(4400);
  b.run(4400);
  ok.equal(JSON.stringify(b.save().own), JSON.stringify(a.save().own));
  const c = live(L, { ...P(), salt: 7 });
  c.run(5700);
  for (const k of ['마', '억새', '재']) ok.equal(c.many(k), a.many(k));
  const cord = (w) => w.all('억새').map((o) => o.shape);
  ok.equal(JSON.stringify(cord(c)), JSON.stringify(cord(a)));
  ok.equal(JSON.stringify(c.all('마').map((o) => o.s)), JSON.stringify(a.all('마').map((o) => o.s)));
  ok.ok(a.bench.from.strand(a.all('억새')[0].k).long > 10 && a.all('마')[0].s.set > 0.99, JSON.stringify(a.all('억새')[0].s));
});
test('나란히 누운 두 몸 사이를 오간 물도 묻은 것을 있는 것보다 더 씻지 못한다. 물이 많을수록 더 씻고, 맹물과 오줌이 같고, 곁에 누가 없어도 같은 법이다', () => {
  const run = (kind, kg, n) => {
    const P = [0, 0.3].slice(0, n).map((x, i) => one(i + 1, [x, 0, 0], { dir: [0, 1], at: { pose: 'lie' }, body: { dirt: 40 } })),
      w = live(yard('brook', { people: P, first: kg ? [{ kind, n: kg, at: { p: [0.1, 0.6, 0] } }] : [] }), { plans: Object.fromEntries(P.map((q) => [q.key, [[rest(99999)]]])) }),
      on = () => P.map((q) => w.bench.from.smears.on(w.k(q.key))),
      was = [w.kg(), on()];
    w.run(5);
    near(w.kg(), was[0], 1e-9);
    return on().map((v, i) => v / was[1][i]);
  };
  for (const kind of ['개울물', '오줌']) for (const n of [1, 2]) {
    const L = [0, 0.3, 3, 10].map((kg) => run(kind, kg, n));
    for (let i = 0; i < n; i++) ok.ok(Math.abs(L[0][i] - 1) < 1e-6 && L[1][i] < L[0][i] && L[2][i] < L[1][i] && L[3][i] < L[2][i] && L[3][i] >= 0, `${kind} ${n} ${L}`);
  }
});
test('때 묻은 몸이 물도 오줌도 뒷거름도 삼킨다. 때는 겉에 남고 삼킨 것만 배로 간다', () => {
  for (const kind of ['개울물', '오줌', '뒷거름', '기름'])
    for (const dirt of [0, 40, 80]) {
      const p = [0.35, 0, 0],
        w = live(yard('brook', { people: [one(1, [0, 0, 0], { dir: [1, 0], body: { dirt } })], first: [{ kind: '그릇', at: { p } }, { kind, n: 0.2, at: { in: 0 } }] }), { plans: { 1: [[{ act: { do: 'gulp', what: { p, like: kind }, n: 0.1 }, for: 60 }, rest(99999)]] } }),
        k = w.k(1),
        on = () => w.bench.from.smears.on(k),
        was = [w.kg(), on()];
      w.run(120);
      near(w.kg(), was[0], 1e-9);
      ok.ok(w.did(1).some((d) => d.do === 'gulp' && !d.no) && on() > 0.9 * was[1], `${kind} ${dirt} ${was[1]} ${on()}`);
    }
});
test('셈의 끝자리보다 적게 씻기는 것은 씻기지 않은 것이다', () => {
  const w = live(yard('brook', { people: [one(1, [0, 0, 0], { body: { dirt: 40 } })] }), { plans: {} }),
    { smears } = w.bench.from,
    [o] = smears.of(w.k(1));
  for (const kg of [0, 1e-17, 1e-12]) ok.deepEqual(smears.off(o, o.n * smears.washed(w.k(1), kg), [0, 0, 0]), []);
  ok.equal(w.bench.sub.submit(smears.off(o, o.n * smears.washed(w.k(1), 0.1), [0, 0, 0]), 1), true);
});
test('솥의 물이 받은 열은 불이 낸 열의 셋에 하나를 안 넘는다. 불이 세면 많이 받는다. 물이 사분의 일이어도 그 안이다', () => {
  /* 덥힌 열과 김이 되는 데 든 열을 불이 낸 열로 나눈다. 여느 부뚜막의 효율은 1 ~ 3할이다 */ const run = (fuel, water) => {
    const w = live(yard('brook', { bare: 1, ...CALM, first: stove([{ kind: '개울물', n: water, at: { in: 1 } }], fuel) }), { plans: {}, lit: 1 }),
      T0 = w.all('개울물')[0].s.heat;
    let J = 0;
    for (let i = 0; i < 70; i++) w.run(60), (J += 60 * w.bench.from.burn.fires().reduce((a, f) => a + f.W, 0));
    const left = w.many('개울물'),
      got = 4190 * water * ((w.all('개울물')[0]?.s.heat ?? 100) - T0) + 2.25e6 * (water - left);
    return [got, got / J];
  };
  const [one, four, few] = [run(1, 4), run(4, 4), run(1, 1)];
  for (const [, part] of [one, four, few]) ok.ok(part > 0.03 && part < 0.33, JSON.stringify([one, four, few]));
  ok.ok(four[0] > 1.5 * one[0], JSON.stringify([one, four]));
  if (process.env.SAY) console.log(JSON.stringify([one, four, few]));
});
