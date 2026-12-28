import * as l from './lib.mjs';
const { drop, broke, all, Q, water, dug, at, L, man, rest, world, block, tub } = l;
const T0 = Date.now();
const line = (n, f) => { let s; try { s = f(); } catch (e) { s = '멈춤 ' + (e.stack ?? '').slice(0, 500); } console.log(n, typeof s === 'string' ? s : JSON.stringify(s), ((Date.now() - T0) / 1000).toFixed(0) + 's'); };
const r = (v) => Math.round(v * 1000) / 1000;
// 짚과 천의 두께
const cush = (mat, th, h) => broke(drop('솥', h, { on: '깔개', top: 2 * th, x: { 깔개: { mat, parts: [{ block: [0, th, 0], h: [0.6, th, 0.6] }], fill: 1 } } }), '솥') ? 1 : 0;
for (const mat of ['천', '마른풀', '흙', '나무']) line(mat + ' 깔개 두께 2mm 10mm 100mm 400mm, 솥 4m', () => [0.001, 0.005, 0.05, 0.2].map((t) => cush(mat, t, 4)).join(' '));
line('나무 깔개 0.3 1 2 4m', () => [0.3, 1, 2, 4].map((h) => cush('나무', 0.03, h)).join(' '));
// 사람이 4m에서 떨어져 앉는 데
const man4 = (on, h = 4) => { const w = world([man(1, [0, 0, 0])], on ? [on] : [], { 1: [[rest(99)]] }, { more: l.bring([], { 깔: { mat: on?.mat ?? '돌', parts: [{ block: [0, on?.th ?? 0.1, 0], h: [0.9, on?.th ?? 0.1, 0.9] }], fill: 1 } }), ground: { rain: '물' } }); const o = w.T.of(w.k(1)), t = w.own.time.read.now(), top = on ? 2 * on.th : 0; w.bench.sub.submit([['things.move', o.k, 1, o.at, { way: [[0, top + h, 0], [0, top, 0]], from: t, v: 5, end: t + 1, q: [0, 0, 0, 1], falls: 1 }]]); w.run(3); return r(Object.values(w.own.bodies.read.of(w.k(1)).wounds).reduce((s, v) => s + v, 0)); };
line('사람 4m 다침: 땅, 돌, 짚 1cm, 짚 40cm, 천 2mm, 나무', () => [undefined, { kind: '깔', mat: '돌', th: 0.1, at: { p: [0, 0, 0] } }, { kind: '깔', mat: '마른풀', th: 0.005, at: { p: [0, 0, 0] } }, { kind: '깔', mat: '마른풀', th: 0.2, at: { p: [0, 0, 0] } }, { kind: '깔', mat: '천', th: 0.001, at: { p: [0, 0, 0] } }, { kind: '깔', mat: '나무', th: 0.1, at: { p: [0, 0, 0] } }].map((o) => man4(o)).join(' '));
line('사람 20m: 돌, 짚 1cm', () => [{ kind: '깔', mat: '돌', th: 0.1, at: { p: [0, 0, 0] } }, { kind: '깔', mat: '마른풀', th: 0.005, at: { p: [0, 0, 0] } }].map((o) => man4(o, 20)).join(' '));
// 상자 속 솥이 깨지면 물이 어디로
const kinds = { 큰통: { mat: '나무', parts: tub([0.45, 0.3, 0.45], 0.02) }, 다락: { mat: '나무', parts: [{ block: [0, 2.0, 0], h: [1.5, 0.05, 1.5] }, ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => ({ block: [a * 1.4, 0.975, b * 1.4], h: [0.05, 0.975, 0.05] }))] } };
const spill = (first, p, people) => { const w = world(people ?? [man(1, [-6, 0, -6])], [...first, { kind: '솥', at: { p: [6, 0, 6] } }, { kind: '물', n: 5, at: { in: first.length } }], { 1: [[rest(99)]] }, { more: l.bring(['솥', '물'], kinds), ground: { rain: '물' } }); l.loose(w, all(w, '솥')[0], p); w.run(5); return { 깨짐: broke(w, '솥'), 물: all(w, '물').map((o) => [r(o.n), o.at.in !== undefined ? w.T.of(o.at.in).kind + ' 속' : at(w, o).map(r)]), 땅: r(water(w) - all(w, '물').reduce((s, o) => s + o.n, 0)), 솥: all(w, '솥').map((o) => at(w, o).map(r)[1]) }; };
line('큰 나무통 속에서 깨진 물 항아리', () => spill([{ kind: '큰통', at: { p: [0, 0, 0] } }, { kind: '판돌', at: { p: [4, 0, 4] } }], [0, 2, 0]));
line('다락 마루 위에서 깨진 물 항아리', () => spill([{ kind: '다락', at: { p: [0, 0, 0] } }], [0, 4.5, 0]));
line('머리 위에서 깨진 물 항아리', () => { const P = [man(1, [0, 0, 0])]; const w = world(P, [{ kind: '솥', at: { p: [6, 0, 6] } }, { kind: '물', n: 5, at: { in: 0 } }], { 1: [[rest(99)]] }, { more: l.bring(['솥', '물']), ground: { rain: '물' } }); l.loose(w, all(w, '솥')[0], [0, 5, 0]); w.run(5); return [broke(w, '솥'), w.T.of(w.k(1)).s.wet ?? 0, w.own.bodies.read.of(w.k(1)).wounds]; });
// 테두리만 깨져도 물이 다 쏟아지나: 솥에 물 1kg(바닥에만), 거꾸로가 아닌 옆 윗전
line('반듯이 떨어져 갈라진 조각의 크기', () => [1, 3, 9, 20].map((h) => all(drop('솥', h, { on: '판돌', top: 0.3 }), '솥').map((o) => 0 || o.k).length).join(' '));
