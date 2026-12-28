// 맨손의 힘 겨루기. 힘의 법칙(force)이 함께 쥔 것일 때 이것을 부른다. 여럿이 함께 쥔 것을 저마다 당기면, 가장 센 손보다 여린 손들이 미끄러져 떨어진다. 당기지 않고 쥐고만 있는 손도 버틴다
import { clasp, HOLD, MORE } from '../1-world/2-from/pushes.js';
export const needs = { read: ['things.of', 'things.at', 'bodies.of', 'time.now', 'from.find', 'from.glide'], submit: ['things.let', 'bodies.feel'] };
// 잠들거나 숨진 몸의 손은 slack 이 먼저 풀어 여기 오지 않는다
// 한 번 겨루는 초. 잠정
const SEC = 2;
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  // 이 손이 이것에 거는 힘(N)
  const force = (h, k) => {
    const b = bodies.of(h),
      g = b.hands?.act,
      f = g?.do === 'force' && !g.with && g.on?.hand !== undefined && from.find(h, g.on)?.k === k;
    /* 손이 세도 발이 밀리면 거기까지다 */ return Math.min(clasp(b, f ? (g.size ?? 1) : HOLD), from.glide.braces(h));
  };
  const what = (g, who) => {
    const f = from.find(who, g.on);
    return f && things.of(f.k).at.hand?.length > 1 ? f.k : null;
  };
  return {
    begin: (g, who) => {
      const k = what(g, who);
      if (k) for (const h of things.of(k).at.hand) if (h !== who) submit([['bodies.feel', h, { what: 'tug', hard: Math.round(10 * (g.size ?? 1)) / 10 }]], who);
    },
    /* 남의 손과 함께 세느라 다시 물어도, 시작한 때부터 센다 */ due: (g, who) => Math.max(1, SEC - (time.now() - (bodies.of(who).hands?.from ?? time.now()))),
    wants: (g, who) => {
      const k = what(g, who);
      return k ? [{ on: k, kind: 'force', f: [force(who, k), 0, 0] }] : [];
    },
    done: (g, who, got) => {
      const k = what(g, who);
      if (!k || !got.length) return false;
      const H = things.of(k).at.hand,
        mine = force(who, k),
        weak = H.filter((h) => h !== who && force(h, k) * MORE < mine);
      /* 나보다 여린 손만 떨어진다. 비슷하면 그대로 함께 쥐고 있다 */ if (!weak.length || H.some((h) => h !== who && !weak.includes(h) && force(h, k) > mine)) return false;
      const w = things.at(k, time.now());
      submit(
        weak.map((h) => ['things.let', k, h, { p: w.p, q: w.q }]),
        who,
      );
    },
  };
};
