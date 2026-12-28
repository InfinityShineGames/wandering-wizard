// 받은 일이 다 차면 그 초에 다른 것이 된다: 빻이면 가루, 치대면 반죽, 갈라지면 장작, 베이면 떨어진 낟알. 누가 무엇을 만들려 했는지는 묻지 않는다
export const needs = {
  read: ['things.of', 'things.at', 'bodies.all', 'time.now', 'from.turns'],
  submit: ['things.lose', 'things.gain', 'things.move', 'things.turn', 'things.shape', 'news.put', 'bodies.learn'],
  on: ['things.state'],
};
// 한 번 해 낼 때 손에 배는 만큼. 옛 learn 의 값
const DONE = 0.05;
export const make = (read, submit, truth) => {
  const { things, bodies, time, from } = read,
    { turns } = from;
  return {
    run: (moves, names) => {
      const t = time.now(),
        seen = new Set();
      for (const k of [...new Set(names.get('things.state') ?? [])].sort((a, b) => a - b)) {
        const o = things.of(k);
        if (!o?.s.work || seen.has(k)) continue;
        for (const way in o.s.work) {
          if (!(o.s.work[way] > 0)) continue;
          const l = turns.left(k, way);
          if (!l || l.J > 1e-6 * l.all) continue;
          const m = turns.match(k, way),
            p = things.at(k, t).p,
            /* 지금 거기에, 또는 그것을 가는 돌짝에 손을 대고 있는 이들 */ H = bodies.all().filter((b) => b.alive && b.hands?.act.do === 'force' && m.L.some((x) => x.k === b.hands.on || ((x.at.on === b.hands.on || x.at.in === b.hands.on) && truth.kinds[things.of(b.hands.on).kind]?.mill))),
            sk = H.map((b) => [b.skill[m.r.as] ?? 0, b]).sort((a, b) => b[0] - a[0] || (a[1].key < b[1].key ? -1 : 1)),
            to = Object.keys(m.r.to ?? m.r.of)[0];
          for (const x of m.L) seen.add(x.k);
          submit(
            [
              ...turns.into(m, { way }),
              ['news.put', { t, kind: 'event', p, ...(sk.length ? { by: sk[0][1].k } : {}), what: { like: to, was: m.r.kinds, how: 'force' }, loud: 0.05 }],
              ...sk.map(([s, b]) => ['bodies.learn', b.k, m.r.as, (1 - Math.min(1, s)) * DONE]),
            ],
            k,
          );
          break;
        }
      }
    },
  };
};
