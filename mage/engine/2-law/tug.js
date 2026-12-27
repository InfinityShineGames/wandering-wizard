// 맨손의 힘 겨루기. 힘의 법칙(force)이 함께 쥔 것일 때 이것을 부른다. 여럿이 함께 쥔 것을 저마다 당기면, 가장 센 손보다 여린 손들이 미끄러져 떨어진다. 당기지 않고 쥐고만 있는 손도 버틴다
export const needs = { read: ['things.of', 'things.at', 'bodies.of', 'time.now', 'from.find'], submit: ['things.let', 'bodies.feel'] };
// 잠들거나 숨진 몸의 손은 slack 이 먼저 풀어 여기 오지 않는다
// 당기지 않고 쥐고 있는 손의 몫 · 이만큼 더 세야 빼낸다 · 한 번 겨루는 초. 잠정
// 옛 엔진(hands.fromHand4)은 안 놓는 사람에게서 뺏으려면 1.5배 세야 했다. 버티는 손 0.6에 이 1.1을 곱하면 온 힘으로 당길 때 0.66배, 마주 당기면 1.1배다
const HOLD = 0.6,
  MORE = 1.1,
  SEC = 2;
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  // 이 손이 이것에 거는 힘(N)
  const force = (h, k) => {
    const b = bodies.of(h),
      g = b.hands?.act,
      f = g?.do === 'force' && !g.with && g.on?.hand !== undefined && from.find(h, g.on)?.k === k;
    /* 못 먹고 지친 몸은 덜 당긴다. 옛 엔진의 힘 450N은 어른이 두 손으로 힘껏 당길 때 */ return 450 * b.strong * (f ? Math.max(HOLD, Math.min(1, g.size ?? 1)) : HOLD) * (1 - Math.min(0.5, b.sick / 150));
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
