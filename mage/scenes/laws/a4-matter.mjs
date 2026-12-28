// 법칙 카드 16 ~ 28(물건의 속과 열)의 감사 장면. 까닭을 뒤집은 짝을 나란히 돌려 결과만 적는다
//   node scenes/laws/a4-matter.mjs [장면 …]        ENGINE=/딴/engine 이면 그 엔진으로 돈다
const E = process.env.ENGINE ?? new URL('../../engine', import.meta.url).pathname;
const { yard, one, live } = await import(E + '/test/yard.js'),
  { load } = await import(E + '/0-land/load.js'),
  H = await import(E + '/0-kernel/heat.js'),
  St = await import(E + '/0-kernel/stuff.js');
const r = (v, k = 3) => (v === undefined ? 0 : Math.round(v * 10 ** k) / 10 ** k),
  B = load('brook'),
  { default: M } = await import(E + '/0-land/matter.json', { with: { type: 'json' } }),
  yam = B.truth.kinds['마'],
  box = (h, y = h[1], mat = '날것', x = {}) => ({ mat, parts: [{ block: [0, y, 0], h }], ...x }),
  // 땅과 하늘을 고정한 마당. more 는 지어 넣을 물건, tw 는 숨은 수치를 바꾸는 함수
  make = (first, o = {}, x = {}) => {
    const L = yard(o.land ?? 'brook', { bare: 1, first, ...o });
    return live(o.tw ? { ...L, truth: o.tw(L.truth) } : L, { plans: {}, ...x });
  },
  /* 밤낮이 같으면 이슬점이 기온과 같아 공기가 늘 축축하다. 마름을 볼 때는 dry 를 쓴다 */ same = (T) => ({ day: T, night: T, rain: 0 }),
  dry = (T) => ({ day: T, night: T - 10, rain: 0 }),
  s1 = (w, kind) => w.all(kind)[0]?.s ?? {},
  log = (k, ...a) => console.log(k.padEnd(4), ...a.map((v) => (typeof v === 'string' ? v : JSON.stringify(v))));
// 타는 나뭇가지 n 개. at 자리
const fire = (w, i = 0) => {
  const o = w.all('나뭇가지')[i];
  w.own.things.do.turn(o.k, { heat: 500 });
  w.own.fire.do.light({ k: o.k, t: w.own.time.read.now(), W: 0 });
  return o.k;
};
const S = {
  // 16 이름이 달라도 속이 같으면 같은가, 속의 한 성분을 바꾸면 그 몫만큼 달라지나
  16: () => {
    const K = box([0.04, 0.04, 0.04]),
      half = { ...yam, of: { ...yam.of, 전분: yam.of.전분 / 2, 셀룰로스: yam.of.전분 / 2 } },
      w = make([{ kind: '갑', at: { p: [-2, 0, 0] } }, { kind: '을', at: { p: [2, 0, 0] } }, { kind: '병', at: { p: [0, 0, 3] } }], { air: same(25), kinds: { 갑: [K, yam], 을: [K, yam], 병: [K, half] } });
    w.run(5 * 86400);
    for (const k of ['갑', '을', '병']) log('16', k, w.all(k)[0].s, w.T.meal(w.all(k)[0]));
  },
  // 17 두께가 두 배면 네 배 늦나(100도에 붙들어 둔 덩이). 산 살과 진흙
  17: () => {
    for (const h of [0.01, 0.02, 0.04, 0.08]) {
      const w = make([{ kind: '덩이', at: { p: [0, 0, 0] } }], { air: same(20), kinds: { 덩이: [box([h, h, h]), yam] } });
      let m = 0;
      for (; m < 600; m++) {
        const o = w.all('덩이')[0];
        if (o.s.set > 0.9) break;
        w.own.things.do.turn(o.k, { heat: 99 - (o.s.heat ?? 0) });
        w.run(60);
      }
      log('17', `반 두께 ${h * 100}cm`, `속까지 익는 데 ${m}분`);
    }
  },
  // 17b 같은 자리의 열매: 놓였을 때와 가지에 달렸을 때. 바로 밑에 불
  '17b': () => {
    for (const twig of [0, 1]) {
      const w = make([{ kind: '열매나무', at: { p: [1.2, 0, 0] } }, { kind: '산열매', n: 5, at: twig ? { twig: 0, p: [-0.9, 0.35, 0] } : { p: [0.3, 0, 0] } }, { kind: '나뭇가지', n: 4, at: { p: [0, 0, 0] } }], { air: same(20), plants: [{ kind: '열매나무', p: [1.2, 0, 0], of: 0, bears: ['산열매'] }] }, { lit: 1 });
      fire(w);
      w.run(1800);
      log('17b', twig ? '가지에 달려 불 곁 0.3m, 땅에서 0.35m' : '불 곁 0.3m 땅에 놓임', w.all('산열매')[0]?.s ?? '없어짐', w.T.at(w.all('산열매')[0]?.k ?? w.all('나뭇가지')[0].k, 0).p);
    }
  },
  // 18 다 타고 남는 재의 무게가 돌 성분의 무게와 맞나. 타면서 낸 열이 있나
  18: () => {
    for (const k of ['마', '조개', '달걀', '물고기', '빵']) {
      const w = make([{ kind: '덩이', at: { p: [0, 0, 0] } }], { air: same(20), kinds: { 덩이: [box([0.03, 0.03, 0.03]), M.kinds[k]] } }),
        kg0 = w.T.kg(w.all('덩이')[0].k),
        of = M.kinds[k].of,
        out = () => w.bench.sub.outside();
      for (let i = 0; i < 400 && w.all('덩이')[0]; i++) {
        const o = w.all('덩이')[0];
        w.own.things.do.turn(o.k, { heat: 600 - (o.s.heat ?? 0), ...((o.s.sere ?? 0) < 1 ? { sere: 1 - (o.s.sere ?? 0) } : {}) });
        w.run(60);
      }
      log('18', k, `처음 ${r(kg0)}kg`, `든 광물과 석회 ${r(kg0 * ((of.광물 ?? 0) + (of.석회 ?? 0)), 5)}kg`, `남은 재 ${r(w.many('재') || w.all('재').reduce((n, o) => n + o.n, 0), 5)}kg`, `남은 덩이 ${w.all('덩이').length}`, s1(w, '덩이'), out());
    }
  },
  // 18b 붙을 수 있는 것(나무 · 천)은 불 곁에서 눋나
  '18b': () => {
    for (const d of [0.12, 0.25, 0.4]) {
      const w = make([{ kind: '나뭇가지', n: 4, at: { p: [0, 0, 0] } }, { kind: '나무토막', at: { p: [d + 0.16, 0, 0] } }, { kind: '빵토막', at: { p: [-d - 0.16, 0, 0] } }], { air: same(20), kinds: { 나무토막: [box([0.03, 0.05, 0.05], 0.05, '나무'), {}], 빵토막: [box([0.03, 0.05, 0.05]), M.kinds['빵']] } });
      fire(w);
      const top = [0, 0];
      for (let i = 0; i < 40; i++) {
        w.run(60);
        ['나무토막', '빵토막'].forEach((k, j) => (top[j] = Math.max(top[j], (s1(w, k).heat ?? 0) + (s1(w, k).skin ?? 0))));
      }
      log('18b', `${d}m`, `나무 가장 뜨거울 때 ${r(top[0], 0)}도`, s1(w, '나무토막'), `빵 ${r(top[1], 0)}도`, s1(w, '빵토막'));
    }
  },
  // 18c 230도에 붙들어 둔 것: 나무 · 천 · 빵 · 마른 나물 · 흙. 붙을 만한 것만 멀쩡한가
  '18c': () => {
    const L = [['나무', box([0.03, 0.03, 0.03], 0.03, '나무'), {}], ['천', box([0.03, 0.01, 0.03], 0.01, '천'), {}], ['빵', box([0.03, 0.03, 0.03]), M.kinds['빵']], ['전분 없는 섬유', box([0.03, 0.03, 0.03]), { of: { 셀룰로스: 0.9, 섬유: 0.1 } }]];
    for (const [n, K, V] of L) {
      const w = make([{ kind: '것', at: { p: [0, 0, 0] }, s: { sere: 1 } }], { air: same(20), kinds: { 것: [K, V] } });
      for (let i = 0; i < 60 && w.all('것')[0]; i++) w.own.things.do.turn(w.all('것')[0].k, { heat: 230 - (s1(w, '것').heat ?? 0) }), w.run(60);
      log('18c', n, '230도 한 시간', s1(w, '것'), `불 ${w.bench.from.burn.fires().length}`);
    }
  },
  // 19 끓는 온도가 딴 성분(78도에 김이 됨)을 품은 것은 78도에 머무나
  19: () => {
    for (const at of [100, 78]) {
      const w = make([{ kind: '나뭇가지', n: 4, at: { p: [0, 0, 0] } }, { kind: '덩이', at: { p: [0.13, 0, 0] } }], { air: same(20), kinds: { 덩이: [box([0.03, 0.05, 0.05]), { of: { 즙: 0.7, 셀룰로스: 0.3 } }] }, tw: (t) => ({ ...t, stuff: { ...t.stuff, 즙: { boils: at } } }) });
      fire(w);
      const L = [];
      for (let i = 0; i < 12; i++) w.run(120), L.push(r(s1(w, '덩이').heat, 0));
      log('19', `${at}도에 끓는 즙`, L);
    }
  },
  // 20 품은 물과 머금은 물: 같은 넓이의 같은 물이 더위와 축축함을 똑같이 읽나
  20: () => {
    const K = (mat) => box([0.2, 0.004, 0.2], 0.004, mat, { fill: 0.5 });
    for (const T of [5, 20, 35]) {
      const w = make([{ kind: '잎', at: { p: [-2, 0, 0] } }, { kind: '젖은 천', at: { p: [2, 0, 0] }, s: { wet: 1 } }], { air: dry(T), kinds: { 잎: [K('날것'), { of: { 물: 0.45, 셀룰로스: 0.55 } }], '젖은 천': [K('천'), {}] } });
      w.run(3 * 3600);
      log('20', `${T}도 세 시간`, `품은 물이 빠진 몫 ${r(s1(w, '잎').sere)}`, `머금은 물이 빠진 몫 ${r(1 - (s1(w, '젖은 천').wet ?? 0))}`);
    }
  },
  // 20b 담긴 것: 트인 대야와 닫힌 함
  '20b': () => {
    const lid = { mat: '나무', holds: 60, parts: [...B.known.kinds['대야'].parts] };
    for (const k of ['대야', '자루']) {
      const w = make([{ kind: k, at: { p: [0, 0, 0] } }, { kind: '나물', n: 4, at: { in: 0 } }, { kind: '나물', n: 4, at: { p: [3, 0, 0] } }], { air: dry(22) });
      w.run(6 * 3600);
      const [a, b] = w.all('나물');
      log('20b', k, `트임 ${B.known.kinds[k].opens ?? 0}`, `담긴 것 ${r(a.s.sere)}`, `땅에 넌 것 ${r(b.s.sere)}`);
    }
  },
  // 21 온도 · 마름 · 얼었다 녹음 · 베임. 숨진 몸
  21: () => {
    for (const [n, T, s] of [['20도', 20, {}], ['5도', 5, {}], ['35도', 35, {}], ['영하 10도', -10, {}], ['20도 말린 것', 20, { sere: 0.9 }], ['20도 익힌 것', 20, { set: 1, dead: 1 }]]) {
      const w = make([{ kind: '마', at: { p: [0, 0, 0] }, s }, { kind: '생선', at: { p: [2, 0, 0] }, s }, { kind: '젖은 나무', at: { p: [4, 0, 0] }, s: { wet: 1 } }], { air: same(T), kinds: { 생선: [box([0.03, 0.03, 0.12]), M.kinds['물고기']], '젖은 나무': [box([0.1, 0.1, 0.1], 0.1, '나무'), {}] } });
      w.run(5 * 86400);
      log('21', n, `닷새 뒤 마 ${r(s1(w, '마').rot)}`, `생선 ${r(s1(w, '생선').rot)}`, `젖은 나무 ${r(s1(w, '젖은 나무').rot, 5)}`);
    }
  },
  // 22 다 삭은 것이 없어지는 빠르기가 무엇을 읽나: 땅 · 널 · 그릇 · 마름 · 비 · 추위 · 숨진 몸
  22: () => {
    const run = (n, first, o = {}, kind = '마') => {
      const w = make(first, { air: dry(20), ...o }),
        a = w.all(kind).reduce((s, q) => s + w.T.kg(q.k), 0);
      w.run(3 * 86400);
      log('22', n, `사흘에 양 ${r(first.at(-1).n ?? 1)} → ${r(w.all(kind).reduce((s, q) => s + q.n, 0))}`, `무게 ${r(a)} → ${r(w.all(kind).reduce((s, q) => s + w.T.kg(q.k), 0))}kg`, s1(w, kind));
      return w;
    };
    const R = { rot: 1, dead: 1 },
      K = { 널: [box([1, 0.03, 1], 0.03, '돌'), {}] };
    run('흙 위', [{ kind: '마', n: 4, at: { p: [0, 0, 0] }, s: R }]);
    run('돌판 위', [{ kind: '널', at: { p: [0, 0, 0] } }, { kind: '마', n: 4, at: { p: [0, 0.06, 0] }, s: R }], { kinds: K });
    run('흙 위, 바싹 마름', [{ kind: '마', n: 4, at: { p: [0, 0, 0] }, s: { ...R, sere: 1 } }]);
    run('흙 위, 비', [{ kind: '마', n: 4, at: { p: [0, 0, 0] }, s: R }], { sky: '비' });
    run('대야 속', [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '마', n: 4, at: { in: 0 }, s: R }]);
    run('젖은 나무(다 삭음)', [{ kind: '토막', at: { p: [0, 0, 0] }, s: { rot: 1, wet: 1 } }], { kinds: { 토막: [box([0.1, 0.1, 0.1], 0.1, '나무'), {}] } }, '토막');
  },
  // 23 더운 김: 높이마다의 합, 바람, 달군 돌의 위와 옆, 여럿이 둘러앉은 합
  23: () => {
    const W = 10000;
    log('23', '10kW 불 위 높이마다 옆까지 더한 열(kW)', [0.3, 0.6, 1, 2, 3].map((z) => {
      let q = 0;
      for (let d = 0.005; d < 3; d += 0.01) q += H.plume(W, z) * H.strays(d, z) * 2 * Math.PI * d * 0.01;
      return [z, r(q / 1000, 2)];
    }));
    for (const gale of [0, 3]) {
      const w = make([{ kind: '나뭇가지', n: 6, at: { p: [0, 0, 0] } }], { air: same(20), sky: gale ? '바람' : '맑음', gale: gale || 1 });
      fire(w);
      w.run(120);
      const Q = (p) => r(w.bench.from.burn.warmth(p, 0.05).q, 0);
      log('23', `바람 ${r(w.bench.own.sky.read.wind(), 1)}m/s`, `위 1m ${Q([0, 1.1, 0])}`, `위 2m ${Q([0, 2.1, 0])}`, `옆 0.5m 네 쪽 ${[[0.5, 0.1, 0], [-0.5, 0.1, 0], [0, 0.1, 0.5], [0, 0.1, -0.5]].map(Q)}`);
    }
    const w = make([{ kind: '달군 돌', at: { p: [0, 0, 0] } }], { air: same(20), kinds: { '달군 돌': [box([0.15, 0.15, 0.15], 0.15, '돌'), {}] } });
    w.own.things.do.turn(w.all('달군 돌')[0].k, { heat: 600 });
    w.run(60);
    const Q = (p) => r(w.bench.from.burn.warmth(p, 0.02).q, 0);
    log('23', '600도 돌', `위로 0.3m ${Q([0, 0.6, 0])}`, `옆으로 0.3m ${Q([0.45, 0.15, 0])}`);
  },
  // 23b 불 하나를 여럿이 나눠 받는 열의 합이 불이 낸 열을 넘나
  '23b': () => {
    /* 땅에 놓인 돌을 둘러놓는다. 겹치지 않는다. 처음 1분에 정말 품은 열을 잰다. up 이면 돌기둥 넷으로 받친 넓은 돌판을 층층이 얹는다 */
    for (const [n, R0, half] of [[1, 0.3, 0.06], [6, 0.3, 0.06], [12, 0.3, 0.06], [24, 0.42, 0.05], [12, 0.6, 0.15]]) {
      const w = make([{ kind: '나뭇가지', n: 2, at: { p: [0, 0, 0] } }, ...Array.from({ length: n }, (_, i) => { const a = (2 * Math.PI * i) / n; return { kind: '돌토막', at: { p: [R0 * Math.cos(a), 0, R0 * Math.sin(a)] } }; })], { air: same(20), kinds: { 돌토막: [box([half, half, half], half, '돌'), {}] } });
      fire(w);
      w.run(5);
      const B2 = w.bench.from.burn, k = w.all('돌토막').map((o) => o.k), hold = () => k.reduce((a, q) => { const R = B2.rind(q); return a + R.C * R.part * ((w.T.of(q).s.heat ?? 20) - 20); }, 0), h0 = hold();
      /* 불이 낸 열은 5초마다 재어 더한다 */ let J = 0;
      for (let i = 0; i < 23; i++) (J += (B2.fires()[0]?.W ?? 0) * 5), w.run(5);
      const got = hold() - h0;
      log('23b', `돌 ${n}개(${half * 200}cm)를 불에서 ${R0}m에 둘러놓음`, `불이 낸 열 ${r(J / 1000, 0)}kJ`, `돌들이 정말 품은 열 ${r(got / 1000, 0)}kJ`, `${r((100 * got) / J, 0)}%`);
    }
  },
  // 24 한끝만 불에 댄 막대: 짧은 것과 긴 것
  24: () => {
    for (const L of [0.15, 0.6, 1.5]) {
      const w = make([{ kind: '나뭇가지', n: 4, at: { p: [0, 0, 0] } }, { kind: '막대', at: { p: [0.18 + L, 0, 0] } }], { air: same(20), kinds: { 막대: [box([L, 0.015, 0.015], 0.015, '돌'), {}] } });
      fire(w);
      w.run(600);
      const o = w.all('막대')[0], R = w.bench.from.burn.rind(o.k);
      log('24', `길이 ${2 * L}m 돌 막대, 한끝이 불에서 18cm`, `열 분 뒤 ${r(o.s.heat, 0)}도`, `데워진 몫 ${r(R.part, 2)}`, `품은 열 ${r((R.C * R.part * ((o.s.heat ?? 20) - 20)) / 1000, 0)}kJ`);
    }
  },
  // 25 같은 재질 같은 무게를 한 덩이로, 여러 토막으로. 끝없이 쌓으면
  25: () => {
    for (const [n, h] of [[1, 0.1], [8, 0.05], [64, 0.025], [512, 0.0125]]) {
      const w = make([{ kind: '토막', n, at: { p: [0, 0, 0] } }], { air: same(20), kinds: { 토막: [box([h, h, h], h, '나무'), {}] } }),
        o = w.all('토막')[0];
      w.own.things.do.turn(o.k, { heat: 500 });
      w.own.fire.do.light({ k: o.k, t: w.own.time.read.now(), W: 0 });
      const f = w.bench.from.burn.strength({ ...w.own.fire.read.of(o.k), k: o.k });
      log('25', `${n}개 × ${h * 200}cm`, `모두 ${r(w.T.kg(o.k), 2)}kg`, `겉 ${r(w.bench.from.burn.rind(o.k).A, 2)}㎡`, `공기 ${r(f.s, 2)}`, `세기 ${r(f.W / 1000, 1)}kW`);
    }
    for (const n of [1, 10, 100, 1000]) {
      const w = make([{ kind: '나뭇가지', n, at: { p: [0, 0, 0] } }], { air: same(20) }),
        k = fire(w), f = w.bench.from.burn.strength({ ...w.own.fire.read.of(k), k });
      log('25', `나뭇가지 ${n}개 더미`, `공기 ${r(f.s, 2)}`, `세기 ${r(f.W / 1000, 1)}kW`);
    }
  },
  // 26 먹은 힘이 다 배로 가나. 무게는 맞나. 날것 · 익힌 것 · 썩은 것
  26: () => {
    for (const [n, kind, s] of [['날 마', '마', {}], ['익힌 마', '마', { set: 1, dead: 1 }], ['썩은 마', '마', { rot: 0.8 }], ['날 나물', '나물', {}], ['나물 삶은 것', '나물', { set: 1, dead: 1 }]]) {
      const grip = { act: { do: 'join', how: 'grip', what: { p: [0, 0, 0.4], like: kind }, n: 1 } };
      const run = (eat) => {
        const w = live(yard('brook', { bare: 1, air: same(20), first: [{ kind, n: 1, at: { p: [0, 0, 0.4] }, s }], people: [one(1, [0, 0, 0], { body: { hunger: 45, thirst: 45 } })] }), { plans: { 1: [[...(eat ? [grip, { act: { do: 'gulp', what: { hand: 0, like: kind }, n: 1 } }] : []), { act: { do: 'rest' }, for: 99999 }]] } }),
          e = w.T.meal(w.all(kind)[0]), kg = w.T.kg(w.all(kind)[0].k);
        w.run(8 * 3600);
        const g = w.own.bodies.read.all()[0];
        return { e, kg, h: g.g.hunger, t: g.g.thirst, sick: g.sick, gut: w.all(kind).filter((o) => o.at.gut !== undefined).reduce((a, o) => a + w.T.kg(o.k), 0), dung: w.many('뒷거름') };
      };
      const a = run(1), b = run(0);
      log('26', n, `든 힘 ${r(a.e.kcal, 0)}kcal`, `배로 간 힘 ${r((b.h - a.h) * 25, 0)}kcal`, `든 물 ${r(a.e.L, 2)}L`, `목으로 간 물 ${r((b.t - a.t) / 34, 2)}L`, `앓음 ${r(a.sick, 1)} (안 먹었으면 ${r(b.sick, 1)})`, `먹은 것 ${r(a.kg, 2)}kg 남을 것 ${r(a.e.left, 3)}kg 똥 ${r(a.dung, 3)}kg 아직 ${r(a.gut, 3)}kg`);
    }
  },
  // 27 빛깔: 익음 · 젖음 · 나무
  27: () => {
    const c = [0.9, 0.7, 0.6];
    for (const [n, s] of [['그대로', {}], ['속까지 익음(삶음)', { set: 1 }], ['흠뻑 젖음', { wet: 1 }], ['마름', { sere: 1 }], ['누레짐 1', { brown: 1 }], ['누레짐 3', { brown: 3 }], ['탐 0.35', { burnt: 0.35 }], ['썩음', { rot: 1 }], ['썩고 마름', { rot: 1, sere: 1 }]]) log('27', n, St.tint(c, s).map((x) => r(x, 2)));
  },
  // 28 깔림: 무게 · 넓이 · 비켜남 · 사람. 잠김: 깊이
  28: () => {
    const P = { plants: [{ kind: '나물 포기', p: [0, 0, 0], bears: ['나물'] }] },
      run = (n, first, o = {}) => {
        const w = make(first, { ...P, air: same(20), ...o }, o.people ? { plans: { 1: [[{ act: { do: 'pose', pose: 'lie', at: [0, 0, 0] } }, { act: { do: 'rest' }, for: 1e6 }]] } } : {});
        w.run(43200);
        log('28', n, `열두 시간 뒤 ${r(w.own.growth.read.all()[0].live, 2)}`);
      },
      slab = (h, mat = '돌') => ({ 판: [box(h, h[1], mat), {}] });
    run('아무것도 없음', []);
    run('돌 90kg, 0.3m 상자', [{ kind: '판', at: { p: [0, 0, 0] } }], { kinds: slab([0.17, 0.155, 0.17]) });
    run('돌 90kg, 1.5m 얇은 판 한가운데', [{ kind: '판', at: { p: [0, 0, 0] } }], { kinds: slab([0.75, 0.008, 0.75]) });
    run('같은 판, 포기가 가장자리 밑(가운데서 0.6m)', [{ kind: '판', at: { p: [0.6, 0, 0] } }], { kinds: slab([0.75, 0.008, 0.75]) });
    run('누운 사람 63kg', [], { people: [one(1, [0, 0, 0.5])] });
    for (const d of [10, 20, 40]) run(`물 ${d}cm`, [], { water: [[0, 0, d], [0.5, 0, d], [0, 0.5, d], [-0.5, 0, d], [0, -0.5, d], [-0.5, -0.5, d], [0.5, 0.5, d], [-0.5, 0.5, d], [0.5, -0.5, d]], plants: [{ kind: '나물 포기', p: [0, -d / 100, 0], bears: ['나물'] }] });
  },
  // 29 익은 것과 날것을 한 그릇에 두면 섞여 반쯤 익은 것이 되나. 저장했다 이으면 같은가
  29: () => {
    const w = make([{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '마', n: 2, at: { in: 0 }, s: { set: 1, dead: 1 } }, { kind: '마', n: 2, at: { p: [1, 0, 0] } }], { air: same(20) }),
      o = w.all('마').find((x) => x.at.p);
    w.own.things.do.move(o.k, 2, o.at, { in: w.all('대야')[0].k }, w.own.time.read.now());
    w.run(3600);
    log('29', '익은 마 둘 있는 대야에 날 마 둘을 넣음', w.all('마').map((x) => [x.n, x.s]));
    const go = (cut) => {
      const F = [{ kind: '나뭇가지', n: 4, at: { p: [0, 0, 0] } }, { kind: '마', at: { p: [0.2, 0, 0] } }, { kind: '나물', n: 4, at: { p: [0, 0, 0.6] } }],
        L = yard('brook', { bare: 1, first: F });
      let a = live(L, { plans: {} });
      fire(a);
      a.run(cut ? 605 : 1805);
      if (cut) (a = live(L, { plans: {}, saved: a.save() })), a.run(1200);
      return JSON.stringify(a.save().own.things ?? a.save().own);
    };
    log('29', '열 분에 저장했다 이은 것이 줄곧 산 것과 글자까지 같나', go(0) === go(1));
  },
  // 30 냄새: 바람과 벽을 읽나. 썩은 것을 5m 안에서 본 사람에게 온 것
  30: () => {
    for (const [n, dir, gale, wall] of [['바람 없음', 1, 0.05, 0], ['센 바람', 1, 3, 0], ['센 바람, 사람이 딴 쪽', -1, 3, 0]]) {
      const w = live(yard('brook', { bare: 1, sky: '바람', gale, first: [{ kind: '마', n: 5, at: { p: [0, 0, 0] }, s: { rot: 0.6, dead: 1 } }], people: [one(1, [0, 0, 4 * dir], { dir: [0, -dir] })] }), { plans: { 1: [[{ act: { do: 'rest' }, for: 1e6 }]] } });
      w.run(120);
      const L = (w.log[1] ?? []).map((v) => JSON.stringify(v).match(/"foul":[0-9.]+/g)), f = L.filter(Boolean);
      log('30', n, `4m 떨어진 사람에게 온 고약한 냄새: 받은 모습 ${L.length}번 가운데 ${f.length}번 ${f[0] ?? ''}`);
    }
  },
  // 18d 붙지도 굳지도 누레지지도 않는 것이 600도에서 숯이 되나
  '18d': () => {
    const w = make([{ kind: '것', at: { p: [0, 0, 0] } }], { air: same(20), kinds: { 것: [box([0.03, 0.03, 0.03]), { of: { 셀룰로스: 0.9, 섬유: 0.1 } }] } });
    for (let i = 0; i < 120 && w.all('것')[0]; i++) w.own.things.do.turn(w.all('것')[0].k, { heat: 600 - (s1(w, '것').heat ?? 0) }), w.run(60);
    log('18d', '날것 재질에 섬유만 든 덩이, 600도 두 시간', s1(w, '것'), `남은 무게 ${r(w.T.kg(w.all('것')[0].k))}kg`);
  },
  // 31 땅심: 다 썩은 것이 포기 곁에 있을 때와 두 걸음 밖에 있을 때. 땅은 어디나 흙이다
  31: () => {
    for (const [n, x] of [['없음', null], ['포기에서 0.5m', 0.5], ['포기에서 2m', 2]]) {
      const w = make(x === null ? [] : [{ kind: '마', n: 8, at: { p: [x, 0, 0] }, s: { rot: 1, dead: 1 } }], { air: same(20), plants: [{ kind: '마 덩굴', p: [0, 0, 0], bears: ['마'] }] }),
        k = w.own.growth.read.all()[0].k;
      w.own.growth.do.feed(k, 1);
      w.run(3 * 86400);
      log('31', n, `여윈 만큼 1 → ${r(w.own.growth.read.all()[0].poor)}`, `남은 썩은 마 ${r(w.all('마').filter((o) => o.s.rot).reduce((a, o) => a + o.n, 0))}개`);
    }
  },
  // 28b 사람이 정말 그 포기 위에 누웠나, 숨진 몸은
  '28b': () => {
    const w = live(yard('brook', { bare: 1, plants: [{ kind: '나물 포기', p: [0, 0, 0], bears: ['나물'] }], people: [one(1, [0, 0, 0.5])] }), { plans: { 1: [[{ act: { do: 'pose', pose: 'lie', at: [0, 0, 0] } }, { act: { do: 'rest' }, for: 1e6 }]] } });
    w.run(43200);
    const b = w.own.bodies.read.all()[0];
    log('28b', `자세 ${w.T.pose(b.k)}`, `자리 ${w.T.at(b.k, 0).p.map((v) => r(v, 2))}`, `짐 ${r(w.T.load(b.k), 0)}kg`, `포기 ${r(w.own.growth.read.all()[0].live, 2)}`, w.did(1).map((d) => [d.do, d.end ?? d.why ?? d.ok]));
  },
};
const A = process.argv.slice(2);
for (const k of A.length ? A : Object.keys(S)) {
  try { S[k](); } catch (e) { log(k, '멈춤', e.stack.split('\n').slice(0, 4).join(' | ')); }
}
