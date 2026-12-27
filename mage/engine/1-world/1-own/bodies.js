// 사람과 짐승의 몸만의 값과 하고 있는 몸짓. 자리와 모양과 젖음은 things 에 있다. 뜻도 기억도 성미도 여기 없다
// 바꾸는 일마다 이름이 있다. 아무 칸이나 고치는 함수는 두지 않는다
const freeze = (o) => {
    if (o && typeof o === 'object' && !Object.isFrozen(o)) {
      for (const k in o) freeze(o[k]);
      Object.freeze(o);
    }
    return o;
  },
  cl = (x) => (x < 0 ? 0 : x > 100 ? 100 : x);
const NEEDS = ['hunger', 'thirst', 'tired', 'cold', 'full', 'dirt'];
export const make = () => {
  const M = new Map();
  const put = (o) => M.set(o.k, freeze(o)),
    mend = (k, d) => put({ ...M.get(k), ...d });
  const doing = {
    // 세계를 세울 때 한 번
    add: (o) =>
      put({
        pose: 'stand',
        dir: [0, 1],
        asleep: 0,
        alive: 1,
        sick: 0,
        wounds: {},
        gasp: 0,
        skill: {},
        hands: null,
        mouth: null,
        did: [],
        felt: [],
        sawAt: -1e9,
        wokeAt: 0,
        ...structuredClone(o),
        g: { ...Object.fromEntries(NEEDS.map((n) => [n, 0])), ...o.g },
      }),
    // 필요를 바뀐 만큼 더한다. 0 ~ 100
    need: (k, d) => {
      const g = { ...M.get(k).g };
      for (const n in d) g[n] = cl((g[n] ?? 0) + d[n]);
      mend(k, { g });
    },
    ail: (k, d) => mend(k, { sick: cl(M.get(k).sick + d) }),
    hurt: (k, where, d) => mend(k, { wounds: { ...M.get(k).wounds, [where]: cl((M.get(k).wounds[where] ?? 0) + d) } }),
    gasp: (k, n) => mend(k, { gasp: n }),
    pose: (k, pose, dir) => mend(k, { pose, ...(dir ? { dir: [...dir] } : {}) }),
    face: (k, dir) => mend(k, { dir: [...dir] }),
    sleep: (k, t) => mend(k, { asleep: t }),
    wake: (k, t) => mend(k, { asleep: 0, wokeAt: t }),
    learn: (k, what, d) => mend(k, { skill: { ...M.get(k).skill, [what]: (M.get(k).skill[what] ?? 0) + d } }),
    // 손발의 진행: { list 차례, i 지금 몇째, from 시작한 초, … }. 없으면 쉬고 있다
    begin: (k, hands) => mend(k, { hands: hands && structuredClone(hands) }),
    step: (k, d) => mend(k, { hands: { ...M.get(k).hands, ...structuredClone(d) } }),
    speak: (k, mouth) => mend(k, { mouth: mouth && structuredClone(mouth) }),
    // 아직 마음에 주지 않은 결과와 느낌
    note: (k, did) => mend(k, { did: [...M.get(k).did, structuredClone(did)] }),
    feel: (k, f) => mend(k, { felt: [...M.get(k).felt.filter((o) => o.what !== f.what), structuredClone(f)] }),
    told: (k) => mend(k, { did: [], felt: [] }),
    looked: (k, t) => mend(k, { sawAt: t }),
    die: (k, t, how) => mend(k, { alive: 0, diedAt: t, how, hands: null, mouth: null, asleep: 0, did: [], felt: [] }),
  };
  const can = Object.fromEntries(Object.keys(doing).map((f) => [f, (k) => f === 'add' || M.has(k)]));
  return {
    read: { of: (k) => M.get(k) ?? null, all: () => [...M.values()] },
    can,
    do: doing,
    rev: () => 0,
    save: () => [...M.values()],
    load: (L) => {
      M.clear();
      for (const o of L) M.set(o.k, freeze(structuredClone(o)));
    },
  };
};
