import { live, go, all, pos, box, rod, man, body, submit, now, r, bod, ground, K1 } from '../laws/경우/lib.mjs';
const N = 32, POOL = () => ground((x, z) => (Math.abs(x) < 3 && Math.abs(z) < 3 ? -200 : 0), (x, z) => (Math.abs(x) < 3 && Math.abs(z) < 3 ? 190 : 0));
const cube = (dens) => ({ mat: 'm' + dens, parts: [{ block: [0, 0.1, 0], h: [0.1, 0.1, 0.1] }] });
const D = [900, 990, 1005, 1050, 1500];
const mats = Object.fromEntries(D.map((d) => ['m' + d, { dens: d, c: 1000, hard: 1e7, sip: 0, of: { 광물: 1 } }]));
const kinds = { ...Object.fromEntries(D.map((d) => ['c' + d, cube(d)])), 돌짐: box('돌', [0.115, 0.115, 0.115]), 바닥: { mat: '나무', parts: [{ block: [0, 0.03, 0], h: [6, 0.03, 6] }] } };
const track = (w, k, ts = [1, 1, 1, 2, 3, 22, 40]) => ts.map((t) => { w.run(t); return w.T.of(k) ? r(pos(w, k)[1], 3) : '없음'; });
go({
  빽빽함: () => D.map((d) => { const w = live([{ kind: 'c' + d, at: { p: [0.25, -0.5, 0.25] } }], { g: POOL(), kinds, mats }); return [d, track(w, all(w, 'c' + d)[0].k)]; }),
  돌혼자: () => [[-0.5], [-0.25]].map(([y]) => { const w = live([{ kind: '돌짐', at: { p: [0.25, y, 0.25] } }], { g: POOL(), kinds, mats }); return [y, track(w, all(w, '돌짐')[0].k)]; }),
  사람: () => [['산 사람', {}], ['짐 진 사람', { load: 1 }], ['지침 99', { body: { ...body, tired: 99 } }]].map(([n, x]) => { const w = live(x.load ? [{ kind: '돌짐', at: { p: [5, 0, 5] } }] : [], { g: POOL(), kinds, mats, people: [man(1, [0.25, -1.0, 0.25], { body: x.body ?? body })] }); if (x.load) { const o = all(w, '돌짐')[0]; submit(w, [['things.move', o.k, 1, o.at, { back: w.k(1) }]]); } return [n, track(w, w.k(1))]; }),
  // 바람 앞의 사람
  센바람: () => [[0.6, 40], [0.6, 56], [0.6, 70], [0.6, 90], [0.05, 22], [0.05, 28]].map(([rub, V]) => { const w = live([{ kind: '바닥', at: { p: [0, 0, 0] } }], { wind: V, h: 12, kinds, truth: { 바닥: { rub } }, people: [man(1, [-3, 0.06, -2], { body, kg: 18, tall: 1.05, age: 5 }), man(2, [-3, 0.06, 2], { body })] }); const a = [w.at(1), w.at(2)]; let e; try { w.run(70); } catch (x) { e = String(x).slice(0, 80); } const d = (i) => r(Math.hypot(w.at(i + 1)[0] - a[i][0], w.at(i + 1)[2] - a[i][2]), 3); const R = [1, 2].map((i) => r(w.bench.from.currents(w.k(i), V).reduce((s, [, f]) => s + f[0], 0) / (w.T.load(w.k(i)) * 9.8), 2)); return { rub, V, 비: R, 아이: d(0), 어른: d(1), 상처: [bod(w, 1).wounds, bod(w, 2).wounds], e }; }),
});
