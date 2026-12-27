// 사람의 손과 몸에 얹기. 건네기는 두 사람의 손이 만나는 일이다: 내민 채로 있고, 그 손이 쥐는 초에 내 손을 뗀다. 안 받으면 안 간다
// 입히고 입는 것은 몸에, 지고 업는 것은 등에 얹는 것이다. 셋보다 많은 함수를 내는 까닭: 손에서 손으로, 손에서 몸으로, 땅에서 등으로 옮기는 한 가지 일이 받는 데마다 다른 자리를 갖는다
export const needs = {
  read: ['things.of', 'things.at', 'things.load', 'things.form', 'things.back', 'things.seat', 'bodies.of', 'time.now', 'from.find', 'from.can', 'from.floors', 'from.up'],
  submit: ['things.let', 'things.move', 'things.shape', 'bodies.feel', 'news.put'],
};
// 등에 질 수 있는 무게(kg, 힘 1). 옛 엔진(limbs.HOW 얹음)의 5.7 × 12
const BACK = 68,
  /* 옷 한 벌을 입거나 입히는 초 · 사람을 업거나 짐을 지는 초. 잠정 */ DRESS = 15,
  LIFT = 3;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, from } = read,
    wears = (k) => !!known.kinds[things.of(k).kind].use?.includes(known.uses.wear);
  // 손에 든 것, 등에 진 것, 손이 닿는 데 있는 것
  const what = (g, who) => {
    const f = from.find(who, g.what);
    return f ? { k: f.k, o: things.of(f.k), n: Math.min(g.n ?? things.of(f.k).n, things.of(f.k).n) } : null;
  };
  const whom = (g, who, w) => (g.to[w] === 1 ? who : (from.find(who, g.to[w])?.k ?? null));
  const mine = (x, who) => x.o.at.hand?.length === 1 && x.o.at.hand[0] === who;
  return {
    /* 뻗은 손은 다음 초에 눈에 들어온다 */ begin: (g, who) => {
      const x = g.to.hand && what(g, who),
        q = x && whom(g, who, 'hand'),
        t = time.now();
      if (q && bodies.of(q) && x.o.at.hand?.includes(who)) submit([['news.put', { t: t + 1, kind: 'deed', offer: 1, by: who, p: things.at(x.k, t).p, like: x.o.kind, n: x.n, wide: things.form(x.k).wide, a: { hand: [who], who: [who] }, b: { hand: [q], who: [q] }, loud: 0, far: 9 }]], who);
    },
    due: (g) => (g.to.hand ? null : g.to.worn ? DRESS : LIFT),
    wants: (g, who) => {
      const x = what(g, who);
      if (!x) return [];
      if (g.to.hand) {
        const q = whom(g, who, 'hand');
        return q && bodies.of(q)?.alive && x.o.at.hand?.includes(who) ? [{ on: x.k, kind: 'let', n: x.n, to: q }] : [];
      }
      return [{ on: x.k, kind: 'whole', n: g.to.worn ? 1 : x.n, d: 0 }];
    },
    // 그 손이 쥔 만큼 내 손을 뗀다. 남은 것은 아직 내민 채다
    sofar: (g, who, got) => {
      const w = got.find((o) => o.to !== undefined && o.n > 1e-9);
      if (!g.to.hand || !w) return g;
      submit([['things.let', w.on, who, null, w.n, w.to]], who);
      return { ...g, n: (g.n ?? things.of(w.on).n) - w.n };
    },
    done: (g, who, got) => {
      const t = time.now(),
        x = what(g, who);
      /* 끝까지 안 받았다 */ if (g.to.hand || !x || !got.some((o) => o.n > 0)) return false;
      if (g.to.worn) {
        const q = whom(g, who, 'worn');
        if (!q || !bodies.of(q) || !mine(x, who) || !wears(x.k)) return false;
        submit([['things.let', x.k, who, { worn: q }, 1], ...(q === who ? [] : [['bodies.feel', q, { what: 'touch' }]])], who);
        return;
      }
      /* 등에서 내려 바닥에 눕히거나 놓는다 */ if (g.to.p) {
        const f = from.floors(g.to.p[0], g.to.p[2], x.k).find((s) => s.y <= g.to.p[1] + 0.3),
          b = bodies.of(x.k);
        if (x.o.at.back !== who || !f || !from.can(who, [g.to.p[0], f.y, g.to.p[2]])) return false;
        const at = things.seat(f.k, [g.to.p[0], f.y, g.to.p[2]], g.to.q ?? things.at(x.k, t).q, t);
        submit(
          [
            ['things.move', x.k, x.o.n, x.o.at, at],
            ...(b
              ? [
                  ['things.shape', x.k, from.up(x.k, 'lie')],
                  ['bodies.feel', x.k, { what: 'touch' }],
                ]
              : []),
          ],
          who,
        );
        return;
      }
      const load = things.back(who).reduce((s, o) => s + things.load(o.k), 0),
        b = bodies.of(x.k);
      /* 걷는 사람과 남이 쥔 것은 못 진다 */ if (x.k === who || x.o.at.way || (x.o.at.hand && !mine(x, who)) || x.o.at.back !== undefined || load + things.load(x.k) * (x.n / x.o.n) > BACK * bodies.of(who).strong) return false;
      submit([mine(x, who) ? ['things.let', x.k, who, { back: who }, x.n] : ['things.move', x.k, x.n, x.o.at, { back: who }], ...(b ? [['bodies.feel', x.k, { what: 'touch', up: 1 }]] : [])], who);
    },
  };
};
