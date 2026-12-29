// 검토 84 · 마음. node scenes/84/mind.mjs [따짐|창고|이름|되살아남|선짐승|빛깔]   ROOT=<딴 폴더>면 그 판의 엔진
import fs from 'node:fs';
const R = process.env.ROOT ?? new URL('../../', import.meta.url).pathname, I = (f) => import(R + '/' + f);
const { compared } = await I('engine/2-mind/think.js'), { laid } = await I('engine/test/lives.js'), { home } = await I('engine/test/home.js'), { man } = await I('engine/test/kit.js'), { ground } = await I('engine/test/kit4.js'), { load } = await I('engine/0-land/load.js');
const { known: K, truth: B } = load('brook'), RAW = fs.readFileSync(R + '/engine/test/lived.json');
const N0 = ['마', '익은 마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', '뒷거름', '오줌', '나무 시렁'].filter((k) => K.kinds[k]);
const yard = ({ hunger = 0, first, run = 1, body = {}, me = [0, 0, 0], knows, kinds = {}, truth = {}, nature, people, force, h = 12 }) => {
  const F = laid(first), w = home(people ?? [man(1, me, { ...(nature ? { nature } : {}), body: { hunger, thirst: 0, tired: 5, sleepy: 5, gut: 0, ...body } })], F.F, { ground: ground(), start: h * 3600, force, more: { kinds: { ...Object.fromEntries(N0.map((k) => [k, K.kinds[k]])), ...kinds }, truth: { ...B.kinds, ...truth }, top: { ...F.top, dung: '뒷거름', urine: '오줌' }, known: { lived: JSON.parse(RAW) } } });
  knows?.(w.mind(1)); if (run) w.run(run);
  const c = run ? compared.get(w.mind(1)) : null;
  return { w, c, all: c?.mused?.all, n: c?.mused?.L.length, what: w.mind(1).doing?.what, key: JSON.stringify(w.mind(1).doing?.key), L: c?.mused?.L };
};
const far = [{ kind: '마', at: { p: [1.2, 0, 0] } }, ...[4, 6, 7, 5.5].map((x, i) => ({ kind: '익은 마', at: { p: [-x, 0, i * 0.8 - 1] } })), { kind: '돌', at: { p: [2, 0, 2] } }, { kind: '나뭇가지', at: { p: [1, 0, -2] } }];
const S = [6, 6], FAR = [-7.5, 0, -7.5], den = (L) => [{ kind: '나무 시렁', at: { p: [S[0], 0, S[1]] } }, ...L.map(([kind, dx, dz]) => ({ kind, at: { p: [S[0] + dx, 0, S[1] + dz] } }))],
  knows = (m) => m.on.forEach((_, i) => ((m.on[i] = 1), (m.look[i] = { n: 1, t: m.t })));
const M = {}; for (const [k, f] of Object.entries({ common: 'common', memory: 'memory', ways: 'way', tools: 'tools', nature: 'nature', recall: 'recall', trust: 'trust', ahead: 'ahead', price: 'price' })) M[k] = (await I('engine/2-mind/' + f + '.js'));
const mk = (o) => o.make ?? Object.values(o).find((f) => typeof f === 'function');
const ask = (w) => { const m = w.mind(1), C = (M.common.common ?? mk(M.common))(w.land.known), Me = mk(M.memory)(C), W = mk(M.ways)(C, Me), X = { ...mk(M.tools)(C, Me, W), T: mk(M.nature)(C, Me, W) }, R = mk(M.recall)(C, Me, X), T = mk(M.trust)(C, Me, X, R), F = mk(M.ahead)(C, X, R, T); return { m, T, V: mk(M.price)(C, X, R, T, F) }; };
const J = {
  나르나() { // 19m 밖에서 마 셋 곁에 선 이. 집 시렁의 마가 몇이냐에 따라 집에 나르나
    const grid = (n) => Array.from({ length: n }, (_, i) => ['마', 0.6 - (i % 6) * 0.25, 0.6 + Math.floor(i / 6) * 0.2]);
    for (const hunger of [5, 40]) for (const n of [0, 1, 24]) { const { w, c } = yard({ hunger, body: { cold: 0, sleepy: 0, tired: 0 }, me: FAR, run: 1, knows: (m) => { knows(m); m.den = { p: [S[0], 0, S[1]], t: m.t }; }, first: [...den(grid(n)), ...[0, 1, 2].map((i) => ({ kind: '마', at: { p: [FAR[0] + 0.8, 0, FAR[2] + 0.4 + i * 0.4] } }))] }); const say = [w.mind(1).doing?.what, JSON.stringify(w.mind(1).doing?.key)]; const v = ask(w).V.tally(w.mind(1)).Z.sum; w.run(600); const m = w.mind(1); console.log('배고픔', hunger, '집의 마', n, '| 첫 고름', ...say, '| 앞으로 드는 것', Math.round(v), '| 10분 뒤 자리', w.at(1).map((x) => +x.toFixed(1)).join(), '손', m.self.hands.map((q) => q.like + (q.n ?? '')).join(), '한 일', [...new Set(w.did(1).map((d) => (d.how ?? d.do) + (d.act?.what?.like ?? '')))].join(' ')); }
  },
  놓치나() { for (const hunger of [10, 40, 60, 90]) for (const thirst of [0, 50]) { const o = yard({ hunger, body: { thirst, tired: 40, sleepy: 30 }, first: [...far, { kind: '침대', at: { p: [5, 0, -4] } }, { kind: '개울물', n: 5, at: { p: [3, 0, 5] } }] }); const b = o.L.reduce((a, q) => ((q.v ?? -1) > (a.v ?? -1) ? q : a), {}); console.log('배고픔', hunger, '목마름', thirst, '따진', o.n + '/' + o.all, o.what, o.key, '값', +(b.v ?? 0).toFixed(3)); } },
  믿는수() {
    const grid = (n) => Array.from({ length: n }, (_, i) => ['마', 0.6 - (i % 6) * 0.25, 0.6 + Math.floor(i / 6) * 0.2]);
    for (const me of [FAR, [3, 0, 4]]) for (const n of [0, 1, 6, 24]) { const { w } = yard({ hunger: 40, body: { cold: 0 }, me, knows, first: den(grid(n)) }); const a = ask(w), L = a.T.things(a.m), t = a.V.tally(a.m); console.log(me === FAR ? '19m 밖' : '3m 곁', '시렁에 마', n, '| 있는 줄 아는 마', L.filter((s) => s.like === '마').length, '| 앞으로 드는 것 하루', JSON.stringify(t.Z.sum), JSON.stringify(t.Z.each?.hunger)); }
    const kinds = {}, truth = {}; for (let i = 0; i < 19; i++) { kinds['돌' + i] = K.kinds.돌; if (B.kinds.돌) truth['돌' + i] = B.kinds.돌; }
    for (const f of [() => '돌', (i) => '돌' + i]) { const { w } = yard({ me: FAR, knows, kinds, truth, first: den(Array.from({ length: 19 }, (_, i) => [f(i), 0.7 - (i % 5) * 0.3, 0.6 + Math.floor(i / 5) * 0.3])) }); const a = ask(w); console.log(f(1), '열아홉 · 멀리서 떠올린 돌의 수', a.T.things(a.m).filter((s) => s.like.startsWith('돌')).length); }
  },
  여럿() { for (const hunger of [10, 30, 50, 70, 90]) { const o = yard({ hunger, body: { cold: 0 }, first: [{ kind: '마', at: { p: [1.2, 0, 0] } }, ...[4, 6, 7, 5, 3.5, 4.5].map((x, i) => ({ kind: '익은 마', at: { p: [-x, 0, i * 0.7 - 2] } }))] }); console.log('배고픔', hunger, '떠오를', o.all, '따진', o.n, o.what, o.key); } },
  따짐() { for (const hunger of [5, 15, 25, 35, 45, 55, 65, 75, 85, 95]) { const o = yard({ hunger, body: { cold: 0 }, first: far }); console.log('배고픔', hunger, '떠오를 만한 것', o.all, '따진 것', o.n, '고른 것', o.what, o.key); } },
  창고() {
    const grid = (n) => Array.from({ length: n }, (_, i) => ['마', 0.6 - (i % 6) * 0.25, 0.6 + Math.floor(i / 6) * 0.2]);
    for (const [where, me] of [['멀리(19m)', FAR], ['곁(3m)', [3, 0, 4]]]) for (const n of [0, 1, 6, 24]) for (const hunger of [10, 60]) { const o = yard({ hunger, body: { cold: 0 }, me, knows, first: [...den(grid(n)), { kind: '마', at: { p: [me[0] + 1.5, 0, me[2] + 6] } }] }); const g = o.w.mind(1); console.log(where, '시렁에 마', n, '배고픔', hunger, '| 앞날 값', JSON.stringify(compared.get(g)?.now0 ?? {}).slice(0, 160), '| 떠오른', o.all, '|', o.what, o.key); }
  },
  이름() {
    const kinds = {}, truth = {}; for (let i = 0; i < 19; i++) { kinds['돌' + i] = K.kinds.돌; if (B.kinds.돌) truth['돌' + i] = B.kinds.돌; }
    for (const [n, f] of [['돌 하나', () => null], ['같은 이름 열아홉', () => '돌'], ['다른 이름 열아홉', (i) => '돌' + i]]) { const L = Array.from({ length: n === '돌 하나' ? 1 : 19 }, (_, i) => [f(i) ?? '돌', 0.7 - (i % 5) * 0.3, 0.6 + Math.floor(i / 5) * 0.3]); const o = yard({ hunger: 90, body: { cold: 0 }, me: FAR, knows, kinds, truth, first: den([['익은 마', 0.5, -0.5], ...L]) }); console.log(n, '떠오른', o.all, '따진', o.n, o.what, o.key); }
  },
  되살아남() {
    const w = yard({ first: [{ kind: '돌', at: { p: [4, 0, 4] } }], run: 0, force: { 1: [[{ act: { do: 'rest' }, for: 999999 }]] } }).w, E = [];
    const bang = () => { w.own.news.do.put({ kind: 'sound', t: w.own.time.read.now() + 1, p: [3, 0, -2], loud: 8, noise: '쿵' }); w.run(1); const m = w.bench.minds.get(w.k(1)).save(); return [m.bang?.t === m.t ? m.bang.v : 0, m.tame?.find((o) => o.k === 'n 쿵')?.n]; };
    w.run(5); for (let i = 0; i < 6; i++) { E.push(bang()); w.run(700); }
    console.log('12분마다 여섯 번', JSON.stringify(E)); w.run(3 * 3600); console.log('세 시간 뒤', JSON.stringify(bang())); w.run(20 * 3600); console.log('하루 뒤', JSON.stringify(bang()));
  },
  선짐승() {
    for (const [n, pace, tall, kg] of [['가만히 선 큰 낯선 몸', 0, 2.6, 200], ['다가오는 큰 낯선 몸', 0.9, 2.6, 200]]) for (const d of [1, 2.5, 6]) {
      const w = yard({ first: [{ kind: '돌', at: { p: [-6, 0, -6] } }], run: 0, people: [man(1, [0, 0, 0], { nature: { 겁: 0.9, 창의력: 0 }, body: { hunger: 5, thirst: 5, tired: 10, sleepy: 5, gut: 0 } }), man(2, [0.3, 0, pace ? 7 : d], { tall, kg, dir: [0, -1], nature: { 겁: 0 }, body: { hunger: 5, thirst: 5, tired: 10 } })], force: { 1: [[{ act: { do: 'rest' }, for: 999 }]], 2: [[{ act: { do: 'rest' }, for: 3 }, ...(pace ? [{ act: { do: 'go', path: [[0.8, 0, d]], pace } }] : []), { act: { do: 'rest' }, for: 9999 }]] } }).w; let most = 0; const a = w.at(1);
      for (let i = 0; i < 30; i++) { w.run(1); most = Math.max(most, w.mind(1).eerie ?? 0); if (process.env.DBG && i % 5 === 4) console.log('  ', JSON.stringify(w.mind(1).movers), w.at(2).map((x) => +x.toFixed(1)).join()); } console.log(n, d + 'm', '불안', most, '옮긴 만큼', Math.hypot(w.at(1)[0] - a[0], w.at(1)[2] - a[2]).toFixed(1) + 'm');
    }
  },
};
for (const n of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(J)) { console.log('\n== ' + n); try { J[n](); } catch (e) { console.log('멎음', e.stack.slice(0, 500)); } }
process.exit(0);
