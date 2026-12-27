// 물에 빠진 사람. 물에 잠긴 이는 숨을 못 쉰다는 것을 누구나 안다. 떠서 허우적거리거나 잠긴 모습에서 걱정이 나온다
// 헤엄쳐 가 닿으면 업고 나온다. 못 닿으면 물가에서 사람을 부른다. 저도 빠질 수 있다는 겁을 함께 잰다
import { press, cl, BOTHER } from '../tools.js';
import { dives } from '../../0-kernel/arm.js';
const /* 헤엄치는 한 분에 지치는 만큼 · 다시 외치기까지 마음이 차는 동안(초). 잠정 */ TIRE = 3,
  CRY = 600,
  /* 헤엄치는 빠르기(m/s) · 물가에서 떨어져 내려놓는 데(m). 잠정 */ SWIM = 0.8,
  DRY = 0.75,
  /* 물 밖에 있는 것을 내 눈으로 본 지 이만큼은 남의 말보다 앞선다(초). 잠정 */ EYES = 300;
export const make = (C, M, W, X) => {
  const P = X.who,
    flat = P.flat;
  const mark = (m, f, is, p, t) => {
    const was = m.wet[f];
    m.wet[f] = { is, p, t, since: was?.is === is ? was.since : t, ...(was?.cry ? { cry: was.cry } : {}) };
    return !was || was.is !== is;
  };
  const load = (m) => (m.self.back ?? []).findIndex((o) => o.like === C.body);
  // 건지러 갈 길 { walk 물가까지, edge 물에 드는 데, sea 헤엄쳐 갈 데, far 헤엄칠 거리, deep 내 키를 넘나 }. 손이 안 닿을 깊이면 null
  const way = (m, w) => {
    const top = (C.y(w.p[0], w.p[2]) ?? 0) + C.land.deep(m, w.p[0], w.p[2]),
      deep = C.land.deep(m, w.p[0], w.p[2]) > 0.8 * m.tall;
    if (!dives(m.tall, top, w.p[1])) return null;
    let walk = null,
      d = 0.7;
    while (!walk && d < 20) {
      walk = W.near(m, w.p, d);
      if (!walk) d *= 1.6;
    }
    if (!walk) return null;
    const e = walk.at(-1) ?? m.self.p,
      n = flat(e, w.p);
    if (n < 0.9) return { walk, far: 0 };
    /* 몸에 부딪지 않게 팔이 닿는 데서 멈춘다 */ const k = (n - 0.6) / n;
    return { walk, edge: e, far: n, deep, sea: [e[0] + (w.p[0] - e[0]) * k, top, e[2] + (w.p[2] - e[2]) * k] };
  };
  // 저도 빠질 겁: 헤엄쳐 갔다가 그 사람을 지고 돌아오면 얼마나 지치나
  const fear = (m, f, r) => {
    if (!r.far) return 0;
    const kg = 22 * (m.folk[f]?.tall ?? 1.6) * (m.folk[f]?.tall ?? 1.6),
      /* 홀로 가고, 물이 받쳐 주는 몸을 그 부피만큼 더 헤치며 끌고 온다 */ T = m.self.g.tired + (r.far / SWIM / 60) * TIRE * (2 + kg / (22 * m.tall * m.tall)) * (m.age < 14 || m.age > 65 ? 1.6 : 1);
    return press(cl(T, 0, 100)) * (0.5 + m.nature.겁) + 10 * m.nature.겁;
  };
  const go = (m, f) => {
    const w = m.wet[f],
      r = way(m, w);
    if (!r) return null;
    const A = [...X.free(m), ...X.go(m, r.walk, 0.9)];
    /* 물에 든 이는 떠내려간다. 처음 본 데가 아니라 그 사람을 좇는다 */ if (r.far) A.push({ act: { do: 'go', after: { p: w.p, face: f }, pace: 0.9, gap: 0.6, swim: 1 } });
    return { acts: [...A, { act: { do: 'join', how: 'lay', what: { p: w.p, face: f }, to: { back: 1 } } }], aim: { w: f, edge: r.edge ?? r.walk.at(-1) ?? m.self.p } };
  };
  const dry = (m, f) => {
    delete m.wet[f];
    m.rescue.dry[f] = m.t;
  };
  return {
    born: (m) => {
      /* { 얼굴: { is 'swims' 'flails' 'sunk', p, t, since } } */ m.wet = {};
      m.rescue = { miss: {}, cried: {}, dry: {} };
    },
    near: (m, v) => {
      let think = 0;
      for (const h of v.happened) {
        /* 누가 업어 냈다 */ if (h.whom?.face !== undefined && m.wet[h.whom.face]) dry(m, h.whom.face);
        const f = h.who?.face;
        if (f === undefined || !(h.swims || h.sunk || h.ashore)) continue;
        if (h.ashore) dry(m, f);
        else if (mark(m, f, h.sunk ? 'sunk' : h.flails ? 'flails' : 'swims', h.p, m.t)) think = 1;
      }
      /* 제 입으로 살려 달라고 한다. 겉모습보다 먼저 믿는다 */ for (const { by, c } of m.heard)
        if (c.s === 'sunk' && by !== null && c.w === by && !c.want) {
          const p = m.wet[by]?.p ?? c.p ?? m.spot[by]?.[0];
          if (!p) continue;
          if (!(m.t - (m.wet[by]?.cry ?? -1e9) < CRY)) think = 1;
          if (!m.wet[by]) mark(m, by, 'swims', p, m.t);
          m.wet[by].cry = m.t;
        }
      /* 벌써 아는 일은 다시 들었다고 새로워지지 않는다. 그러지 않으면 서로의 외침이 메아리친다 */ for (const { by, c } of m.heard) if (c.s === 'sunk' && typeof c.w === 'number' && !c.want && !m.wet[c.w] && !(m.t - (m.rescue.dry[c.w] ?? -1e9) < EYES)) {
        const p = c.p ?? m.spot[c.w]?.[0];
        if (by !== null && p && mark(m, c.w, 'flails', p, m.t)) think = 1;
      }
      /* 첨벙거리는 소리가 나면 그쪽을 돌아본다 */ if (!think && v.heard.some((h) => h.noise === 'splash') && m.t - (m.rescue.turned ?? -1e9) > 20) {
        m.rescue.turned = m.t;
        think = 'look';
      }
      /* 업으려다 못 업었다 */ for (const d of v.did) if (d.no && !d.cut && d.act.to?.back && m.wet[d.act.what?.face]) m.rescue.miss[d.act.what.face] = m.t;
      return think;
    },
    round: (m, v) => {
      let think = 0;
      for (const q of v.people) {
        if (q.face === undefined) continue;
        if (q.swims || q.sunk) think = mark(m, q.face, q.sunk ? 'sunk' : q.flails ? 'flails' : 'swims', q.p, m.t) || think;
        else if (m.wet[q.face]) dry(m, q.face);
      }
      /* 하루가 지나면 더는 물에 있으리라 여기지 않는다 */ for (const f in m.wet) if (m.t - m.wet[f].t > 86400) delete m.wet[f];
      return think ? 1 : 0;
    },
    cand: (m, x) => {
      if (m.deep || (m.self.back ?? []).length) return;
      for (const k in m.wet) {
        const f = +k,
          w = m.wet[f],
          r = way(m, w);
        if (!r) continue;
        const miss = m.t - (m.rescue.miss[f] ?? -1e9),
          v = press(P.peril(m, f)) * P.caring(m, f) * (miss / (miss + 60)) - fear(m, f, r) - X.cost(m, x.far(w.p), x.dark) - BOTHER;
        x.add('걱정', v, () => go(m, f), { w: f, wet: 1 }, w.p, { w: f });
      }
    },
    // 소리쳐 알린다. 누구에게랄 것 없이 들리는 데까지. 외치고 나면 한동안 마음이 찬다
    lips: (m, x) => {
      for (const k in m.wet) {
        const f = +k,
          a = m.aims.find((q) => q.part === 'save' && q.what === '외침' && q.key.w === f),
          v = press(P.peril(m, f)) * P.caring(m, f) * cl((m.t - (m.rescue.cried[f] ?? -1e9)) / CRY, 0, 1) - BOTHER;
        if (!(v > 0)) {
          if (a) a.when = m.t + 15;
          continue;
        }
        x.say(
          '외침',
          v,
          () => {
            m.rescue.cried[f] = m.t;
            return { say: { to: 'all', loud: 1, c: P.tells(m, null, { s: 'sunk', w: f, p: m.wet[f].p.map((n) => Math.round(n * 10) / 10) }) }, aim: { w: f, cry: 1 }, mind: m.t + 15 };
          },
          { w: f },
        );
      }
      for (const a of [...m.aims]) if (a.part === 'save' && a.what === '외침' && !m.wet[a.key.w]) X.uproot(m, a);
    },
    next: (m, a, did) => {
      if (a.cry) return { aim: a, mind: m.t + 15 };
      const i = load(m);
      if (i < 0) return did.some((d) => d.act.to?.back) || !m.wet[a.w] ? {} : go(m, a.w);
      /* 내 등에 있으니 이제 물에 빠진 사람이 아니다 */ dry(m, a.w);
      /* 든 데로 도로 나와, 물에서 떨어진 데에 내려놓는다 */ const e = a.edge,
        s = m.self.p,
        wet = C.land.deep(m, s[0], s[2]) > 0.3,
        n = Math.max(0.01, flat(e, s)),
        u = wet ? [(e[0] - s[0]) / n, (e[2] - s[2]) / n] : [1, 0];
      if (wet && n > 0.3) return { acts: [{ act: { do: 'go', path: [e], pace: 0.9, swim: 1 } }], aim: { ...a, u } };
      const v = a.u ?? u,
        p = [[v[0], v[1]], [-v[1], v[0]], [v[1], -v[0]], [0, 0]].map(([x, z]) => [s[0] + x * DRY, C.y(s[0] + x * DRY, s[2] + z * DRY) ?? s[1], s[2] + z * DRY]).find((p) => C.land.deep(m, p[0], p[2]) < 0.05 && !X.sour(m, 'lay', p));
      return p ? { acts: [{ act: { do: 'join', how: 'lay', what: { back: i }, to: { p } } }], aim: a } : null;
    },
    /* 업고 있으면 끝까지 데리고 나온다 */ worth: (m, a) => (a.cry ? 0.01 : load(m) >= 0 ? press(100) + BOTHER : m.wet[a.w] ? press(P.peril(m, a.w)) * P.caring(m, a.w) : 0.01),
  };
};
