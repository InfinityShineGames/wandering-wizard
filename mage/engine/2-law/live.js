// 몸이 산다. 60초마다 허기 · 목마름 · 졸림 · 때가 흐르고, 먹은 것이 삭고, 누워 쉬다 졸리면 잠든다. 추위와 젖음은 chill 과 wet 이 센다
// 셋보다 많은 함수를 제출하는 까닭: 한 몸 안에서 함께 도는 일이라 떼면 같은 몸을 여러 번 훑는다
export const needs = {
  read: ['things.of', 'things.at', 'things.pose', 'things.gut', 'things.kg', 'things.dry', 'things.load', 'things.meal', 'things.mix', 'bodies.all', 'time.now', 'from.see', 'from.under'],
  submit: ['things.lose', 'things.gain', 'things.turn', 'bodies.need', 'bodies.ail', 'bodies.sleep', 'bodies.wake', 'bodies.sun'],
};
import { eyeOf } from '../0-kernel/arm.js';
import { drift, clock, wakes, dozes, shine } from '../0-kernel/sleep.js';
import { eases } from '../0-kernel/drape.js';
import { passes, size } from '../0-kernel/gut.js';
// 자다가도 깨는 만큼. 목이 타고, 볼일이 급하고, 허기지고, 배겨서. 추워서 깨는 것은 chill 이 센다. 잠정
const ROUSE = { thirst: 85, full: 85, hunger: 92, sore: 60 },
  /* 핏줄이 막히는 누름을 넘은 만큼 한 시간에 배기는 만큼. 앉은 널에서 두 시간이면 자리를 고쳐 앉는다 · 움직이거나 무른 데 누우면 한 분에 풀리는 만큼 · 추우면 잠이 이만큼까지 얕다. 잠정 */ ACHE = 25,
  EASE = { act: 1, soft: 0.25 },
  SHALLOW = 0.4,
  /* 나올 때는 반쯤 삭아 있다 */ HALF = 0.5,
  /* 배에 이만큼도 안 남으면 마저 내려간다(kg) */ CRUMB = 0.001;
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
// 못 견디게 된 만큼. 18까지는 아무렇지 않다. 지금 엔진의 식
const press = (v) => (v <= 18 ? 0 : ((v - 18) / 82) * ((v - 18) / 82));
export const make = (read, submit, truth) => {
  const { things, bodies, time, from } = read;
  // 바닥이 몸을 얼마나 고르게 받치나. 1이면 어디도 안 배긴다. 앉거나 눕지 않았거나 남에게 들렸으면 1
  const rests = (k) => {
    const s = things.of(k).shape?.[0],
      u = (s?.pose === 'lie' || s?.pose === 'sit') && from.under.of(k);
    return u ? eases({ kg: things.load(k), r: s.r, long: Math.abs(s.rod[1][2] - s.rod[0][2]), share: u.share, soft: u.soft }) : 1;
  };
  return {
    run: (T) => {
      const m = T / 60,
        t = time.now();
      for (const b of bodies.all()) {
        if (!b.alive) continue;
        const eaten = { hunger: 0, thirst: 0, full: 0, harm: 0 },
          gut = [];
        const kg = things.kg(b.k),
          /* 몸무게의 4분의 3제곱에 견준 하루의 필요. 60kg이 1 */ r = kg / 60,
          burn = Math.sqrt(r * Math.sqrt(r)) * Math.max(0.8, 1 - 0.005 * Math.max(0, b.age - 50)),
          sl = !!b.asleep,
          h = (t % 86400) / 3600,
          beat = clock(b.key, h, b.sun),
          act = b.feet || (b.hands && b.hands.act.do !== 'rest') ? 1 : 0,
          g = b.g,
          /* 바닥이 받치는 만큼 풀린다. 배기면 얕게 자고 덜 풀린다. 떨면서도 얕게 잔다 */ e = rests(b.k),
          ease = Math.min(1, e),
          deep = ease * (1 - SHALLOW * cl((g.cold - 20) / 60, 0, 1)),
          ops = [],
          /* 배에 든 것이 내려간다. 삭는 것은 기운과 물이 되고, 남는 것은 나갈 데로 간다 */ In = things.gut(b.k).filter((o) => !(o.s.spent >= 1)).map((o) => ({ o, e: things.meal({ ...o, s: { ...o.s, spent: 0 } }) }));
        passes(In.map(({ o, e }) => ({ water: Math.min(1, e.L / (things.kg(o.k) / o.n)), kcal: e.kcal * o.n })), size(things.dry(b.k))).forEach((v, i) => {
          const { o, e } = In[i],
            f = Math.min(1, v * m),
            each = things.kg(o.k) / o.n,
            n = o.n * each * (1 - f) < CRUMB ? o.n : o.n * f,
            /* 안 삭고 남는 몫 */ left = Math.min(1, e.left / each);
          eaten.harm += e.harm * n;
          eaten.full += each * 7 * n;
          if (!(e.kcal > 0) && left >= 1) return void gut.push(['things.turn', o.k, { spent: Math.min(1 - (o.s.spent ?? 0), n / o.n) }]);
          eaten.hunger += (e.kcal / truth.unit.kcal) * n;
          eaten.thirst += e.L * truth.unit.sip * n;
          if (truth.dung && left > 0) gut.push(['things.lose', o.k, n * left, o.at], ['things.gain', { kind: truth.dung, n: (n * left * each) / (1 - HALF * things.mix(truth.dung).wanes), s: { spent: 1, rot: HALF } }, { gut: b.k }]);
          const rest = truth.dung ? n * (1 - left) : n;
          if (rest > 1e-12) gut.push(['things.lose', o.k, rest, o.at, truth.why.body]);
        });
        const d = {
          hunger: (sl ? 0.044 : 0.068 + 0.014 * act) * burn - eaten.hunger / m,
          thirst: (sl ? 0.036 : 0.088) * (0.45 + 0.55 * burn) - eaten.thirst / m,
          /* 고단함은 몸을 쓴 만큼 쌓이고, 앉거나 누워 쉬면 풀리고, 자면 더 빨리 풀린다. 널 의자에서 0.05, 무른 자리에서 0.09. 잠정 */ tired: sl ? -0.172 * deep : act ? 0.071 + 0.0006 * Math.max(0, b.age - 50) : things.pose(b.k) === 'stand' ? 0.02 : -0.09 * ease,
          sleepy: drift(b.g.sleepy, sl, b.age) * (sl ? deep : 1),
          sore: e < 1 && !b.feet ? (ACHE / 60) * (1 / e - 1) : act ? -EASE.act : -EASE.soft,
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
