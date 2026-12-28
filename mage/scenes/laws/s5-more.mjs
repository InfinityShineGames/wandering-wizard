// 감사(142 · 144 · 145 · 141)의 더한 장면. node scenes/laws/s5-more.mjs
// 142 · 144 · 145 의 남은 물음
const base = new URL('../..', import.meta.url).pathname;
const { scene } = await import(base + '/engine/test/kit4.js');
const { steady } = await import(base + '/engine/test/skies.js');
const { man, rest } = await import(base + '/engine/test/kit.js');
const wall = (p, h) => ({ block: p, h }), r = (v, n = 1) => v === undefined ? '-' : Math.round(v * 10 ** n) / 10 ** n;
const vault = (n) => ({ mat: '돌', parts: [wall([0, n, n + 0.05], [n + 0.1, n, 0.05]), wall([0, n, -n - 0.05], [n + 0.1, n, 0.05]), wall([n + 0.05, n, 0], [0.05, n, n]), wall([-n - 0.05, n, 0], [0.05, n, n]), wall([0, 2 * n + 0.05, 0], [n + 0.1, 0.05, n + 0.1])] });
const sky = (wind, air = { day: 15, night: 5 }) => ({ top: { start: 23 * 3600, sky: steady({ wind, air }) } });
// 142: 불을 붙인 바로 그때와 한 시간 뒤 방의 기온
{ const w = scene([{ kind: '함방', at: { p: [0, 0, 0] } }, { kind: '가지', at: { p: [-0.6, 0, 0] } }], { light: [['가지', 0]], more: { kinds: { 함방: vault(1.2) }, ...sky(1) } }); const L = []; const at = () => r(w.bench.from.room.at([0.5, 0, 0], w.own.time.read.now())); L.push(at()); for (const s of [1, 59, 600, 1200]) { w.run(s); L.push(at()); } const k = w.fires()[0].k; w.own.fire.do.out(k); L.push('끈 바로 뒤 ' + at()); console.log('142 붙인 때 · 1초 · 1분 · 11분 · 31분', L.join(' ')); }
// 144: 꽉 막힌 상자에서 사람과 불. 불이 자리를 옮기면 쓴 공기가 따라가나
{ const w = scene([{ kind: '함방', at: { p: [0, 0, 0] } }, { kind: '가지', at: { p: [0, 0, 0] } }], { light: [['가지', 0]], more: { kinds: { 함방: vault(0.8) }, ...sky(1) } }); w.run(1500); const f = w.fires()[0], o = w.T.of(f.k); console.log('144 상자 안', f.W, f.ember, f.stale); w.bench.sub.submit([['things.move', f.k, o.n, o.at, { p: [5, 0, 5], q: [0, 0, 0, 1] }]], 0); w.run(60); const g = w.fires()[0]; console.log('144 밖으로 꺼내 한 분 뒤', g?.W, g?.ember, g?.stale); }
// 145: 바람이 셀수록 드는 공기 s 와 잃는 열 l
for (const kind of ['가지']) for (const v of [0, 3, 6, 9, 12, 18]) { const w = scene([{ kind, at: { p: [0, 0, 0] } }], { light: [[kind, 0]], more: sky(v) }); w.run(120); const f = w.fires()[0]; if (!f) { console.log(v, '없음'); continue; } const s = w.bench.from.burn.strength(f); console.log('145 바람', v, '드는 공기', r(s.s, 2), '잃는 열', r(s.l, 2), '세기', r(s.W, 0), '숯', f.ember ?? 0); }
{
const box = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }), K = { 돌1: box('돌', [0.12, 0.1, 0.12]), 돌2: box('돌', [0.24, 0.2, 0.24]), 흙1: box('흙', [0.12, 0.1, 0.12]), 흙2: box('흙', [0.24, 0.2, 0.24]) };
// 겉을 200도로 붙들어 두면 속이 반쯤(110도) 따라오는 때
for (const n of Object.keys(K)) { const w = scene([{ kind: n, at: { p: [0, 0, 0] } }], { more: { kinds: K, top: { first: [{ s: { heat: 200, core: 20 } }] } } }); let t = 0; for (; t < 400; t++) { w.run(60); const o = w.find(n); if (o.s.core >= 110) break; w.own.things.do.turn(o.k, { heat: 200 - o.s.heat }); } console.log('141 겉을 붙든', n, t + 1 + '분'); }
// 횃불을 들고 가는 동안
for (const go of [0, 1]) { const w = scene([{ kind: '잔가지', at: { p: [-6, 0, 0.4] } }], { more: { kinds: { 잔가지: { mat: '나무', parts: [{ rod: [[0, 0.02, -0.15], [0, 0.02, 0.15]], r: 0.02 }] } } }, sky: { wind: 0 }, people: [man(1, [-6, 0, 0])], plans: { 1: [[{ act: { do: 'join', how: 'grip', what: { p: [-6, 0, 0.4], like: '잔가지' }, n: 1 } }, { act: { do: 'rest' }, for: 12 }], [go ? { act: { do: 'go', path: [[7, 0, 0]], pace: 1 } } : { act: { do: 'rest' }, for: 1e6 }]] } }); w.run(10); const o = w.find('잔가지'); w.own.things.do.turn(o.k, { heat: 500 }); w.own.fire.do.light({ k: o.k, t: w.own.time.read.now() }); const L = []; for (let i = 0; i < 6; i++) { w.run(1); const f = w.own.fire.read.of(o.k), s = w.bench.from.burn.strength(f); L.push(`x${Math.round(w.at(1)[0] * 10) / 10}:${Math.round(s.s * 1000) / 1000}`); } console.log('145', go ? '뛴다' : '섰다', L.join(' ')); }
}
// 144: 꽉 막힌 상자의 크기를 훑는다
for (const n of [0.8, 0.95, 1.05, 1.2]) { const w = scene([{ kind: '함방', at: { p: [0, 0, 0] } }, { kind: '가지', at: { p: [0, 0, 0] } }], { light: [['가지', 0]], more: { kinds: { 함방: vault(n) } } }); const L = []; for (let i = 0; i < 4; i++) { w.run(900); const f = w.fires()[0]; L.push(f ? f.W + (f.ember ? '숯' : '') + '/' + (f.stale ?? 0) : 0); } console.log((8 * n * n * n).toFixed(1) + '㎥', L.join(' ')); }
