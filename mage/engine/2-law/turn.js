// 받은 일이 다 차면 그 초에 다른 것이 된다: 빻이면 가루, 치대면 반죽, 갈라지면 장작, 베이면 떨어진 낟알. 누가 무엇을 만들려 했는지는 묻지 않는다
import { chance } from '../0-kernel/rand.js';
export const needs = {
  read: ['things.of', 'things.at', 'bodies.all', 'time.now', 'time.seed', 'from.turns'],
  submit: ['things.lose', 'things.gain', 'things.move', 'things.turn', 'things.shape', 'news.put', 'bodies.learn'],
  on: ['things.state'],
};
// 거드는 손 하나가 서투름을 덮는 몫 · 한 번 해 낼 때와 망쳤을 때 손에 배는 만큼. 옛 world.js turn1 · learn 의 값
const HELP = 0.3,
  DONE = 0.05,
  SPOILT = 0.09;
const x15 = (v) => v * Math.sqrt(v);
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
          const m = turns.match(k, 'work', way),
            p = things.at(k, t).p,
            /* 지금 거기에, 또는 그것을 가는 돌짝에 손을 대고 있는 이들 */ H = bodies.all().filter((b) => b.alive && b.hands?.act.do === 'force' && m.L.some((x) => x.k === b.hands.on || ((x.at.on === b.hands.on || x.at.in === b.hands.on) && truth.kinds[things.of(b.hands.on).kind]?.mill))),
            sk = H.map((b) => [b.skill[m.r.as] ?? 0, b]).sort((a, b) => b[0] - a[0] || (a[1].key < b[1].key ? -1 : 1)),
            /* 손이 여물지 않으면 망친다. 가장 익은 손이 이끌고 나머지가 거든다 */ bad = !!m.r.hard && sk.length > 0 && chance(time.seed(), t, sk[0][1].key, '서투름') < Math.min(0.9, Math.max(0, m.r.hard * x15(1 - Math.min(1, sk[0][0])) - HELP * sk.slice(1).reduce((s, x) => s + x[0], 0))),
            to = bad ? null : Object.keys(m.r.to ?? m.r.of)[0];
          for (const x of m.L) seen.add(x.k);
          submit(
            [
              ...turns.into(m, { way, bad }),
              ['news.put', { t, kind: 'event', p, ...(sk.length ? { by: sk[0][1].k } : {}), what: { like: to ?? m.L[0].kind, was: m.r.kinds, how: 'force', ...(bad ? { spoilt: 1 } : {}) }, loud: 0.05 }],
              ...sk.map(([s, b]) => ['bodies.learn', b.k, m.r.as, (1 - Math.min(1, s)) * (bad ? SPOILT : DONE)]),
            ],
            k,
          );
          break;
        }
      }
    },
  };
};
