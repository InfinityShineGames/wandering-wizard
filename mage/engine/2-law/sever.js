// 갈라짐. 한 자리가 다 베이면 둘이 된다. 몇이 함께 베었는지, 무엇으로 베었는지는 모른다
export const needs = { read: ['things.of', 'things.at', 'time.now', 'from.cut', 'from.need', 'from.rips'], submit: ['things.shape', 'things.gain', 'things.lose', 'things.turn', 'joins.untie', 'joins.tie', 'news.put'], on: ['things.state'] };
export const make = (read, submit) => {
  const { things, time, from } = read;
  return {
    run: (moved, names) => {
      for (const k of [...new Set(names.get('things.state') ?? [])].sort((a, b) => a - b))
        for (;;) {
          const o = things.of(k),
            /* 가로질러 다 베였거나, 결을 따라 다 벌어졌거나 */ full = (n) => ((w, i) => (w === 'cut' ? from.need(k, +i) : w === 'split' ? (from.rips(k, +i)?.J ?? Infinity) : Infinity))(...n.split(':')),
            key = Object.keys(o?.s.work ?? {}).sort().find((n) => o.s.work[n] >= full(n) - 1e-6);
          if (!key) break;
          const [w, i, s] = key.split(':'),
            J = full(key),
            ops = from.cut(k, +i, +s, { cut: 1 }, { along: w === 'split' }),
            many = o.n > 1,
            p = things.at(k, time.now()).p;
          /* 갈랐는데도 한 덩이면 벤 자국만 남는다. 포갠 것은 하나 몫만 줄어든다 */ submit([...(ops ?? []), ...(!ops || many ? [['things.turn', k, { work: { [key]: ops ? -J : -o.s.work[key] } }]] : [])], k);
          submit([['news.put', { t: time.now(), kind: 'event', p, what: { like: o.kind, n: 1, how: 'cut' }, loud: 0.15 }]], k);
        }
    },
  };
};
