// 때가 간다. 언제 무엇을 부를지만 안다. 몸짓의 이름도 까닭의 이름도 모른다
import { whole, flow, sum } from '../0-kernel/share.js';
import { lawOf } from './wire.js';
const SLOW = 60,
  ROUND = 240;
export const make = (W, minds, { strict } = {}) => {
  const { own, acts, slow, fall, sense, sub, from } = W,
    B = own.bodies.read,
    T = own.things.read,
    now = own.time.read.now;
  const law = (c) => {
    const L = acts[lawOf(c.act)];
    if (!L) throw new Error('모르는 몸짓 ' + JSON.stringify(c.act));
    return L;
  };
  const hold = (k) => Object.fromEntries(T.held(k).map((o) => [JSON.stringify([o.kind, o.marks ?? 0]), 0])),
    count = (k) => {
      const m = hold(k);
      for (const o of T.held(k)) m[JSON.stringify([o.kind, o.marks ?? 0])] += o.n / (o.at.hand.length || 1);
      return m;
    };
  // 차례의 i 째를 시작한다
  const start = (k, list, i) => {
    const c = list[i],
      t = now(),
      L = law(c);
    own.bodies.do.begin(k, { list, i, act: c.act, from: t, end: t + 1, had: count(k), p0: T.at(k, t).p });
    L.begin(c.act, k);
    const d = L.due(c.act, k),
      end = Math.min(d === null ? Infinity : t + Math.max(1, Math.ceil(d)), c.for ? t + Math.max(1, Math.ceil(c.for)) : Infinity);
    /* 끝도 때도 없는 것은 둘러볼 때까지다 */ own.bodies.do.step(k, { end: end === Infinity ? t + ROUND : end });
  };
  // 이 초에 끝나거나 끊긴 몸짓들을 함께 푼다. E [{ k, cut }]
  const settle = (E) => {
    const t = now(),
      wants = [];
    for (const e of E) {
      const h = B.of(e.k).hands;
      e.h = h;
      e.sec = t - h.from;
      e.L = law(h.list[h.i]);
      e.got = [];
      for (const w of e.L.wants(h.act, e.k, e.sec)) wants.push({ ...w, e });
    }
    const by = new Map();
    for (const w of wants) (by.get(w.on) ?? by.set(w.on, []).get(w.on)).push(w);
    for (const [on, Q] of by) {
      const have = T.of(on)?.n ?? 0,
        A = Q.map((w, i) => ({ ...w, by: i })),
        F = A.filter((w) => w.kind === 'force'),
        whole_ = A.filter((w) => w.kind === 'whole'),
        flow_ = A.filter((w) => w.kind === 'flow');
      let left = have;
      if (flow_.length) {
        const g = flow(have, flow_);
        for (const w of flow_) {
          w.e.got.push({ on, n: g.get(w.by) });
          left -= g.get(w.by);
        }
      }
      if (whole_.length) {
        const g = whole(Math.floor(left + 1e-9), whole_),
          both = g.both.map((L) => L.map((i) => A[i].e.k).sort((a, b) => a - b));
        for (const w of whole_) w.e.got.push({ on, n: g.got.get(w.by), ...(both.find((L) => L.includes(w.e.k)) ? { both: both.find((L) => L.includes(w.e.k)) } : {}) });
      }
      if (F.length) {
        const f = sum(F.map((w) => w.f));
        for (const w of F) w.e.got.push({ on, f });
      }
    }
    for (const e of E) {
      const h = e.h;
      const full = !e.cut && (e.L.due(h.act, e.k) === null || h.end - h.from >= 0);
      if (e.cut || !full) e.L.sofar?.(h.act, e.k, e.sec, e.got);
      else e.L.done(h.act, e.k, e.got, e.sec);
      const had = h.had,
        has = count(e.k),
        got = [],
        left = [];
      for (const key of new Set([...Object.keys(had), ...Object.keys(has)])) {
        const d = (has[key] ?? 0) - (had[key] ?? 0),
          like = JSON.parse(key)[0];
        if (d > 1e-6) got.push({ like, n: d });
        if (d < -1e-6) left.push({ like, n: -d });
      }
      const p = T.at(e.k, t).p,
        moved = Math.sqrt((p[0] - h.p0[0]) * (p[0] - h.p0[0]) + (p[2] - h.p0[2]) * (p[2] - h.p0[2]));
      own.bodies.do.note(e.k, { i: h.i, do: h.act.do, sec: e.sec, moved: Math.round(moved * 100) / 100, at: p, got, left, ...(e.cut ? { cut: 1 } : {}) });
      e.short = short(h.act, p, got);
    }
  };
  // 뜻대로 안 됐나: 길의 끝에 못 닿았거나 손을 뻗었는데 빈손이거나 자세가 그대로다
  const short = (g, p, got) => {
    if (g.do === 'go') {
      const q = g.path?.at(-1);
      return !!q && (q[0] - p[0]) * (q[0] - p[0]) + (q[1] - p[2]) * (q[1] - p[2]) > 0.09;
    }
    return g.how === 'grip' && !got.length;
  };
  const step = () => {
    const t = now(),
      wake = new Set();
    if (t % SLOW === 0) {
      const slept = new Set(B.all().filter((b) => b.asleep).map((b) => b.k));
      for (const L of slow) L.run(SLOW);
      for (const b of B.all()) if (slept.has(b.k) !== !!b.asleep) wake.add(b.k);
    }
    /* 닿는 것들 */ for (const k of T.ways()) {
      const a = T.of(k).at;
      if (a.falls && a.end <= t) fall.land(k);
    }
    const E = B.all()
      .filter((b) => b.alive && b.hands && b.hands.end <= t)
      .map((b) => ({ k: b.k }));
    settle(E);
    react();
    for (const e of E) {
      const n = e.h.i + 1,
        next = e.h.list[n];
      if (!e.short && next && (next.act.do === 'go' || !next.act.what || from.find(e.k, next.act.what))) start(e.k, e.h.list, n);
      else {
        own.bodies.do.begin(e.k, null);
        wake.add(e.k);
      }
    }
    /* 닿은 말과 일 */ if (own.news.read.due(t).length) for (const b of B.all()) if (b.alive) wake.add(b.k);
    for (const b of B.all()) if (b.alive && !b.asleep && t - b.sawAt >= ROUND) wake.add(b.k);
    feel([...wake].filter((k) => B.of(k).alive).sort((a, b) => a - b));
    own.news.do.clear(t);
  };
  const react = () => {
    for (let n = 0; ; n++) {
      const L = sub.moves();
      if (!L.length) return;
      fall.run(L);
      if (n > 50) throw new Error('같은 초에 끝없이 바뀐다');
    }
  };
  const pass = (v) => (strict ? JSON.parse(JSON.stringify(v)) : v);
  const feel = (K) => {
    const t = now(),
      R = [];
    /* 모두 같은 세계를 본다: 다 고른 뒤에 움직인다 */ for (const k of K) {
      const M = minds.get(k);
      if (!M) continue;
      const near = pass(sense.near(k));
      let r = M.receive(near),
        think = r.think;
      if ((r.look || t - B.of(k).sawAt >= ROUND) && !B.of(k).asleep) {
        own.bodies.do.looked(k, t);
        think = M.receive(pass(sense.round(k))).think || think;
      }
      own.bodies.do.told(k);
      if (think || !B.of(k).hands) R.push([k, pass(M.judge())]);
    }
    const G = R.filter(([k, a]) => !a.keep || !B.of(k).hands);
    settle(G.filter(([k]) => B.of(k).hands).map(([k]) => ({ k, cut: 1 })));
    react();
    for (const [k, a] of R) {
      own.ledger.do.line({ t, who: k, why: a.why, acts: a.acts, keep: a.keep });
      if (a.keep && B.of(k).hands) continue;
      const list = a.acts?.length ? a.acts : [{ act: { do: 'rest' }, for: ROUND }];
      if (B.of(k).asleep && list[0].act.do !== 'rest') own.bodies.do.wake(k, t);
      start(k, list, 0);
    }
    react();
  };
  // 다음에 무슨 일이 있는 초
  const next = () => {
    const t = now();
    let n = (Math.floor(t / SLOW) + 1) * SLOW;
    for (const b of B.all()) {
      if (!b.alive) continue;
      if (b.hands) n = Math.min(n, Math.max(t + 1, b.hands.end));
      else n = Math.min(n, t + 1);
      if (!b.asleep) n = Math.min(n, Math.max(t + 1, b.sawAt + ROUND));
    }
    for (const k of T.ways()) if (T.of(k).at.falls) n = Math.min(n, Math.max(t + 1, T.of(k).at.end));
    return Math.min(n, Math.max(t + 1, own.news.read.next()));
  };
  return {
    // sec 초를 살린다
    run: (sec) => {
      const end = now() + sec;
      for (;;) {
        const n = next();
        if (n > end) break;
        own.time.do.step(n - now());
        step();
      }
      if (now() < end) own.time.do.step(end - now());
    },
  };
};
