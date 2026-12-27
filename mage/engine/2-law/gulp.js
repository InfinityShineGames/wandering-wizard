// 삼키기. 입에 넣은 것이 몸속으로 간다. 끊기면 그때까지 삼킨 만큼은 몸속에 있다. 배가 부른지는 몸속에 든 것이 정한다
export const needs = { read: ['things.of', 'things.form', 'things.kg', 'from.find', 'from.pool', 'from.others'], submit: ['things.move', 'things.gain', 'ground.pour'] };
// 씹어 삼키는 빠르기 kg/s: 빵 0.34kg을 2분에. 마시는 빠르기: 0.25L를 4초에. 지금 엔진의 값
const CHEW = 0.34 / 120,
  SIP = 0.0625;
export const make = (read, submit) => {
  const { things, from } = read;
  const rate = (k) => {
    const f = things.form(k);
    return f.flows ? SIP : CHEW / (things.kg(k) / things.of(k).n);
  };
  const want = (g, who, sec) => {
    const f = from.find(who, g.what, g.eyes),
      o = f && things.of(f.k);
    if (!f) {
      /* 고인 물을 손으로 떠 마신다 */ const w = from.pool(who, g.what);
      return w ? [{ on: 'pool' + w.on, kind: 'flow', n: Math.min(g.n ?? 1, SIP * sec, w.kg), rate: SIP, have: w.kg, pool: w }] : [];
    }
    /* 둘이 쥔 것은 혼자 못 삼킨다 */ if (o.at.hand?.length > 1) return [];
    const r = rate(f.k);
    return [{ on: f.k, kind: 'flow', n: Math.min(g.n ?? 1, r * sec, o.n), rate: r }];
  };
  const eat = (g, who, got) => {
    let n = 0;
    for (const w of got) {
      n += w.n;
      if (w.n > 1e-9 && w.pool) submit([['ground.pour', w.pool.on, -w.n], ['things.gain', { kind: w.pool.kind, n: w.n }, { gut: who }]], who);
      else if (w.n > 1e-9) submit([['things.move', w.on, w.n, things.of(w.on).at, { gut: who }]], who);
    }
    return { ...g, n: (g.n ?? 1) - n };
  };
  return {
    begin: () => {},
    due: (g, who) => {
      const f = from.find(who, g.what, g.eyes);
      /* 같은 것을 함께 먹는 이가 있으면 그만큼 빨리 바닥난다 */ if (f) return Math.min((g.n ?? 1) / rate(f.k), things.of(f.k).n / (rate(f.k) * (1 + from.others(who, f.k))));
      const w = from.pool(who, g.what);
      return w ? Math.min((g.n ?? 1) / SIP, w.kg / (SIP * (1 + from.others(who, 'pool' + w.on)))) : 1;
    },
    wants: want,
    done: eat,
    sofar: eat,
  };
};
