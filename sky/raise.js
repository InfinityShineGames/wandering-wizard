// 조각을 대고 잇는 법칙. 길고 곧은 것(rod), 물이 겉으로 흐르는 것(mat), 묶는 것(cord)과 흙이 버티는 힘만 안다. 집도 덮개도 턱도 모른다
// 막을 길이 넓으면 조각이 여럿 들고 좁으면 하나로 된다. 모든 조각은 땅이나 이미 선 것에 기대야 하고, 가장 약한 데가 버티는 힘을 넘으면 거기부터 무너진다
import { JOIN, SPOIL, SPOTS, STUFF as X } from './land.js';
import { WORK, clear, sq } from './solid.js';
import { KIND } from './stuff.js';
import { roadAt, posts as mark } from './nav.js';
import { around } from './keep.js';
import { tops, bodyOf, uv } from './tops.js';
import { irk, lesson } from './want.js';
import * as M from './mind.js';
import { Shell, isSite, siteOf } from './shell.js';
import { isStood } from './stood.js';
import { STREAM, wetWalls } from './stream.js';
const sqrt = Math.sqrt,
  abs = Math.abs,
  r3 = (v) => Math.round(v * 1000) / 1000,
  G = 9.8,
  HEAD = 1.9,
  OUT = 0.16;
// 두 끝에서 자세를: 긴 쪽(x)이 a→b 로 눕는 사원수
export const lay = (a, b) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    n = sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) || 1,
    u = d.map((v) => v / n);
  let w = 1 + u[0],
    q = [0, -u[2], u[1], w];
  if (w < 1e-6) q = [0, 1, 0, 0];
  const m = sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
  return { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], q: q.map((v) => v / m), n };
};
const mul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
// 막을 데: 위에서 오는 것이면 일하는 자리들과 거기 선 사람, 가장자리로 나가는 것이면 그 가장자리
const REG = new Map();
export function region(ref) {
  let R = REG.get(ref);
  if (R) return R;
  const P = WORK[ref] ?? (SPOTS[ref] ? [[SPOTS[ref].x, 0.4, SPOTS[ref].z]] : null);
  if (!P) return null;
  const S = P.flatMap((p) => around(p, null)),
    mx = S.reduce((v, p) => v + p[0], 0) / S.length,
    mz = S.reduce((v, p) => v + p[1], 0) / S.length,
    A = [...P.map((p) => [p[0], p[2]]), [mx, mz]],
    xs = A.map((p) => p[0]),
    zs = A.map((p) => p[1]);
  R = { x0: Math.min(...xs) - 0.36, x1: Math.max(...xs) + 0.36, z0: Math.min(...zs) - 0.36, z1: Math.max(...zs) + 0.36, P, S };
  REG.set(ref, R);
  return R;
}
if (JOIN) for (const r in WORK) region(r); // 기둥이 서기 전의 땅에서 한 번만 잰다
const midOf = (q) => q.p ?? [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2, (q.a[2] + q.b[2]) / 2];
let NOW = null,
  VER = -1;
// 조각의 자세. 세워 두른 것은 넓은 쪽이 벽을 따라간다
export const poseOf = (q) => {
  const o = lay(q.a, q.b);
  return q.side === 1 ? { ...o, q: mul([0, Math.SQRT1_2, 0, Math.SQRT1_2], o.q) } : o;
};
// 덮거나 깐 것은 넓은 면이 위를 본다. 긴 쪽만 맞추면 비탈에서 옆으로 기운다
export const flatOf = (q) => {
  if (!q.sheet && !q.bed) return poseOf(q);
  const o = lay(q.a, q.b),
    x = [q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]].map((v) => v / o.n),
    l = sqrt(x[0] * x[0] + x[2] * x[2]) || 1,
    z = [-x[2] / l, 0, x[0] / l],
    y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]],
    t = x[0] + y[1] + z[2];
  let r;
  if (t > 0) {
    const s = 2 * sqrt(t + 1);
    r = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4];
  } else if (x[0] > y[1] && x[0] > z[2]) {
    const s = 2 * sqrt(1 + x[0] - y[1] - z[2]);
    r = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s];
  } else if (y[1] > z[2]) {
    const s = 2 * sqrt(1 + y[1] - x[0] - z[2]);
    r = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s];
  } else {
    const s = 2 * sqrt(1 + z[2] - x[0] - y[1]);
    r = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
  }
  return { ...o, q: r };
};
export const Raise = {
  ...Shell,
  // 길과 설 자리에 기둥을 알린다. 세계가 여럿이면 지금 도는 세계의 것으로 바꾼다
  staked() {
    if (NOW === this && VER === (this.fv ?? 0)) return;
    NOW = this;
    VER = this.fv ?? 0;
    this.leanB = (this.frames ?? []).flatMap((f) =>
      f.parts
        .filter((q) => q.up && !q.post && !q.bed && sq(q.b[1] - q.a[1]) > 0.12 * (sq(q.b[0] - q.a[0]) + sq(q.b[2] - q.a[2])))
        .map((q) => [Math.min(q.a[0], q.b[0]) - 1, Math.max(q.a[0], q.b[0]) + 1, Math.min(q.a[2], q.b[2]) - 1, Math.max(q.a[2], q.b[2]) + 1]),
    );
    mark(
      (this.frames ?? []).flatMap((f) => {
        if (isSite(f.ref)) siteOf(f.ref);
        return f.parts.filter((q) => q.up && q.post && !q.wall).map((q) => [q.b[0], q.b[2]]);
      }),
      (x, z) => this.barsAt(x, z) || this.leansAt(x, z),
      this.fallenOf(),
      this.panes(),
    );
  },
  frame(k) {
    return this.frames?.find((f) => f.k === k) ?? this.stood?.find((f) => f.k === k);
  },
  // 가장자리에 댄 것이 있나
  edge(ref, ti, side) {
    return (this.frames ?? []).some((f) => f.ref === ref && f.edge?.[0] === ti && f.edge[1] === side && f.parts[0].up);
  },
  lips(ref) {
    const L = [];
    for (const f of this.frames ?? [])
      if (f.edge && f.ref === ref && f.parts[0].up) {
        const T = tops(ref)[f.edge[0]],
          q = f.parts[0];
        L.push({ p: midOf(q), h: [q.r, q.r, T.b], c: T.c, s: T.s, mu: 0.8 });
      }
    return L;
  },
  // 놓다가 빗나간 것이 앞으로 굴러 나갔나, 댄 것에 걸렸나
  slipped(me, ref, x, T, ti, l, n1) {
    const k = `${ref}|${ti}|1`;
    if (l.n >= n1) {
      if (this.edge(ref, ti, 1) && me && l.P?.some((p) => p && uv(T, p[0], p[2])[0] > T.a - 0.11))
        this.emit({ w: me.id, a: '지음', s: '막음', x, to: ref, way: '가', k });
      return;
    }
    if (ref[0] !== 'h') return;
    let brk = 0,
      front = 0;
    for (const y of [x, SPOIL])
      for (const q of this.store[ref]?.[y] ?? [])
        if (q.fall && q.day === this.t && (y === x || q.was === x)) {
          if (y !== x) brk = 1;
          if (uv(T, q.at[0], q.at[2])[0] > T.a * 0.8) front = 1;
        }
    if (front) for (const q of this.p) if (q && !q.sleep && q.home === ref && (q === me || this.nook(q) === ref)) this.bother(q, k, brk ? 2 : 1, 0);
  },
  // 거슬린 일. 식구나 곁의 사람에게 투덜거리면 그 사람도 마음에 둔다
  bother(me, k, v, gap) {
    const n = irk(me, k, v, this.t, gap);
    if (n === 2 || n === 5) {
      const q = this.p
        .filter((o) => o && o !== me && o.age > 13 && !me.mem.irk[k]['t' + o.id])
        .sort((a, b) => M.rel(me, b.id).like - M.rel(me, a.id).like)[0];
      if (q) {
        me.mem.irk[k]['t' + q.id] = 1;
        me.mem.say.push({
          to: q.id,
          tone: '알림',
          c: {
            s:
              k[1] === ':' && k[0] === 'c'
                ? '물에 막힘'
                : isSite(k)
                  ? '새 자리'
                  : isStood(k)
                    ? '부서진 채'
                    : k[0] === '~'
                      ? '물이 듦'
                      : k.includes('|')
                        ? '굴러떨어짐'
                        : '비에 막힘',
            at: k[0] === '~' ? k.slice(1) : k.split('|')[0],
            irk: k,
          },
          t: this.t,
        });
      }
    }
  },
  eye(me) {
    this.eyes(me);
  },
  // 남이 하는 일을 곁에서 붙든다. 여럿이 붙들면 빠르다
  do_raise(me, s) {
    if (!s.with) return false;
    const L = this.p[s.with].doing;
    if (!L?.raise || L.spot !== s.b.at) return true;
    const g = this.toward(me, [L.xyz], around(L.xyz, L.at[0] === 'h' ? L.at : null), '일', s);
    if (g !== true) return g;
    if (me.doing?.s !== s) {
      me.doing = { s, by: L.by, p: L.p, at: L.at, spot: L.spot, xyz: L.xyz, all: L.all, left: L.left, with: s.with, raise: L.raise, part: L.part };
      me.pose = null;
      this.emit({ w: me.id, a: '손쓰기', by: L.by, p: L.p, with: s.with });
    }
    me.doing.left = L.left;
    me.g.피로 = Math.min(100, me.g.피로 + 0.03);
    me.g.외로움 = Math.max(0, me.g.외로움 - 0.15);
    return;
  },
  weathers() {
    if (!this.frames) return;
    const rain = this.sky === '비',
      wind = this.sky === '바람';
    for (const f of this.frames.slice()) {
      if (!f.over) continue;
      f.wet = r3(Math.min(1, Math.max(0, f.wet + (rain ? 0.07 : -0.012))));
      if (!f.parts.some((q) => q.up)) continue;
      if (rain && f.done && f.wet > 0.25) {
        const ok = f.tilt >= JOIN.mat.sheds;
        if (!ok && !(f.drip > this.t - 1440)) {
          const S = this.p.filter((q) => q && !q.sleep && sq(q.x - f.g.cx) + sq(q.z - f.g.cz) < 81);
          if (S.length) {
            f.drip = this.t;
            for (const q of S) {
              lesson(q, '샘', f);
              this.bother(q, f.k, 0.6, 0);
            }
            const e = {
              w: 0,
              a: '지음',
              s: '샘',
              to: f.ref,
              k: f.k,
              way: '위',
              at: f.ref,
              seen: S.map((q) => q.id),
              t: this.t,
              i: this.base + this.log.length,
            };
            this.log.push(e);
            for (const q of S) {
              M.remember(q, e, this.t);
              this.eye(q);
            }
          }
        }
        if (ok && f.wet > 0.6) (f.proof ??= {}).rain = 1;
      }
    }
  },
};
