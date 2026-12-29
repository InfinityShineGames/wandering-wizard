// 검토 73 R: 데는 것과 아픔. MAGE=<mage 폴더> node scenes/73/skin.mjs [이름]
const root = process.env.MAGE ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/\/$/, ''), E = root + '/engine/';
const { man, rest, grip, pose } = await import(E + 'test/kit.js');
const { scene } = await import(E + 'test/kit4.js');
const only = process.argv[2] ?? '', r = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
const say = (n, f) => { if (only && !n.startsWith(only)) return; const t0 = Date.now(); try { console.log(`[${n}]`, f(), `(${((Date.now() - t0) / 1000).toFixed(1)}초)`); } catch (e) { console.log(`[${n}] 선다:`, e.stack.slice(0, 400)); } };
const box = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }), kinds = { 판돌: box('돌', [0.5, 0.05, 1]), 반돌: box('돌', [0.5, 0.05, 0.5]), 주먹돌: box('돌', [0.05, 0.05, 0.05]), 토막: box('나무', [0.1, 0.1, 0.12]), 긴통나무: { mat: '나무', parts: [{ rod: [[0, 0.15, -2], [0, 0.15, 2]], r: 0.15 }] }, 쇠공: box('쇠', [0.04, 0.04, 0.04]) };
const who = (p, ps, body = {}) => man(1, p, { body: { hunger: 20, thirst: 20, tired: 20, sleepy: 8, gut: 0, ...body }, at: { p, dir: [0, 1], pose: ps } });
const set = (first, o = {}) => scene(first, { sky: '맑음', plans: { 1: [[rest(1e6)]] }, ...o, more: { kinds } }), B = (w) => w.own.bodies.read.of(w.k(1));
const W3 = (w) => JSON.stringify(Object.fromEntries(Object.entries(B(w).wounds).map(([k, v]) => [k, r(v)]))) + ` 앓음 ${r(B(w).sick)} 아픔 ${r(B(w).g.pain ?? 0)}${B(w).alive ? '' : ' 숨짐'}`;
const heat = (w, o, T) => w.own.things.do.turn(o.k, { heat: T - (o.s.heat ?? 0), ...(o.s.spot ? { spot: -o.s.spot } : {}) }), all = (w, k) => w.T.all().filter((o) => o.kind === k);
// 71의 구들 그대로
for (const [T, pre] of [[30, 120], [50, 1], [50, 10], [50, 120]]) say(`구들 ${T}도 ${pre}분 뒤 66도 한 분`, () => { const w = set([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [who([0, 0.1, 0], 'lie')] }); for (const x of [...Array(pre).fill(T), 66, T, T]) { heat(w, w.find('판돌'), x); w.run(60); } return W3(w); });
// 한 번에 60초 = 1초씩 60번 = 7초씩
for (const step of [1, 7, 60, 420]) say(`나눠 ${step}초`, () => { const w = set([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [who([0, 0.1, 0], 'lie')] }); heat(w, w.find('판돌'), 68); for (let t = 0; t < 420; t += step) w.run(Math.min(step, 420 - t)); return W3(w) + ' ' + Object.values(B(w).wounds).reduce((s, v) => s + v, 0); });
// 조각 하나 · 둘, 겹친 돌
say('조각', () => [1, 2].map((n) => { const w = set(n === 1 ? [{ kind: '판돌', at: { p: [0, 0, 0] } }] : [{ kind: '반돌', at: { p: [0, 0, -0.5] } }, { kind: '반돌', at: { p: [0, 0, 0.5] } }], { people: [who([0, 0.1, 0], 'lie')] }); for (const o of [...all(w, '판돌'), ...all(w, '반돌')]) heat(w, o, 66); w.run(120); return W3(w); }).join(' | '));
// 한쪽 끝에서 붙은 긴 통나무의 다른 끝에 앉은 이(71에서 읽기만 했다). 막 붙었다
say('긴통나무', () => { const w = set([{ kind: '긴통나무', at: { p: [0, 0, 0] } }], { people: [who([0, 0.3, 1.8], 'sit')] }), o = w.find('긴통나무'); w.own.things.do.turn(o.k, { heat: 500 - o.s.heat }); w.own.fire.do.light({ k: o.k, t: w.own.time.read.now() }); w.run(30); return W3(w); });
// 아픔이 손을 푼다: 다리만 아픈 이 · 숨진 이의 손 · 언 것
say('숨진 이의 손', () => { const w = set([{ kind: '쇠공', at: { p: [-0.1, 0, 0.35] } }], { people: [who([0, 0, 0], 'stand')], plans: { 1: [[rest(2), grip([-0.1, 0, 0.35], '쇠공'), rest(1e6)]] } }); w.run(10); const a = w.T.held(w.k(1)).length; heat(w, w.find('쇠공'), 90); w.run(5); return `앞 ${a} 뒤 ${w.T.held(w.k(1)).length} ${W3(w)}`; });
// 아무 일 없어야: 맨땅에 밤새, 38도 돌에 밤새, 해 아래 하루
say('짝 38도 돌 여섯 시간', () => { const w = set([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [who([0, 0.1, 0], 'lie')] }); for (let i = 0; i < 72; i++) { heat(w, w.find('판돌'), 38); w.run(300); } return W3(w) + ' ' + JSON.stringify(Object.keys(B(w).sear)); });
// 이어도 같나: 데는 가운데, 앞선 초(t+1)에 걸린 때
for (const s of [61, 97]) say(`이음 ${s}초`, () => { const mk = (saved) => set([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [who([0, 0.1, 0], 'lie')], saved }), w = mk(); heat(w, w.find('판돌'), 62); w.run(s); const v = mk(JSON.parse(JSON.stringify((w.save ?? w.bench.save)()))); w.run(400); v.run(400); return `${JSON.stringify(B(w)) === JSON.stringify(B(v))} ${W3(w)}`; });
// 셈의 값: 사람 스물이 불 둘레에 있으면 1분에 얼마나 드나(CPU)
say('스물', () => { const P = Array.from({ length: 20 }, (_, i) => man(i + 1, [2 * Math.cos(i * 0.314), 0, 2 * Math.sin(i * 0.314)], { body: { hunger: 20, thirst: 20, tired: 5, sleepy: 8, gut: 0 } })); const w = scene([{ kind: '토막', n: 1, at: { p: [0, 0, 0] } }], { sky: '맑음', people: P, plans: Object.fromEntries(P.map((q) => [q.key, [[rest(1e6)]]])), light: [['토막', 0]], more: { kinds } }), t0 = process.cpuUsage().user; w.run(600); return `열 분에 CPU ${r((process.cpuUsage().user - t0) / 1e6)}초`; });
