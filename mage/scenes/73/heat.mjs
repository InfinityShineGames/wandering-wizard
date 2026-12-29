// 검토 73 P: 열과 불의 저울. MAGE=<mage 폴더> node scenes/73/heat.mjs [이름]
const root = process.env.MAGE ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/\/$/, ''), E = root + '/engine/';
const { yard, live } = await import(E + 'test/yard.js');
const only = process.argv[2] ?? '', r = (v, d = 2) => (typeof v === 'number' ? Math.round(v * 10 ** d) / 10 ** d : v);
const say = (n, f) => { if (only && !n.startsWith(only)) return; const t0 = Date.now(); try { console.log(`[${n}]`, f(), `(${((Date.now() - t0) / 1000).toFixed(1)}초)`); } catch (e) { console.log(`[${n}] 선다:`, e.stack.slice(0, 400)); } };
const wall = (c, h) => ({ block: c, h }), box = (mat, h, x = {}) => [{ mat, parts: [wall([0, h[1], 0], h)], ...x }, {}];
const stick = (rad, long) => [{ mat: '나무', parts: [{ rod: [[0, rad, -long / 2], [0, rad, long / 2]], r: rad }] }, { rub: 0.6 }];
const KINDS = { 덩이: box('밀랍', [0.05, 0.05, 0.05]), 달군돌: box('돌', [0.15, 0.1, 0.15]), 막대: stick(0.03, 0.4), 굵은막대: stick(0.1, 0.6), 살코기: [{ mat: '날것', parts: [wall([0, 0.02, 0], [0.05, 0.02, 0.05])] }, { of: { 물: 0.64, 단백질: 0.2, 기름: 0.14, 광물: 0.02 } }],
  독: [{ mat: '질그릇', holds: 9, opens: 1, parts: [wall([0, 0.01, 0], [0.12, 0.01, 0.12]), wall([-0.11, 0.14, 0], [0.01, 0.12, 0.12]), wall([0.11, 0.14, 0], [0.01, 0.12, 0.12]), wall([0, 0.14, -0.11], [0.12, 0.12, 0.01]), wall([0, 0.14, 0.11], [0.12, 0.12, 0.01])] }, {}] };
const W = (first, air = 20, more = {}) => live(yard('brook', { kinds: KINDS, air: { day: air, night: air, rain: 0 }, first, ...more }), { plans: {}, ...(more.saved ? { saved: more.saved } : {}) });
const pot = (n, s) => [{ kind: '독', at: { p: [0, 0, 0] }, s: { heat: s.heat, core: s.heat } }, { kind: '개울물', n, at: { in: 0 }, s }];
// 하나를 다 태워 낸 열이 탄 것의 열과 맞나
for (const [kind, n, of] of [['막대', 1], ['굵은막대', 1], ['막대', 10], ['막대', 1, { 나무질: 0.5, 광물: 0.5 }], ['막대', 1, { 나무질: 0.2, 광물: 0.8 }], ['막대', 1, { 나무질: 0.05, 광물: 0.95 }]]) say(`태움 ${kind} ${n} ${JSON.stringify(of ?? '')}`, () => {
  const w = W([{ kind, n, at: { p: [0, 0, 0] }, ...(of ? { of } : {}) }]), b = w.all(kind)[0], kg = w.T.kg(b.k), M = w.T.mix(b);
  w.own.things.do.turn(b.k, { heat: 600 }); w.own.fire.do.light({ k: b.k, t: w.own.time.read.now(), W: 0 });
  let J = 0, m = 0, top = 0; const T = [];
  for (; m < 1500; m++) { w.run(60); const f = w.bench.from.burn.fires().find((x) => x.k === b.k); if (!f) break; J += f.W * 60; top = Math.max(top, f.W); if (m % 60 === 0) T.push(Math.round(w.T.of(b.k)?.s.heat ?? -1)); }
  return `${r(kg)}kg 낸 열 ${r(J / 1e6)}MJ / 든 열 ${r((kg * M.heat * (1 - M.sap)) / 1e6)}MJ = ${r(J / (kg * M.heat * (1 - M.sap)))} 가장 셀 때 ${Math.round(top)}W ${m}분 시간마다 ${T.slice(0, 12).join(' ')}도 재 ${r(w.all('재').reduce((s, o) => s + w.T.kg(o.k), 0), 3)}kg 남은 것 ${w.all(kind).map((o) => r(w.T.kg(o.k)) + 'kg ' + Math.round(o.s.heat) + '도')}`;
});
// 어는 물의 열: 잃은 열이 양에 맞나. 1 · 3 · 9kg 에서 다 어는 데 드는 때
for (const n of [0.3, 3, 9]) say(`얾 ${n}kg`, () => { const w = W(pot(n, { heat: 0.5 }), -10); let a = 0, b = 0; for (let m = 1; m <= 60 * 60; m += 10) { w.run(600); const o = w.all('개울물')[0]; if (!a && (o.s.thaw ?? 0) < -1) a = m; if (!b && (o.s.thaw ?? 0) < -333900) { b = m; break; } } const o = w.all('개울물')[0]; return `얼기 시작 ${a}분, 다 언 때 ${b}분 → 1kg에 ${r(b / n)}분, 지금 ${r(o.s.heat)}도 무게 ${r(o.n, 4)}`; });
// 이어도 같나: 반쯤 녹은 밀랍, 반쯤 언 물
say('이음', () => { const mk = (saved) => W([...pot(3, { heat: 1 }), { kind: '달군돌', at: { p: [3, 0, 0] }, s: { heat: 400, core: 400 } }, { kind: '덩이', at: { p: [3, 0.2, 0] } }], -10, { saved }), w = mk(); w.run(1500); const a = w.all('덩이')[0].s, s = JSON.parse(JSON.stringify((w.save ?? w.bench.save)())), v = mk(s); w.run(7200); v.run(7200); const q = (x) => JSON.stringify(x.T.all().map((o) => [o.kind, o.n, o.s, o.at])); return `저장 때 밀랍 ${r(a.heat)}도 녹음 ${Math.round(a.thaw ?? 0)}; 글자까지 같나 ${q(w) === q(v)}`; });
// 아무것도 안 달라져야 한다: 20도 방의 밀랍 · 물 · 살코기 · 나무 여섯 시간
say('짝 가만', () => { const w = W([{ kind: '덩이', at: { p: [0, 0, 0] } }, ...pot(3, { heat: 20 }).map((o, i) => (i ? { ...o, at: { in: 1 } } : { ...o, at: { p: [2, 0, 0] } })), { kind: '막대', at: { p: [-2, 0, 0] } }]); w.run(6 * 3600); return JSON.stringify(w.T.all().map((o) => [o.kind, r(o.n, 3), r(o.s.heat), o.s.thaw ?? 0, o.s.burnt ?? 0])); });
// 불 위의 얼음 솥 · 불길에 같은 열을 두 번 주나: 불붙은 막대 위 돌이 받은 열과 막대가 낸 열
say('불 위 돌', () => { const w = W([{ kind: '굵은막대', at: { p: [0, 0, 0] } }, { kind: '달군돌', at: { p: [0, 0.2, 0] } }]), b = w.all('굵은막대')[0], o = () => w.all('달군돌')[0]; w.own.things.do.turn(b.k, { heat: 600 }); w.own.fire.do.light({ k: b.k, t: w.own.time.read.now(), W: 0 }); const L = []; let J = 0; for (let m = 1; m <= 60; m++) { w.run(60); J += (w.bench.from.burn.fires()[0]?.W ?? 0) * 60; if (m % 15 === 0) { const x = o(), C = w.T.warmth(x.k); L.push(`${m}분 돌 ${Math.round(x.s.heat)}도 속 ${Math.round(x.s.core ?? x.s.heat)}도 받은 ${r((C * ((x.s.core ?? x.s.heat) - 20)) / 1e6)}MJ 불이 낸 ${r(J / 1e6)}MJ`); } } return L.join(' | '); });
