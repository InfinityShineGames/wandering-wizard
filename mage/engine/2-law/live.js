// 몸이 산다. 60초마다 허기 · 목마름 · 졸림 · 때가 흐르고, 먹은 것이 삭고, 누워 쉬다 졸리면 잠든다. 추위와 젖음은 chill 과 wet 이 센다
// 셋보다 많은 함수를 제출하는 까닭: 한 몸 안에서 함께 도는 일이라 떼면 같은 몸을 여러 번 훑는다
export const needs = {
  read: ['things.of', 'things.at', 'things.pose', 'things.gut', 'things.kg', 'things.dry', 'things.load', 'things.meal', 'things.mix', 'bodies.all', 'bodies.meat', 'time.now', 'from.see', 'from.under', 'from.flesh', 'from.blood'],
  submit: ['things.move', 'things.lose', 'things.gain', 'things.turn', 'bodies.need', 'bodies.heats', 'bodies.ail', 'bodies.sleep', 'bodies.wake', 'bodies.sun'],
};
import { eyeOf } from '../0-kernel/arm.js';
import { drift, clock, wakes, dozes, shine, stir } from '../0-kernel/sleep.js';
import { eases } from '../0-kernel/drape.js';
import { lives } from '../0-kernel/flesh.js';
import { sum } from '../0-kernel/heat.js';
import { HUMUS, STOOL } from '../0-kernel/stuff.js';
import { bears, costs, HELD, rests as idle, shakes } from '../0-kernel/toil.js';
import { passes, size, TURNED } from '../0-kernel/gut.js';
const /* 핏줄이 막히는 누름을 넘은 만큼 한 시간에 배기는 만큼. 앉은 널에서 두 시간이면 자리를 고쳐 앉는다 · 움직이거나 무른 데 누우면 한 분에 풀리는 만큼 · 추우면 잠이 이만큼까지 얕다. 잠정 */ ACHE = 25,
  EASE = { act: 1, soft: 0.25 },
  SHALLOW = 0.4,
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
        const me = from.flesh.now(b.k),
          { kg } = me,
          L = from.flesh.lives(),
          sl = !!b.asleep,
          h = (t % 86400) / 3600,
          beat = clock(b.key, h, b.sun),
          act = b.feet || (b.hands && b.hands.act.do !== 'rest') ? 1 : 0,
          g = b.g,
          /* 바닥이 받치는 만큼 풀린다. 배기면 얕게 자고 덜 풀린다. 떨면서도 얕게 잔다 */ e = rests(b.k),
          ease = Math.min(1, e),
          deep = ease * (1 - SHALLOW * cl((g.cold - 20) / 60, 0, 1)),
          gut = [],
          /* 이 한 분에 삭은 것 */ got = { kcal: 0, meat: 0, dross: 0, water: 0 },
          rest = {},
          /* 배에서 몸으로 넘어온 무게(kg) */ came = [],
          /* 배에 든 것이 내려간다. 삭는 것은 몸이 되고, 안 삭는 것은 나갈 데로 간다 */ In = things.gut(b.k).filter((o) => !o.at.low).map((o) => ({ o, e: things.meal({ ...o, s: { ...o.s, spent: 0 } }) }));
        let harm = 0;
        passes(In.map(({ o, e }) => ({ water: Math.min(1, e.L / (things.kg(o.k) / o.n)), kcal: e.kcal * o.n })), size(kg)).forEach((v, i) => {
          const { o, e } = In[i],
            f = Math.min(1, v * m),
            each = things.kg(o.k) / o.n,
            n = o.n * each * (1 - f) < CRUMB ? o.n : o.n * f,
            left = Object.values(e.rest).sort((a, b) => a - b).reduce((s, v) => s + v, 0);
          /* 독은 몸의 물에 퍼진다. 같은 만큼이면 물이 적은 몸이 더 앓고, 무엇에 얼마나 약한지는 그 살이 말한다 */ for (const j in L.harms) harm += (L.harms[j] * n * (e.dose[j] ?? 0)) / me.A.water;
          harm += (L.sours * n * e.taint) / me.A.water;
          /* 기운도 물도 못 내는 것은 그대로 지나간다. 다 내려간 것은 볼일로 모인다 */ if (!(e.kcal > 0) && (left > 0 || !things.mix(o).rows.length)) return void gut.push(...((o.s.spent ?? 0) + n / o.n < 1 ? [['things.turn', o.k, { spent: n / o.n }]] : [['things.turn', o.k, { spent: -(o.s.spent ?? 0) }], ['things.move', o.k, o.n, o.at, { gut: b.k, low: 1 }]]));
          got.kcal += e.kcal * n;
          got.meat += e.meat * n;
          got.dross += e.nitrogen * n * L.urea;
          got.water += e.L * n;
          came.push(each * n);
          for (const j in e.rest) rest[j] = (rest[j] ?? 0) + e.rest[j] * n;
          gut.push(['things.lose', o.k, n, o.at]);
        });
        /* 서서 버티는 것과 진 짐, 손에 든 채 버티는 것. 걷고 치고 드는 데 드는 것은 그것을 하는 법칙이 저마다 센다 */ const stands = !sl && things.pose(b.k) === 'stand' && !things.of(b.k).at.back && !things.of(b.k).at.hand,
          up = costs({ J: ((stands ? bears(kg, Math.max(0, things.load(b.k) - kg - b.arm.kg)) : 0) + HELD * b.arm.kg) * T }, b),
          /* 이 한 분에 태운 것은 하나다(J): 가만히 있어도 드는 것 · 버티는 것 · 떠는 것 · 걷고 치고 든 것. 배고픔과 몸의 열이 함께 여기서 나온다 */ base = idle(kg, sl, b.age),
          J = (base + shakes(base, g.cold)) * T + up.burn + b.burn.J,
          /* 떠서 버티는 몸은 쉬는 것이 아니다 */ rested = sl || things.pose(b.k) === 'stand' || act || b.burn.J > 0 ? 0 : 1;
        const d = {
          /* 고단함은 태운 만큼 쌓이고, 앉거나 누워 쉬면 풀리고, 자면 더 빨리 풀린다. 널 의자에서 0.05, 무른 자리에서 0.09. 잠정 */ tired: sl ? -0.172 * deep : up.tired / m - 0.09 * ease * rested,
          sleepy: drift(b.g.sleepy, sl, b.age) * (sl ? deep : 1),
          sore: e < 1 && !b.feet ? (ACHE / 60) * (1 / e - 1) : act ? -EASE.act : -EASE.soft,
          dirt: sl ? 0 : act ? 0.09 : 0.03,
        };
        for (const n in d) d[n] = cl(d[n] * m, -g[n], 100 - g[n]);
        /* 삭은 것은 몸이 되고, 태운 것은 숨으로, 남는 물과 찌꺼기는 똥오줌으로 간다. 들고 난 무게가 맞는다 */ const solid = sum(Object.values(rest)),
          /* 똥의 넷에 셋은 물이다. 그 물은 함께 내려온 물에서 남는다. 마르게 먹으면 마른 똥이다 */ soak = Math.min((STOOL - 1) * solid, got.water),
          { D, waste, air } = lives(me.A, J, { ...got, water: got.water - soak }, bodies.meat(b.k) ?? me.A.meat, kg, T, L),
          out = solid + soak + waste.dross + waste.water,
          of = { ...rest };
        of[L.sap] = (of[L.sap] ?? 0) + soak + waste.water;
        of[L.dross] = (of[L.dross] ?? 0) + waste.dross;
        const now = { [L.sap]: D.water + air, [L.fuel]: D.fuel, [L.store]: D.store, [L.meat]: D.meat },
          /* 숨이 되어 나간 것 */ breath = sum([...came]) - out - sum(Object.values(now)),
          /* 숨으로 나갈 것도 한 번은 몸에 든다 */ ops = [['bodies.need', b.k, d], ['bodies.heats', b.k, (J - b.burn.out) / T], ...gut];
        /* 뱃속에서 반쯤 삭은 것은 삭은 만큼 가볍다. 무게가 맞게 되돌려 적는다 */ for (const n in of) if (truth.stuff[n].feeds > 0) of[n] /= 1 - TURNED * (1 - HUMUS);
        const all = sum(Object.values(of));
        if (out > 1e-9) ops.push(['things.gain', { kind: truth.dung, n: all, s: { ...(all > out + 1e-12 ? { rot: TURNED } : {}), heat: from.blood.now(b.k).T[1] }, of: Object.fromEntries(Object.entries(of).map(([n, v]) => [n, v / all])) }, { gut: b.k, low: 1 }]);
        ops.push(['things.turn', b.k, { of: { ...now, [L.sap]: now[L.sap] + breath } }], ['things.turn', b.k, { of: { [L.sap]: -breath } }, truth.why.body], ['things.turn', b.k, { of: { [L.sap]: -air } }, truth.why.air]);
        /* 감은 눈에는 빛이 안 든다 */ if (!sl) ops.push(['bodies.sun', b.k, shine(b.sun, h, from.see.lit(eyeOf(things.at(b.k, t).p, things.pose(b.k), b.tall), t), m)]);
        const ill = g.sleepy > 98 ? 0.08 : 0,
          mend = b.sick > 0 ? (sl ? 0.04 : 0.014) * Math.max(0.25, 1.15 - 0.6 * press(g.thirst) - 0.45 * press(g.hunger) - 0.3 * press(g.cold)) : 0;
        if (ill || mend || harm) ops.push(['bodies.ail', b.k, (ill - mend) * m + harm]);
        /* 참을 수 있는 만큼을 넘으면 저절로 나온다 */ if (g.full >= 100) ops.push(...from.flesh.voids(b.k));
        const q = b.hands?.act;
        if (!sl && (!q || q.do === 'rest') && things.pose(b.k) === 'lie' && dozes(g.sleepy, beat, stir(g))) ops.push(['bodies.sleep', b.k, t]);
        if (sl && wakes(g.sleepy, beat, stir(g))) ops.push(['bodies.wake', b.k, t]);
        submit(ops, b.k);
      }
    },
  };
};
