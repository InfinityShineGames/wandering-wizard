// 먹은 것의 남는 몫이 몸속에서 똥이 된다. 몸이 그것을 놓으면 밑에 있는 그릇이나 땅에 떨어진다
export const needs = { read: ['things.of', 'things.gut', 'things.meal', 'things.mix', 'things.at', 'things.near', 'things.form', 'things.kg', 'things.room', 'things.bulk', 'things.still', 'bodies.of', 'bodies.all', 'time.now'], submit: ['things.lose', 'things.gain', 'things.move', 'bodies.need'] };
// 마른 것이 삭는 빠르기 kg/분(live.js 와 같은 값) · 세는 간격(초). 남는 몫은 먹은 것의 속에서 나온다(0-kernel/stuff.js 의 meal). 오줌과 땀과 숨은 「몸이 씀」이다
const GONE = 0.0042,
  EACH = 600,
  /* 볼일에 드는 동안(초) · 앉은 데서 옆으로 이만큼 안의 그릇에 떨어진다(m) */ SEC = 90,
  UNDER = 0.45;
const kindOf = (known) => Object.keys(known.kinds).find((k) => known.kinds[k].flows && known.kinds[k].use?.includes(known.uses.dung));
// 느린 법칙: 몸속에서 남는다
export const make = (read, submit, truth, known) => {
  const { things, bodies, time } = read,
    dung = kindOf(known);
  return {
    run: () => {
      if (time.now() % EACH || !dung) return;
      for (const b of bodies.all()) {
        if (!b.alive) continue;
        for (const o of things.gut(b.k)) {
          if (!things.mix(o.kind).rows.length || o.s.spent >= 1) continue;
          const each = things.kg(o.k) / o.n,
            e = things.meal(o),
            n = Math.min(o.n, (GONE * (1 + (3 * e.L) / each) * Math.min(0.9, e.left / each) * (EACH / 60)) / each);
          if (n > 1e-9) submit([['things.lose', o.k, n, o.at], ['things.gain', { kind: dung, n: n * each, s: { spent: 1, rot: 0.5 } }, { gut: b.k }]], b.k);
        }
      }
    },
  };
};
// 몸짓: 떼기 { how: 'drop', what: { gut: 1 } }. 뱃속에 쌓인 것을 몸 밖으로 놓는다. 제 몸을 남의 등에서 떼는 것(free)과 가리킴이 다르다
export const act = {
  needs,
  make: (read, submit, truth, known) => {
    const { things, bodies, time } = read,
      dung = kindOf(known);
    return {
      begin: () => {},
      due: () => SEC,
      wants: () => [],
      done: (g, who) => {
        const b = bodies.of(who),
          t = time.now(),
          p = things.at(who, t).p,
          L = things.gut(who).filter((o) => o.kind === dung);
        if (b.g.full < 5 && !L.length) return false;
        /* 바로 밑에 입을 벌린 것이 있으면 거기로 */ const d = (o) => ((q) => (q[0] - p[0]) * (q[0] - p[0]) + (q[2] - p[2]) * (q[2] - p[2]))(things.at(o.k, t).p),
          pot = things
            .near(p, UNDER, t)
            .filter((o) => things.still(o.k) && things.form(o.k).opens && d(o) < UNDER * UNDER && things.at(o.k, t).p[1] < p[1] + 0.1 && L.every((x) => things.bulk(x.k, x.n) <= things.room(o.k)))
            .sort((a, c) => d(a) - d(c) || a.k - c.k)[0];
        submit([...L.map((x) => ['things.move', x.k, x.n, x.at, pot ? { in: pot.k } : { p: [...p] }]), ['bodies.need', who, { full: -b.g.full }]], who);
      },
    };
  },
};
