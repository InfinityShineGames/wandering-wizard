// 몸이 산다. 60초마다 허기 · 목마름 · 졸림이 흐르고, 먹은 것이 삭고, 누워 쉬다 졸리면 잠든다. 추위와 젖음은 chill 과 wet 이 센다
// 셋보다 많은 함수를 제출하는 까닭: 한 몸 안에서 함께 도는 일이라 떼면 같은 몸을 여러 번 훑는다
export const needs = {
  read: ['things.of', 'things.at', 'things.pose', 'things.gut', 'things.apart', 'things.kg', 'things.dry', 'things.load', 'things.meal', 'things.mix', 'things.own', 'things.damp', 'things.form', 'bodies.all', 'bodies.of', 'bodies.meat', 'time.now', 'from.see', 'from.under', 'from.flesh', 'from.blood', 'from.feels'],
  submit: ['things.move', 'things.lose', 'things.gain', 'things.turn', 'bodies.need', 'bodies.heats', 'bodies.ail', 'bodies.sleep', 'bodies.sun', 'bodies.note'],
};
import { eyeOf } from '../0-kernel/arm.js';
import { boxOf } from '../0-kernel/shape.js';
import { legs } from '../0-kernel/body.js';
import { drift, clock, dozes, shine } from '../0-kernel/sleep.js';
import { press } from '../0-kernel/press.js';
import { eases } from '../0-kernel/drape.js';
import { lives } from '../0-kernel/flesh.js';
import { sum } from '../0-kernel/heat.js';
import { free, STOOL } from '../0-kernel/stuff.js';
import { bears, costs, HELD, KCAL, rests as idle, shakes } from '../0-kernel/toil.js';
import { brews, COLON, passes, size } from '../0-kernel/gut.js';
const /* 핏줄이 막히는 누름을 넘은 만큼 한 시간에 배기는 만큼. 앉은 널에서 두 시간이면 자리를 고쳐 앉는다 · 움직이거나 안 눌리면 배긴 것의 이 몫이 한 분에 풀린다 · 추우면 잠이 이만큼까지 얕다. 잠정 */ ACHE = 25,
  EASE = { act: 0.025, lying: 0.00625 },
  /* 누운 몸은 뒤척인다: 등 · 왼쪽 · 오른쪽 · 배 가운데 하나만 눌리고 나머지는 그동안 풀린다. 자는 어른은 한 시간에 두 번쯤 돌아눕는다(1.86 ~ 2.40번) */ SIDES = 4,
  SHALLOW = 0.4,
  /* 볼일이 몸을 떠난 것 하나. 손의 일이 끝났을 때 적히는 것(3-run/clock.js)과 같은 꼴이다 */ LETS = { act: { do: 'part', how: 'drop', what: { gut: 1 } }, do: 'part', how: 'drop', sec: 0, moved: 0, got: [], left: [] },
  /* 배에 이만큼도 안 남으면 마저 내려간다(kg) */ CRUMB = 0.001;
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
export const make = (read, submit, truth) => {
  const { things, bodies, time, from } = read;
  // 몸통을 다리로 들고 있나. 몸의 모양에서 나온다
  const stood = (k) => legs(things.form(k).parts[0], bodies.of(k).tall) > 0;
  // 바닥이 몸통을 얼마나 고르게 받치나. 1이면 어디도 안 배긴다. 몸통이 다리 위에 있거나, 물이나 남이 들고 있어 바닥에 안 닿으면 1
  const rests = (k) => {
    const s = things.of(k).shape?.[0],
      u = !stood(k) && ((w) => w && things.at(k, time.now()).p[1] < w.y + 0.06 && w)(from.under.of(k));
    return u ? eases({ kg: things.load(k), r: s.r, long: Math.abs(s.rod[1][2] - s.rod[0][2]), share: u.share, sink: u.sink }) : 1;
  };
  // 쪼개지지 않는 것(돌, 쇠)이 지나간 몫을 적다가 다 지나면 통째로 다음 데로 간다
  const slides = (o, part, k, low) => ((o.s.spent ?? 0) + part < 1 ? [['things.turn', o.k, { spent: part }]] : [['things.turn', o.k, { spent: -(o.s.spent ?? 0) }], ['things.move', o.k, o.n, o.at, { gut: k, low }]]);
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
          /* 한 데가 눌려 있는 때의 몫. 긴 옆으로 닿은 몸은 굴러 딴 데를 대지만, 끝으로 닿은 몸은 돌아도 같은 데가 눌린다 */ part = ((s) => 1 - ((1 - 1 / SIDES) * Math.abs(s.rod[1][2] - s.rod[0][2])) / 2 / boxOf(s).h[1])(things.form(b.k).parts[0]),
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
          /* 기운도 물도 못 내는 것은 그대로 지나간다. 다 내려간 것은 볼일로 모인다 */ if (!(e.kcal > 0) && (left > 0 || !things.mix(o).rows.length)) return void gut.push(...slides(o, n / o.n, b.k, 2));
          got.kcal += e.kcal * n;
          got.meat += e.meat * n;
          got.dross += e.nitrogen * n * L.urea;
          got.water += e.L * n;
          came.push(each * n);
          for (const j in e.rest) rest[j] = (rest[j] ?? 0) + e.rest[j] * n;
          gut.push(['things.lose', o.k, n, o.at]);
        });
        /* 안 삭은 것은 큰창자를 지나며 균에게 삭고, 준 만큼 남는 물은 몸이 도로 빨아들인다. 똥은 이어져 조금씩 곧은창자로 내려온다 */ let sucked = 0;
        /* 큰창자의 것이 삭고, 그다음 내려가고, 그다음에 배에서 새것이 온다. 새것과 먼저 섞이면 앞의 양으로 잰 몫이 딴 양에 걸리고, 섞여 없어진 것을 옮기려다 세계가 선다 */ const low = [],
          down = [];
        for (const o of things.gut(b.k).filter((o) => o.at.low)) {
          const x = things.mix(o),
            u = o.n * things.form(o.k).kg * (1 - (o.s.burnt ?? 0)),
            wet = things.own(o.k);
          if (x.food > 0) {
            const q = brews(x, o.s, u, from.blood.now(b.k).T[1], free(x, things.damp(o.k)), T),
              dry = Math.max(0, wet - (STOOL - 1) * (things.kg(o.k) - wet - q.ate));
            low.push(['things.turn', o.k, { rot: q.rot, clean: q.clean, ...(dry > 0 ? { sere: dry / (u * x.sap) } : {}) }]);
            came.push(q.ate, dry);
            got.kcal += q.J / KCAL;
            sucked += dry;
          }
          if (o.at.low === 2) down.push(...((n) => (n > 0 ? [['things.move', o.k, n, o.at, { gut: b.k, low: 1 }]] : slides(o, T / COLON, b.k, 1)))(things.apart(o.k, o.n * Math.min(1, T / COLON))));
        }
        gut.unshift(...low, ...down);
        /* 서서 버티는 것과 진 짐, 손에 든 채 버티는 것. 걷고 치고 드는 데 드는 것은 그것을 하는 법칙이 저마다 센다 */ const stands = !sl && stood(b.k) && !things.of(b.k).at.back && !things.of(b.k).at.hand,
          up = costs({ J: ((stands ? bears(kg, Math.max(0, things.load(b.k) - kg - b.arm.kg)) : 0) + HELD * b.arm.kg) * T }, b),
          /* 이 한 분에 태운 것은 하나다(J): 가만히 있어도 드는 것 · 버티는 것 · 떠는 것 · 걷고 치고 든 것. 배고픔과 몸의 열이 함께 여기서 나온다 */ base = idle(kg, sl, b.age),
          J = (base + shakes(base, g.cold)) * T + up.burn + b.burn.J,
          /* 가만히 있을 때보다 더 태운 몫. 곱절이면 1 */ more = (up.burn + b.burn.J) / (base * T),
          /* 쉬는 몫: 더 태운 만큼 덜 쉰다. 떠서 버티는 몸은 엎드려 있어도 쉬는 것이 아니다 */ rested = sl || stood(b.k) || act ? 0 : Math.max(0, 1 - more);
        const d = {
          /* 고단함은 태운 만큼 쌓이고, 앉거나 누워 쉬면 풀리고, 자면 더 빨리 풀린다. 널 의자에서 0.05, 무른 자리에서 0.09. 잠정 */ tired: sl ? -0.172 * deep : up.tired / m - 0.09 * ease * rested,
          sleepy: drift(b.g.sleepy, sl, b.age) * (sl ? deep : 1),
          sore: e < 1 && !b.feet ? part * (ACHE / 60) * (1 / e - 1) - (1 - part) * EASE.lying * g.sore : -g.sore * (act ? EASE.act : EASE.lying),
        };
        for (const n in d) d[n] = cl(d[n] * m, -g[n], 100 - g[n]);
        /* 삭은 것은 몸이 되고, 태운 것은 숨으로, 남는 물과 찌꺼기는 오줌으로, 안 삭은 것은 똥으로 간다. 들고 난 무게가 맞는다 */ const solid = sum(Object.values(rest)),
          /* 똥의 넷에 셋은 물이다. 그 물은 함께 내려온 물에서 남는다. 마르게 먹으면 마른 똥이다 */ soak = Math.min((STOOL - 1) * solid, got.water),
          { D, waste, air } = lives(me.A, J, { ...got, water: got.water - soak + sucked }, bodies.meat(b.k) ?? me.A.meat, kg, T, L),
          out = solid + soak + waste.dross + waste.water,
          of = { ...rest };
        of[L.sap] = (of[L.sap] ?? 0) + soak;
        const now = { [L.sap]: D.water + air, [L.fuel]: D.fuel, [L.store]: D.store, [L.meat]: D.meat },
          /* 숨이 되어 나간 것 */ breath = sum([...came]) - out - sum(Object.values(now)),
          /* 숨으로 나갈 것도 한 번은 몸에 든다 */ ops = [['bodies.need', b.k, d], ['bodies.heats', b.k, (J - b.burn.out) / T], ...gut];
        /* 두 길로 나간다: 장을 지나 남은 것과 그 물, 콩팥이 거른 물과 거기 녹은 찌꺼기 */ const lets = (kind, of, low) => {
          const all = sum(Object.values(of));
          if (all > 1e-9) ops.push(['things.gain', { kind, n: all, s: { heat: from.blood.now(b.k).T[1] }, of: Object.fromEntries(Object.entries(of).map(([n, v]) => [n, v / all])) }, { gut: b.k, low }]);
        };
        lets(truth.dung, of, 2);
        lets(truth.urine, { [L.sap]: waste.water, ...(waste.dross > 0 ? { [L.dross]: waste.dross } : {}) }, 1);
        ops.push(['things.turn', b.k, { of: { ...now, [L.sap]: now[L.sap] + breath } }], ['things.turn', b.k, { of: { [L.sap]: -breath } }, truth.why.body], ['things.turn', b.k, { of: { [L.sap]: -air } }, truth.why.air]);
        const foot = things.at(b.k, t).p,
          eye = eyeOf(foot, things.pose(b.k), b.tall),
          light = sl ? 0 : from.see.lit(eye, t);
        /* 감은 눈에는 빛이 안 든다 */ if (!sl) ops.push(['bodies.sun', b.k, shine(b.sun, h, light, m)]);
        const ill = g.sleepy > 98 ? 0.08 : 0,
          mend = b.sick > 0 ? (sl ? 0.04 : 0.014) * Math.max(0.25, 1.15 - (0.6 * press(g.thirst) + 0.45 * press(g.hunger) + 0.3 * press(g.cold)) / 100) : 0;
        if (ill || mend || harm) ops.push(['bodies.ail', b.k, (ill - mend) * m + harm]);
        /* 잠은 고르는 것이 아니라 드는 것이다. 어떤 자세로 무엇을 하고 있었든 졸음이 이기면 든다. 깨어 있게 하는 것은 모자라고 상하고 닿은 만큼과, 가만히 있을 때보다 더 태운 만큼(곱절이면 끝까지 찬 느낌 하나) */ const stir = from.feels.stir(b.k) + 100 * more;
        if (!sl && dozes(g.sleepy, beat, stir, light, (eye[1] - foot[1]) / b.tall)) ops.push(['bodies.sleep', b.k, t]);
        submit(ops, b.k);
        /* 이 한 분에 내려온 것까지 나오므로 삭은 것을 먼저 받고 센다. 참을 수 있는 만큼을 넘으면 저절로 나온다. 제가 놓았을 때와 똑같이 겪는다. 안 건네면 가벼워진 것을 딴 것의 덕으로 여긴다 */ if (g.full >= 100) submit([...from.flesh.voids(b.k), ['bodies.note', b.k, { ...LETS, at: foot.map((v) => Math.round(v * 1000) / 1000) }]], b.k);
      }
    },
  };
};
