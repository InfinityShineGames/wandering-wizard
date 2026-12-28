// 법칙 154 의 장면. node scenes/laws/s58-sky.mjs [이름 …]
import { yard, tale, RAW, know } from '../45/kit.mjs';
const show = (w) => { const t = tale(w), m = w.mind(1); return { 한일: t.n, 처음: t.first, 걸음: t.m, 느낌: t.g }; };
const twig = Array.from({ length: 8 }, (_, i) => ({ kind: '나뭇가지', at: { p: [1.5 + i * 0.3, 0, -1.5] } }));
const light = (w) => { const k = w.T.all().find((q) => q.kind === '나뭇가지').k; w.own.fire.do.light({ k, t: w.own.time.read.now() }); };
const roof = [{ kind: '지붕', at: { p: [-3, 2, -3] } }, ...[[-4.2, -4.2], [-4.2, -1.8], [-1.8, -4.2], [-1.8, -1.8]].map(([x, z]) => ({ kind: '기둥', at: { p: [x, 0, z] } }))];
const post = (K) => { K.기둥 = { mat: '나무', parts: [{ block: [0, 1, 0], h: [0.1, 1, 0.1] }] }; };
const calm = { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 };
export const S = {
  해질녘불: (o) => yard({ h: 17, H: 4, more: twig, init: light, who: { body: { ...calm, cold: 10 } }, ...o }),
  해질녘옷: (o) => yard({ h: 17, H: 4, more: [{ kind: '옷', at: { p: [2, 0, 0] } }], who: { body: { ...calm, cold: 10 } }, ...o }),
  새벽불: (o) => yard({ h: 5, H: 3, more: twig, init: light, who: { body: { ...calm, cold: 50 } }, ...o }),
  한낮비: (o) => yard({ h: 11, H: 4, sky: '비', more: roof, kinds: post, who: { body: calm }, ...o }),
  한낮맑음: (o) => yard({ h: 11, H: 4, who: { body: calm }, ...o }),
  한밤: (o) => yard({ h: 23, H: 4, who: { body: { ...calm, cold: 30, sleepy: 40 } }, ...o }),
};
if (process.argv[1]?.endsWith('s58-sky.mjs')) for (const n of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(S)) { const t = Date.now(); console.log(n, JSON.stringify(show(S[n]())), Math.round((Date.now() - t) / 1000) + '초'); }
