// 몸이 산다. 60초마다 허기 · 목마름 · 졸림 · 때가 흐르고, 먹은 것이 삭고, 누워 쉬다 졸리면 잠든다. 추위와 젖음은 chill 과 wet 이 센다
// 셋보다 많은 함수를 제출하는 까닭: 한 몸 안에서 함께 도는 일이라 떼면 같은 몸을 여러 번 훑는다
export const needs = {
  read: ['things.of', 'things.at', 'things.pose', 'things.gut', 'things.kg', 'things.dry', 'things.load', 'things.meal', 'things.mix', 'bodies.all', 'time.now', 'from.see', 'from.under', 'from.feels'],
  submit: ['things.lose', 'things.gain', 'things.turn', 'bodies.need', 'bodies.heats', 'bodies.ail', 'bodies.sleep', 'bodies.sun'],
};
import { eyeOf } from '../0-kernel/arm.js';
import { drift, clock, dozes, shine } from '../0-kernel/sleep.js';
import { press } from '../0-kernel/press.js';
import { eases } from '../0-kernel/drape.js';
import { points } from '../0-kernel/body.js';
import { idles, bears, costs, drains, HELD, KCAL, rests as idle, shakes } from '../0-kernel/toil.js';
import { passes, size } from '../0-kernel/gut.js';
const /* 핏줄이 막히는 누름을 넘은 만큼 한 시간에 배기는 만큼. 앉은 널에서 두 시간이면 자리를 고쳐 앉는다 · 움직이거나 안 눌리면 배긴 것의 이 몫이 한 분에 풀린다 · 추우면 잠이 이만큼까지 얕다. 잠정 */ ACHE = 25,
  EASE = { act: 0.025, soft: 0.00625 },
  /* 누운 몸은 뒤척인다: 등 · 왼쪽 · 오른쪽 · 배 가운데 하나만 눌리고 나머지는 그동안 풀린다. 자는 어른은 한 시간에 두 번쯤 돌아눕는다(1.86 ~ 2.40번) */ SIDES = 4,
  SHALLOW = 0.4,
  /* 나올 때는 반쯤 삭아 있다 */ HALF = 0.5,
  /* 배에 이만큼도 안 남으면 마저 내려간다(kg) */ CRUMB = 0.001;
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
export const make = (read, submit, truth) => {
  const { things, bodies, time, from } = read;
  // 바닥이 몸을 얼마나 고르게 받치나. 1이면 어디도 안 배긴다. 앉거나 눕지 않았거나 남에게 들렸으면 1
  const rests = (k) => {
    const s = things.of(k).shape?.[0],
      u = (s?.pose === 'lie' || s?.pose === 'sit') && from.under.of(k);
    return u ? eases({ kg: things.load(k), r: s.r, long: Math.abs(s.rod[1][2] - s.rod[0][2]), share: u.share, sink: u.sink }) : 1;
  };
  return {
    run: (T) => {
      const m = T / 60,
        t = time.now();
      for (const b of bodies.all()) {
        if (!b.alive) continue;
        const P = points(things.dry(b.k)),
          eaten = { hunger: 0, thirst: 0, full: 0, harm: 0 },
          gut = [];
        const kg = things.dry(b.k),
          sl = !!b.asleep,
          /* 가만히 있어도 태우는 것(한 시간의 kcal). 60kg 어른이 자면 62.7 */ still = idles(kg, sl, b.age),
          h = (t % 86400) / 3600,
          beat = clock(b.key, h, b.sun),
          act = b.feet || (b.hands && b.hands.act.do !== 'rest') ? 1 : 0,
          g = b.g,
          /* 바닥이 받치는 만큼 풀린다. 배기면 얕게 자고 덜 풀린다. 떨면서도 얕게 잔다 */ e = rests(b.k),
          ease = Math.min(1, e),
          /* 한 데가 눌려 있는 때의 몫 */ part = things.pose(b.k) === 'lie' ? 1 / SIDES : 1,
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
          eaten.full += each * P.waste * n;
          if (!(e.kcal > 0) && left >= 1) return void gut.push(['things.turn', o.k, { spent: Math.min(1 - (o.s.spent ?? 0), n / o.n) }]);
          eaten.hunger += e.kcal * P.kcal * n;
          eaten.thirst += e.L * P.L * n;
          if (truth.dung && left > 0) gut.push(['things.lose', o.k, n * left, o.at], ['things.gain', { kind: truth.dung, n: (n * left * each) / (1 - HALF * things.mix(truth.dung).wanes), s: { heat: o.s.heat, spent: 1, rot: HALF } }, { gut: b.k }]);
          const rest = truth.dung ? n * (1 - left) : n;
          /* 위에서 다 없어졌으면 더 뺄 것이 없다 */ if (rest > 1e-9) gut.push(['things.lose', o.k, rest, o.at, truth.why.body]);
        });
        /* 서서 버티는 것과 진 짐, 손에 든 채 버티는 것. 걷고 치고 드는 데 드는 것은 그것을 하는 법칙이 저마다 센다 */ const stands = !sl && things.pose(b.k) === 'stand' && !things.of(b.k).at.back && !things.of(b.k).at.hand,
          up = costs({ J: ((stands ? bears(kg, Math.max(0, things.load(b.k) - kg - b.arm.kg)) : 0) + HELD * b.arm.kg) * T }, b),
          /* 이 한 분에 태운 것은 하나다(J): 가만히 있어도 드는 것 · 버티는 것 · 떠는 것 · 걷고 치고 든 것. 허기와 몸의 열이 함께 여기서 나온다 */ base = idle(kg, sl, b.age),
          J = (base + shakes(base, g.cold)) * T + up.burn + b.burn.J,
          /* 가만히 있을 때보다 더 태운 몫. 곱절이면 1 */ more = (up.burn + b.burn.J) / (base * T),
          /* 쉬는 몫: 더 태운 만큼 덜 쉰다. 떠서 버티는 몸은 엎드려 있어도 쉬는 것이 아니다 */ rest = sl || things.pose(b.k) === 'stand' || act ? 0 : Math.max(0, 1 - more);
        const d = {
          hunger: ((J / KCAL) * P.kcal - eaten.hunger) / m,
          thirst: (still / 60) * drains(sl) * P.L - eaten.thirst / m,
          /* 고단함은 태운 만큼 쌓이고, 앉거나 누워 쉬면 풀리고, 자면 더 빨리 풀린다. 널 의자에서 0.05, 무른 자리에서 0.09. 잠정 */ tired: sl ? -0.172 * deep : up.tired / m - 0.09 * ease * rest,
          sleepy: drift(b.g.sleepy, sl, b.age) * (sl ? deep : 1),
          sore: e < 1 && !b.feet ? part * (ACHE / 60) * (1 / e - 1) - (1 - part) * EASE.soft * g.sore : -g.sore * (act ? EASE.act : EASE.soft),
          dirt: sl ? 0 : act ? 0.09 : 0.03,
          full: (still / 60) * (sl ? 0.0041 : 0.0093) * P.waste + eaten.full / m,
        };
        for (const n in d) d[n] = cl(d[n] * m, -g[n], 100 - g[n]);
        ops.push(['bodies.need', b.k, d], ['bodies.heats', b.k, (J - b.burn.out) / T]);
        const foot = things.at(b.k, t).p,
          eye = eyeOf(foot, things.pose(b.k), b.tall),
          light = sl ? 0 : from.see.lit(eye, t);
        /* 감은 눈에는 빛이 안 든다 */ if (!sl) ops.push(['bodies.sun', b.k, shine(b.sun, h, light, m)]);
        const ill = (g.hunger > 93 ? 0.03 : 0) + (g.thirst > 93 ? 0.05 : 0) + (g.sleepy > 98 ? 0.08 : 0),
          mend = b.sick > 0 ? (sl ? 0.04 : 0.014) * Math.max(0.25, 1.15 - (0.6 * press(g.thirst) + 0.45 * press(g.hunger) + 0.3 * press(g.cold)) / 100) : 0;
        if (ill || mend || eaten.harm) ops.push(['bodies.ail', b.k, (ill - mend) * m + eaten.harm]);
        ops.push(...gut);
        /* 잠은 고르는 것이 아니라 드는 것이다. 어떤 자세로 무엇을 하고 있었든 졸음이 이기면 든다. 깨어 있게 하는 것은 모자라고 상하고 닿은 만큼과, 가만히 있을 때보다 더 태운 만큼(곱절이면 끝까지 찬 느낌 하나) */ const stir = from.feels.stir(b.k) + 100 * more;
        if (!sl && dozes(g.sleepy, beat, stir, light, (eye[1] - foot[1]) / b.tall)) ops.push(['bodies.sleep', b.k, t]);
        submit(ops, b.k);
      }
    },
  };
};
