// 몸이 산다. 60초마다 허기 · 목마름 · 졸림 · 추위 · 때가 흐르고, 먹은 것이 삭고, 누워 쉬다 졸리면 잠든다
// 셋보다 많은 함수를 제출하는 까닭: 한 몸 안에서 함께 도는 일이라 떼면 같은 몸을 여러 번 훑는다
export const needs = {
  read: ['things.of', 'things.at', 'things.pose', 'things.gut', 'things.kg', 'bodies.all', 'time.now', 'sky.light', 'sky.rain', 'sky.wind', 'from.covers'],
  submit: ['things.lose', 'things.turn', 'bodies.need', 'bodies.ail', 'bodies.sleep', 'bodies.wake'],
};
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
// 못 견디게 된 만큼. 18까지는 아무렇지 않다. 지금 엔진의 식
const press = (v) => (v <= 18 ? 0 : ((v - 18) / 82) * ((v - 18) / 82));
export const make = (read, submit, truth) => {
  const { things, bodies, time, sky, from } = read;
  return {
    run: (T) => {
      const m = T / 60,
        t = time.now();
      for (const b of bodies.all()) {
        if (!b.alive) continue;
        const eaten = { hunger: 0, thirst: 0, full: 0 };
        /* 몸속의 것이 삭으며 기운이 된다. 1kg이 네 시간쯤, 물은 한 시간. 잠정 */ const gut = things.gut(b.k).map((o) => {
          const K = truth.kinds[o.kind]?.eat ?? {},
            each = things.kg(o.k) / o.n,
            n = Math.min(o.n, ((K.L && !K.kcal ? 0.0167 : 0.0042) * m) / each);
          eaten.hunger += ((K.kcal ?? 0) / truth.unit.kcal) * n;
          eaten.thirst += (K.L ?? 0) * truth.unit.sip * n;
          eaten.full += each * 7 * n;
          return ['things.lose', o.k, n, o.at, truth.why.body];
        });
        const kg = things.kg(b.k),
          /* 몸무게의 4분의 3제곱에 견준 하루의 필요. 60kg이 1 */ r = kg / 60,
          burn = Math.sqrt(r * Math.sqrt(r)) * Math.max(0.8, 1 - 0.005 * Math.max(0, b.age - 50)),
          sl = b.asleep > 0,
          act = b.feet || (b.hands && b.hands.act.do !== 'rest') ? 1 : 0,
          g = b.g,
          p = things.at(b.k, t).p,
          lid = from.covers([p[0], p[1] + 1.2, p[2]]),
          light = sky.light(t),
          wet = things.of(b.k).s.wet ?? 0,
          air = 0.35 * (1 - lid) + 0.05 * sky.wind() * (1 - lid),
          sun = sky.rain() > 0 ? 0 : light * (1 - lid),
          cold = (0.03 + 0.05 * (1 - light)) * (air < 0.3 ? 0 : air) + wet * (0.18 + 0.1 * air) - (sl ? 0.12 : 0) - (act ? 0.14 : 0),
          awake = (t - b.wokeAt) / 60,
          ops = [];
        const d = {
          hunger: (sl ? 0.044 : 0.068 + 0.014 * act) * burn - eaten.hunger / m,
          thirst: (sl ? 0.036 : 0.088) * (0.45 + 0.55 * burn) - eaten.thirst / m,
          /* 앉거나 누워 쉬면 고단함이 풀린다. 깨어 있던 만큼의 졸음은 남는다(아래). 잠정 */ tired: (sl ? -0.172 : !act && things.pose(b.k) !== 'stand' ? -0.05 : 0.071) + (sl ? 0 : 0.0006 * Math.max(0, b.age - 50)),
          cold: cold - 0.1 - 0.05 * sun,
          dirt: sl ? 0 : act ? 0.09 : 0.03,
          full: (sl ? 0.03 : 0.085) + eaten.full / m,
        };
        for (const n in d) d[n] = cl(d[n] * m, -g[n], 100 - g[n]);
        /* 깨어 있던 만큼 쌓인 졸음은 자야 준다 */ if (!sl) d.tired = Math.max(d.tired, Math.min(100, awake * 0.045) - g.tired);
        ops.push(['bodies.need', b.k, d]);
        if (wet > 0) ops.push(['things.turn', b.k, { wet: -Math.min(wet, 0.0022 * m) }]);
        const ill = (g.hunger > 93 ? 0.03 : 0) + (g.thirst > 93 ? 0.05 : 0) + (g.tired > 98 ? 0.08 : 0),
          mend = b.sick > 0 ? (sl ? 0.04 : 0.014) * Math.max(0.25, 1.15 - 0.6 * press(g.thirst) - 0.45 * press(g.hunger) - 0.3 * press(g.cold)) : 0;
        if (ill || mend) ops.push(['bodies.ail', b.k, (ill - mend) * m]);
        ops.push(...gut);
        const q = b.hands?.act,
          still = !q || q.do === 'rest';
        if (!sl && still && things.pose(b.k) === 'lie' && g.tired > 26) ops.push(['bodies.sleep', b.k, t]);
        /* 다 잤다. 밝을수록 얕은 잠에서 깬다 */ if (sl && g.tired < 3 + 12 * light) ops.push(['bodies.wake', b.k, t]);
        submit(ops, b.k);
      }
    },
  };
};
