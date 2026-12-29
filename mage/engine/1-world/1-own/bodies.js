// 사람과 짐승의 몸만의 값과 하고 있는 몸짓. 자리와 자세와 젖음은 things 에 있다. 뜻도 기억도 성미도 여기 없다
// 바꾸는 일마다 이름이 있다. 아무 칸이나 고치는 함수는 두지 않는다
import { illOf, partsOf } from '../../0-kernel/harm.js';
import { NOON } from '../../0-kernel/sleep.js';
const freeze = (o) => {
    if (o && typeof o === 'object' && !Object.isFrozen(o)) {
      for (const k in o) freeze(o[k]);
      Object.freeze(o);
    }
    return o;
  },
  cl = (x) => (x < 0 ? 0 : x > 100 ? 100 : x);
const NEEDS = ['tired', 'sleepy', /* 눌려 배긴 만큼 */ 'sore'];
// warm 그 몸이 지닌 열에서 읽은 { cold, heat }(1-world/2-from/blood.js), flesh 지닌 성분에서 읽은 { hunger, thirst, full, might }(flesh.js). 추위와 더위, 배고픔과 목마름과 볼일은 여기 적지 않는다: 읽을 때마다 거기서 나온다
export const make = ({ warm, flesh } = {}) => {
  let R = 0;
  const M = new Map(),
    SEEN = new WeakMap();
  const view = (o) => {
    if (!o) return null;
    let v = SEEN.get(o);
    if (!v) {
      const get = (f, n) => ({ enumerable: true, get: () => f(o.k)[n] }),
        g = Object.freeze(Object.defineProperties({ ...o.g }, { cold: get(warm, 'cold'), heat: get(warm, 'heat'), hunger: get(flesh, 'hunger'), thirst: get(flesh, 'thirst'), full: get(flesh, 'full'), dirt: get(flesh, 'dirt') }));
      /* 힘은 살에서 난다. 살이 줄면 그만큼 준다 */ SEEN.set(o, (v = Object.freeze(Object.defineProperty({ ...o, g }, 'strong', { enumerable: true, get: () => o.strong * flesh(o.k).might }))));
    }
    return v;
  };
  const put = (o) => M.set(o.k, freeze(o)),
    mend = (k, d) => put({ ...M.get(k), ...d });
  const doing = {
    // 세계를 세울 때 한 번
    add: (o) =>
      put({
        asleep: 0,
        alive: 1,
        sick: 0,
        wounds: {},
        /* 숨이 모자란 만큼(0-kernel/body 의 breath) */ gasp: { v: 0, t: 0, r: 0 },
        /* 살이 뜨겁거나 찬 것에 닿아 있는 데마다 { w 어디, L 살의 켜마다 온도, D 죽어 간 만큼, t 거기까지 센 초, p 지금의 아픔, … } (2-law/sear) */ sear: {},
        skill: {},
        hands: null,
        feet: null,
        mouth: null,
        told: {},
        did: [],
        felt: [],
        sawAt: -1e9,
        mindAt: null,
        wokeAt: 0,
        /* 마지막으로 휘둘러 닿은 초. 팔을 되돌리기 전에는 다시 못 휘두른다 */ swung: -1e9,
        /* 손이 버티고 있는 무게(kg), 거기까지 센 초, 버티느라 잃은 힘 0 ~ 100 */ arm: { kg: 0, t: 0, weak: 0 },
        /* 이 한 분에 여태 태운 것과 그 가운데 바깥에 한 일(J) · 앞의 한 분에 몸을 데운 것(W) */ burn: { J: 0, out: 0 },
        warm: 0,
        /* 눈에 든 빛의 쪽(0-kernel/sleep) */ sun: NOON,
        ...structuredClone(o),
        g: { ...Object.fromEntries(NEEDS.map((n) => [n, 0])), ...o.g },
      }),
    // 필요를 바뀐 만큼 더한다. 0 ~ 100. burn 태운 것과 out 바깥에 한 일(J)은 모아 둔다
    need: (k, { burn = 0, out = 0, ...d }) => {
      const b = M.get(k),
        g = { ...b.g };
      for (const n in d) g[n] = cl((g[n] ?? 0) + d[n]);
      mend(k, { g, ...(burn || out ? { burn: { J: b.burn.J + burn, out: b.burn.out + out } } : {}) });
    },
    // 모인 것을 다 셌다. 몸을 데운 것(W)만 남는다
    heats: (k, warm) => {
      if (warm !== M.get(k).warm) R++;
      mend(k, { warm, burn: { J: 0, out: 0 } });
    },
    ail: (k, d) => mend(k, { sick: cl(M.get(k).sick + d) }),
    /* 어떻게 상했든 새로 상한 만큼 아프고, 산 몸은 그만큼 더 앓는다. 숨진 몸은 느끼지 못한다. pain 아픔의 크기를 따로 세는 것이면 그것 */ hurt: (k, where, d, pain = d) => {
      const b = M.get(k),
        wounds = { ...b.wounds, [where]: cl((b.wounds[where] ?? 0) + d) },
        ill = (w) => illOf(partsOf({ wounds: w }));
      mend(k, { wounds, ...(b.alive ? { sick: cl(b.sick + Math.max(0, ill(wounds) - ill(b.wounds))) } : {}), ...(b.alive && pain > 0 ? { felt: [...b.felt.filter((o) => o.what !== 'pain'), { what: 'pain', where, n: Math.round(pain * 10) / 10 }] } : {}) });
    },
    // 살에 닿은 뜨겁고 찬 것들
    /* due 이대로면 눈에 띄게 달라질 초. 그때 다시 센다 */ sear: (k, m, due) => mend(k, { sear: structuredClone(m), due }),
    gasp: (k, v, t, r, then) => mend(k, { gasp: { v, t, r, ...(then?.length ? { then } : {}) } }),
    sleep: (k, t) => mend(k, { asleep: t }),
    wake: (k, t) => mend(k, { asleep: 0, wokeAt: t }),
    // 눈에 든 빛
    sun: (k, d) => mend(k, { sun: M.get(k).sun.map((v, i) => v + d[i]) }),
    bear: (k, kg, t, weak) => mend(k, { arm: { kg, t, weak: cl(weak) } }),
    swing: (k, t) => mend(k, { swung: t }),
    learn: (k, what, d) => mend(k, { skill: { ...M.get(k).skill, [what]: (M.get(k).skill[what] ?? 0) + d } }),
    // 손의 진행: { list 차례, i 지금 몇째, act, from 앞에 센 초, end, … }. 없으면 쉬고 있다
    begin: (k, hands) => mend(k, { hands: hands && structuredClone(hands) }),
    step: (k, d) => mend(k, { hands: { ...M.get(k).hands, ...structuredClone(d) } }),
    // 발의 진행: { path 남은 점들, pace, slow 못 나아간 초, … }
    walk: (k, feet) => mend(k, { feet: feet && structuredClone(feet) }),
    speak: (k, mouth) => mend(k, { mouth: mouth && structuredClone(mouth) }),
    // 아직 마음에 주지 않은 결과와 느낌
    note: (k, did) => mend(k, { did: [...M.get(k).did, structuredClone(did)] }),
    feel: (k, f) => mend(k, { felt: [...M.get(k).felt.filter((o) => o.what !== f.what), structuredClone(f)] }),
    heard: (k) => mend(k, { did: [], felt: [] }),
    // 이 사람에게 까닭이 되었던 것과 그때의 값. 달라질 때만 다시 까닭이 된다
    told: (k, what, v) => {
      const { [what]: _, ...rest } = M.get(k).told;
      mend(k, { told: v === undefined ? rest : { ...rest, [what]: v } });
    },
    looked: (k, t) => mend(k, { sawAt: t }),
    // 스스로 떠올리기로 한 때
    mind: (k, t) => mend(k, { mindAt: t }),
    die: (k, t, how) => (R++, mend(k, { alive: 0, diedAt: t, how, hands: null, feet: null, mouth: null, asleep: 0, did: [], felt: [] })),
  };
  const can = { ...Object.fromEntries(Object.keys(doing).map((f) => [f, (k) => f === 'add' || M.has(k)])), need: (k, d) => M.has(k) && Object.keys(d).every((n) => NEEDS.includes(n) || n === 'burn' || n === 'out') };
  return {
    read: { /* 성한 때의 살(kg) */ meat: (k) => M.get(k)?.meat, of: (k) => view(M.get(k)), all: () => [...M.values()].map(view) },
    can,
    do: doing,
    // 공기를 데우는 몸이 달라진 수
    rev: () => R,
    save: () => [...M.values()],
    load: (L) => {
      M.clear();
      for (const o of L) M.set(o.k, freeze(structuredClone(o)));
      R++;
    },
  };
};
