// 무엇을 할까. 갈래마다 할 만한 일을 내고, 값이 가장 큰 것을 고른다. 우연은 없다
// 뜻과 차례를 나눈다: 뜻이 남아 있으면 그 갈래에 다음 차례만 묻고, 온 후보는 뜻이 다했거나 값이 달라졌을 때만 따진다
import { darkAt } from '../0-kernel/day.js';
import { make as tools } from './tools.js';
import { PARTS } from './parts.js';
// 길을 찾아 보는 후보의 수. 길 찾기는 비싸다
// · 막힌 길을 몇 번쯤 다시 가 보나 · 접었다가 얼마 뒤에 다시 생각하나(초). 잠정
const TRIES = 7,
  PATIENT = 3,
  LATER = 600;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const make = (C, M, W) => {
  const X = tools(C, M, W),
    P = Object.entries(PARTS).map(([name, f]) => ({ name, ...f(C, M, W, X) }));
  // 갈래들이 함께 받는 것. 비싼 것은 처음 물을 때 한 번 센다
  const context = (m) => {
    const g = m.self.g,
      t = m.t,
      h = (t % 86400) / 3600,
      dark = darkAt(h);
    let S = null,
      part = null;
    const L = [];
    return {
      L,
      g,
      t,
      h,
      dark,
      late: dark > 0.7 && g.tired > (h < 5 ? 14 : 34),
      far: (p) => X.gap(m.self.p, p) * 1.25,
      stock: () => (S ??= X.stock(m)),
      // what 까닭의 이름(화면과 기록) · v 값 · plan 몸짓의 차례를 내는 함수 · key 무엇에 대한 것인가 · at 가야 할 데 · aim 이어 갈 뜻(글로 적을 수 있는 값)
      add: (what, v, plan, key = {}, at, aim) => {
        if (v > 0 && (!at || !X.sour(m, 'way', at))) L.push({ what, v, plan, key, at, aim, part });
      },
      by: (n) => (part = n),
    };
  };
  const order = (a, b) => b.v - a.v || (JSON.stringify([a.what, a.key]) < JSON.stringify([b.what, b.key]) ? -1 : 1);
  // 몸짓의 차례만 낼 수도, 말을 함께 낼 수도 있다
  const plan = (r) => (Array.isArray(r) ? { acts: r } : r);
  return {
    parts: P,
    judge: (m) => {
      const w = m.why;
      m.why = {};
      /* 하던 일을 두고 걸음만 고치기 */ if (!w.done && m.doing)
        for (const p of P) {
          const acts = p.mend?.(m, w);
          if (acts) {
            m.doing = { ...m.doing, acts };
            return { acts, why: m.doing.what };
          }
        }
      /* 뜻이 남아 있으면 다음 차례만 */ if (w.done && !w.stuck && m.doing?.aim) {
        const p = P.find((q) => q.name === m.doing.part),
          r = p?.next?.(m, m.doing.aim, w.ok);
        if (r) {
          const { acts = [], say, aim = m.doing.aim } = plan(r);
          m.doing = { ...m.doing, acts, aim, t: m.t };
          return { acts, say, why: m.doing.what };
        }
      }
      const x = context(m);
      for (const p of P) {
        x.by(p.name);
        p.cand?.(m, x);
      }
      const L = x.L.sort(order);
      /* 하던 일이 남아 있으면 훨씬 나은 일일 때만 바꾼다 */ if (!w.done && m.doing && (!L.length || L[0].v < m.doing.v * 1.2 + 4 || L[0].what === m.doing.what)) return { keep: 1, why: m.doing.what };
      let n = 0;
      for (const c of L) {
        if (n++ >= TRIES) break;
        const r = plan(c.plan());
        if (!r?.acts?.length && !r?.say) {
          /* 가는 길을 못 찾았다. 한동안 다시 찾지 않는다 */ if (c.at) m.fails.push({ do: 'way', p: c.at, t: m.t });
          continue;
        }
        /* 막혀서 다시 하는 같은 일이다. 참을 만큼 해 보았으면 한동안 접는다 */ const again = w.stuck && m.doing?.what === c.what && same(m.doing.key, c.key) ? (m.doing.again ?? 0) + 1 : 0;
        if (again > PATIENT * (1.5 - m.nature.성미) && c.at) {
          m.fails.push({ do: 'way', p: c.at, t: m.t, sour: LATER });
          continue;
        }
        if (c.key.place !== undefined) m.been[c.key.place] = m.t;
        m.doing = { what: c.what, v: c.v, acts: r.acts ?? [], t: m.t, part: c.part, key: c.key, ...(again ? { again } : {}), ...(r.aim ?? c.aim ? { aim: r.aim ?? c.aim } : {}) };
        return { acts: m.doing.acts, say: r.say, why: c.what };
      }
      m.doing = { what: '쉼', v: 0, acts: [{ act: { do: 'rest' }, for: 300 }], t: m.t };
      return { acts: m.doing.acts, why: '쉼' };
    },
  };
};
