// 법칙 174 · 175 · 176 의 장면. node scenes/laws/s59c-push.mjs 이름 …  뺀 엔진은 ENG=/tmp/s59c/engine CUT=174
const E = process.env.ENG ?? new URL('../../engine', import.meta.url).pathname,
  { scene, ground, N } = await import(E + '/test/kit4.js'),
  { man, grip, go, pose, rest, wind: twine, wear, carry } = await import(E + '/test/kit.js');
const r = (v, n = 3) => Math.round(v * 10 ** n) / 10 ** n,
  put = (n, x) => console.log((process.env.CUT ? '[뺌 ' + process.env.CUT + '] ' : '') + n + ' ' + JSON.stringify(x)),
  now = (w) => w.own.time.read.now(),
  plate = (h, x = {}) => ({ mat: '나무', parts: [{ block: [0, 0, 0], h }], ...x });
// f(v) 가 참이 되는 가장 작은 v 를 lo ~ hi 에서 찾는다
const edge = (f, lo, hi, n = 7) => { if (!f(hi)) return '>' + hi; if (f(lo)) return '<' + lo; for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if (f(m)) hi = m; else lo = m; } return r(hi, 1); };
// 바람 속에 선 사람이 널을 쥐고 있다. 놓치는 바람(m/s)
const held = ({ strong = 12, n = 1, h = [0.003, 0.45, 0.6], dens = 1, men = 1, hurt } = {}, sec = 200) => (v) => {
  const P = Array.from({ length: men }, (_, i) => man(i + 1, [0, 0, i ? 0.6 : 0], { strong, dir: [0, i ? -1 : 1] })),
    L = Array.from({ length: n }, (_, i) => ({ kind: '널' + i, at: { p: [-6, h[1], -6 + i] } })),
    w = scene(L, { people: P, plans: Object.fromEntries(P.map((p) => [p.key, [[rest(9000)]]])), sky: { wind: v, to: [1, 0] }, more: { kinds: Object.fromEntries(L.map((o) => [o.kind, plate(h, { fill: 0.3 * dens })])) } });
  /* 바람에 넘어지기 앞에 손에 쥐여 준다 */ for (const o of L) w.bench.sub.submit([['things.move', w.find(o.kind).k, 1, w.find(o.kind).at, { hand: P.map((p) => w.k(p.key)), i: now(w) }]]);
  hurt?.(w, w.k(1));
  const got = () => L.filter((o) => w.T.all().some((x) => x.kind === o.kind && x.at.hand)).length;
  w.run(sec);
  return got() < n;
};
const RIVER = { rain: '물', waters: [{ kind: '물', top: -20, flows: [0, 0, 1], runs: Array.from({ length: 32 }, (_, j) => [j * 32 + 18, 8]) }] },
  bed = (d) => (x) => (x > 1 && x < 5 ? -d - 20 : 0),
  stream = (slope, q = 3) => ({ ground: { stream: { q, slope, rough: 0.04, plain: 0.07, m2: 1e6, keep: 5, lag: 0.02, bears: { deep: 1.15, fast: 0.8, both: 0.8 } } } }),
  brook = (d = 130) => ground(bed(d), (x) => (x > 1 && x < 5 ? d : 0), RIVER),
  POND = ground((x, z) => (Math.abs(x) < 7.6 && Math.abs(z) < 7.6 ? -150 : 0), (x, z) => (Math.abs(x) < 7.6 && Math.abs(z) < 7.6 ? 130 : 0));
// 못에 띄운 것이 한 분에 간 빠르기(m/s)
const sail = (K, wind, sec = 60) => { const w = scene([{ kind: '배', at: { p: [-6, -0.4, 0] } }], { ground: POND, sky: { wind, to: [1, 0] }, more: { kinds: { 배: K } } }); w.run(60); const a = w.T.at(w.find('배').k, now(w)).p[0]; w.run(sec); const o = w.find('배'); return o ? r((w.T.at(o.k, now(w)).p[0] - a) / sec, 4) : '떠남'; },
  hull = (h, fill, more = []) => ({ mat: '나무', parts: [{ block: [0, h[1], 0], h, fill }, ...more] });
const S = {
  손힘: () => [1.2, 4, 12, 40, 120].map((strong) => [strong, edge(held({ strong }), 1, 100)]),
  널수: () => [1, 2, 3].map((n) => [n, edge(held({ n }), 1, 100)]),
  손수: () => [1, 2].map((men) => [men, edge(held({ men }), 1, 100)]),
  널무게: () => [0.1, 1, 5, 10, 20, 40, 60].map((dens) => [dens, '무게N ' + r(9.8 * 560 * 0.3 * dens * 8 * 0.003 * 0.45 * 0.6, 0), edge(held({ dens }), 1, 100)]),
  널넓이: () => [[0.003, 0.14, 0.19], [0.003, 0.45, 0.6], [0.003, 0.9, 0.9], [0.003, 1.4, 1.9]].map((h) => [r(4 * h[1] * h[2], 2), edge(held({ h }), 1, 100)]),
  몸: () => [['성함', null], ['앓음 30', (w, k) => w.own.bodies.do.ail(k, 30)], ['앓음 60', (w, k) => w.own.bodies.do.ail(k, 60)], ['팔 다침 30', (w, k) => w.own.bodies.do.hurt(k, 'arm', 30)], ['팔 다침 90', (w, k) => w.own.bodies.do.hurt(k, 'arm', 90)], ['지침 50', (w, k) => w.own.bodies.do.bear(k, 0, now(w), 50)]].map(([n, hurt]) => [n, edge(held({ hurt }, 60), 1, 100)]),
  // 176. 못에 띄운 상자배가 가는 빠르기(m/s)
  배바람: () => [0, 0.3, 0.6, 1.2, 2.4, 4.8].map((v) => [v, sail(hull([0.3, 0.2, 0.3], 0.2), v)]),
  배무게: () => [0.05, 0.2, 0.8, 1.6].map((f) => ['잠긴 몫 ' + r(0.56 * f, 2), sail(hull([0.3, 0.2, 0.3], f), 2)]),
  // 높이는 같고 너비만 다른 돛. 무게는 거의 같다(얇은 천)
  돛: () => [0, 0.05, 0.5, 1.5].map((W) => ['돛 ㎡ ' + r(2 * W * 1.6, 2), sail(hull([0.3, 0.2, 0.3], 0.4, W ? [{ mat: '천', block: [0, 1.2, 0], h: [0.004, 0.8, W], fill: 0.2 }] : []), 1.5)]),
  // 175. 허리까지 오는 물살에 선 사람. 몸무게만 다르다. [빠르기, 간 거리 m, 자세]
  선사람: () => [20, 63, 300].map((kg) => { const w = scene([], { people: [man(1, [3, -0.8, -5], { kg })], plans: { 1: [[rest(9000)]] }, ground: ground((x) => (x > 1 && x < 5 ? -80 : 0), (x) => (x > 1 && x < 5 ? +(process.env.D ?? 60) : 0), RIVER), sky: { wind: 0 }, more: stream(+(process.env.SLOPE ?? 0.004), +(process.env.Q ?? 3)) }); const v = w.own.ground.read.run(3, -5)[1], y0 = w.own.ground.read.water(3, -5), push = w.bench.from.currents(w.k(1), 0).reduce((s, x) => s + x[1][2], 0); w.run(300); if (!w.own.bodies.read.all().length || !w.T.of(w.k(1))) return [kg, '떠나감']; const p = w.T.at(w.k(1), now(w)).p; return [kg, '깊이×빠르기 ' + r(w.own.ground.read.water(3, -5) * w.own.ground.read.run(3, -5)[1]), '깊이 ' + r(w.own.ground.read.water(3, -5)), '미는 힘N ' + r(w.bench.from.currents(w.k(1), 0).reduce((s, x) => s + x[1][2], 0), 0), r(p[2] + 5), w.T.pose(w.k(1))]; }),
  // 174. 끈을 쥐었고, 끈의 끝에 큰 널이 매였다. 널이 받는 바람을 손이 버티나
  끈끝널: () => [5, 40].map((v) => { const w = scene([{ kind: '널0', at: { p: [0.6, 1.2, 0] } }, { kind: '끈막대', at: { p: [0, 0.9, 0.3] } }], { people: [man(1, [0, 0, 0], { dir: [0, 1] })], plans: { 1: [[rest(9000)]] }, sky: { wind: v, to: [1, 0] }, more: { kinds: { 널0: plate([0.003, 1.2, 0.9], { fill: 0.3 }), 끈막대: plate([0.02, 0.02, 0.3]) } } }), a = w.find('끈막대'), b = w.find('널0'); w.bench.sub.submit([['things.move', a.k, 1, a.at, { hand: [w.k(1)], i: now(w) }]]); w.bench.sub.submit([['joins.tie', { a: b.k, pa: [0, 0, 0], b: a.k, pb: [0, 0, 0.3], by: { fit: 1 }, firm: 1 }]]); const F = w.bench.from.currents(b.k, v * 1.25).reduce((s, x) => s + x[1][0], 0); w.run(120); return [v, '널이 받는 힘N ' + r(F, 0), '막대 쥠 ' + !!w.find('끈막대')?.at.hand, '널 높이 ' + r(w.T.at(w.find('널0').k, now(w)).p[1]), '이음 ' + w.own.joins.read.of(w.find('널0').k).length]; }),
  // 175. 같은 말뚝(땅 위로 60cm)을 묻은 깊이마다: 물살이 데려가나, 같은 힘의 바람이 넘어뜨리나
  말뚝: () => [0.03, 0.08, 0.15, 0.3, 0.6].map((d) => {
    const kinds = { 말뚝: { mat: '나무', parts: [{ rod: [[0, -d, 0], [0, 0.6, 0]], r: 0.05 }] } },
      F = (w) => Math.hypot(...[0, 2].map((i) => w.bench.from.currents(w.find('말뚝').k, w.bench.own.sky?.read?.wind?.()).reduce((s, x) => s + x[1][i], 0))),
      still = (w, p) => { const o = w.find('말뚝'); if (!o) return '떠남'; const a = w.T.at(o.k, now(w)); return Math.hypot(a.p[0] - p[0], a.p[2] - p[2]) > 0.2 ? '떠내려감' : Math.abs(a.q[3]) < 0.95 ? '넘어짐' : '서 있음'; },
      A = scene([{ kind: '말뚝', at: { p: [3, -1.5, -4] } }], { ground: brook(), sky: { wind: 0 }, more: { ...stream(0.02, 6), kinds } }),
      fw = F(A);
    A.run(300);
    const probe = scene([{ kind: '말뚝', at: { p: [0, 0, 0] } }], { sky: { wind: 10, to: [0, 1] }, more: { kinds } }), f10 = Math.hypot(...[0, 2].map((i) => probe.bench.from.currents(probe.find('말뚝').k, 10, { d: [0, 1] }).reduce((s, x) => s + x[1][i], 0))),
      v = 10 * Math.sqrt(fw / f10),
      B = scene([{ kind: '말뚝', at: { p: [0, 0, 0] } }], { sky: { wind: v, to: [0, 1] }, more: { kinds } });
    B.run(300);
    return ['묻은 깊이 ' + d, '힘N ' + r(fw, 0), '물 ' + still(A, [3, 0, -4]), '바람 ' + r(v, 0) + 'm/s ' + still(B, [0, 0, 0])];
  }),
};
export { S, held, edge, scene, ground, man, grip, go, pose, rest, RIVER, brook, stream, POND, sail, hull, r, put, now, plate, N, E, twine };
if (process.argv[1].endsWith('s59c-push.mjs')) for (const n of process.argv.slice(2)) { const t = Date.now(); try { put(n, S[n]()); } catch (e) { put(n, '못 돌림: ' + e.stack.slice(0, 400)); } console.error(n, Date.now() - t, 'ms'); }
