// 세계에서 없어진 조각은 그림에서도 없다. 벽 한 장이 무너졌으면 그 자리의 돌과 흙벽이, 기둥이 넘어졌으면 그 기둥이 빠진다. 쌓는 중인 벽은 쌓은 높이까지만 보인다
// 무엇이 없는지는 세계가 정한다(stood.js 의 lacks, push.js 의 fallenOf). 여기서는 조각의 자리로 고를 뿐이다
import { OUTER, hit } from '../solid.js';
const seg = (q, p) => { const d = [0, 1, 2].map((i) => q.b[i] - q.a[i]), l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1, t = Math.max(0, Math.min(1, [0, 1, 2].reduce((n, i) => n + (p[i] - q.a[i]) * d[i], 0) / l)); return Math.hypot(...[0, 1, 2].map((i) => p[i] - q.a[i] - d[i] * t)); };
const near = { wall: (q, top) => { const [nx, , nz] = q.wall, lo = top ?? 0.12; return (p) => { const x = p[0] - q.a[0], z = p[2] - q.a[2]; return p[1] > lo && p[1] < q.b[1] + 0.06 && Math.abs(x * nx + z * nz) < 0.32 && Math.abs(x * nz - z * nx) < q.wide + 0.03; }; },
  lid: (q) => { const x = q.b[0] - q.a[0], z = q.b[2] - q.a[2], l = Math.hypot(x, z), ux = x / l, uz = z / l; return (p) => { const a = p[0] - q.p[0], b = p[2] - q.p[2]; return p[1] > q.p[1] - 0.72 && Math.abs(a * ux + b * uz) < l / 2 + 0.55 && Math.abs(a * uz - b * ux) < q.wide + 0.02; }; },
  rod: (q) => (p) => p[1] > 0.14 && seg(q, p) < q.r + 0.09 };
// 지붕의 덮개와 서까래는 view.js 의 lids 가 따로 걷는다
export function missing(W) {
  const T = (W.lacks?.() ?? []).filter(({ q }) => !q.patch && !q.rib).map(({ q, top }) => (q.wall ? near.wall(q, top) : q.lid ? near.lid(q) : near.rod(q))), O = [...(W.fallenOf?.() ?? [])].map((i) => OUTER[i]).filter((o) => o && !o.tree); if (!T.length && !O.length) return null;
  return (p, o) => { const room = o.room || o.home; if (T.some((f) => f(p)) && !room) return true; return p[1] > 0.045 && O.some((s) => !!s.own === !!room && Math.abs(s.x - p[0]) < 3 && Math.abs(s.z - p[2]) < 3 && hit(s, p[0], p[2], room ? 0.07 : 0.1)); };
}
// 바뀌었는지만 싸게 본다
export const mark = (W) => [...(W.fallenOf?.() ?? [])].join() + '|' + (W.stood ?? []).filter((f) => f.tree === undefined && f.solid === undefined).map((f) => f.k + f.parts.length + (f.parts.some((q) => q.grow) ? f.parts.filter((q) => q.grow).map((q) => Math.round(q.b[1] * 5)).join() : '')).join();
