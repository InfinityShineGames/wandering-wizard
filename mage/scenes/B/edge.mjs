// 날을 쥔 손. 시킨 몸짓만 한다(마음 없음). 손이 쥔 데(at) · 준 힘(size) · 버틸 양(bear) · 그것의 생김새만 바꾼다
import { scene } from '../../engine/test/kit4.js';
import { man, grip, rest } from '../../engine/test/kit.js';
const Q = [0, 0, 0], pl = (h, x = {}) => ({ mat: '쇠', block: [0, 0.03, 0], h, ...x }),
  haft = { mat: '나무', rod: [[0, 0.03, -0.55], [0, 0.03, -0.12]], r: 0.017 },
  cut = (th) => ({ mat: '쇠', edge: { th, wd: 0.1 }, parts: [haft, pl([0.004, 0.03, 0.12])] }),
  thorn = (r, l) => [-0.06, -0.03, 0, 0.03, 0.06].map((z) => ({ mat: '나무', rod: [[0, 0.04, z], [0, 0.04 + l, z]], r }));
export const kinds = {
  날: cut(0.0005), 무딘날: cut(0.03),
  싼날: { ...cut(0.0005), parts: [...cut(0.0005).parts, { mat: '가죽', block: [0, 0.03, 0.06], h: [0.012, 0.038, 0.068] }] },
  가시: { mat: '나무', parts: [{ rod: [[0, 0.02, -0.3], [0, 0.02, 0.3]], r: 0.02 }, ...thorn(0.001, 0.01)] },
  혹: { mat: '나무', parts: [{ rod: [[0, 0.02, -0.3], [0, 0.02, 0.3]], r: 0.02 }, ...thorn(0.012, 0.01)] },
  가시밭: { mat: '나무', parts: [{ block: [0, 0.02, 0], h: [0.8, 0.02, 0.8] }, ...[-0.6, -0.3, 0, 0.3, 0.6].flatMap((x) => [-0.6, -0.3, 0, 0.3, 0.6].map((z) => ({ rod: [[x, 0.04, z], [x, 0.06, z]], r: 0.001 })))] },
  판: { mat: '나무', parts: [{ block: [0, 0.02, 0], h: [0.8, 0.02, 0.8] }] },
};
const mats = { 가죽: { dens: 900, hard: 5e6 } }, sum = (W) => Object.values(W).reduce((a, v) => a + v, 0);
// { held 끝에도 쥐었나, hurt 팔의 상처 }
export const hold = (kind, z, { size = 1, bear, sec = 6, y = 0 } = {}) => {
  const p = [0, 0, 0.35], b = (g) => (bear === undefined ? g : { ...g, act: { ...g.act, bear } }), g = grip(p, kind);
  g.act.what.at = [0, y, 0.35 + z];
  const push = { act: { do: 'force', with: null, on: { hand: 0 }, dir: [0, 0, -1], size }, for: 1e5 },
    w = scene([{ kind, at: { p } }], { sky: '맑음', people: [man(1, Q)], plans: { 1: [[rest(2), b(g), ...(size ? [b(push)] : []), b(rest(1e6))]] }, more: { kinds, mats } }), L = [];
  for (let i = 0; i < sec + 3; i++) { w.run(1); L.push(Math.round(10 * (w.own.bodies.read.of(w.k(1)).wounds.arm ?? 0)) / 10); }
  return { held: w.T.held(w.k(1)).length, hurt: L.at(-1), L: L.join(' ') };
};
export const lie = (kind, pose, x = {}, sec = 6) => {
  const w = scene([{ kind, at: { p: Q } }, ...(x.wear ? [{ kind: '옷', at: { worn: 1 } }] : [])], { sky: '맑음', people: [man(1, [0, kind === '판' ? 0.04 : 0.06, 0], { at: { p: [0, kind === '판' ? 0.04 : 0.06, 0], dir: [0, 1], pose } })], plans: { 1: [[{ act: { do: 'rest', bear: x.bear }, for: 1e6 }]] }, more: { kinds, mats } });
  w.run(sec);
  return { on: w.bench.from.bonds.of(w.k(1)).some((x) => x.k === w.find(kind).k && x.C > 0), W: JSON.stringify(w.own.bodies.read.of(w.k(1)).wounds) };
};
if (process.argv[1].endsWith('edge.mjs')) {
  const S = (n, o) => console.log(n, JSON.stringify(o));
  S('세게, 모르고', hold('날', 0, { y: 0.06 }));
  S('세게, 버팀 100', hold('날', 0, { y: 0.06, bear: 100 }));
  S('조금 세게(0.2), 버팀', hold('날', 0, { y: 0.06, bear: 100, size: 0.2 }));
  S('들고만 있음', hold('날', 0, { y: 0.06, size: 0 }));
  S('반쯤 세게(0.5), 버팀', hold('날', 0, { y: 0.06, bear: 100, size: 0.5 }));
  S('넓적한 데를 세게', hold('날', 0, { y: 0.03, bear: 100 }));
  S('가시, 반쯤 세게', hold('가시', 0, { y: 0.045, bear: 100, size: 0.5 }));
  S('자루를 세게', hold('날', -0.35, { y: 0.03 }));
  S('무딘 날(3cm)', hold('무딘날', 0, { y: 0.06, bear: 100 }));
  S('가죽으로 싼 날', hold('싼날', 0.06, { y: 0.06, bear: 100 }));
  S('안 싼 날, 같은 데', hold('날', 0.06, { y: 0.06, bear: 100 }));
  S('가시, 모르고', hold('가시', 0, { y: 0.045 }));
  S('가시, 버팀', hold('가시', 0, { y: 0.045, bear: 100 }));
  S('가시, 들고만', hold('가시', 0, { y: 0.045, size: 0 }));
  S('같은 데 굵은 혹', hold('혹', 0, { y: 0.045, bear: 100 }));
  for (const [k, p] of [['가시밭', 'stand'], ['가시밭', 'lie'], ['판', 'stand'], ['판', 'lie']]) S(k + ' ' + p, [lie(k, p), lie(k, p, { bear: 100 })]);
}
