// 갈라짐. 한 자리가 다 베이면 둘이 된다. 몇이 함께 베었는지, 무엇으로 베었는지는 모른다
export const needs = { read: ['things.of', 'things.at', 'time.now', 'from.cut', 'from.need'], submit: ['things.shape', 'things.gain', 'things.lose', 'things.turn', 'joins.untie', 'joins.tie', 'news.put'], on: ['things.state'] };
export const make = (read, submit) => {
  const { things, time, from } = read;
  return {
    run: (moved, names) => {
      for (const k of [...new Set(names.get('things.state') ?? [])].sort((a, b) => a - b))
        for (;;) {
          const o = things.of(k),
            key = Object.keys(o?.s.work ?? {}).filter((n) => n.startsWith('cut:')).sort().find((n) => o.s.work[n] >= from.need(k, +n.split(':')[1]) - 1e-6);
          if (!key) break;
          const [, i, s] = key.split(':'),
            J = from.need(k, +i),
            ops = from.cut(k, +i, +s, { cut: 1 }),
            many = o.n > 1,
            p = things.at(k, time.now()).p;
          /* 갈랐는데도 한 덩이면 벤 자국만 남는다. 포갠 것은 하나 몫만 줄어든다 */ submit([...(ops ?? []), ...(!ops || many ? [['things.turn', k, { work: { [key]: ops ? -J : -o.s.work[key] } }]] : [])], k);
          submit([['news.put', { t: time.now(), kind: 'event', p, what: { like: o.kind, n: 1, how: 'cut' }, loud: 0.15 }]], k);
        }
    },
  };
};
