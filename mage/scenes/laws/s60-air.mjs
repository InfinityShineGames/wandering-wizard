// 감사 60. 카드 186: 작은 세계에 정말 놓아 보고, 하늘이 받은 물과 내준 물을 땅과 물건의 물과 맞춰 본다
//   node scenes/laws/s60-air.mjs <장면> …
const ENG = process.env.ENG ?? new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const { world, man, rest, gulp, grip } = await import(ENG + '/engine/test/kit.js');
const { ground, wild } = await import(ENG + '/engine/test/kit4.js');
const { steady } = await import(ENG + '/engine/test/skies.js');
const { load } = await import(ENG + '/engine/0-land/load.js');
const { calm } = await import(ENG + '/engine/0-kernel/air.js');
const r = (x, n = 4) => (typeof x === 'number' ? +x.toPrecision(n) : x),
  show = (...x) => console.log(...x.map((v) => (typeof v === 'string' ? v : JSON.stringify(v, (k, q) => (typeof q === 'number' ? r(q) : q)))));
const A0 = load('sky').truth.sky,
  FREE = { ...A0, steep: { mean: [0, 0], spread: 0 }, damp: { mean: 5, spread: 0 }, lumps: 0, wide: 1e12 } /* 바람도 우연도 없이 갇힌 공기 */;
const wet = (S) => S.V + S.low + S.cloud + S.mist;
// 땅을 넓이만 바꿔 깐다. n 칸
const land = (n, f = () => 0, water = () => 0, x = {}) => {
  const P = Math.round((n * 0.5) / 0.2),
    mid = (c) => [((c % n) + 0.5) * 0.5 - n / 4, (Math.floor(c / n) + 0.5) * 0.5 - n / 4],
    y = Array.from({ length: n * n }, (_, c) => Math.round(f(...mid(c)))),
    w = Array.from({ length: n * n }, (_, c) => Math.round(water(...mid(c))));
  return { N: n, y, water: w, wet: w.map((v) => (v > 0 ? '물' : null)), soil: Array(n * n).fill('흙'), rain: '물', path: { N: P, C: 0.2, way: Array(P * P).fill(10), wall: Array(P * P).fill(0) }, ...x };
};
const make = (people, first, plans, { g = land(32), sky = FREE, more = {} } = {}) => { const m = wild(null, more); m.top = { ...m.top, sky, ...more.top }; return world(people, first, plans, { ground: g, more: m }); };
// 하늘과 땅과 물건을 함께 센다. { 하늘이 얻은 물, 까닭마다 드나든 것 }(kg)
const book = (w, sec, step = 60) => {
  const area = w.own.ground.read.wide(),
    sky = w.own.sky.read;
  let came = 0,
    rain = 0,
    said = 0,
    last = null;
  w.run(60);
  const s0 = sky.plan(),
    up0 = sky.up(),
    out0 = { ...w.bench.sub.outside() };
  for (let t = 0; t < sec; t += step) {
    said += (sky.rain() * step * area) / 3600;
    w.run(step);
    const S = sky.plan();
    if (S !== last && last) (came += S.came * area), (rain += (S.rain / 2) * area);
    last = S;
  }
  const out = Object.fromEntries(Object.entries(w.bench.sub.outside()).map(([k, v]) => [k, v - (out0[k] ?? 0)]).filter(([, v]) => Math.abs(v) > 1e-9));
  return { '하늘이 얻은 물': (wet(last) - wet(s0)) * area + sky.up() - up0 - came + rain, '하늘이 내준 비': rain, said, '세계에서 드나든 것': out, area, S: last };
};
const cut = ({ S, ...o }) => o;
const D = {
  // 4. 든 양과 나간 양
  마름: () => {
    const w = make([], [{ kind: '저고리', n: 3, at: { p: [0, 0, 0] }, s: { wet: 1 } }, { kind: '그릇', at: { p: [2, 0, 0] } }, { kind: '물', n: 1, at: { in: 1 } }], {});
    show('젖은 저고리 셋과 물 한 그릇, 젖은 흙. 여섯 시간', cut(book(w, 6 * 3600)));
  },
  사람: () => {
    const w = make([man(1, [0, 0, 0])], [{ kind: '그릇', n: 1, at: { p: [0.4, 0, 0] } }, { kind: '물', n: 1, at: { in: 0 } }], { 1: [[gulp({ p: [0.4, 0, 0], like: '물' }, 1)], [rest(1e6)]] }, { g: land(32), more: { top: { ground: { mat: '흙', grip: 6200, digs: 300000, soils: {}, damp: 0, draws: [] } } } });
    const b0 = w.T.kg(w.k(1)), o = cut(book(w, 24 * 3600, 300));
    show('마른 땅에서 물 한 그릇을 마시고 하루를 산 사람. 목마름', w.own.bodies.read.of(w.k(1)).g.thirst, '몸무게', b0, w.T.kg(w.k(1)), '남은 물', w.show('물'), o);
  },
  장작: () => {
    const w = make([], [{ kind: '화로', at: { p: [0, 0, 0] } }, ...[0, 1, 2].map((i) => ({ kind: '가지', at: { p: [-0.07, 0.07 + 0.17 * i, 0] } }))], {}, { more: { top: { ash: '재', ground: { mat: '흙', soils: {}, damp: 0, draws: [] } } } });
    for (const o of w.T.all().filter((o) => o.kind === '가지')) { w.own.things.do.turn(o.k, { heat: 600 }); w.own.fire.do.light({ k: o.k, t: w.own.time.read.now() }); }
    const kg = w.T.all().filter((o) => o.kind === '가지').reduce((s, o) => s + w.T.kg(o.k), 0);
    show(`장작 ${r(kg)}kg을 태움. 나무 1kg이 타면 물 0.54kg이 나온다(셀룰로스의 셈)`, cut(book(w, 8 * 3600)));
  },
  '비 맞는 짚': () => {
    for (const n of [0, 1, 10, 40]) {
      const w = make([], Array.from({ length: n }, (_, i) => ({ kind: '짚단', at: { p: [-6 + (i % 10) * 1.2, 0, -4 + Math.floor(i / 10) * 1.2] } })), {}, { sky: steady({ rain: 6 }) });
      const o = book(w, 2 * 3600);
      show('짚단', n, '두 시간. 하늘이 내준 비 kg', o['하늘이 내준 비'], '하늘이 분마다 내린다고 한 비 kg', o.said, '세계가 받은 비 kg', o['세계에서 드나든 것']['하늘이 내림'], '짚이 머금은 물', w.T.all().filter((q) => q.kind === '짚단').reduce((s, q) => s + (q.s.wet ?? 0) * w.T.sips(q.k), 0));
    }
  },
  물낯: () => {
    const N = 32, runs = [[0, N * N]];
    const T = { more: { top: { ground: { mat: '흙', soils: { 흙: { in: 0, hold: 0, film: 0.1 } }, damp: 0, draws: [] } } } };
    const dry = make([], [], {}, { g: land(N), ...T }),
      pond = make([], [], {}, { g: land(N, (x, z) => (Math.max(Math.abs(x), Math.abs(z)) < 7.4 ? -60 : 0), (x, z) => (Math.max(Math.abs(x), Math.abs(z)) < 7.4 ? 50 : 0)), ...T }),
      river = make([], [], {}, { g: land(N, () => -60, () => 50, { waters: [{ kind: '물', name: '내', runs, top: -10, flows: [1, 0, 0] }] }), ...T });
    for (const [n, w] of [['마른 땅', dry], ['온통 못', pond], ['온통 흐르는 내', river]]) { const o = book(w, 24 * 3600, 600); show(n, '하루에 하늘이 받은 mm', o['하늘이 얻은 물'] / o.area, '하늘의 이슬점', w.own.sky.read.dew(w.own.time.read.now()), '물 깊이', w.own.ground.read.depth(500), '흐름', w.own.ground.read.run(0, 0)); }
  },
  // 1. 안 적힌 것
  '땅의 넓이': () => {
    for (const n of [16, 32, 64, 128]) {
      const w = make([], [{ kind: '양동이', at: { p: [0, 0, 0] } }, { kind: '물', n: 5, at: { in: 0 } }], {}, { g: land(n), more: { top: { ground: { mat: '흙', soils: {}, damp: 0, draws: [] } } } });
      w.run(60);
      const k = w.T.all().find((o) => o.kind === '물').k, was = wet(w.own.sky.read.plan()), d0 = w.own.sky.read.dew(w.own.time.read.now());
      for (let i = 0; i < 5; i++) { const o = w.T.of(k); if (o && o.n > 0.9) w.bench.sub.submit([['things.lose', k, 0.9, o.at, '마름']], 0, '끓어 나감'); }
      w.run(1800);
      show(`한 변 ${n / 2}m인 땅에서 물 4.5kg이 김이 됨`, '하늘의 물이 는 만큼 mm', wet(w.own.sky.read.plan()) - was, '이슬점', d0, w.own.sky.read.dew(w.own.time.read.now()));
    }
  },
  '비탈의 모양': () => {
    const G = { '평지': land(32), '낮은 비탈(16m에 3.2m)': land(32, (x) => 20 * (x + 8)), '긴 비탈(64m에 12.8m)': land(128, (x) => 20 * (x + 32)), '가운데가 솟은 산(높이 10m)': land(64, (x) => 1000 * Math.max(0, 1 - Math.abs(x) / 12)), '골짜기(깊이 10m)': land(64, (x) => 1000 * Math.min(1, Math.abs(x) / 12)), '한쪽이 낭떠러지(5m 턱 하나)': land(32, (x) => (x > 0 ? 500 : 0)) };
    for (const [n, g] of Object.entries(G)) { const w = make([], [], {}, { g }); show(n, '하늘이 읽는 기울기', w.own.ground.read.tilt()); }
    const w = make([], [], {}, { g: land(32) }); for (let c = 0; c < 1024; c++) w.own.ground.do.dig(c, 0.2 * ((c % 32) * 0.5)); show('평지에 흙을 쌓아 비탈로 바꾼 뒤', w.own.ground.read.tilt());
  },
  '이름과 차례': () => {
    const one = (L, people = []) => { const w = make(people, L, Object.fromEntries(people.map((p) => [p.key, [[rest(1e6)]]])), { sky: A0 }); for (let i = 0; i < 48; i++) w.run(1800); return w.own.sky.read.plan(); }, near = (x, y) => Math.max(...['V', 'low', 'cloud', 'mist', 'rain', 'p', 'q', 'lump'].map((k) => Math.abs(x[k] - y[k])));
    const a = { kind: '저고리', n: 1, at: { p: [0, 0, 0] }, s: { wet: 1 } }, b = { kind: '짚단', at: { p: [3, 0, 0] } };
    show('넣은 차례를 바꿔도 하루 뒤 하늘의 양 가운데 가장 크게 다른 것', near(one([a, b]), one([b, a])), '사람을 하나 세워도', near(one([a, b]), one([a, b], [man(1, [5, 0, 5])])));
  },
  // 천둥(where 의 2-law/weather.js)
  천둥: async () => {
    const { fade } = await import(ENG + '/engine/0-kernel/say.js');
    for (const d of [300, 600, 1200, 12000]) show('천둥이 친 데까지', d + 'm(높이 200m)', '내는 크기', 0.35 * (1 + (d * d) / 60), '땅 가운데의 귀에', fade(0.35 * (1 + (d * d) / 60), Math.sqrt(d * d + 200 * 200)));
  },
};
for (const n of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(D)) { show('\n== ' + n); try { await D[n](); } catch (e) { show('돌릴 수 없음', String(e.stack).slice(0, 600)); } }
