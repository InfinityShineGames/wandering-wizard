// 산 몸이 지닌 것과 내놓는 것. 배고픔 · 목마름 · 볼일은 따로 적어 두지 않고, 그 몸에 든 성분과 뱃속의 찌꺼기에서 여기서 읽는다
import { draws, lacks } from '../../0-kernel/flesh.js';
import { HOLDS } from '../../0-kernel/body.js';
/* 앉은 데서 옆으로 이만큼 안의 그릇에 떨어진다(m). 잠정 */ const UNDER = 0.45;
export const make = ({ things, bodies, time, truth, known }) => {
  /* 이 살의 어느 성분이 무엇을 하나(0-kernel/flesh) */ const lives = (() => {
      const m = truth.mats[known.kinds[known.body].mat],
        L = m.lives,
        q = (n) => truth.stuff[L[n]];
      return { ...L, kcal: q('fuel').kcal, rich: q('store').kcal, lean: q('meat').kcal, wet: m.of[L.sap] / m.of[L.meat], dregs: q('meat').nitrogen / q('dross').nitrogen, urea: 1 / q('dross').nitrogen };
    })(),
    SEEN = new WeakMap();
  // 뱃속에 쌓인 것이 나갈 데 [제출의 줄]. 바로 밑에 입을 벌린 것이 있으면 거기로, 없으면 땅으로
  const voids = (k) => {
    const t = time.now(),
      p = things.at(k, t).p,
      /* 다 내려간 것이면 무엇이든 */ L = things.gut(k).filter((o) => o.at.low),
      d = (o) => ((q) => (q[0] - p[0]) * (q[0] - p[0]) + (q[2] - p[2]) * (q[2] - p[2]))(things.at(o.k, t).p),
      pot =
        L.length &&
        things
          .near(p, UNDER, t)
          .filter((o) => things.still(o.k) && !bodies.of(o.k) && things.open(o.k) && d(o) < UNDER * UNDER && things.at(o.k, t).p[1] < p[1] + 0.1 && L.every((x) => things.bulk(x.k, x.n) <= things.room(o.k)))
          .sort((a, c) => d(a) - d(c) || a.k - c.k)[0];
    return L.map((x) => ['things.move', x.k, x.n, x.at, pot ? { in: pot.k } : { p: [...p] }]);
  };
  // { A 지닌 것(kg), kg 몸무게, hunger · thirst · full 0 ~ 100, might 성한 때에 견준 살의 몫, draws 들이쉴 수 있는 숨의 몫 }
  const body = (k) => {
      const o = things.of(k);
      if (SEEN.has(o)) return SEEN.get(o);
      const m = things.holds(k),
        A = { water: m[lives.sap] ?? 0, ...Object.fromEntries(['fuel', 'store', 'meat'].map((n) => [n, m[lives[n]] ?? 0])) },
        kg = things.dry(k),
        { hunger, thirst, over, lost } = lacks(A, kg, lives),
        might = A.meat / (bodies.meat(k) ?? A.meat),
        v = { A, kg, hunger, thirst, over, might, draws: draws(might, lost, lives) };
      SEEN.set(o, v);
      return v;
    },
    full = (k) => {
      const L = things.gut(k).filter((o) => o.at.low);
      return L.length ? Math.min(100, (100 * L.map((o) => things.kg(o.k)).sort((a, b) => a - b).reduce((s, v) => s + v, 0)) / (HOLDS * body(k).kg)) : 0;
    };
  return { voids, lives: () => lives, now: (k) => ({ ...body(k), full: full(k) }) };
};
