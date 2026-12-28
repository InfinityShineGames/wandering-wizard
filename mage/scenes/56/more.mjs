// 짝에 안 든 확인 넷. node scenes/56/more.mjs
import { build } from '../../engine/3-run/build.js';
import { world, man, rest, pose, land } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
import { steady } from '../../engine/test/skies.js';
const r = (v, n = 1e3) => Math.round(v * n) / n, tryit = (n, f) => { try { console.log(n, f()); } catch (e) { console.log(n, '!! ' + e.stack.slice(0, 260)); } };
const B0 = { hunger: 20, thirst: 20, tired: 10, sleepy: 5, gut: 0 }, top = (sky = {}, h = 10) => ({ sky: steady(sky), start: 86400 + h * 3600 });
// 엄하게 보지 않을 때도 서나
tryit('엄하지 않은 세계의 솥', () => { const w = build(land([{ kind: '가지', n: 4, at: { p: [0, 0, 0] } }, { kind: '솥', at: { p: [0, 0.17, 0] } }, { kind: '물', n: 0.3, at: { in: 1 } }], ground(), wild('맑음')), { people: [], minds: { born: () => ({}), receive: () => ({}), judge: () => ({ keep: 1 }) } }), T = w.bench.own.things, o = T.read.all().find((x) => x.kind === '가지'); T.do.turn(o.k, { heat: 500 }); w.bench.own.fire.do.light({ k: o.k, t: w.bench.own.time.read.now() }); for (let m = 0; m < 60; m++) try { w.run(60); } catch (e) { return m + '분째 섬: ' + e.message; } return '안 섬'; });
// 판 땅 위의 몸: 줄곧 산 세계와 이은 세계의 추위
tryit('판 땅 위에 누운 몸', () => { const mk = (saved) => world([man(1, [0.25, 0, 0.25], { body: B0 })], [], { 1: saved ? [[rest(1e6)]] : [[pose('lie')], [rest(1e6)]] }, { more: wild(null, { top: top({ air: { day: 6, night: 0 } }, 2) }), ground: ground(), saved }), w = mk(); w.run(120); const b = w.T.boxes(w.k(1), 0)[0]; w.own.ground.do.dig(w.own.ground.read.cellOf(b.c[0], b.c[2]), -0.3); w.run(60); const s = mk(w.save()); w.run(7200); s.run(7200); return ['줄곧', w, '이음', s].map((x) => (typeof x === 'string' ? x : x.own.bodies.read.of(x.k(1)).g.cold)).join(' '); });
// 온도가 적힌 돌과 안 적힌 돌, 아침
tryit('아침의 두 돌', () => { const w = world([man(9, [-7, 0, -7])], [{ kind: '돌', at: { p: [0, 0, 0] } }, { kind: '돌', at: { p: [3, 0, 0] } }], {}, { more: wild(null, { top: top({ air: { day: 25, night: 0 } }, 6) }), ground: ground() }), S = w.T.all().filter((o) => o.kind === '돌'), L = []; w.run(5); const air = () => w.own.sky.read.air(w.own.time.read.now()); w.own.things.do.turn(S[0].k, { heat: air() - 3 }); for (let i = 0; i < 4; i++) { L.push(`공기 ${r(air(), 10)} 적힌 ${r(w.T.of(S[0].k).s.heat ?? air(), 10)} 안 적힌 ${r(w.T.of(S[1].k).s.heat ?? air(), 10)}`); w.run(1800); } return L.join(' | '); });
// 떠 있는 이의 숨 · 잠긴 첫 초의 숨
for (const [n, d, plan] of [['떠 있는 이', 250, [[rest(1e6)]]], ['58초에 엎드려 잠긴 이', 36, [[rest(56)], [pose('lie')], [rest(1e6)]]]]) tryit(n + '의 숨', () => { const w = world([man(1, [0, d > 100 ? -0.6 : -0.4, 0], { body: B0 })], [], { 1: plan }, { more: wild(null, { top: top() }), ground: ground(() => (d > 100 ? -250 : -40), () => d), think: () => false, look: 1 }), L = []; for (let i = 0; i < 125; i++) { w.run(1); } for (const v of w.log[1]) if (v.self?.g) L.push([v.t, v.self.g.breath]); const M = L.filter((x) => x[1] > 0); return `자세 ${w.T.pose(w.k(1))} 느낀 숨 ${M.length}번, 처음 ${JSON.stringify(M.slice(0, 3))} 가장 ${Math.max(0, ...M.map((x) => x[1]))}`; });
// 벽 뒤의 큰 물과 트인 데의 조금 작은 물: 가장 큰 쪽이 막힌 만큼을 모두에 매긴다
