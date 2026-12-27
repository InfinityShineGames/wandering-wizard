// 쥐기. 손이 저 점의 저렇게 생긴 것에 닿으면 그것이 손에 있다. 없으면 빈손으로 닫힌다
export const needs = { read: ['things.of', 'things.held', 'things.load', 'things.form', 'bodies.of', 'from.find', 'from.turns'], submit: ['things.grip', 'bodies.feel'] };
// 손 하나가 감싸는 부피(m³) · 한 손으로 드는 무게(kg) · 두 손이 필요한 크기(m). 잠정
const FIST = 0.009,
  ONE = 9,
  BIG = 0.55;
export const make = (read, submit) => {
  const { things, bodies, from } = read;
  const hands = (k, n) => {
    const f = things.form(k),
      o = things.of(k);
    return f.wide > BIG || (things.load(k) / o.n) * n > ONE ? 2 : 1;
  };
  // 이 사람이 딛거나 앉아 있는 것들
  const under = (who) => {
    const L = [];
    for (let i = things.of(who).at.on; i !== undefined; i = things.of(i).at.on) L.push(i);
    return L;
  };
  // 이 손들이 이것을 몇이나 더 쥘 수 있나
  const room = (who, k) => {
    /* 줄기에 붙은 낟알과 물속의 물고기는 집어서는 안 온다. 베거나 그물로 훑어야 떨어진다 */ if (from.turns.clings(k)) return 0;
    /* 저를 받치는 것을 당기면 저도 함께 눌린다. 제 몸을 제가 들 수는 없다 */ if (under(who).includes(k)) return 0;
    const H = things.held(who).filter((o) => o.k !== k),
      free = 2 - H.reduce((s, o) => s + hands(o.k, o.n), 0),
      f = things.form(k),
      /* 위에 얹힌 것과 담긴 것까지 함께 들린다 */ each = things.load(k) / things.of(k).n,
      most = 40 * bodies.of(who).strong;
    if (free < 1) return 0;
    /* 벌써 쥔 같은 것까지 쳐서 두 손에 드는 만큼이다 */ const has = things.held(who).reduce((s, o) => (o.k !== k && o.kind === things.of(k).kind && !o.shape ? s + o.n : s), 0);
    if (f.flows) return Math.max(0, Math.min(0.4, most) - has); /* 흐르는 것은 한 움큼 */
    const size = f.parts.reduce((s, _, i) => s + 8 * f.boxes[i].h[0] * f.boxes[i].h[1] * f.boxes[i].h[2], 0),
      /* 같은 것을 쥔 손에는 더 쥘 수 있다 */ n = has ? Math.floor((FIST * (free + 1)) / size) - has : Math.max(1, Math.floor((FIST * free) / size));
    return hands(k, 1) > free || each > most ? 0 : Math.max(0, Math.min(n, Math.max(1, Math.floor((free > 1 ? most : ONE) / each))));
  };
  return {
    begin: () => {},
    due: () => 1,
    wants: (g, who) => {
      const f = from.find(who, g.what, g.eyes);
      if (!f) return [];
      const o = things.of(f.k),
        flows = things.form(f.k).flows,
        n = Math.min(g.n ?? 1, room(who, f.k));
      if (n <= 0 || o.at.hand?.includes(who)) return [];
      return [{ on: f.k, kind: flows ? 'flow' : 'whole', n: Math.min(n, o.n), d: f.d, rate: 0.4 }];
    },
    done: (g, who, got) => {
      if (!got.some((w) => w.n > 0 || w.both)) {
        /* 손에 닿았는데 들리지 않는다 */ const f = from.find(who, g.what, g.eyes);
        if (f && !things.of(f.k).at.hand?.includes(who) && room(who, f.k) <= 0) submit([['bodies.feel', who, { what: 'heavy' }]], who);
        return false;
      }
      for (const w of got) {
        if (w.n > 0) submit([['things.grip', w.on, w.n, [who]]], who);
        /* 남은 하나를 여럿이 함께 쥐었다. 그 가운데 하나가 모두의 손을 적는다 */ if (w.both && w.both[0] === who) submit([['things.grip', w.on, w.bothN, w.both]], who);
      }
    },
  };
};
