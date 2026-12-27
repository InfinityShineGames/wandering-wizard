// 걷기. 마음이 고른 점들을 따라 몸을 옮기다가 막히면 거기서 선다. 어디가 막혔는지 미리 알려 주지 않는다
import { cellOf, STEP } from '../0-kernel/path.js';
export const needs = { read: ['things.of', 'things.at', 'things.load', 'things.kg', 'bodies.of', 'time.now', 'from.walls'], submit: ['things.move', 'bodies.pose'] };
// 온 힘으로 뛰는 빠르기(m/s). 어른 4.5. 걸음은 그 0.3배쯤이다. 잠정
const RUN = 4.5;
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  const speed = (who, pace) => {
    const b = bodies.of(who),
      legs = Math.min(1, b.tall / 1.6) * (b.age > 60 ? 0.8 : 1),
      hurt = 1 - Math.min(0.7, (b.wounds.leg ?? 0) / 100) - Math.min(0.4, b.sick / 200),
      load = things.load(who) - things.kg(who);
    return Math.max(0.15, RUN * legs * hurt * pace * Math.max(0.3, 1 - load / (60 * b.strong)) * (b.g.tired > 88 ? 0.75 : 1) * (b.pose === 'crawl' ? 0.25 : 1));
  };
  // 지날 점들을 발밑으로 따라가 본다. 막힌 칸이나 한 걸음에 못 오르는 턱 앞에서 끝난다. 높이는 딛는 면의 것
  const trace = (p, P) => {
    const m = from.walls(),
      W = [p];
    let c0 = cellOf(m, p[0], p[2]),
      a = [p[0], p[2]],
      y = p[1];
    for (const b of P) {
      const x = b[0] - a[0],
        z = b[1] - a[1],
        n = Math.max(1, Math.ceil(Math.sqrt(x * x + z * z) / (m.C * 0.45)));
      let ok = [a[0], y, a[1]];
      for (let i = 1; i <= n; i++) {
        const q = [a[0] + (x * i) / n, a[1] + (z * i) / n],
          c = cellOf(m, q[0], q[1]);
        if (c < 0 || (c !== c0 && (m.wall[c] || (!m.wall[c0] && Math.abs(m.h[c] - m.h[c0]) > STEP)))) {
          W.push(ok);
          return { W, stopped: 1 };
        }
        if (c !== c0 && Math.abs(m.h[c] - y) > 0.04) {
          W.push(ok);
          y = m.h[c];
        }
        c0 = c;
        ok = [q[0], y, q[1]];
      }
      W.push(ok);
      a = b;
    }
    return { W: W.filter((q, i) => !i || q.some((v, j) => v !== W[i - 1][j])) };
  };
  const len = (W) => W.reduce((s, q, i) => (i ? s + Math.sqrt((q[0] - W[i - 1][0]) * (q[0] - W[i - 1][0]) + (q[1] - W[i - 1][1]) * (q[1] - W[i - 1][1]) + (q[2] - W[i - 1][2]) * (q[2] - W[i - 1][2])) : 0), 0);
  const stand = (who, t) => {
    const o = things.of(who);
    if (!o.at.way) return;
    const w = things.at(who, t);
    submit([['things.move', who, 1, o.at, { p: w.p, q: w.q }]], who);
  };
  return {
    // 걷기 시작한다: 몸이 「가는 중」이 된다
    begin: (g, who) => {
      const p = things.at(who, time.now()).p,
        { W } = trace(p, g.path ?? []),
        v = speed(who, g.pace ?? 0.3),
        ops = bodies.of(who).pose === 'stand' || bodies.of(who).pose === 'crawl' ? [] : [['bodies.pose', who, 'stand']];
      if (W.length > 1) ops.push(['things.move', who, 1, things.of(who).at, { way: W, from: time.now(), v, end: time.now() + Math.max(1, Math.ceil(len(W) / v)) }]);
      if (ops.length) submit(ops, who);
    },
    due: (g, who) => {
      const a = things.of(who).at;
      return a.way ? a.end - time.now() : 1;
    },
    wants: () => [],
    done: (g, who) => stand(who, time.now()),
    sofar: (g, who) => stand(who, time.now()),
  };
};
