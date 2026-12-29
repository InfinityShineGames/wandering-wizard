// 13 빛: 담을 해 쪽에, 발의 성김, 달군 쇠의 온도. node scenes/audit11b/c.mjs
import { go, r, K, B } from '../laws/경우/함께.mjs';
import { lab } from '../laws/경우/8-스밈.mjs';
import { man, rest } from '../../engine/test/kit.js';
const light = (w, kind) => { const o = w.T.all().find((o) => o.kind === kind); w.own.things.do.turn(o.k, { heat: 550 - (o.s.heat ?? 15) }); w.own.fire.do.light({ k: o.k, t: w.own.time.read.now() }); };
const box = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] });
const posts = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => ({ block: [x * 1.1, 1.17, z * 1.1], h: [0.04, 1.17, 0.04], mat: '나무', fill: 1 }));
const lid = (fill) => ({ mat: '마른풀', parts: [{ block: [0, 2.36, 0], h: [1.2, 0.02, 1.2], fill }, ...posts] });
export const S = {
  '그늘': () => [['한데', null, 0, 8], ['담 동', '담', 0.6, 8], ['담 서', '담', -0.6, 8], ['담 동', '담', 0.6, 16], ['담 서', '담', -0.6, 16], ['한데', null, 0, 12], ['발0.1', '발1', 0, 12], ['발0.9', '발9', 0, 12], ['통지붕', '발10', 0, 12]].map(([n, k, x, h]) => { const w = lab([{ kind: '검은돌', at: { p: [0, 0, 0] }, s: { heat: 15 } }, ...(k ? [{ kind: k, at: { p: [x, 0, 0] } }] : [])], { h, sky: { wind: 0.5, cover: 0, damp: 3, air: { day: 15, night: 15 } }, kinds: { 담: box('흙', [0.15, 1.2, 2]), 발1: lid(0.1), 발9: lid(0.9), 발10: lid(1), 검은돌: box('돌', [0.06, 0.05, 0.06]) }, truth: { 검은돌: { hue: [0.1, 0.1, 0.1] } }, people: [man(1, [0, 0, -3])], plans: { 1: [[rest(1e6)]] } }); w.run(3600); return [n, h + '시', '돌밑lux', r(w.bench.from.light?.lux([0, 0.12, 0])), '돌온도', r(w.T.all().find((o) => o.kind === '검은돌').s.heat ?? 15)]; }),
  '성김': () => [0, 0.02, 0.05, 0.1, 0.2, 0.4, 0.7].map((fill) => { const w = lab([{ kind: '발x', at: { p: [0, 0, 0] } }], { h: 12, sky: { wind: 0.5, cover: 0, damp: 3, air: { day: 15, night: 15 } }, kinds: { 발x: lid(fill) }, people: [man(1, [0, 0, -3])], plans: { 1: [[rest(99)]] } }); return [fill, r(w.bench.from.light.lux([0, 0.12, 0]))]; }),
  '식는쇠': () => [900, 700, 600, 525, 400].map((heat) => { const w = lab([{ kind: '쇠덩이', at: { p: [0, 0, 0] }, s: { heat } }], { h: 1, sky: { wind: 0.5, cover: 1, damp: 3, air: { day: 15, night: 15 } }, kinds: { 쇠덩이: box('쇠', [0.1, 0.1, 0.1]) }, people: [man(1, [0, 0, -6])], plans: { 1: [[rest(9999)]] } }); w.run(30); const t = w.own.time.read.now(), o = w.T.all().find((o) => o.kind === '쇠덩이'), p = w.at(1); return [heat, r(o.s.heat), '곁lux', r(w.bench.from.see.lit([0.3, 0.1, 0], t)), '6m', !!w.bench.from.see.sees([p[0], p[1] + 1.55, p[2]], o.k, t, w.k(1))]; }),
  // 앞사람이 불의 빛과 열을 가리나: 화덕 앞에 선 사람의 키 · 자리
  '앞사람': () => [0, 1, 2].map((front) => { const w = lab([{ kind: '가지', at: { p: [0, 0, 0] } }], { h: 1, sky: { wind: 0.3, cover: 1, air: { day: 5, night: 5 } }, people: [man(1, [1.2, 0, 0], { body: { cold: 60, hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 } }), ...(front ? [man(2, [front === 1 ? 0.8 : 0.5, 0, 0])] : [])], plans: { 1: [[rest(9999)]], 2: [[rest(9999)]] } }); light(w, '가지'); w.run(180); return [front, '열', [0.3, 0.8, 1.3].map((y) => r(w.bench.from.burn.warmth([1.2, y, 0], 0.2, w.k(1)).q)), '추위', r(w.own.bodies.read.of(w.k(1)).g.cold)]; }),
};
await go(S);
