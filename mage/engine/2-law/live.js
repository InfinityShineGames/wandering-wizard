// 몸이 산다. 60초마다 허기 · 목마름 · 졸림 · 추위 · 때가 흐르고, 먹은 것이 삭고, 누워 쉬다 졸리면 잠든다
// 셋보다 많은 함수를 제출하는 까닭: 한 몸 안에서 함께 도는 일이라 떼면 같은 몸을 여러 번 훑는다
export const needs = {
  read: ['things.of', 'things.at', 'things.pose', 'things.gut', 'things.kg', 'bodies.all', 'time.now', 'sky.light', 'sky.rain', 'sky.wind', 'from.covers', 'from.see'],
  submit: ['things.lose', 'things.turn', 'bodies.need', 'bodies.ail', 'bodies.sleep', 'bodies.wake', 'bodies.sun'],
};
import { eyeOf } from '../0-kernel/arm.js';
import { drift, clock, wakes, dozes, shine } from '../0-kernel/sleep.js';
// 자다가도 깨는 만큼. 목이 타고, 춥고, 볼일이 급하고, 허기져서. 잠정
const ROUSE = { thirst: 85, cold: 60, full: 85, hunger: 92 };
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
        /* 몸속의 것이 삭으며 기운이 된다. 1kg이 네 시간쯤, 물은 한 시간. 잠정 */ const gut = things.gut(b.k).filter((o) => truth.kinds[o.kind]?.eat).map((o) => {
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
          sl = !!b.asleep,
          h = (t % 86400) / 3600,
          beat = clock(b.key, h, b.sun),
          act = b.feet || (b.hands && b.hands.act.do !== 'rest') ? 1 : 0,
          g = b.g,
          p = things.at(b.k, t).p,
          lid = from.covers([p[0], p[1] + 1.2, p[2]]),
          light = sky.light(t),
          wet = things.of(b.k).s.wet ?? 0,
          air = 0.35 * (1 - lid) + 0.05 * sky.wind() * (1 - lid),
          sun = sky.rain() > 0 ? 0 : light * (1 - lid),
          cold = (0.03 + 0.05 * (1 - light)) * (air < 0.3 ? 0 : air) + wet * (0.18 + 0.1 * air) - (sl ? 0.12 : 0) - (act ? 0.14 : 0),
          ops = [];
        const d = {
          hunger: (sl ? 0.044 : 0.068 + 0.014 * act) * burn - eaten.hunger / m,
          thirst: (sl ? 0.036 : 0.088) * (0.45 + 0.55 * burn) - eaten.thirst / m,
          /* 고단함은 몸을 쓴 만큼 쌓이고, 앉거나 누워 쉬면 풀리고, 자면 더 빨리 풀린다. 잠정 */ tired: sl ? -0.172 : act ? 0.071 + 0.0006 * Math.max(0, b.age - 50) : things.pose(b.k) === 'stand' ? 0.02 : -0.05,
          sleepy: drift(b.g.sleepy, sl, b.age),
          cold: cold - 0.1 - 0.05 * sun,
          dirt: sl ? 0 : act ? 0.09 : 0.03,
          full: (sl ? 0.03 : 0.085) + eaten.full / m,
        };
        for (const n in d) d[n] = cl(d[n] * m, -g[n], 100 - g[n]);
        ops.push(['bodies.need', b.k, d]);
        /* 감은 눈에는 빛이 안 든다 */ if (!sl) ops.push(['bodies.sun', b.k, shine(b.sun, h, from.see.lit(eyeOf(p, things.pose(b.k), b.tall), t), m)]);
        if (wet > 0) ops.push(['things.turn', b.k, { wet: -Math.min(wet, 0.0022 * m) }, truth.why.dry]);
        const ill = (g.hunger > 93 ? 0.03 : 0) + (g.thirst > 93 ? 0.05 : 0) + (g.sleepy > 98 ? 0.08 : 0),
          mend = b.sick > 0 ? (sl ? 0.04 : 0.014) * Math.max(0.25, 1.15 - 0.6 * press(g.thirst) - 0.45 * press(g.hunger) - 0.3 * press(g.cold)) : 0;
        if (ill || mend) ops.push(['bodies.ail', b.k, (ill - mend) * m]);
        ops.push(...gut);
        const q = b.hands?.act,
          still = !q || q.do === 'rest';
        if (!sl && still && things.pose(b.k) === 'lie' && dozes(g.sleepy, beat)) ops.push(['bodies.sleep', b.k, t]);
        /* 견디기 어려워지는 때에도 깬다. 넘는 그 분에 한 번이다 */ const hard = Object.entries(ROUSE).some(([n, v]) => g[n] < v && g[n] + d[n] >= v);
        if (sl && (hard || wakes(g.sleepy, beat))) ops.push(['bodies.wake', b.k, t]);
        submit(ops, b.k);
      }
    },
  };
};
