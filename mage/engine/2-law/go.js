// 걷기. 마음이 고른 점들을 따라 몸을 옮기다가 막히면 거기서 선다. 어디가 막혔는지 미리 알려 주지 않는다
import { cellOf, stepOn } from '../0-kernel/path.js';
export const needs = { read: ['things.of', 'things.at', 'things.pose', 'things.seat', 'things.load', 'things.kg', 'bodies.of', 'time.now', 'from.walls', 'from.floors', 'from.find', 'from.up'], submit: ['things.move', 'things.shape'] };
// 손이 아니라 발의 일이다. 손이 다른 일을 하는 동안에도 간다
export const feet = 1;
// 온 힘으로 뛰는 빠르기(m/s). 어른 4.5. 걸음은 그 0.3배쯤이다. 잠정
const RUN = 4.5;
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  const speed = (who, pace) => {
    const b = bodies.of(who),
      /* 쉰부터 해마다 1%씩 느려진다. 잠정 */ legs = Math.min(1, b.tall / 1.6) * Math.max(0.6, 1 - 0.01 * Math.max(0, b.age - 50)),
      hurt = 1 - Math.min(0.7, (b.wounds.leg ?? 0) / 100) - Math.min(0.4, b.sick / 200),
      load = things.load(who) - things.kg(who);
    return Math.max(0.15, RUN * legs * hurt * pace * Math.max(0.3, 1 - load / (60 * b.strong)) * (1 - 0.006 * Math.max(0, b.g.tired - 50)) * (things.pose(who) === 'crawl' ? 0.25 : 1));
  };
  // 지날 점들 [x, y, z]을 발밑으로 따라가 본다. 디딜 면이 없거나 한 걸음에 못 오르는 턱 앞에서 끝난다. 높이는 딛는 면의 것
  const trace = (p, P) => {
    const m = from.walls(),
      W = [p];
    let c0 = cellOf(m, p[0], p[2]),
      a = p,
      y = stepOn(m, c0, p[1]) ?? p[1],
      last = p[1],
      /* 막힌 데 안에 있으면 나가는 쪽으로 걷는 것은 막지 않는다 */ free = stepOn(m, c0, y) !== null;
    for (const b of P) {
      const x = b[0] - a[0],
        z = b[2] - a[2],
        n = Math.max(1, Math.ceil(Math.sqrt(x * x + z * z) / (m.C * 0.45)));
      let ok = [a[0], y, a[2]];
      for (let i = 1; i <= n; i++) {
        const q = [a[0] + (x * i) / n, a[2] + (z * i) / n],
          c = cellOf(m, q[0], q[1]);
        if (c < 0) {
          W.push(ok);
          return { W, stopped: 1 };
        }
        if (c !== c0) {
          const h = stepOn(m, c, y);
          if (h !== null) free = true;
          else if (free) {
            W.push(ok);
            return { W, stopped: 1 };
          }
          /* 높이는 늘 그 칸의 것이다. 조금씩 어긋난 것이 쌓이면 길 찾기와 다른 데를 딛는다. 점은 눈에 띄게 달라질 때만 찍는다 */ if (h !== null) {
            if (Math.abs(h - last) > 0.04) {
              W.push(ok);
              last = h;
            }
            y = h;
          }
          c0 = c;
        }
        ok = [q[0], y, q[1]];
      }
      W.push(ok);
      a = b;
    }
    return { W: W.filter((q, i) => !i || q.some((v, j) => v !== W[i - 1][j])) };
  };
  const len = (W) => W.reduce((s, q, i) => (i ? s + Math.sqrt((q[0] - W[i - 1][0]) * (q[0] - W[i - 1][0]) + (q[1] - W[i - 1][1]) * (q[1] - W[i - 1][1]) + (q[2] - W[i - 1][2]) * (q[2] - W[i - 1][2])) : 0), 0);
  // 그 초에 있는 데에 선다. 디딘 면이 무엇의 위면 거기서 잰 점이 된다
  const stand = (who, t) => {
    const o = things.of(who);
    if (!o.at.way) return;
    const w = things.at(who, t),
      f = from.floors(w.p[0], w.p[2], who).find((s) => s.y <= w.p[1] + 0.1);
    submit([['things.move', who, 1, o.at, things.seat(f && f.y > w.p[1] - 0.1 ? f.k : 0, w.p, w.q, t)]], who);
  };
  // 아직 안 지난 점들
  const left = (who, t) => {
    const w = things.of(who).at;
    if (!w.way) return [];
    let d = (t - w.from) * w.v;
    const P = w.way;
    for (let i = 1; i < P.length; i++) {
      const x = P[i][0] - P[i - 1][0],
        y = P[i][1] - P[i - 1][1],
        z = P[i][2] - P[i - 1][2],
        n = Math.sqrt(x * x + y * y + z * z);
      if (d < n - 1e-6) return P.slice(i);
      d -= n;
    }
    return [];
  };
  return {
    // 점들을 따라 걷기 시작한다. 몸이 「가는 중」이 된다. 갈 수 없으면 0
    begin: (f, who) => {
      const t = time.now(),
        p = things.at(who, t).p,
        up = things.pose(who),
        { W } = trace(p, f.path),
        ops = [];
      if (W.length < 2) return 0;
      if (up !== null && up !== 'stand' && up !== 'crawl') ops.push(['things.shape', who, from.up(who, 'stand')]);
      const v = speed(who, f.pace ?? 0.3);
      ops.push(['things.move', who, 1, things.of(who).at, { way: W, from: t, v, end: t + Math.max(1, Math.ceil(len(W) / v)) }]);
      submit(ops, who);
      return 1;
    },
    // 이 초만 다르게 간다: 남의 몸에 닿아 미끄러지거나 선다. p 닿은 데 [x, y, z]
    slip: (who, p) => {
      const t = time.now(),
        w = things.at(who, t),
        d = Math.sqrt((p[0] - w.p[0]) * (p[0] - w.p[0]) + (p[1] - w.p[1]) * (p[1] - w.p[1]) + (p[2] - w.p[2]) * (p[2] - w.p[2]));
      if (d < 1e-3) return stand(who, t);
      submit([['things.move', who, 1, things.of(who).at, { way: [w.p, p], from: t, v: d, end: t + 1 }]], who);
    },
    // 높이 y 에서 a 에서 b 로 가면 { f 벽과 땅 때문에 갈 수 있는 몫, y 닿은 데의 높이 }
    along: (a, b, y) => {
      const { W } = trace([a[0], y, a[1]], [[b[0], y, b[1]]]),
        q = W.at(-1),
        n = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]));
      return { f: n < 1e-9 ? 1 : Math.min(1, Math.sqrt((q[0] - a[0]) * (q[0] - a[0]) + (q[2] - a[1]) * (q[2] - a[1])) / n), y: q[1] };
    },
    // 좇는 것이 지금 있는 데. 안 보이면 마지막으로 보인 데
    after: (f, who) => from.find(who, f.after, f.eyes, 1)?.p ?? f.after.p,
    stand,
    left,
  };
};
