// 깨질 때 무게가 그대로인가. node scenes/B16/crack.mjs [엔진 폴더]
const dir = process.argv[2] ?? new URL('../../', import.meta.url).pathname;
const { yard, one, live } = await import(dir + '/engine/test/yard.js'), { load } = await import(dir + '/engine/0-land/load.js');
const R = load('river'), B = load('brook');
const get = (k) => { const L = R.known.kinds[k] ? R : B; return [L.known.kinds[k], L.truth.kinds?.[k] ?? {}]; };
const soil = '흙';
for (const kind of ['조개', '달걀', '그릇', '항아리'].filter((k) => R.known.kinds[k] || B.known.kinds[k]))
  for (const [name, x] of [['성한 것', {}], ['때 묻은 것', { dirt: 0.02 }], ['젖은 것', { s: { wet: 0.7 } }], ['마른 것', { s: { sere: 0.4 } }], ['먹던 것(0.6)', { n: 0.6 }], ['포갠 셋', { n: 3 }], ['속이 배어든 것', { of: 1, s: { sere: 0.2 } }], ['물 담긴 것', { in: 1 }], ['모두', { dirt: 0.02, s: { wet: 0.7, sere: 0.3 }, of: 1, in: 1 }]])
    for (const many of [2, 6]) {
      let r;
      try {
        const w = live(yard('brook', { people: [one(1, [-4, 0, 0])], kinds: { [kind]: get(kind) }, first: [{ kind, n: x.n ?? 1, at: { p: [0, 0, 0] } }] }), { plans: { 1: [[{ act: { do: 'rest' }, for: 9999 }]] } });
        const T = w.T, D = w.own.things.do, S = w.bench.sub.submit, k = w.all(kind)[0].k;
        const m = T.made(T.of(k)), ks = m && Object.keys(m);
        const of = m && { ...m, 광물: (m.광물 ?? 0) + 0.05 };
        if (x.of && m && !m.물) { r = '물 없는 것'; }
        if (x.s) S([['things.turn', k, x.s, '하늘이 내림']], 1);
        if (x.of && m) S([['things.turn', k, { of: { 물: 0.03 * T.kg(k), } }, '하늘이 내림']], 1);
        if (x.dirt) S([['things.gain', { kind: soil, n: x.dirt }, { smear: k }, '하늘이 내림']], 1);
        if (x.in && T.room(k) > 0.05) S([['things.gain', { kind: '개울물', n: 0.05 }, { in: k }, '하늘이 내림']], 1);
        const a = T.total(), ops = w.bench.from.cut(k, 0, 0, { broken: 1 }, { many });
        r = ops ? S(ops, k) && `조각 ${w.all(kind).reduce((n, o) => n + o.n, 0)} 차 ${(T.total() - a).toExponential(1)}` : '안 갈림';
      } catch (e) { r = '섬 ' + e.message.slice(0, 90); }
      console.log(kind, name, many, r);
    }
