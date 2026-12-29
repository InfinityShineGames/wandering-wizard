// 검토 78 · 초점 3-1: 막힌 데의 공기 칸을 여섯으로. node scenes/78/air.mjs [높이|조각|돌담|양|사람|냄새]
import { scene } from '../../engine/test/kit4.js';
import { man } from '../../engine/test/kit.js';
const box = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }), T0 = Date.now(), r = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n;
// 3m x 3m 방. H 지붕 밑까지, tile 지붕을 n x n 장으로, brick 벽을 b m 짜리 돌로, logs 타는 장작, men 사람 수
const room = (name, { H = 2.4, tile = 1, strip, logs = 0, men = 0, sec = 600, brick, lid = 1, food } = {}) => {
  const R = 1.5, h = H / 2, t = (2 * (R + 0.1)) / tile, kinds = { 벽x: box('나무', [R + 0.1, h, 0.05]), 벽z: box('나무', [0.05, h, R]), 지붕: box('나무', [t / 2, 0.03, t / 2]), 장작: { mat: '나무', parts: [{ rod: [[0, 0.04, -0.25], [0, 0.04, 0.25]], r: 0.04 }] }, 벽돌: brick && box('돌', [brick / 2, h, brick / 2]) };
  if (!brick) delete kinds.벽돌;
  const d = R + 0.05, first = [];
  if (brick) { const n = Math.round((2 * R + 0.2) / brick); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = -R - 0.1 + brick * (i + 0.5); first.push({ kind: '벽돌', at: { p: [x, 0, s * (R + brick / 2)] } }, { kind: '벽돌', at: { p: [s * (R + brick / 2), 0, x] } }); } }
  else first.push(...[['벽x', 0, -d], ['벽x', 0, d], ['벽z', -d, 0], ['벽z', d, 0]].map(([kind, x, z]) => ({ kind, at: { p: [x, 0, z] } })));
  if (strip) { kinds.지붕 = box('나무', [R + 0.1, 0.03, 1.6 / strip]); for (let i = 0; i < strip; i++) first.push({ kind: '지붕', at: { p: [0, H, -1.6 + (3.2 / strip) * (i + 0.5)] } }); } else if (lid) for (let i = 0; i < tile; i++) for (let j = 0; j < tile; j++) first.push({ kind: '지붕', at: { p: [-R - 0.1 + t * (i + 0.5), H, -R - 0.1 + t * (j + 0.5)] } });
  for (let i = 0; i < logs; i++) first.push({ kind: '장작', at: { p: [0.09 * (i % 8), 0.08 * Math.floor(i / 8), 0] } });
  let w; try { w = scene(first, { sky: { air: { day: 5, night: 5 }, wind: 1 }, people: Array.from({ length: men }, (_, i) => man(i + 1, [-1 + 0.6 * (i % 4), 0, -1 + 0.6 * Math.floor(i / 4)], { at: { pose: 'lie' }, clad: [{ kind: '옷' }] })), more: { kinds }, light: Array.from({ length: logs }, (_, i) => ['장작', i]) }); } catch (e) { return console.log(name, '못 세움', e.message.slice(0, 160)); }
  w.run(sec);
  const F = w.bench.from, p = [0.8, 0.5, 0.8], c = F.room.cell(p), q = F.room.holds(p, w.own.time.read.now()), roofs = w.T.all().filter((o) => o.kind === '지붕').map((o) => r(w.T.at(o.k, w.own.time.read.now()).p[1], 2));
  console.log(name.padEnd(30), c ? `칸 ${c.V.toFixed(1)}㎥ 트임 ${c.gap.toFixed(2)}㎡` : '한데', '| 기온', r(F.air(p).T), '산소', r(F.air(p).o2, 4), '연기', r(q?.smells?.smoke ?? 0), '김', r((q?.damp ?? 0) * 1000, 2) + 'g', men ? '| 숨 ' + w.own.bodies.read.all().map((b) => (b.alive ? r(b.g.breath ?? 0) : '숨짐')).join(',') : '', '| 지붕 높이', roofs.length ? Math.min(...roofs) : '-', JSON.stringify(q?.smells ?? {}).slice(0, 80));
};
const J = {
  높이() { for (const H of [0.6, 1.0, 1.08, 1.12, 1.2, 2.4, 9, 11]) room(`지붕 ${H}m, 장작 셋`, { H, logs: 3 }); },
  조각() { for (const strip of [1, 4, 16, 20, 22, 32]) room(`지붕을 긴 널 ${strip}장으로(${r(10.24 / strip, 2)}㎡)`, { strip, logs: 3 }); room('지붕 없음', { lid: 0, logs: 3 }); },
  돌담() { for (const b of [0.8, 0.4, 0.32, 0.267]) room(`벽을 너비 ${b}m 돌로(높이 1m)`, { brick: b, H: 1.2, logs: 3 }); },
  양() { for (const logs of [0, 1, 3, 8, 24]) room(`장작 ${logs}`, { logs }); },
  사람() { for (const men of [0, 1, 4, 12]) room(`꽉 막힌 방에 누운 이 ${men}, 3시간`, { men, sec: 10800 }); for (const men of [1]) room(`지붕 1.0m, 누운 이 ${men}, 3시간`, { men, H: 1.0, sec: 10800 }); room('지붕 1.2m, 누운 이 1, 3시간', { men: 1, H: 1.2, sec: 10800 }); },
};
for (const n of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(J)) { console.log(`\n== ${n}`); try { J[n](); } catch (e) { console.log('멎음', e.stack.slice(0, 300)); } } console.log('돈 때', Math.round((Date.now() - T0) / 1000) + '초');
