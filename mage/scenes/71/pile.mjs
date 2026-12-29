// 검토 71 P: 더미 · 벽 · 국 · 불. MAGE=<P 의 mage 폴더> node scenes/71/pile.mjs [이름]
const root = process.env.MAGE ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/\/$/, ''), E = root + '/engine/';
const { man, rest } = await import(E + 'test/kit.js');
const { scene } = await import(E + 'test/kit4.js');
const { yard, live } = await import(E + 'test/yard.js');
const only = process.argv[2] ?? '';
const say = (n, f) => { if (only && !n.startsWith(only)) return; const t0 = Date.now(); try { console.log(`[${n}]`, f(), `(${((Date.now() - t0) / 1000).toFixed(1)}초)`); } catch (e) { console.log(`[${n}] 선다:`, e.stack.slice(0, 600)); } };
const r = (v, d = 3) => (typeof v === 'number' ? +v.toFixed(d) : v);
const kinds = { 모래: { mat: '흙', flows: 1 }, 낮은벽: { mat: '돌', parts: [{ block: [0, 0.02, 0], h: [0.02, 0.02, 0.5] }] }, 벽: { mat: '돌', parts: [{ block: [0, 0.3, 0], h: [0.02, 0.3, 0.5] }] }, 긴벽: { mat: '돌', parts: [{ block: [0, 0.3, 0], h: [0.02, 0.3, 3] }] }, 문벽: { mat: '돌', parts: [{ block: [0, 0.3, 0.6], h: [0.02, 0.3, 0.45] }, { block: [0, 0.3, -0.6], h: [0.02, 0.3, 0.45] }] } };
const piles = (w) => w.T.all().filter((o) => o.kind === '모래').map((o) => `${r(o.n)}@${w.T.at(o.k, w.own.time.read.now()).p.map((v) => r(v, 2))}`).join(' ');
const pour = (w, n, p) => w.bench.sub.submit([['things.gain', { kind: '모래', n }, { p }, '재어 봄']], 0);
const two = (first, L, o = {}) => { const w = scene(first, { sky: '맑음', more: { kinds }, ...o }), kg = w.T.total(); for (const [n, p] of L) { pour(w, n, p); w.run(5); } return `${piles(w)} | 무게 ${r(w.T.total() - kg, 6)}`; };
const A = [[20, [-0.07, 0, 0]], [20, [0.07, 0, 0]]];
say('벽 없음', () => two([], A));
say('벽 60cm', () => two([{ kind: '벽', at: { p: [0, 0, 0] } }], A));
say('벽 4cm(더미보다 낮다)', () => two([{ kind: '낮은벽', at: { p: [0, 0, 0] } }], A));
say('긴벽 가운데가 2.6m 옆', () => two([{ kind: '긴벽', at: { p: [0, 0, 2.6] } }], A));
say('문 난 벽(가운데 30cm 트임)', () => two([{ kind: '문벽', at: { p: [0, 0, 0] } }], A));
say('사람이 사이에 누움', () => two([], [[20, [-0.4, 0, 0]], [20, [0.4, 0, 0]]], { people: [man(1, [0, 0, 0], { at: { p: [0, 0, 0], dir: [0, 1], pose: 'lie' } })], plans: { 1: [[rest(1e6)]] } }));
say('떨어뜨림 하나로 20kg', () => two([], [[20, [0, 1, 0]]]));
say('떨어뜨림 넷으로 5kg씩', () => two([], [0, 1, 2, 3].map(() => [5, [0, 1, 0]])));
say('떨어뜨림 차례 뒤집음', () => [two([], [[1, [0, 1, 0]], [19, [0.1, 1, 0]]]), two([], [[19, [0.1, 1, 0]], [1, [0, 1, 0]]])].join(' ‖ '));
// 국을 쏟는다: 무게와 땅의 물
const soup = (n, first = [], o = {}) => { const w = scene(first, { sky: '맑음', ...o }), k0 = w.T.total() + w.own.ground.read.total(); w.bench.sub.submit([['things.gain', { kind: '국', n, ...(o.s ? { s: o.s } : {}) }, { p: [0, 0.5, 0] }, '재어 봄']], 0); const g0 = w.own.ground.read.total(); w.run(o.run ?? 30); const S = w.T.all().filter((x) => x.kind === '국'); return `남은 국 ${S.map((x) => `${r(x.n)}단위 ${r(w.T.kg(x.k))}kg sere ${r(x.s.sere ?? 0)} 흐름 ${r(w.T.visc(x.k))}`).join(', ')} | 땅의 물 +${r(w.own.ground.read.total() - g0)} | 무게 어긋남 ${r(w.even(), 6)} 나간 것 ${JSON.stringify(w.out())}`; };
for (const n of [0.01, 1, 10, 100]) say('국 쏟음 ' + n, () => soup(n));
say('국 두 번 1kg', () => { const w = scene([], { sky: '맑음' }), g0 = w.own.ground.read.total(); for (let i = 0; i < 2; i++) { w.bench.sub.submit([['things.gain', { kind: '국', n: 0.5 }, { p: [0, 0.5, 0] }, '재어 봄']], 0); w.run(30); } return `국 ${w.T.all().filter((x) => x.kind === '국').map((x) => r(w.T.kg(x.k))).join()} 땅 +${r(w.own.ground.read.total() - g0)}`; });
say('국 그릇에', () => soup(1, [{ kind: '솥', at: { p: [0, 0, 0] } }]));
say('국 불에', () => { const w = scene([{ kind: '가지', at: { p: [0, 0, 0] } }], { sky: '맑음', light: [['가지', 0]] }), k0 = w.T.total() + w.own.ground.read.total(); w.run(120); const f = w.fires()[0]?.W, m = w.T.total() + w.own.ground.read.total() - k0; w.bench.sub.submit([['things.gain', { kind: '국', n: 3 }, { p: [0, 0.6, 0] }, '재어 봄']], 0); w.run(5); return `불 ${r(f, 0)}W → ${r(w.fires()[0]?.W ?? 0, 0)}W, 무게 어긋남 ${r(w.even(), 6)} 앞 ${r(m, 4)}`; });
// 저를 데우는 불보다 뜨거워지나. 불 하나 · 여럿 · 열 배
const near = (n, kind, d, min = 240) => { const w = scene([{ kind: '돌', at: { p: [0, 0, 0] } }, ...Array.from({ length: n }, (_, i) => ({ kind, at: { p: [d * Math.cos((6.2832 * i) / n), 0, d * Math.sin((6.2832 * i) / n)] } }))], { sky: '맑음', light: Array.from({ length: n }, (_, i) => [kind, i]) }); let top = 0, fire = 0; for (let i = 0; i < min; i++) { w.run(60); top = Math.max(top, w.find('돌').s.heat ?? 0); for (const f of w.fires()) fire = Math.max(fire, w.T.of(f.k).s.heat ?? 0); } return `돌 가장 뜨거울 때 ${r(top, 1)}도, 불붙은 것 ${r(fire, 1)}도`; };
for (const n of [1, 4, 8]) say('돌 둘레 통나무 ' + n, () => near(n, '가지', 0.3));
// 탈 것 없는 것에 불
for (const min of [10, 120, 1440]) say('돌에 불 ' + min + '분', () => { const w = scene([{ kind: '돌', at: { p: [0, 0, 0] } }, { kind: '가지', at: { p: [0.5, 0, 0] } }], { sky: '맑음', light: [['돌', 0]] }); w.run(min * 60); const o = w.find('돌'); return `돌 ${JSON.stringify(o.s)} ${r(w.T.kg(o.k))}kg 불 ${JSON.stringify(w.fires().map((f) => [w.T.of(f.k).kind, r(f.W, 1), f.ember]))} 곁의 나무 ${JSON.stringify(w.find('가지')?.s)}`; });
