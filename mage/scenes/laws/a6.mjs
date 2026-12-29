// 카드 108 ~ 152 감사의 장면. node scenes/laws/a6.mjs <번호> [둘째]. 법칙을 뺀 엔진(/tmp/s6-<번호>)에서도 같은 파일을 돌린다
import { world, man, rest, pose, go, tub, inner } from '../../engine/test/kit.js';
import { ground, scene, wild, cell } from '../../engine/test/kit4.js';
import matter from '../../engine/0-land/matter.json' with { type: 'json' };
import { meal, mix } from '../../engine/0-kernel/stuff.js';
import * as air from '../../engine/0-kernel/air.js';
import { chance } from '../../engine/0-kernel/rand.js';
import { load } from '../../engine/0-land/load.js';
const [N, sub] = process.argv.slice(2),
  r = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d,
  out = (...x) => console.log(x.map((v) => (typeof v === 'string' ? v : JSON.stringify(v))).join('  ')),
  on = (x) => !sub || sub === x;
const lump = (of, x = {}) => ({ [x.name ?? '덩이']: { of, guard: 1, leak: 0 } });
const chunk = { mat: '날것', parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.0833] }] }; /* 1L · 0.5kg 이 되게 fill */
const K1 = (names) => Object.fromEntries(names.map((n) => [n, { ...chunk, fill: 1, parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.08333] }] }]));
const BODY = { hunger: 60, thirst: 60, tired: 10, sleepy: 10, gut: 0 };
const fed = (foods, { kg = 63, body = {}, plan = [rest(1e6)], ground: G, at = {}, min = 600, every = 60, tall = 1.7, more = {}, start = 10 } = {}) => {
  const names = Object.keys(foods),
    w = world([man(1, [0, 0, 0], { kg, tall, body: { ...BODY, ...body }, at })], [], { 1: [plan] }, { more: { kinds: { ...K1(names), 똥: { mat: '똥', flows: 1 }, ...more.kinds }, truth: { ...Object.fromEntries(names.map((n) => [n, { of: foods[n].of, guard: 1, leak: 0 }])), 똥: { of: { 물: 0.75, 셀룰로스: 0.25 }, guard: 1, leak: 0 } }, dung: '똥', mats: { 똥: { dens: 1000 } }, top: { start: start * 3600 } }, ...(G ? { ground: G } : {}) }),
    k = w.k(1),
    b = () => w.own.bodies.read.of(k);
  for (const n of names) {
    
    w.own.things.do.gain({ kind: n, n: foods[n].n ?? 1, s: foods[n].s ?? {} }, { gut: k }, 9000000 + names.indexOf(n));
  }
  const self = () => w.bench.sense.near(k).self,
    L = [];
  const s0 = self();
  L.push([0, { ...s0.g }, { ...b().g }, s0.belly]);
  for (let m = every; m <= min; m += every) {
    w.run(every * 60);
    if (!b().alive) break;
    const s = self();
    L.push([m, { ...s.g }, { ...b().g }, s.belly]);
  }
  return { w, k, L, b };
};
if (N === '108') {
  const S = matter.stuff,
    e = (of, s) => ((o) => ({ kcal: r(o.kcal, 0), 앓음: r(o.taint, 1), 나옴: r(o.left, 2) }))(meal(mix(of, S), s));
  if (on('가')) for (const [n, of] of Object.entries({ 전분: { 전분: 1 }, 당: { 당: 1 }, 기름: { 기름: 1 }, 톱밥: { 셀룰로스: 0.6, 나무질: 0.4 }, 단백질: { 단백질: 1 }, '진짜 마': load('brook').truth.kinds.마.of })) out(n, '날로', e(of, {}), '반', e(of, { set: 0.5 }), '익혀', e(of, { set: 1 }));
  if (on('나')) for (const s of [{}, { set: 1 }, { rot: 0.5 }, { set: 1, rot: 0.5 }]) out('독 1% 전분', s, e({ 전분: 0.99, '떫은 것': 0.01 }, s));
  if (on('다')) for (const rot of [0, 0.25, 0.5, 0.9, 1]) out('썩은 만큼', rot, '당', e({ 당: 1 }, { rot }), '톱밥', e({ 셀룰로스: 1 }, { rot }));
  if (on('라')) for (const [n, o] of Object.entries({ '날 전분 300g': { of: { 물: 0.7, 전분: 0.3 } }, '익힌': { of: { 물: 0.7, 전분: 0.3 }, s: { set: 1 } }, '당': { of: { 물: 0.7, 당: 0.3 } }, '톱밥': { of: { 물: 0.7, 셀룰로스: 0.3 } }, '독': { of: { 물: 0.7, 전분: 0.299, '떫은 것': 0.001 }, s: { set: 1 } } })) {
    const { w, L, b } = fed({ x: o }, { min: 720, every: 720 });
    out(n, '열두 시간 뒤 배고픔', r(L.at(-1)[2].hunger), '앓음', r(b().sick), '볼일', r(L.at(-1)[2].full), '배에 남은 것', w.T.gut(w.k(1)).map((q) => [q.kind, r(q.n, 2)]));
  }
}
if (N === '109') {
  const F = { 돌: { of: { 광물: 1 } }, 톱밥: { of: { 셀룰로스: 1 } }, 빵: { of: { 물: 0.35, 전분: 0.65 }, s: { set: 1 } }, 물: { of: { 물: 1 } }, 기름: { of: { 기름: 1 } } };
  const kg = (w) => r(w.T.gut(w.k(1)).filter((q) => !(q.s.spent >= 1)).reduce((s, q) => s + w.T.kg(q.k), 0), 3);
  if (on('가')) for (const n in F) {
    const { w } = fed({ [n]: { ...F[n], n: 1 } }, { min: 1, every: 1, body: { hunger: 90, thirst: 90 } }),
      A = [kg(w)];
    for (let i = 0; i < 10; i++) w.run(1800), A.push(kg(w));
    out(n, '배에 남은 kg, 30분마다', A);
  }
  if (on('나')) for (const n of [0.2, 0.6]) {
    const { L } = fed({ 빵: { ...F.빵, n } }, { min: 480, every: 60, body: { hunger: 95 } });
    out('빵', n, '한 시간마다 배고픔(참)', L.map((x) => r(x[2].hunger)));
  }
  if (on('다')) for (const [n, f] of Object.entries({ '따로': { 빵: { of: { 전분: 1 }, s: { set: 1 }, n: 0.2 }, 물: { of: { 물: 1 }, n: 0.4 } }, '섞은 죽': { 죽: { of: { 전분: 1 / 3, 물: 2 / 3 }, s: { set: 1 }, n: 0.6 } } })) {
    const { L } = fed(f, { min: 120, every: 20, body: { thirst: 80, hunger: 80 } });
    out(n, '20분마다 목마름(참)', L.map((x) => r(x[2].thirst)), '배고픔', L.map((x) => r(x[2].hunger)));
  }
}
if (N === '110') {
  const F = { 물: { of: { 물: 1 } }, 톱밥: { of: { 셀룰로스: 1 } }, 빵: { of: { 물: 0.35, 전분: 0.65 }, s: { set: 1 } }, 없음: null };
  if (on('가')) for (const n in F) {
    const { L } = fed(F[n] ? { [n]: { ...F[n], n: 1 } } : {}, { min: 300, every: 60 });
    out(n, '한 시간마다 느낌', L.map((x) => r(x[1].hunger)), '참', L.map((x) => r(x[2].hunger)), '배', L.map((x) => x[3]));
  }
  if (on('나')) for (const n of ['없음', '물']) {
    const { L, b } = fed(F[n] ? { [n]: { ...F[n], n: 1.5 } } : {}, { min: 360, every: 60, body: { hunger: 96, thirst: 30 } });
    out('굶은 사람', n, '느낌', L.map((x) => r(x[1].hunger)), '참', L.map((x) => r(x[2].hunger)), '앓음', r(b().sick));
  }
  if (on('다')) for (const [who, need] of [['목마른', { thirst: 75, hunger: 10 }], ['배고픈', { hunger: 82, thirst: 10 }]]) for (const n of ['없음', '물', '톱밥']) {
    const { w, b, k } = fed(F[n] ? { [n]: { ...F[n], n: 1.6 } } : {}, { min: 1, every: 1, body: { ...need, sleepy: 80, tired: 60 }, at: { pose: 'lie' }, plan: [rest(1e6)], start: 23 });
    w.own.bodies.do.sleep(k, w.own.time.read.now());
    const s = w.bench.sense.near(k).self.g;
    let m = 0;
    while (b().asleep && m < 900) w.run(60), m++;
    out(who, n, '느낌', [r(s.hunger), r(s.thirst)], '참', [r(b().g.hunger), r(b().g.thirst)], '깬 때(분)', m);
  }
}
if (N === '111') {
  if (on('가')) for (const kg of [15, 30, 60, 90]) {
    const a = fed({ 빵: { of: { 물: 0.35, 전분: 0.65 }, s: { set: 1 }, n: 0.05 } }, { kg, min: 300, every: 300, body: { hunger: 45, thirst: 20 } }),
      z = fed({}, { kg, min: 600, every: 600, body: { hunger: 20, thirst: 20 } }),
      z2 = fed({}, { kg, min: 300, every: 300, body: { hunger: 45, thirst: 20 } });
    out(kg + 'kg', '열 시간 굶어 오른', r(z.L.at(-1)[2].hunger - 20), '빵이 던 만큼', r(z2.L.at(-1)[2].hunger - a.L.at(-1)[2].hunger), '목마름', r(z.L.at(-1)[2].thirst - 20));
  }
  if (on('나')) for (const kg of [15, 30, 60, 90]) {
    const f = (walk) => ((w) => (w.run(900), w.own.bodies.read.of(w.k(1)).g))(world([man(1, [-6, 0, 0], { kg, tall: 1.1 + kg / 100, strong: 12 })], [], { 1: [[...(walk ? Array.from({ length: 40 }, (_, i) => go([i % 2 ? -6 : 6, 0, 0])) : []), rest(9999)]] })),
      a = f(1), z = f(0);
    out(kg + 'kg', '걸어서 더 고픈', r(a.hunger - z.hunger, 2), '더 지친', r(a.tired - z.tired, 2));
  }
}
if (N === '112') {
  const lands = ['brook', 'river', 'hill', 'sky'].map((n) => [n, load(n).truth.sky]),
    H = 24 * 365,
    run = (A, seed = 1, more = 0) => {
      let S = air.calm(A), wet = 0, sum = 0, wind = 0, cov = 0, pair = 0, was = 0, covDry = 0, q = [], spell = [];
      for (let i = 0; i < H * 2; i++) {
        const h = ((i / 2) % 24), sun = Math.max(0, Math.sin(((h - 6) / 12) * 3.14159)),
          roll = (what) => ((j) => (j(0) + j(1) + j(2) - 1.5) * 2)((n) => chance(seed, i, '하늘', what, n));
        S = air.pass(S, A, { T: 17, sun, more }, 0.5, roll);
        const R = air.rainOf(S);
        if (R > 0) { wet++; sum += R / 2; if (was) pair++; }
        if (air.coverOf(S) >= 1) { cov++; if (!(R > 0)) covDry++; }
        wind += air.windOf(S).v;
        was = R > 0;
      }
      const n = H * 2;
      return { '비 오는 몫%': r((100 * wet) / n), '한 해 mm': r(sum, 0), '바람': r(wind / n, 1), '비 다음 또 비%': r((100 * pair) / Math.max(1, wet)), '다 덮인 몫%': r((100 * cov) / n), '덮였는데 안 옴%': r((100 * covDry) / n) };
    };
  if (on('땅')) for (const [n, A] of lands) out(n, run(A));
  const A = lands[0][1];
  if (on('가')) for (const press of [-15, -5, 0, 5, 15]) out('여느 기압', press, run({ ...A, press }));
  if (on('나')) for (const mean of [-5, 2, 8.7, 14]) out('이슬점', mean, '기압 -10', run({ ...A, press: -10, damp: { ...A.damp, mean } }));
  if (on('라')) { /* 비가 며칠 와도 물기가 주나 */ const B = { ...A, press: -20, lumps: 0, steep: { mean: [0, 0], spread: 0 }, damp: { mean: 15, spread: 0 } }; let S = { ...air.calm(B) }, sum = 0; const Q = []; for (let i = 0; i < 48 * 10; i++) { S = air.pass(S, B, { T: 17, sun: 0.3 }, 0.5, () => 0); sum += air.rainOf(S) / 2; if (i % 48 === 47) Q.push([r(sum, 0), r(S.q, 2)]); } out('열흘 내리 온 비 [쌓인 mm, 이슬점]', Q); }
}
if (N === '122') {
  const f = (F, h = 0) => {
    const w = world([man(1, [0, 0, 0], { body: BODY })], [], { 1: [[rest(1e6)]] }), k = w.k(1);
    F(w, k);
    const v = w.bench.sense.near(k);
    w.run(1);
    if (h) w.run(h * 3600);
    return { 그때: v.felt, 뒤: w.bench.sense.near(k).felt, 상처: v.self.wounds, w, k };
  };
  if (on('가')) for (const [where, d] of [['arm', 5], ['leg', 5], ['head', 40], ['body', 0.4]]) out(where, d, f((w, k) => w.own.bodies.do.hurt(k, where, d)).그때);
  if (on('나')) for (const L of [[['arm', 40], ['leg', 1]], [['leg', 1], ['arm', 40]]]) { const o = f((w, k) => L.forEach(([p, d]) => w.own.bodies.do.hurt(k, p, d))); out('한 초에', L, '느낀 것', o.그때, '상처', o.상처); }
  if (on('다')) { const o = f((w, k) => w.own.bodies.do.hurt(k, 'arm', 60), 1); out('한 시간 뒤 느낌', o.뒤, '상처', o.w.own.bodies.read.of(o.k).wounds); }
}
if (N === '130') {
  const night = (g, x = {}) => {
    const w = world([man(1, [0, 0, 0], { body: { hunger: 10, thirst: 10, tired: 20, sleepy: 80, gut: 0, ...g }, at: { pose: 'lie' } }), ...(x.loud ? [man(2, [0, 0, x.z ?? 4])] : [])], [], { 1: [[rest(1e6)]], 2: [{ acts: [rest(1e6)], say: { to: 'all', loud: x.loud ?? 1, c: { s: 'hunger', w: 'i' } } }] }, { more: { top: { start: (x.at ?? 23) * 3600 } } }),
      k = w.k(1), b = () => w.own.bodies.read.of(k);
    w.own.bodies.do.sleep(k, w.own.time.read.now());
    x.then?.(w, k);
    let m = 0;
    const step = x.loud ? 5 : 60;
    while (b().asleep && b().alive && m < (x.loud ? 60 : 50400)) w.run(step), m += step;
    return x.loud ? (b().asleep ? '안 깸' : m + '초') : r(m / 3600, 1) + '시간';
  };
  if (on('가')) { out('목마름', [10, 50, 70, 80, 90, 100].map((v) => [v, night({ thirst: v })])); out('볼일', [10, 70, 90].map((v) => [v, night({ gut: v })])); out('둘이 겹침(70 · 80)', night({ thirst: 70, hunger: 80 }), '셋', night({ thirst: 70, hunger: 80, gut: 60 })); }
  if (on('나')) for (const s of [95, 60, 30]) out('졸음', s, '소리 크기 1 · 0.5 · 0.3 · 0.15', [1, 0.5, 0.3, 0.15].map((loud) => night({ sleepy: s }, { loud, at: 12 })));
  if (on('다')) for (const [n, f] of [['성한', () => {}], ['다리 상처 60', (w, k) => (w.own.bodies.do.hurt(k, 'leg', 60), w.own.bodies.do.heard(k))], ['앓음 60', (w, k) => w.own.bodies.do.ail(k, 60)]]) out(n, night({}, { then: f }));
  if (on('다')) out('지침 95', night({ tired: 95 }), '때 100', night({ dirt: 100 }));
}
if (N === '147') {
  const pool = (cm) => ground(() => -cm, () => cm),
    dive = ({ tall = 1.7, cm = 200, start = 36000, body = {}, at = {}, sec = 0 }) => {
      const w = world([man(1, [0, -cm / 100, 0], { tall, kg: 63, body: { ...BODY, thirst: 10, hunger: 10, ...body }, at })], [], { 1: [[rest(1e6)]] }, { ground: pool(cm), more: { top: { start } } });
      return { w, k: w.k(1), b: () => w.own.bodies.read.of(w.k(1)), br: () => w.bench.sense.near(w.k(1)).self.g.breath };
    };
  if (on('가')) for (const s of [0, 20, 50]) { /* 못 뜨는 몸(지침 99)이 분의 s초에 잠긴다 */ const o = dive({ start: 36000 + s, body: { tired: 100 } }), A = [o.br()]; for (let i = 0; i < 5; i++) o.w.run(1), A.push(o.br()); out('분의', s, '초에 잠김. 1초마다 숨', A); }
  if (on('나')) for (const gap of [0, 10, 70]) {
    const o = dive({ start: 36000 + 5, body: { tired: 100 } }), A = [], k = o.k, T = o.w.own.things;
    o.w.run(210);
    A.push(['잠긴 지 210초', o.br(), o.b().gasp]);
    if (gap) { const a = T.read.of(k).at; T.do.move(k, 1, a, { p: [0, 0.1, 0], q: [0, 0, 0, 1], held: 1 }); A.push(['나온 바로 뒤', o.br(), o.b().gasp]); o.w.run(gap); A.push(['나와 숨 쉰 뒤', o.br(), o.b().gasp]); T.do.move(k, 1, T.read.of(k).at, { p: [0, -2, 0], q: [0, 0, 0, 1] }); A.push(['도로 잠긴 바로 뒤', o.br()]); }
    let n = 0;
    while (o.b().alive && n < 600) o.w.run(5), n += 5;
    A.push(['그 뒤 숨지기까지 초', n]);
    out('나와 있던 초', gap, A);
  }
  if (on('다')) for (const tall of [1.1, 1.5, 1.7, 1.85, 1.95]) { const o = dive({ tall, body: { tired: 5 } }), A = []; o.w.run(120); for (let i = 0; i < 5; i++) o.w.run(14), A.push(o.br()); out('떠 있는 키', tall, '14초마다 숨', A, '몸이 센 막힌 분', o.b().gasp, '자세', o.w.T.pose(o.k)); }
}
if (N === '151') {
  const wallK = (dens, w, h, th) => ({ kinds: { 담벽: { mat: '막', parts: [{ block: [0, h / 2, 0], h: [w / 2, h / 2, th / 2] }] } }, mats: { 막: { dens } } });
  const hear = ({ dens, wide = 4, high = 8, th = 0.3, a = [0, 0, -1.5], b = [0, 0, 1.5], G } = {}) => {
    const w = world([man(1, a), man(2, b)], dens ? [{ kind: '담벽', at: { p: [0, 0, 0] } }] : [], { 1: [[rest(1e6)]], 2: [[rest(1e6)]] }, { ...(dens ? { more: wallK(dens, wide, high, th) } : {}), ...(G ? { ground: G } : {}) });
    const e = (p) => [p[0], p[1] + 1.5, p[2]];
    return w.bench.from.muffles(e(b), e(a));
  };
  if (on('가')) for (const [n, d, th] of [['천', 300, 0.002], ['나무 2cm', 560, 0.02], ['돌 30cm', 2500, 0.3]]) out(n, '남는 몫', r(hear({ dens: d, th, wide: 7.8 }), 5));
  if (on('나')) out('높이 8m 돌벽의 너비 → 남는 몫', [1, 2, 4, 6, 7.8, 8.2, 10, 12, 15.5].map((wide) => [wide, r(hear({ dens: 2500, wide }), 4)]));
  if (on('나')) out('너비 15m 돌벽의 높이 → 남는 몫', [1.6, 2.4, 4, 5.2, 5.6, 8].map((high) => [high, r(hear({ dens: 2500, wide: 15, high }), 4)]));
  if (on('다')) out('흙언덕 높이(cm) → 남는 몫', [0, 200, 400].map((h) => [h, r(hear({ a: [0, 0, -5], b: [0, 0, 5], G: ground((x, z) => (Math.abs(z) < 2 ? h : 0)) }), 4)]));
  if (on('라')) out('사이의 말뚝 굵기(cm) → 남는 몫', [0, 1, 4, 8, 20, 50].map((c) => [c, r(hear(c ? { dens: 560, wide: c / 100, th: c / 100, high: 2.2 } : {}), 3)]));
}
if (N === '151' && on('마')) for (const [n, dens, wide] of [['벽 없음', 0, 1], ['돌벽 너비 6m', 2500, 6], ['7.8m', 2500, 7.8], ['15m', 2500, 15], ['15m 납벽', 11000, 15]]) {
  const w = world([man(1, [0, 0, -1.5]), man(2, [0, 0, 1.5])], dens ? [{ kind: '담벽', at: { p: [0, 0, 0] } }] : [], { 1: [{ acts: [rest(50)], say: { to: 'all', loud: 0.3, c: { s: 'hunger', w: 'i' } } }] }, { more: dens ? { kinds: { 담벽: { mat: '막', parts: [{ block: [0, 4, 0], h: [wide / 2, 4, 0.15] }] } }, mats: { 막: { dens } } } : {} });
  w.run(8);
  const h = (w.log[2] ?? []).flatMap((v) => v.heard ?? []).find((o) => o.voice === 1);
  out('여느 말소리 0.3,', n, h ? { 들린세기: h.loud, 알아들음: h.c ? 1 : 0 } : '안 들림');
}
if (N === '148') {
  const { home } = await import('../../engine/test/home.js'),
    fs = await import('node:fs'),
    lived = JSON.parse(fs.readFileSync(new URL('../../engine/test/lived.json', import.meta.url))),
    G = load('brook'),
    fruit = { mat: '날것', parts: [{ block: [0, 0.04, 0], h: [0.04, 0.04, 0.04] }] },
    of = { 물: 0.8, 당: 0.15, 섬유: 0.05 };
  // 처음 보는 것 둘. 어느 쪽을 먼저 삼키나. flip 이면 자리를 바꾼다
  const pick = (A, B, { flip = 0, hunger = 70, H = 5, fear = 0.5 } = {}) => {
    const w = home([man(1, [0, 0, 0], { nature: { 부지런: 0.5, 성미: 0.5, 겁: fear }, body: { hunger, thirst: 30, tired: 5, sleepy: 5, gut: 0 } })], ['갑', '을'].flatMap((n, i) => [0, 1].map((j) => ({ kind: n, at: { p: [(i ^ flip ? -1 : 1) * 1.5, 0, 0.6 + j * 0.3] } }))), { ground: ground(), start: 9 * 3600, more: { kinds: { ...Object.fromEntries(['마', '구운 마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙'].filter((k) => G.known.kinds[k]).map((k) => [k, G.known.kinds[k]])), 갑: { ...fruit, see: A.see }, 을: { ...fruit, see: B.see } }, truth: { ...G.truth.kinds, 갑: { of: A.of ?? of, guard: 1, leak: 0 }, 을: { of: B.of ?? of, guard: 1, leak: 0 } }, known: { lived }, top: { first: [{ s: A.s ?? {} }, { s: A.s ?? {} }, { s: B.s ?? {} }, { s: B.s ?? {} }] } } });
    let t = 0;
    const L = [];
    for (let h = 0; h < H; h++) w.run(3600);
    for (const d of w.did(1)) { t += d.sec ?? 0; if (d.do === 'gulp' && !d.no) L.push([d.act.what?.like, r(t / 60, 0) + '분', d.n]); }
    return L.slice(0, 4);
  };
  const P = (n, A, B, o) => out(n, '그대로', pick(A, B, o), '자리 바꿈', pick(A, B, { ...o, flip: 1 }));
  if (on('가')) P('갑=단내 을=없음, 속 같음', { see: ['둥긂', '단내'] }, { see: ['둥긂'] });
  if (on('가2')) P('갑=없음 을=단내, 속 같음', { see: ['둥긂'] }, { see: ['둥긂', '단내'] });
  if (on('가3')) P('둘 다 없음', { see: ['둥긂'] }, { see: ['둥긂'] });
  if (on('나')) P('갑=단내인데 속은 톱밥, 을=말 없고 속은 당', { see: ['둥긂', '단내'], of: { 셀룰로스: 1 } }, { see: ['둥긂'], of });
  if (on('다')) P('갑=빨강 을=검정', { see: ['둥긂', '빨강'] }, { see: ['둥긂', '검정'] });
  if (on('라')) P('갑=썩은 단내 을=성한 말 없음', { see: ['둥긂', '단내'], s: { rot: 0.5 } }, { see: ['둥긂'] });
  if (on('바')) P('갑=단내인데 반 넘게 숯 을=똑같이 숯, 말 없음', { see: ['둥긂', '단내'], s: { burnt: 0.6 } }, { see: ['둥긂'], s: { burnt: 0.6 } });
  if (on('마')) P('썩은 것뿐, 몹시 배고픔', { see: ['둥긂'], s: { rot: 0.5 } }, { see: ['둥긂'], s: { rot: 0.5 } }, { hunger: 95 });
}
if (N === '111' && on('다')) for (const kg of [20, 60]) {
  const { w, k, b } = fed({}, { kg, min: 1, every: 1, body: { hunger: 10, thirst: 10 } });
  let h = 0;
  while (b().alive && h < 24 * 20) { w.own.bodies.do.need(k, { thirst: -100, sleepy: -50, sore: -100, cold: -100, tired: -100 }); w.run(3600); h++; if ([24, 36, 48, 72, 96, 144].includes(h)) out(kg + 'kg 물은 마시고 굶음', h + '시간', '배고픔', r(b().g.hunger), '앓음', r(b().sick)); }
  out(kg + 'kg', b().alive ? '스무 날 뒤에도 삶' : '숨진 때 ' + h + '시간');
}
if (N === '152') {
  const ditch = ({ tilt = 30, L = 0, step = 0, rain = 0 } = {}) => {
    const w = scene([], { people: [man(1, [0, 0, 1])], plans: { 1: [[rest(1e6)]] }, sky: { rain, wind: 1 }, ground: ground((x, z) => (z > 3 && z < 3.6 ? -20 - (step ? (x < 0 ? step : 0) : tilt * (8 - x) * 0.5) : 0)), more: { ground: { soils: { 흙: { in: 0, hold: 0, film: 0.6 } } } } });
    for (let i = 0; i < 10; i++) { if (L) w.own.ground.do.pour(w.own.ground.read.cellOf(6, 3.3), L); w.run(60); }
    const W = w.bench.from.rushes().reduce((s, o) => s + o.W, 0);
    return [r(W, 1) + 'W', w.bench.sense.near(w.k(1)).heard.map((h) => [h.noise ?? 'voice', h.loud])];
  };
  if (on('가')) { for (const L of [0, 600, 1800]) out('비탈 30, 1분에 L', L, ditch({ L })); for (const step of [20, 60, 150]) out('턱 cm', step, ditch({ L: 1800, step })); }
  if (on('나')) for (const rain of [0, 5, 30]) out('비 mm', rain, ditch({ rain }));
}
