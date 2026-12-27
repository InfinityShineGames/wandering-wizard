// 마음. 받은 값으로 기억을 고치고, 따져 볼 까닭이 있으면 고른다. 세계를 부를 길이 없다
import { make as common } from './common.js';
import { make as memory } from './memory.js';
import { make as ways } from './way.js';
import { make as think } from './think.js';
import { ahead } from '../0-kernel/path.js';
// 몸의 느낌을 가르는 구간의 너비. 구간이 오르면 하던 일을 다시 따져 본다
const BAND = 15,
  /* 이만큼 지나면 막혔던 데로 다시 가 본다(초). 잠정 */ JAM = 180;
export const make = (known) => {
  const C = common(known),
    M = memory(C),
    W = ways(C, M),
    T = think(C, M, W);
  const band = (g) => ['hunger', 'thirst', 'tired', 'sleepy', 'cold'].map((n) => Math.floor(g[n] / BAND));
  return {
    // 처음 기억을 담은 마음. 무엇을 아는지는 부르는 쪽(3-run/first)이 정한다
    born: ({ more: extra, ...o }) => {
      const m = { t: o.start, nid: 1, on: known.first.map(() => 0), gone: {}, look: {}, more: [], when: {}, folk: {}, fails: [], been: {}, eats: {}, places: [], aims: [], movers: [], why: {}, doing: null, woke: 0, curious: 0.6, ...o };
      for (const p of T.parts) p.born?.(m, extra ?? {});
      return m;
    },
    receive: (m, v) => {
      if (v.floor) {
        M.round(m, v);
        let think = 0;
        for (const p of T.parts)
          if (p.round?.(m, v)) {
            think = 1;
            m.why = { ...m.why, by: [...(m.why.by ?? []), p.name] };
          }
        return { look: 0, think };
      }
      const was = m.self,
        slept = was?.asleep,
        b = band(v.self.g),
        up = was && band(was.g).some((x, i) => b[i] > x);
      M.near(m, v);
      /* 끝낸 칸의 결과는 그 뜻에 모은다. 그 뜻의 다음 차례를 물을 때까지 남는다 */ for (const d of v.did) m.aims.find((a) => a.id === d.tag)?.did.push(d);
      /* 자는 동안에는 고르지 않는다. 때가 된 뜻도 깬 뒤에 떠올린다. 깨우는 것은 몸과 닿은 것이다 */ if (v.self.asleep) {
        m.woke = 0;
        return { look: 0, think: 0 };
      }
      let think = 0,
        lips = 0;
      const by = [];
      /* 떠올리기로 한 때가 된 뜻 */ for (const a of m.aims)
        if ((a.when && a.when <= m.t) || (a.wait && a.wait <= m.t)) {
          a.when = a.wait = null;
          /* 입으로만 하는 뜻이면 손발이 하던 일은 따지지 않는다 */ if (a.lips) lips = 1;
          else {
            think = 1;
            by.push(a.part);
          }
        }
      for (const p of T.parts) {
        const r = p.near?.(m, v);
        if (r === 'lips') lips = 1;
        else if (r) {
          think = 1;
          by.push(p.name);
        }
      }
      if (lips) m.why = { ...m.why, lips: 1 };
      if (slept) m.woke = 1;
      const done = !m.doing || !v.self.act,
        soon = v.movers.some((q) => q.soon !== undefined),
        stuck = v.felt.some((f) => f.what === 'blocked');
      /* 막힌 자리와 쪽을 센다. 어디로 가려던 것이든 같은 데서 같은 쪽이면 같은 막힘이다 */ if (stuck) {
        const P = m.doing?.acts[m.self.act?.i ?? 0]?.act.path ?? m.doing?.acts.find((o) => o.act.path)?.act.path,
          q = P && ahead(P, m.self.p).find((o) => (o[0] - m.self.p[0]) * (o[0] - m.self.p[0]) + (o[2] - m.self.p[2]) * (o[2] - m.self.p[2]) > 1e-4);
        if (q) {
          const x = q[0] - m.self.p[0],
            z = q[2] - m.self.p[2],
            n = Math.sqrt(x * x + z * z),
            u = [x / n, z / n],
            j = m.jam,
            old = j && m.t - j.t < JAM && (j.p[0] - m.self.p[0]) * (j.p[0] - m.self.p[0]) + (j.p[2] - m.self.p[2]) * (j.p[2] - m.self.p[2]) < 0.25 && j.u[0] * u[0] + j.u[1] * u[1] > 0.5;
          m.jam = { p: m.self.p, u, n: old ? j.n + 1 : 1, t: m.t };
        }
      }
      m.why = { ...m.why, ...(done || slept ? { done: 1 } : {}), ...(soon ? { soon: 1 } : {}), ...(stuck ? { done: 1, stuck: 1 } : {}), ...(up ? { band: 1 } : {}), ...(by.length ? { by: [...(m.why.by ?? []), ...by] } : {}) };
      return { look: done || stuck || slept ? 1 : 0, think: think || lips || m.why.by || done || soon || stuck || slept || up ? 1 : 0 };
    },
    judge: (m) => {
      const r = T.judge(m);
      if (!r.keep) m.woke = 0;
      return r;
    },
  };
};
