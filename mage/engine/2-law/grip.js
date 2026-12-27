// 쥐기. 손이 저 점의 저렇게 생긴 것에 닿으면 그것이 손에 있다. 없으면 빈손으로 닫힌다
export const needs = { read: ['things.of', 'things.held', 'things.kg', 'things.form', 'things.at', 'bodies.of', 'time.now', 'from.find'], submit: ['things.move'] };
// 손 하나가 감싸는 부피(m³) · 한 손으로 드는 무게(kg) · 두 손이 필요한 크기(m). 잠정
const FIST = 0.009,
  ONE = 9,
  BIG = 0.55;
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  const hands = (k, n) => {
    const f = things.form(k),
      o = things.of(k);
    return f.wide > BIG || (things.kg(k) / o.n) * n > ONE ? 2 : 1;
  };
  // 이 손들이 이것을 몇이나 더 쥘 수 있나
  const room = (who, k) => {
    const H = things.held(who).filter((o) => o.k !== k),
      free = 2 - H.reduce((s, o) => s + hands(o.k, o.n), 0),
      f = things.form(k),
      each = things.kg(k) / things.of(k).n,
      most = 40 * bodies.of(who).strong;
    if (free < 1) return 0;
    if (f.flows) return Math.min(0.4, most); /* 흐르는 것은 한 움큼 */
    const size = f.parts.reduce((s, _, i) => s + 8 * f.boxes[i].h[0] * f.boxes[i].h[1] * f.boxes[i].h[2], 0),
      n = Math.max(1, Math.floor((FIST * free) / size));
    return hands(k, 1) > free || each > most ? 0 : Math.min(n, Math.max(1, Math.floor((free > 1 ? most : ONE) / each)));
  };
  return {
    begin: () => {},
    due: () => 1,
    wants: (g, who) => {
      const f = from.find(who, g.what);
      if (!f) return [];
      const o = things.of(f.k),
        flows = things.form(f.k).flows,
        n = Math.min(g.n ?? 1, room(who, f.k));
      if (n <= 0) return [];
      return [{ on: f.k, kind: flows ? 'flow' : 'whole', n: Math.min(n, o.n), d: f.d, rate: 0.4 }];
    },
    done: (g, who, got) => {
      for (const w of got) {
        const o = things.of(w.on),
          at = { hand: [who], i: time.now() };
        if (w.n > 0) submit([['things.move', w.on, w.n, o.at, at]], who);
        /* 남은 하나를 여럿이 함께 쥐었다 */ if (w.both && w.both[0] === who) submit([['things.move', w.on, 1, things.of(w.on).at, { hand: w.both, i: time.now() }]], who);
      }
    },
  };
};
