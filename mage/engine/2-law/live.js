// 몸이 산다. 60초마다 허기 · 목마름 · 졸림 · 때가 흐르고, 먹은 것이 삭고, 누워 쉬다 졸리면 잠든다. 추위와 젖음은 chill 과 wet 이 센다
// 셋보다 많은 함수를 제출하는 까닭: 한 몸 안에서 함께 도는 일이라 떼면 같은 몸을 여러 번 훑는다
export const needs = {
  read: ['things.at', 'things.pose', 'things.gut', 'things.kg', 'things.meal', 'things.mix', 'bodies.all', 'time.now', 'from.see'],
  submit: ['things.lose', 'bodies.need', 'bodies.ail', 'bodies.sleep', 'bodies.wake', 'bodies.sun'],
};
import { eyeOf } from '../0-kernel/arm.js';
import { drift, clock, wakes, dozes, shine } from '../0-kernel/sleep.js';
// 자다가도 깨는 만큼. 목이 타고, 볼일이 급하고, 허기져서. 추워서 깨는 것은 chill 이 센다. 잠정
const ROUSE = { thirst: 85, full: 85, hunger: 92 };
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
// 못 견디게 된 만큼. 18까지는 아무렇지 않다. 지금 엔진의 식
const press = (v) => (v <= 18 ? 0 : ((v - 18) / 82) * ((v - 18) / 82));
export const make = (read, submit, truth) => {
  const { things, bodies, time, from } = read;
  return {
    run: (T) => {
      const m = T / 60,
        t = time.now();
      for (const b of bodies.all()) {
        if (!b.alive) continue;
        const eaten = { hunger: 0, thirst: 0, full: 0, harm: 0 };
        /* 몸속의 것이 삭으며 기운이 된다. 마른 것 1kg이 네 시간쯤, 물은 한 시간. 물이 많이 든 것일수록 빨리 내려간다. 돌처럼 속이 없는 것과 벌써 다 빼 먹은 것은 안 삭는다. 잠정 */ const gut = things.gut(b.k).filter((o) => things.mix(o.kind).rows.length && !(o.s.spent >= 1)).map((o) => {
          const e = things.meal(o),
            each = things.kg(o.k) / o.n,
            n = Math.min(o.n, (0.0042 * (1 + (3 * e.L) / each) * m) / each);
          eaten.hunger += (e.kcal / truth.unit.kcal) * n;
          eaten.thirst += e.L * truth.unit.sip * n;
          eaten.full += each * 7 * n;
          eaten.harm += e.harm * n;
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
          ops = [];
        const d = {
          hunger: (sl ? 0.044 : 0.068 + 0.014 * act) * burn - eaten.hunger / m,
          thirst: (sl ? 0.036 : 0.088) * (0.45 + 0.55 * burn) - eaten.thirst / m,
          /* 고단함은 몸을 쓴 만큼 쌓이고, 앉거나 누워 쉬면 풀리고, 자면 더 빨리 풀린다. 잠정 */ tired: sl ? -0.172 : act ? 0.071 + 0.0006 * Math.max(0, b.age - 50) : things.pose(b.k) === 'stand' ? 0.02 : -0.05,
          sleepy: drift(b.g.sleepy, sl, b.age),
          dirt: sl ? 0 : act ? 0.09 : 0.03,
          full: (sl ? 0.03 : 0.085) + eaten.full / m,
        };
        for (const n in d) d[n] = cl(d[n] * m, -g[n], 100 - g[n]);
        ops.push(['bodies.need', b.k, d]);
        /* 감은 눈에는 빛이 안 든다 */ if (!sl) ops.push(['bodies.sun', b.k, shine(b.sun, h, from.see.lit(eyeOf(things.at(b.k, t).p, things.pose(b.k), b.tall), t), m)]);
        const ill = (g.hunger > 93 ? 0.03 : 0) + (g.thirst > 93 ? 0.05 : 0) + (g.sleepy > 98 ? 0.08 : 0),
          mend = b.sick > 0 ? (sl ? 0.04 : 0.014) * Math.max(0.25, 1.15 - 0.6 * press(g.thirst) - 0.45 * press(g.hunger) - 0.3 * press(g.cold)) : 0;
        if (ill || mend || eaten.harm) ops.push(['bodies.ail', b.k, (ill - mend) * m + eaten.harm]);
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
