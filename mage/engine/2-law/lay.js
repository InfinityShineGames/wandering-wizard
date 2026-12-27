// 얹기. 손에 든 것을 저 점에, 무엇의 속에 놓는다. 실제로 닿는 데까지 내려놓는다. 그릇의 빈 데와 놓을 자리는 같은 초의 남과 나눈다
import { overlap, moved, NOTURN } from '../0-kernel/shape.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.form', 'things.room', 'things.bulk', 'things.seat', 'things.near', 'things.boxes', 'bodies.of', 'time.now', 'from.find', 'from.can', 'from.floors', 'from.base'],
  submit: ['things.move', 'things.let'],
};
// 붓는 빠르기(L/s). 한 초에 다 붓는 셈이라 크게 둔다 · 몸과 겹치면 밀어 놓는 눈금과 가장 먼 만큼(m). 잠정
const POUR = 100,
  PUSH = 0.05,
  FAR = 0.9;
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  const what = (g, who) => {
    const f = from.find(who, g.what),
      o = f && things.of(f.k);
    return o?.at.hand?.includes(who) ? { k: f.k, o, n: Math.min(g.n ?? o.n, o.n) } : null;
  };
  // 놓일 자리: 가리킨 높이보다 조금 위에서 내려놓아 가장 먼저 닿는 면. 제 몸과 겹치면 그만큼 바깥으로
  const spot = (g, who, x, p) => {
    const t = time.now(),
      me = things.at(who, t).p,
      dx = p[0] - me[0],
      dz = p[2] - me[2],
      n = Math.sqrt(dx * dx + dz * dz) || 1;
    for (let d = 0; d <= FAR; d += PUSH) {
      const a = [p[0] + (dx / n) * d, p[1], p[2] + (dz / n) * d],
        s = from.floors(a[0], a[2], x.k).find((y) => y.y <= a[1] + 0.15 && !bodies.of(y.k));
      if (!s) return null;
      const at = [a[0], s.y, a[2]],
        L = things.form(x.k).boxes.map((b) => moved(b, at, g.to.q ?? NOTURN));
      if (!things.near(at, 1, t).some((o) => bodies.of(o.k) && things.boxes(o.k, t).some((c) => L.some((b) => overlap(b, c) > 0.03)))) return at;
    }
    return null;
  };
  return {
    begin: () => {},
    due: () => 1,
    wants: (g, who) => {
      const x = what(g, who);
      if (!x) return [];
      if (g.to.in) {
        const c = from.find(who, g.to.in);
        return c && things.form(c.k).holds ? [{ on: 'room' + c.k, kind: 'flow', have: things.room(c.k), n: things.bulk(x.k, x.n), rate: POUR, into: c.k }] : [];
      }
      if (!g.to.p || !from.can(who, g.to.p, { k: x.k })) return [];
      const at = spot(g, who, x, g.to.p);
      return at ? [{ on: 'room', kind: 'room', p: at, from: things.at(who, time.now()).p, boxes: things.form(x.k).boxes.map((b) => moved(b, at, g.to.q ?? NOTURN)) }] : [];
    },
    done: (g, who, got) => {
      const x = what(g, who),
        w = got[0];
      if (!x || !w) return false;
      /* 여럿이 쥔 것은 제 손만 뗀다 */ const put = (n, at) => submit(x.o.at.hand.length > 1 ? [['things.let', x.k, who, at]] : [['things.move', x.k, n, x.o.at, at]], who);
      if (w.into) {
        const one = things.bulk(x.k, 1),
          m = things.form(x.k).flows ? w.n / one : Math.floor(w.n / one + 1e-9);
        if (m <= 1e-9) return false;
        put(Math.min(x.n, m), { in: w.into });
        return;
      }
      const s = from.floors(w.p[0], w.p[2], x.k).find((y) => y.y <= w.p[1] + 0.15 && !bodies.of(y.k));
      if (!s) return false;
      const p = [w.p[0], s.y, w.p[2]];
      put(x.n, things.seat(from.base(x.k, p, g.to.q), p, g.to.q, time.now()));
    },
  };
};
