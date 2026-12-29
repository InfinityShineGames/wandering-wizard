// 큰 법칙 9 「겉만 바꾼다」: 통나무 하나와 그것을 쪼갠 토막. 떼어 놓은 토막은 세고 짧게 타고, 빽빽이 쌓으면 도로 통째처럼 탄다. node scenes/P/skin.mjs [초]
import { live, yard } from '../../engine/test/yard.js';
const cube = (h) => [{ mat: '나무', parts: [{ block: [0, h, 0], h: [h, h, h] }] }, { rub: 0.6 }];
const kinds = { 통째: cube(0.12), 조각: cube(0.04), 딴조각: cube(0.04) }, sec = +(process.argv[2] ?? 600);
const run = (name, kind, P) => {
  const w = live(yard('brook', { kinds, first: P.map((p) => ({ kind, at: { p } })) }), { plans: {} });
  for (const o of w.all(kind)) { w.own.things.do.turn(o.k, { heat: 600 - o.s.heat }); w.own.fire.do.light({ k: o.k, t: w.own.time.read.now(), W: 0 }); }
  const Z = [];
  for (let t = 0; t < sec; t += 120) { w.run(120); const F = w.bench.from.burn.fires(); Z.push([Math.round(F.reduce((s, f) => s + f.W, 0)), F.filter((f) => f.ember === 0).length + '/' + F.length]); }
  console.log(name, '2분마다 [W, 불꽃 난 수/불 수]', JSON.stringify(Z));
};
const grid = (gap, up) => Array.from({ length: 27 }, (_, i) => [((i % 3) - 1) * gap, Math.floor(i / 9) * up, ((Math.floor(i / 3) % 3) - 1) * gap]);
run('통째(24cm 덩이 하나)', '통째', [[0, 0, 0]]);
run('빽빽이 쌓은 27토막', '조각', grid(0.0801, 0.0802));
run('이름만 다른 27토막(빽빽이)', '딴조각', grid(0.0801, 0.0802));
run('손가락 굵기로 띄워 쌓은 27토막', '조각', grid(0.1, 0.0802));
run('70cm씩 떼어 놓은 27토막', '조각', Array.from({ length: 27 }, (_, i) => [((i % 9) - 4) * 0.7, 0, (Math.floor(i / 9) - 1) * 0.7]));
