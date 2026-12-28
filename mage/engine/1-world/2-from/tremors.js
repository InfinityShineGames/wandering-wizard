// 지금 이어서 떨고 있는 데와, 떨림이 땅과 단단한 것을 타고 어디까지 가나
// 걷는 발도 휘두르는 손도 부딪힌 힘 하나로 센다. 누구의 무엇인지는 듣는 쪽이 모른다
import { crosses, feels, jolts, knocks, rolls, shivers, struck, treads } from '../../0-kernel/tremble.js';
const /* 걸음 하나의 너비(m)와 발뒤꿈치의 둥근 반지름, 디딜 때 함께 서는 몸의 몫. 잠정 */ STEP = 0.7,
  HEEL = 0.03,
  LEG = 0.1,
  /* 이보다 덜 떠는 것은 귀를 대도 모른다(m/s) · 이만큼까지 따라간다 */ STILL = 1e-6,
  MANY = 60,
  /* 눈에서 이 안에 닿은 것이 있으면 머리를 댄 것이다(m) */ HEAD = 0.25;
const dist = (a, b) => Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2]));
export const make = ({ things, joins, bodies, ground, time, truth, hold, motion, floors, rev }) => {
  // 재질이 떨림에 버티는 만큼. 0은 땅
  const stiff = (k) => {
      const m = k ? motion.matOf(k) : truth.mats[truth.ground.mat];
      return Math.sqrt((m.stiff ?? (m.pile?.hard ?? m.hard ?? 1e6)) * m.dens);
    },
    kg = (k) => Math.max(1e-3, things.kg(k));
  let now = '',
    LINKS = new Map(),
    RUNS = new Map();
  /* 옮겨지거나 이어진 것이 없는 동안만 붙들어 둔다 */ const fresh = () => {
    const v = things.last() + ' ' + rev();
    if (v === now) return;
    now = v;
    LINKS = new Map();
    RUNS = new Map();
  };
  // 그것에 닿거나 이어진 것들 [{ k 0은 땅, p 땅에 닿은 데 }]. 몸은 뺀다
  const links = (k) => {
    let L = LINKS.get(k);
    if (L) return L;
    const S = new Map();
    for (const t of hold.touches(k)) if (!t.k || !bodies.of(t.k)) S.has(t.k) || S.set(t.k, t.P?.[0] ?? things.at(k, time.now()).p);
    for (const j of joins.of(k)) for (const i of [j.a, j.b]) if (i && i !== k && things.of(i) && !S.has(i)) S.set(i, null);
    LINKS.set(k, (L = [...S].map(([k, p]) => ({ k, p }))));
    return L;
  };
  const onto = (a, b, J) => J * crosses(stiff(a), stiff(b)) * (b ? kg(b) / (kg(a) + kg(b)) : 1);
  // 그 발이 딛고 선 것 { on, hard, wet 물을 디디나 }
  const under = (k, p) => {
    const on = floors(p[0], p[2], k).find((s) => Math.abs(s.y - p[1]) < 0.1)?.k ?? 0,
      wet = !on && ground.water(p[0], p[2]) > 0.02;
    return { on, hard: on ? motion.hard(on) : motion.bed(p, wet).hard, wet };
  };
  // 때린 데에서 단단한 것을 타고 번진 힘 { E 번호 → J, soil 땅으로 든 { J, p } }
  const spread = ({ on, J, p }) => {
    fresh();
    const key = on + ' ' + J + ' ' + p.join();
    let R = RUNS.get(key);
    if (R) return R;
    const E = new Map(),
      /* 맞고 없어진 것은 더 안 탄다 */ Q = on && things.of(on) ? [[on, J]] : [];
    let soil = on ? null : { J, p };
    while (Q.length && E.size < MANY) {
      Q.sort((a, b) => a[1] - b[1] || b[0] - a[0]);
      const [k, e] = Q.pop();
      if (E.has(k)) continue;
      E.set(k, e);
      for (const l of links(k)) {
        const f = onto(k, l.k, e);
        if (!l.k) soil = !soil || f > soil.J ? { J: f, p: l.p } : soil;
        else if (!E.has(l.k) && shivers(f, kg(l.k)) > STILL) Q.push([l.k, f]);
      }
    }
    RUNS.set(key, (R = { E, soil }));
    return R;
  };
  // 그것이 딛고 선 땅까지의 길 [그것, …, 땅에 닿은 것]과 닿은 데. 짧은 것
  const down = (k) => {
    const was = new Map([[k, null]]),
      Q = [k];
    for (let i = 0; i < Q.length && i < MANY; i++)
      for (const l of links(Q[i])) {
        if (!l.k) {
          const P = [];
          for (let x = Q[i]; x !== null; x = was.get(x)) P.push(x);
          return { P /* 땅 쪽부터 */, p: l.p };
        }
        if (!was.has(l.k)) was.set(l.k, Q[i]), Q.push(l.k);
      }
    return null;
  };
  // 떨림 n { on, p, J, hz } 때문에 on(0은 땅)의 점 q 가 흔들리는 빠르기 { v m/s, soil 흙을 타고 왔나 }
  const speed = (n, on, q) => {
    const { E, soil } = spread(n),
      roll = (p) => (soil ? rolls(soil.J, dist(soil.p, p)) : 0);
    if (!on) return { v: roll(q), soil: 1 };
    const near = E.has(on) ? shivers(E.get(on), kg(on)) : 0,
      d = soil && down(on);
    if (!d) return { v: near };
    let J = struck(roll(d.p) * Math.sqrt(crosses(stiff(0), stiff(d.P[0]))), kg(d.P[0]));
    for (let i = 1; i < d.P.length; i++) J = onto(d.P[i - 1], d.P[i], J);
    const v = shivers(J, kg(on));
    return v > near ? { v, soil: 1 } : { v: near };
  };
  return {
    // 이 자리가 얼마나 흔들리나(m/s²). on 물건이나 땅(0), q 그 점
    shakes: (n, on, q) => ((s) => jolts(s.v, n.hz, s.soil))(speed(n, on, q)),
    // 이 몸이 닿은 데로 오는 떨림 { skin 살이 아는 가장 센 흔들림(m/s²), head 머리를 댄 데(m/s) }. e 눈
    felt: (n, who, e) => {
      let skin = 0,
        head = 0;
      for (const l of links(who)) {
        const x = speed(n, l.k, l.k ? things.at(who, time.now()).p : l.p);
        skin = Math.max(skin, feels(x.v, n.hz, x.soil));
        if (x.v > head && (l.k ? things.boxes(l.k).some((b) => dist(e, [0, 1, 2].map((i) => Math.max(b.c[i] - b.e[i], Math.min(b.c[i] + b.e[i], e[i])))) < HEAD) : e[1] - (ground.y(e[0], e[2]) ?? -1e9) < HEAD)) head = x.v;
      }
      return { skin, head };
    },
    // 이어서 떨고 있는 몸들 [{ by, on, p, J, hz, loud, every 되풀이하는 사이(초) }]: 걷는 발과 휘두르는 손
    list: () =>
      bodies.all().flatMap((b) => {
        const o = things.of(b.k),
          L = [];
        if (!b.alive || !o) return L;
        const p = things.at(b.k, time.now()).p;
        if (o.at.way && !o.at.falls && !o.at.floats && o.at.v > 0) {
          const J = treads(kg(b.k), o.at.v),
            m = LEG * kg(b.k),
            { on, hard, wet } = under(b.k, p);
          L.push({ by: b.k, on, p, J, ...knocks({ J, m, dens: 1000, hard: Math.min(motion.hard(b.k), hard), round: HEEL, wet }), every: STEP / o.at.v });
        }
        if (b.hands?.act.do === 'force' && b.knock && b.swung >= b.hands.from) L.push({ by: b.k, ...b.knock });
        return L;
      }),
  };
};
