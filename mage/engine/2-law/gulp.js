// 삼키기. 입에 넣은 것이 몸속으로 간다. 끊기면 그때까지 삼킨 만큼은 몸속에 있다
export const needs = { read: ['things.of', 'things.form', 'things.kg', 'bodies.of', 'time.now', 'from.find'], submit: ['things.move', 'bodies.need'] };
// 씹어 삼키는 빠르기 kg/s: 빵 0.34kg을 2분에. 마시는 빠르기: 0.25L를 4초에. 지금 엔진의 값
const CHEW = 0.34 / 120,
  SIP = 0.0625;
export const make = (read, submit, truth) => {
  const { things, bodies, from } = read;
  const rate = (k) => {
    const f = things.form(k);
    return f.flows ? SIP : CHEW / (things.kg(k) / things.of(k).n);
  };
  const eat = (who, k, n) => {
    if (n <= 1e-9) return;
    const o = things.of(k),
      T = truth.kinds[o.kind] ?? {},
      g = bodies.of(who).g,
      per = things.form(k).flows ? n : n;
    submit(
      [
        ['things.move', k, n, o.at, { gut: who }],
        ['bodies.need', who, { hunger: -Math.min(g.hunger, (T.food ?? 0) * per), thirst: -Math.min(g.thirst, (T.wets ?? 0) * per), full: (T.fills ?? 0) * per }],
      ],
      who,
    );
  };
  return {
    begin: () => {},
    due: (g, who) => {
      const f = from.find(who, g.what);
      return f ? Math.min(g.n ?? 1, things.of(f.k).n) / rate(f.k) : 1;
    },
    wants: (g, who, sec) => {
      const f = from.find(who, g.what);
      if (!f || things.of(f.k).at.hand?.length > 1) return [];
      const r = rate(f.k);
      return [{ on: f.k, kind: 'flow', n: Math.min(g.n ?? 1, r * sec, things.of(f.k).n), rate: r, d: f.d }];
    },
    done: (g, who, got) => got.forEach((w) => eat(who, w.on, w.n)),
    sofar: (g, who, sec, got) => got.forEach((w) => eat(who, w.on, w.n)),
  };
};
