// A15: 덮은 만큼 가두고 트인 만큼 샌다. node scenes/A15/lid.mjs [덮은몫|구멍|좁은널|벽없이|겹|낮은|바깥]   3 × 3m 방에 장작 셋, 10분
import { scene } from '../../engine/test/kit4.js';
const box = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }), r = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n;
export const room = (name, { H = 2.4, walls = 1, lids = [], more = [], logs = 3, sec = 600, at = [[0.8, 0.5, 0.8]], mat = '나무', extra = {}, dx = 0 } = {}) => {
  const R = 1.5, h = H / 2, d = R + 0.05, t = Date.now(), kinds = { 벽x: box('나무', [R + 0.1, h, 0.05]), 벽z: box('나무', [0.05, h, R]), 장작: { mat: '나무', parts: [{ rod: [[0, 0.04, -0.25], [0, 0.04, 0.25]], r: 0.04 }] }, ...extra }, first = walls ? [['벽x', 0, -d], ['벽x', 0, d], ['벽z', -d, 0], ['벽z', d, 0]].map(([kind, x, z]) => ({ kind, at: { p: [x, 0, z] } })) : [];
  lids.forEach(([x0, x1, z0, z1, y = H], i) => { kinds['지붕' + i] = box(mat, [(x1 - x0) / 2, 0.03, (z1 - z0) / 2]); first.push({ kind: '지붕' + i, at: { p: [(x0 + x1) / 2, y, (z0 + z1) / 2], ...(walls ? {} : {}) } }); });
  first.push(...more); for (let i = 0; i < logs; i++) first.push({ kind: '장작', at: { p: [0.09 * i, 0, 0] } });
  /* 벽이 없으면 네 귀에 가는 기둥 */ if (!walls && lids.length) { const xs = lids.map((l) => l[0]), xe = lids.map((l) => l[1]), zs = lids.map((l) => l[2]), ze = lids.map((l) => l[3]), a = Math.min(...xs) + 0.05, b = Math.max(...xe) - 0.05, c = Math.min(...zs) + 0.05, e = Math.max(...ze) - 0.05; kinds.기둥 = box('돌', [0.05, h, 0.05]); for (const [x, z] of [[a, c], [a, e], [b, c], [b, e]]) first.push({ kind: '기둥', at: { p: [x, 0, z] } }); }
  if (dx) for (const o of first) o.at.p = [o.at.p[0] + dx, o.at.p[1], o.at.p[2] + dx];
  let w; try { w = scene(first, { sky: { air: { day: 5, night: 5 }, wind: 1 }, more: { kinds }, light: Array.from({ length: logs }, (_, i) => ['장작', i]) }); } catch (e) { return console.log(name, '못 세움', e.message.slice(0, 160)); }
  w.run(sec);
  const F = w.bench.from, T = w.own.time.read.now(), up = w.T.all().filter((o) => o.kind.startsWith('지붕')).map((o) => r(w.T.at(o.k, T).p[1], 2)), c = F.room.cell(at[0]);
  const out = at.map((p) => r(F.air(p).T - 5, 2));
  console.log(name.padEnd(26), '더 더움', out.join(' / ').padEnd(8), '| 산소', r(F.air(at[0]).o2, 4), '연기', r(F.room.holds(at[0], T)?.smells?.smoke ?? 0), c ? `| ${c.V.toFixed(1)}㎥ 트임 ${c.gap.toFixed(2)} 걸림 ${(c.holds ?? 1).toFixed(2)}` : '| 한데', '| 불', Math.round(w.fires().reduce((s, f) => s + f.W, 0)) + 'W', '지붕', Math.min(...up), (Date.now() - t) / 1000 + '초');
  return out;
};
const E = 1.6, strips = (n, a = -E, b = E, gap = 0) => Array.from({ length: n }, (_, i) => ((s) => [-E, E, a + s * i, a + s * (i + 1) - gap])((b - a) / n));
const J = {
  덮은몫() { for (const s of [0, 0.1, 0.25, 0.4, 0.45, 0.5, 0.55, 0.6, 0.75, 0.9, 0.95, 1]) room(`지붕을 ${s * 100}%`, { lids: s ? [[-E, E, -E, -E + 2 * E * s]] : [], at: [[0.8, 0.5, 0.8], [0.8, 0.5, -0.8]] }); },
  구멍() { for (const g of [0, 0.1, 0.2, 0.4, 0.8, 1.6]) room(`가운데 구멍 ${g}m`, { lids: g ? [[-E, E, -E, -g / 2], [-E, E, g / 2, E], [-E, -g / 2, -g / 2, g / 2], [g / 2, E, -g / 2, g / 2]] : [[-E, E, -E, E]] }); },
  좁은널() { for (const n of [1, 16, 22, 32, 64]) room(`맞닿은 널 ${n}`, { lids: strips(n) }); for (const g of [0.02, 0.05, 0.1, 0.15]) room(`널 16장, 틈 ${g * 100}cm`, { lids: strips(16, -E, E, g) }); },
  벽없이() { for (const s of [0.2, 0.4, 0.6, 0.8, 1.2, 1.6, 2.4, 3.2]) room(`벽 없이 ${s}m 네모`, { walls: 0, mat: '돌', lids: [[-s / 2, s / 2, -s / 2, s / 2]], at: [[0.02, 1.2, 0.02]] }); room('벽도 지붕도 없음', { walls: 0, at: [[0.02, 1.2, 0.02]] }); },
  겹() {
    const roof = [-E, E, -E, E];
    room('지붕 하나', { lids: [roof] });
    const 다리 = { 다리: box('돌', [2.5, 0.1, 2.5]), 교각: box('돌', [0.1, 2.5, 0.1]) }, over = [[-2.3, -2.3], [-2.3, 2.3], [2.3, -2.3], [2.3, 2.3]].map(([x, z]) => ({ kind: '교각', at: { p: [x, 0, z] } })).concat({ kind: '다리', at: { p: [0, 5, 0] } });
    room('방 위로 5m 에 돌다리', { lids: [roof], extra: 다리, more: over });
    room('돌다리만', { walls: 0, extra: 다리, more: over });
    const 상 = { 상: { mat: '나무', parts: [{ block: [0, 0.72, 0], h: [0.5, 0.03, 0.4] }, ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => ({ block: [a * 0.45, 0.345, b * 0.35], h: [0.03, 0.345, 0.03] }))] } };
    room('방에 상', { lids: [roof], extra: 상, more: [{ kind: '상', at: { p: [0.9, 0, 0.9] } }], at: [[0.9, 0.3, 0.9], [0.9, 1, 0.9], [-0.9, 0.5, 0.9]] });
    const 궤 = { 궤: { mat: '나무', parts: [{ block: [0, 0.02, 0], h: [0.6, 0.02, 0.4] }, { block: [0, 0.62, 0], h: [0.6, 0.02, 0.4] }, ...[-1, 1].flatMap((s) => [{ block: [s * 0.58, 0.32, 0], h: [0.02, 0.28, 0.4] }, { block: [0, 0.32, s * 0.38], h: [0.56, 0.28, 0.02] }])] } };
    room('방에 궤(속 / 위 / 옆)', { lids: [roof], extra: 궤, more: [{ kind: '궤', at: { p: [0.8, 0, 1] } }], at: [[0.8, 0.3, 1], [0.8, 1, 1], [-0.9, 0.5, 0.9]] });
  },
  /* 안 적힌 것: 땅의 칸에서 어디 놓였나 */ 자리() { for (const d of [0, 0.05, 0.1, 0.2, 0.25, 0.3]) room(`방을 ${d}m 옮김`, { lids: [[-E, E, -E, E]], dx: d }); },
  낮은() { for (const H of [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) room(`지붕 ${H}m, 2분`, { H, lids: [[-E, E, -E, E]], sec: 120, at: [[0.8, 0.1, 0.8]] }); for (const H of [9, 10, 11, 14, 20, 40]) room(`지붕 ${H}m`, { H, lids: [[-E, E, -E, E]] }); },
};
for (const n of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(J)) { console.log(`\n== ${n}`); try { J[n](); } catch (e) { console.log('멎음', e.stack.slice(0, 400)); } }
