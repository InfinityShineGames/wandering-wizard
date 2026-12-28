// 앎을 바꾼 짝. 하는 일이 그대로면 박힌 것
import { L } from './lib.mjs';
const { day, eve, tale, gulp } = L;
const put = (b, what, v) => (l) => { const G = gulp(l, b), sec = G[0]?.for ?? 3600; G.push({ what, rate: v * 3600 / sec, for: sec }); };
const only = process.argv[2]?.split(',');
const P = {
  a_원본: ['day', () => {}, {}],
  b_구운마앓음90: ['day', (l) => l.body.filter((r) => r.do === 'gulp' && r.b === 1).forEach((r) => r.l.push({ what: 'sick', rate: 90 * 3600 / (r.l[0]?.for ?? 3600), for: r.l[0]?.for ?? 3600 })), {}],
  c_물앓음90: ['day', (l) => l.body.filter((r) => r.do === 'gulp' && [2, 3, 4].includes(r.b)).forEach((r) => r.l.push({ what: 'sick', rate: 90 * 3600 / (r.l[0]?.for ?? 3600), for: r.l[0]?.for ?? 3600 })), {}],
  d_돌곁목축임: ['day', (l) => l.body.push({ b: 18, gap: 0.6, sky: '낮', do: 'by', l: [{ what: 'thirst', rate: -60, for: 3600 }] }), { more: [{ kind: '돌', at: { p: [1.5, 0, 2] } }] }],
  d0_돌만: ['day', () => {}, { more: [{ kind: '돌', at: { p: [1.5, 0, 2] } }] }],
  e_물곁때빠짐: ['day', (l) => [2, 3, 4].forEach((b) => l.body.push({ b, gap: 0.6, sky: '낮', do: 'by', l: [{ what: 'dirt', rate: -60, for: 3600 }] })), { body: { dirt: 90 } }],
  e0_때만: ['day', () => {}, { body: { dirt: 90 } }],
  f_저녁: ['eve', () => {}, {}],
  g_불다침만: ['eve', (l) => l.body.filter((r) => [8, 9, 10].includes(r.b) && r.gap !== undefined).forEach((r) => { r.l = [{ what: 'hurt', rate: 60, for: 3600 }]; }), {}],
  h_안추움: ['eve', () => {}, { cold: 0 }],
  i_옷덮으면춥: ['eve', (l) => l.body.filter((r) => [27, 28].includes(r.b)).forEach((r) => { r.l = [{ what: 'cold', rate: 60, for: 3600 }]; }), {}],
  j_서면배김풀림: ['day', (l) => { for (const r of l.body) if (r.pose) r.l.push({ what: 'sore', rate: r.pose === 'stand' ? -60 : 25, for: 3600 }); }, {}],
};
for (const [n, [f, m, o]] of Object.entries(P)) { if (only && !only.includes(n[0])) continue; try { const t = tale((f === 'day' ? day : eve)(m, o)); let h = 0; for (const c of t.id) h = (h * 31 + c.charCodeAt(0)) % 1e9; console.log(n, h, JSON.stringify({ n: t.n, g: t.g, m: t.m, first: t.first })); } catch (e) { console.log(n, String(e.stack).slice(0, 300)); } }
