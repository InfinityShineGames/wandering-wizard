// 얹기. 손에 든 것을 저 점에, 무엇의 속에 놓는다. 실제로 닿는 데까지 내려놓는다. 그릇의 빈 데와 놓을 자리는 같은 초의 남과 나눈다
import { overlap, moved, NOTURN } from '../0-kernel/shape.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.form', 'things.room', 'things.bulk', 'things.seat', 'things.near', 'things.boxes', 'bodies.of', 'time.now', 'from.find', 'from.can', 'from.gap', 'from.base'],
  submit: ['things.let'],
};
// 붓는 빠르기(L/s). 한 초에 다 붓는 셈이라 크게 둔다 · 몸과 겹치면 밀어 놓는 눈금과 가장 먼 만큼(m). 잠정
const POUR = 100,
  PUSH = 0.05,
  FAR = 0.9,
  /* 이만큼까지 파묻힌 것은 닿은 것으로 본다(m) */ SUNK = 0.03,
  /* 가리킨 데보다 이만큼 위에서 내리기 시작한다(m). 낮은 것 위를 가리킨 줄 모르고 놓아도 그 위에 놓인다 */ LIFT = 0.15;
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  const what = (g, who) => {
    const f = from.find(who, g.what),
      o = f && things.of(f.k);
    /* 온전한 것은 하나씩이다 */ return o?.at.hand?.includes(who) ? { k: f.k, o, n: Math.min(things.form(f.k).flows ? (g.n ?? o.n) : Math.ceil((g.n ?? o.n) - 1e-6), o.n) } : null;
  };
  const shape = (k, p, q) => things.form(k).boxes.map((b) => moved(b, p, q ?? NOTURN));
  // 가리킨 데보다 조금 위에서 내려, 모양의 어디든 먼저 닿는 데서 선다. 사람 위에는 놓지 않는다
  const down = (k, p, q) => {
    /* 돌려 놓는 것은 점의 밑으로도 내려간다. 가장 낮은 데가 가리킨 데보다 조금 위에 오게 든다 */ const under = Math.min(0, ...shape(k, [0, 0, 0], q).map((b) => b.c[1] - b.e[1])),
      y = p[1] + LIFT - under,
      h = from.gap(k, shape(k, [p[0], y, p[2]], q), 0, (i) => i && bodies.of(i));
    return h === null ? null : [p[0], y - h, p[2]];
  };
  // 거기 온전한 것이 벌써 있나. 단단한 것 둘은 한 데에 있을 수 없다. 몸도 같다
  const full = (k, L, at, t) => things.near(at, things.form(k).reach, t).some((o) => o.k !== k && !things.form(o.k).flows && things.boxes(o.k, t).some((c) => L.some((b) => overlap(b, c) > SUNK)));
  // 놓일 자리. 무엇과 겹치면 그만큼 바깥으로. 밀린 데에도 손이 닿아야 한다
  const spot = (g, who, x, p) => {
    const t = time.now(),
      me = things.at(who, t).p,
      dx = p[0] - me[0],
      dz = p[2] - me[2],
      n = Math.sqrt(dx * dx + dz * dz) || 1;
    for (let d = 0; d <= FAR; d += PUSH) {
      const a = [p[0] + (dx / n) * d, p[1], p[2] + (dz / n) * d],
        at = down(x.k, a, g.to.q);
      if (!at) return null;
      if (d && !from.can(who, at, { k: x.k })) return null;
      if (things.form(x.k).flows || !full(x.k, shape(x.k, at, g.to.q), at, t)) return at;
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
        return c && things.form(c.k).holds && things.form(c.k).opens ? [{ on: 'room' + c.k, kind: 'flow', have: things.room(c.k), n: things.bulk(x.k, x.n), rate: POUR, into: c.k }] : [];
      }
      if (!g.to.p || !from.can(who, g.to.p, { k: x.k })) return [];
      const at = spot(g, who, x, g.to.p);
      return at ? [{ on: 'room', kind: 'room', p: at, from: things.at(who, time.now()).p, boxes: shape(x.k, at, g.to.q) }] : [];
    },
    done: (g, who, got) => {
      const x = what(g, who),
        w = got[0];
      if (!x || !w) return false;
      /* 손에서 떠나는 것은 모두 놓기다. 여럿이 쥔 것은 제 손만 뗀다. 같은 초에 남이 쥐는 것과 함께 풀린다 */ const put = (n, at) => submit([['things.let', x.k, who, at, n]], who);
      if (w.into) {
        const one = things.bulk(x.k, 1),
          m = things.form(x.k).flows ? w.n / one : Math.floor(w.n / one + 1e-9);
        if (m <= 1e-9) return false;
        put(Math.min(x.n, m), { in: w.into });
        return;
      }
      const p = down(x.k, w.p, g.to.q);
      if (!p) return false;
      put(x.n, things.seat(from.base(x.k, p, g.to.q), p, g.to.q, time.now()));
    },
  };
};
