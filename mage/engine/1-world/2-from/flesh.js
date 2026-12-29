// 산 몸이 지닌 것과 내놓는 것. 배고픔 · 목마름 · 볼일은 따로 적어 두지 않고, 그 몸에 든 성분과 뱃속의 찌꺼기에서 여기서 읽는다
import { eyeOf } from '../../0-kernel/arm.js';
import { draws, lacks } from '../../0-kernel/flesh.js';
import { BLADDER, BOWEL } from '../../0-kernel/body.js';
import { spin } from '../../0-kernel/shape.js';
/* 앉은 데서 옆으로 이만큼 안의 그릇에 떨어진다(m). 잠정 */ const UNDER = 0.45,
  /* 오줌 줄기의 빠르기(m/s): 성한 이가 가장 세게 1초에 20.5mL(PMC10072997 표 1)를 지름 4mm의 구멍(어림)으로 낸다. 잠정 */ SPURT = 1.5,
  /* 엉덩이에서 눈까지(키의 몫. 0-kernel/arm 의 bowOf 와 같다) */ HIP = 0.4;
export const make = ({ things, bodies, time, clear, smears, truth, known }) => {
  /* 이 살의 어느 성분이 무엇을 하나(0-kernel/flesh) */ const lives = (() => {
      const m = truth.mats[known.kinds[known.body].mat],
        L = m.lives,
        q = (n) => truth.stuff[L[n]];
      return { ...L, kcal: q('fuel').kcal, rich: q('store').kcal, lean: q('meat').kcal, wet: m.of[L.sap] / m.of[L.meat], dregs: q('meat').nitrogen / q('dross').nitrogen, urea: 1 / q('dross').nitrogen };
    })(),
    SEEN = new WeakMap();
  const sum = (L) => L.sort((a, b) => a - b).reduce((s, v) => s + v, 0),
    litres = (L) => sum(L.map((o) => things.bulk(o.k, o.n)));
  // 다 내려가 나올 수 있는 것 { pee 콩팥이 거른 것, poo 장을 지나온 것, full 마려운 만큼 0 ~ 100. 100이면 더 못 참는다 }. 물과 거기 녹은 찌꺼기뿐이면 콩팥을 지난 것이고, 딴 것이 들었으면 장을 지난 것이다
  const ready = (k) => {
    /* 큰창자를 지나는 중인 것(low 2)은 아직 못 나온다 */ const L = things.gut(k).filter((o) => o.at.low === 1);
    if (!L.length) return { pee: L, poo: L, full: 0 };
    const kg = body(k).kg,
      thin = (o) => ((R) => R.length > 0 && R.every(([, , n]) => n === lives.sap || n === lives.dross))(things.mix(o).rows),
      pee = L.filter(thin),
      all = L.filter((o) => !thin(o)),
      /* 삭고 마른 만큼 준 부피다 */ V = sum(all.map((o) => things.lump(o.k, o.n))) / kg,
      u = Math.max(litres(pee) / kg / BLADDER, V / BOWEL.most);
    /* 느낀 것은 볼일을 보면 풀린다. 나올 데에 있는 것은 얼마든 나온다. 느낌은 늘어난 몫의 제곱이다: 방광이 셋에 하나 차서 처음 알고(9), 반에서 마렵고(25), 다섯에 넷이면 급하다(64). 문턱이 없다. 제곱은 잠정 */ return { pee, poo: all, full: Math.min(100, 100 * u * u) };
  };
  // 나올 수 있는 것이 나갈 데 [제출의 줄]. 바로 밑에 입을 벌린 것이 있으면 거기로, 없으면 땅으로
  const voids = (k) => {
    const t = time.now(),
      p = things.at(k, t).p,
      { pee, poo } = ready(k),
      L = [...pee, ...poo],
      d = (o) => ((q) => (q[0] - p[0]) * (q[0] - p[0]) + (q[2] - p[2]) * (q[2] - p[2]))(things.at(o.k, t).p),
      pot =
        L.length &&
        things
          .near(p, UNDER, t)
          .filter((o) => things.still(o.k) && !bodies.of(o.k) && things.open(o.k) && d(o) < UNDER * UNDER && things.at(o.k, t).p[1] < p[1] + 0.1 && litres(L) <= things.room(o.k))
          .sort((a, c) => d(a) - d(c) || a.k - c.k)[0];
    /* 줄기는 나온 높이에서 떨어지는 동안 앞으로 간다. 누우면 높이가 없어 그 자리다. 벽이 막으면 못 간다 */ const b = bodies.of(k),
      y = Math.max(0, eyeOf(p, things.pose(k), b.tall)[1] - p[1] - HIP * b.tall),
      way = spin(things.at(k, t).q, [0, 0, SPURT * Math.sqrt((2 * y) / 9.8)]),
      far = [p[0] + way[0], p[1], p[2] + way[2]],
      open = y > 0 && clear([p[0], p[1] + y, p[2]], [far[0], p[1] + y, far[2]]);
    return L.map((x) => ['things.move', x.k, x.n, x.at, pot ? { in: pot.k } : { p: open && pee.includes(x) ? far : [...p] }]);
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
    };
  return { voids, ready, lives: () => lives, now: (k) => ({ ...body(k), full: ready(k).full, dirt: smears.felt(k) }) };
};
