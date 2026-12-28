// 두 끝에 걸친 막대. 짐을 얹고 엔진이 센 r(걸린 힘/버티는 힘)을 손셈 M/Z/hold 와 견준다
import { world, man, rest } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
import { balance } from '../../engine/0-kernel/strain.js';
const run = ({ L, r, mat, kg, x = 0, sup = 2, live = 0, box = 0, tilt = 0 }) => {
  const dens = 1000, s = Math.cbrt(kg / 8 / dens), h = 0.4;
  const K = { ...more.kinds,
    B: { mat, parts: [box ? { block: [0, box, 0], h: [L / 2, box, r] } : { rod: [[-L / 2, r, 0], [L / 2, r, 0]], r }] },
    S: { mat: '돌', parts: [{ block: [0, h / 2, 0], h: [0.05, h / 2, 0.3] }] },
    W: { mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.1] }], fill: kg / (8 * 0.05 * 0.05 * 0.1 * 2500) } };
  const X = sup === 2 ? [-L / 2 + 0.05, L / 2 - 0.05] : [-L / 2 + 0.05, 0, L / 2 - 0.05],
    first = [...X.map((v) => ({ kind: 'S', at: { p: [v, 0, 0] } })), { kind: 'B', at: { p: [0, h, 0] } }, ...(kg ? [{ kind: 'W', at: { p: [x, h + 2 * (box || r), 0] } }] : [])];
  const w = world([man(1, [0, 0, 5])], first, { 1: [[rest(1000)]] }, { more: { ...more, kinds: K } });
  const f = w.bench.from, bk = w.T.all().find((o) => o.kind === 'B').k;
  let out;
  if (!live) {
    const { ks, T } = f.group([bk], new Map()), F = f.frame(ks, { T }), R = balance(F.P, F.L), b = f.bent(bk, f.loads(bk, F, R));
    out = b && { r: b.r, s: b.s, moves: R.moves, turns: R.turns, sag: b.sag };
  } else { w.run(live); out = { n: w.T.all().filter((o) => o.kind === 'B').length, at: w.show('B').map((v) => v[1].p), W: w.show('W').map((v) => v[1].p) }; }
  const bw = w.T.kg(bk);
  // 손셈: 두 받침(안쪽 모서리까지 0.05씩 → 닿는 폭의 가운데를 받침점으로)
  const a = L / 2 - 0.05, g = 9.8, wq = (bw * g) / L, Z = box ? (4 * r * box * box) / 3 : (Math.PI * r ** 3) / 4, hold = { 나무: 34e6, 돌: 6e6, 흙: 6e5 }[mat];
  const P = kg * g, M = sup === 2 ? (P * (a - x) * (a + x)) / (2 * a) + (wq * L * a) / 2 - (wq * (L / 2) ** 2) / 2 : null;
  return { ...out, bw: +bw.toFixed(1), hand: M === null ? null : M / Z / hold };
};
export { run };
if (process.argv[2] === 'sweep') {
  for (const mat of ['나무', '돌', '흙']) for (const L of [1, 2, 4, 6]) for (const d of [0.03, 0.07, 0.14, 0.25]) for (const [kg, x] of [[0, 0], [63, 0], [63, 0.8 * (L / 2 - 0.05)], [300, 0]]) {
    const v = run({ L, r: d / 2, mat, kg, x });
    if (!v || v.r === undefined) { console.log(mat, L, d, kg, x, 'null', JSON.stringify(v)); continue; }
    const q = v.r / v.hand;
    if (q < 0.85 || q > 1.15 || v.moves.some(Boolean)) console.log(mat, 'L', L, 'd', d, 'kg', kg, 'x', x.toFixed(2), 'eng', v.r.toFixed(3), 'hand', v.hand.toFixed(3), 'q', q.toFixed(2), 's', v.s.toFixed(2), 'moves', v.moves.join(''), 'turns', v.turns);
  }
}
