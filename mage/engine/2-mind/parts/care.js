// 돌보기. 앓거나 다친 사람을 보거나 들으면 제 눈으로 보러 가고, 쓰러진 사람은 업어다 눕히고, 못 들면 사람을 부른다
// 그 사람의 속은 모른다: 겉모습과 말뿐이다. 식은 옛 엔진(needs.tending)의 것이고, 분을 초로 옮겼다
import { spin } from '../../0-kernel/shape.js';
const FRESH = 14400,
  /* 등에서 내려서는 한 걸음(m). 법칙 free 의 STEP 과 같다. 잠정 */ DOWN = 0.55,
  AGAIN = 54000,
  CALL = 5400;
export const make = (C, M, W, X) => {
  const P = X.who;
  const gap = (a, b) => X.who.flat(a, b);
  // 겉으로 보아 성하지 않다
  const bad = (q) => !!(q.ill || q.hurt || q.thin);
  const bedded = (q) => C.first.some((o) => o.p && C.can(o.kind, 'lie') && gap(o.p, q.p) < 0.7);
  // 데려다 눕힐 데: 그 사람의 자리를 알면 거기, 아니면 그 사람 집의 빈 자리, 모르면 우리 집의 빈 자리
  const nest = (m, f) => {
    const at = (o) => [o.p[0], o.p[1] + C.form({ kind: o.kind }).top, o.p[2]],
      own = C.first.find((o) => m.kit[o.i] === f && o.p && m.on[o.i] === 1 && C.can(o.kind, 'lie'));
    if (own && !M.bodies(m).some((q) => q.pose === 'lie' && gap(q.p, own.p) < 0.7)) return at(own);
    for (const h of [m.who[f]?.home, m.home]) {
      const H = m.homes[h];
      if (!H) continue;
      for (let i = H.from; i <= H.to; i++) {
        const o = C.first[i];
        if (!o?.p || m.on[i] !== 1 || !C.can(o.kind, 'lie') || i === m.bed || M.bodies(m).some((q) => q.pose === 'lie' && gap(q.p, o.p) < 0.7)) continue;
        return at(o);
      }
    }
    return null;
  };
  // 업은 사람은 등의 몇째인가
  const load = (m) => (m.self.back ?? []).findIndex((o) => o.like === C.body);
  const lift = (m, a) => {
    const A = X.visit(m, a.w, 0.7);
    return A && { acts: [...A, { act: { do: 'join', how: 'lay', what: { p: m.folk[a.w].p, face: a.w }, to: { back: 1 } } }], aim: a };
  };
  // 혼자서는 못 든다. 가까이 있다고 아는 어른을 부르러 간다. 무엇을 할지는 들은 사람이 정한다
  const call = (m, f) => {
    let b = null,
      bd = 1e9;
    for (const k of Object.keys(m.who).map(Number)) {
      const p = k !== f && !P.young(m, k) && P.named(m, k) && P.where(m, k);
      if (!p || m.lost[k] > m.t - CALL) continue;
      const d = gap(p.p, m.self.p);
      if (d < bd) {
        bd = d;
        b = k;
      }
    }
    if (b === null) return;
    m.care.called[f] = m.t;
    m.talk.say.push({ to: b, c: { s: 'ill', w: f, p: (m.folk[f]?.p ?? m.wet[f]?.p ?? P.where(m, f)?.p ?? m.self.p).map((v) => Math.round(v * 10) / 10) }, t: m.t, push: 46 * P.caring(m, f) });
  };
  // 업힌 채 내려설 쪽. 발 디딜 만하고, 물이 얕고, 앞이 아니라 옆이나 뒤로. 방금 안 된 쪽은 뺀다
  const side = (m) => {
    const p = m.self.p,
      f = spin(m.self.q, [0, 0, 1]),
      n = Math.sqrt(f[0] * f[0] + f[2] * f[2]),
      /* 누운 몸이면 앞이 없다 */ u = n > 0.1 ? [f[0] / n, f[2] / n] : [0, 1];
    let b = null,
      bw = 1e9;
    for (const [a, s] of [[0, 1], [0, -1], [-1, 0], [-0.7071, 0.7071], [-0.7071, -0.7071], [0.7071, 0.7071], [0.7071, -0.7071], [1, 0]]) {
      const d = [u[0] * a - u[1] * s, u[1] * a + u[0] * s],
        q = [p[0] + d[0] * DOWN, p[1], p[2] + d[1] * DOWN],
        y = C.land.y(m, q[0], q[2]),
        w = C.land.deep(m, q[0], q[2]) + 0.05 * (a + 1);
      if (y === null || X.sour(m, 'down', q) || w >= bw) continue;
      bw = w;
      b = d;
    }
    return b;
  };
  return {
    born: (m) => {
      m.care = { heavy: {}, called: {}, visited: {} };
    },
    near: (m, v) => {
      let think = 0;
      /* 업고는 못 일어섰다. 못 업은 것이다 */ if (m.bears !== undefined && m.fails.some((o) => o.do === 'haul' && o.t === v.t)) m.care.heavy[m.bears] = v.t;
      for (const d of v.did) {
        /* 그쪽으로는 못 내려선다 */ if (d.no && d.act.how === 'drop' && d.act.what?.self && d.act.dir) m.fails.push({ do: 'down', p: [m.self.p[0] + d.act.dir[0] * DOWN, m.self.p[1], m.self.p[2] + d.act.dir[1] * DOWN], t: m.t, sour: 60 });
        const f = d.act.to?.back && d.act.what?.face;
        if (f === undefined || f === null || !d.no || d.cut) continue;
        /* 업으려다 못 업었다 */ m.care.heavy[f] = v.t;
        if (P.caring(m, f) >= 0.22) call(m, f);
        think = 1;
      }
      return think;
    },
    round: (m, v) => {
      for (const q of v.people) if (q.face !== undefined && gap(q.p, m.self.p) < 4) m.care.visited[q.face] = v.t;
      return 0;
    },
    cand: (m, x) => {
      /* 업혀서 깼다. 성하면 제 발로 서고 싶고, 앓거나 지쳤으면 업힌 채로 있는다. 물 위에서는 안 내린다. 잠정 */ if (m.self.borne) {
        if (C.land.deep(m, m.self.p[0], m.self.p[2]) < 0.5) x.add('내림', 14 - 0.25 * m.self.sick - 0.1 * m.self.g.tired, () => ((dir) => dir && [{ act: { do: 'part', how: 'drop', what: { self: 1 }, dir } }])(side(m)), {});
        return;
      }
      if (m.age < 5) return;
      for (const k in m.who) {
        const f = +k,
          q = m.folk[f],
          s = m.said[f],
          care = P.caring(m, f),
          p = P.where(m, f);
        if (care < 0.22 || !p || m.t - (m.lost[f] ?? -1e9) < 10200) continue;
        const down = q && !q.gone && m.t - q.t < FRESH && q.pose === 'lie' && bad(q) && !bedded(q);
        if (down && m.age >= 14 && !m.self.hands.length && !(m.self.back ?? []).length && !(m.t - (m.care.heavy[f] ?? -1e9) < CALL)) {
          const n = nest(m, f),
            aim = { w: f, nest: n };
          if (n) x.add('걱정', 46 * care + 8 - X.cost(m, x.far(q.p) + gap(q.p, n), x.dark), () => lift(m, aim), { w: f }, q.p, aim);
        }
        /* 앓는다고 듣거나 앓는 것을 본 지 오래면 보러 간다. 쓰러져 있다고 들었으면 더 급하다 */ const word = s?.s === 'ill' && m.t - s.t < 86400,
          last = m.care.visited[f] ?? -1e9;
        if (!P.here(m, f, 6) && ((word && s.t > last) || (q && bad(q) && m.t - q.t < 86400 && m.t - last > AGAIN))) x.add('걱정', (word && s.p ? 46 : 16) * care - X.cost(m, x.far(p.p), x.dark), () => ((A) => A && [...A, { act: { do: 'rest' }, for: 5 }])(X.visit(m, f)), { w: f, see: 1 }, p.p);
      }
    },
    // 업었으면 데려다 눕힌다
    next: (m, a, did) => {
      const i = load(m);
      if (i < 0) return did.some((d) => d.act.to?.back) || !m.folk[a.w] ? {} : lift(m, a);
      if (did.filter((d) => d.act.what?.back !== undefined).length > 2) return null;
      const R = W.near(m, a.nest, 0.9),
        down = { act: { do: 'join', how: 'lay', what: { back: i }, to: { p: R ? a.nest : m.self.p } } };
      return { acts: [...(R ? X.go(m, R) : []), down], aim: a };
    },
    worth: (m, a) => (load(m) >= 0 ? 60 : 46 * P.caring(m, a.w) + 8),
  };
};
