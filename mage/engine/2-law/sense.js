// 지각. 무엇이 누구의 눈과 귀와 살에 닿나. 여기서 만드는 것은 값뿐이고, 세계의 번호는 하나도 넣지 않는다
import { soon } from '../0-kernel/meet.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.pose', 'things.gut', 'things.still', 'things.all', 'things.in', 'things.held', 'things.worn', 'things.back', 'things.load', 'things.kg', 'things.form', 'bodies.of', 'bodies.all', 'news.due', 'news.hums', 'time.now', 'sky.light', 'from.see', 'from.first'],
  submit: [],
};
const r2 = (v) => Math.round(v * 100) / 100,
  r3 = (v) => Math.round(v * 1000) / 1000,
  pt = (p) => p.map(r2);
// 자세마다 눈의 높이. 키에 대한 몫. 잠정
const EYE = { stand: 0.93, sit: 0.46, kneel: 0.62, crawl: 0.27, lie: 0.14 };
// 이보다 멀면 움직임을 눈여겨보지 않는다 · 얼굴을 알아보는 거리(m, 한낮) · 몇 초 앞까지 내다보나
const WATCH = 14,
  FACE = 12,
  AHEAD = 3;
export const make = (read, submit, truth, known) => {
  const { things, bodies, news, time, from } = read,
    { see, first } = from;
  const eye = (k) => {
    const b = bodies.of(k),
      w = things.at(k, time.now());
    return [w.p[0], w.p[1] + EYE[things.pose(k) ?? 'stand'] * b.tall, w.p[2]];
  };
  const dist = (a, b) => Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2]));
  // 몸이 느끼는 것. 몸속에 든 것이 아직 삭지 않았어도 배는 차 있다
  const felt = (b) => {
    const g = Object.fromEntries(Object.entries(b.g).map(([n, v]) => [n, v]));
    for (const o of things.gut(b.k)) {
      const K = truth.kinds[o.kind]?.eat ?? {};
      g.hunger -= ((K.kcal ?? 0) / 25) * o.n;
      g.thirst -= (K.L ?? 0) * 34 * o.n;
    }
    for (const n in g) g[n] = Math.max(0, Math.round(g[n] * 10) / 10);
    return g;
  };
  // 지금의 모습. 겉에서 보이는 것만
  const look = (o) => {
    const f = things.form(o.k),
      l = {};
    if (o.n !== 1) l.n = r2(o.n);
    if (o.s.wet > 0.1) l.wet = r2(o.s.wet);
    if (o.s.heat > 45) l.steam = 1;
    if (o.s.rot > 0.4) l.rot = r2(o.s.rot);
    if (o.s.burnt > 0.05) l.burnt = r2(o.s.burnt);
    if (f.holds && known.kinds[o.kind].opens) {
      const L = things.in(o.k).map((i) => ({ like: i.kind, n: r2(i.n) }));
      if (L.length) l.in = L;
    }
    return l;
  };
  const like = (o) => ({ like: o.kind, ...(o.shape ? { shape: o.shape } : {}), ...(o.marks ? { marks: o.marks } : {}) });
  const held = (k) => things.held(k).map((o) => ({ ...like(o), ...look(o) }));
  const face = (q, d, b) => (d < FACE * Math.min(1, 0.15 + b) ? { face: q.face } : { build: [Math.round(q.tall * 10), q.sex === 'f' ? 1 : 0] });
  const seenBody = (me, e, q, t) => {
    const w = things.at(q.k, t),
      p = [w.p[0], w.p[1] + 0.5 * q.tall * (things.pose(q.k) === 'stand' ? 1.4 : 0.5), w.p[2]],
      d = dist(e, p);
    return see.sees(e, q.k, t) ? { d, b: see.lit(p, t), w } : null;
  };
  return {
    near: (k) => {
      const t = time.now(),
        b = bodies.of(k),
        w = things.at(k, t),
        e = eye(k),
        me = things.of(k),
        sl = b.asleep > 0,
        movers = [];
      if (!sl)
        for (const q of bodies.all()) {
          if (q.k === k) continue;
          const o = things.of(q.k);
          if (!o.at.way) continue;
          const at = things.at(q.k, t).p;
          if (dist(at, w.p) > WATCH) continue;
          const v = seenBody(k, e, q, t);
          if (!v) continue;
          const nx = things.at(q.k, t + 1).p,
            my = things.at(k, t + 1).p,
            s = soon({ p: [w.p[0], w.p[2]], v: [my[0] - w.p[0], my[2] - w.p[2]], r: 0.2 }, { p: [at[0], at[2]], v: [nx[0] - at[0], nx[2] - at[2]], r: 0.2 }, AHEAD);
          movers.push({ ...face(q, v.d, v.b), p: pt(at), v: [r2(nx[0] - at[0]), r2(nx[2] - at[2])], ...(s === null ? {} : { soon: Math.ceil(s) }) });
        }
      const heard = [],
        happened = [];
      for (const n of news.due(t)) {
        if (n.by === k) continue;
        const d = dist(n.p, w.p),
          /* 두 배 멀어지면 네 배 여리다. 1은 바로 곁의 외침. 잠정 */ loud = n.loud / (1 + (d * d) / 60);
        if (loud > (sl ? 0.12 : 0.02)) heard.push({ from: [r2(n.p[0] - w.p[0]), r2(n.p[2] - w.p[2])], loud: r2(loud), ...(n.voice ? { voice: n.voice, to: n.to === k ? 'me' : n.to === 'sky' ? 'sky' : 'all', c: n.c } : {}) });
        if (n.kind === 'event' && !sl && see.open(e, [n.p[0], n.p[1] + 0.1, n.p[2]]) && d < 30 * see.lit(n.p, t)) happened.push({ p: pt(n.p), ...n.what });
      }
      return {
        t,
        light: r2(see.lit(e, t)),
        self: {
          p: pt(w.p),
          q: w.q.map(r3),
          pose: things.pose(k),
          asleep: sl ? 1 : 0,
          g: felt(b),
          sick: Math.round(b.sick),
          wounds: b.wounds,
          wet: r2(me.s.wet ?? 0),
          hands: held(k),
          worn: things.worn(k).map(like),
          back: things.back(k).map((o) => ({ ...like(o), ...look(o) })),
          load: r2(things.load(k) - things.kg(k)),
          act: b.hands ? { i: b.hands.i, do: b.hands.act.do } : null,
        },
        movers,
        heard,
        happened,
        felt: b.felt,
        did: b.did,
      };
    },
    // 둘러본다
    round: (k) => {
      const t = time.now(),
        e = eye(k),
        P = [],
        L = [];
      for (const [i, n] of see.still(e, t)) {
        const l = look(things.of(i));
        L.push(Object.keys(l).length ? { i: n, look: l } : { i: n });
      }
      for (const o of things.all()) {
        if (!(o.at.p || o.at.way) || first.same(o.k) || bodies.of(o.k)) continue;
        if (!see.sees(e, o.k, t)) continue;
        const w = things.at(o.k, t);
        L.push({ ...like(o), p: pt(w.p), q: w.q.map(r3), look: look(o) });
      }
      for (const q of bodies.all()) {
        if (q.k === k) continue;
        const v = seenBody(k, e, q, t);
        if (!v) continue;
        P.push({ ...face(q, v.d, v.b), p: pt(v.w.p), pose: things.pose(q.k), still: things.of(q.k).at.way ? 0 : 1, hands: held(q.k), ...(q.hands ? { act: q.hands.act.do } : {}), ...(q.wounds && Object.keys(q.wounds).length ? { hurt: 1 } : {}) });
      }
      const p = things.at(k, t).p,
        far = (o) => (o.p[0] - p[0]) * (o.p[0] - p[0]) + (o.p[2] - p[2]) * (o.p[2] - p[2]);
      return { t, floor: see.floor(e, t).map(([c, b]) => [c, r2(b)]), things: L, people: P.sort((a, b) => far(a) - far(b)), beasts: [], plants: [], land: [], gate: null };
    },
  };
};
