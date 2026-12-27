// 삼키기. 입에 넣은 것이 몸속으로 간다. 끊기면 그때까지 삼킨 만큼은 몸속에 있다. 배가 부른지는 몸속에 든 것이 정한다
// 온전한 것은 제 손에 있거나 입이 닿아야 하고, 한입에 들어가거나 베어 물 수 있어야 한다. 배가 차면 더 안 들어간다
import { eyeOf } from '../0-kernel/arm.js';
import { bellyOf } from '../0-kernel/body.js';
export const needs = { read: ['things.of', 'things.at', 'things.pose', 'things.still', 'things.form', 'things.kg', 'things.dry', 'things.gut', 'bodies.of', 'time.now', 'from.find', 'from.pool', 'from.others'], submit: ['things.move', 'things.gain', 'ground.pour'] };
// 씹어 삼키는 빠르기 kg/s: 빵 0.34kg을 2분에. 마시는 빠르기: 0.25L를 4초에. 지금 엔진의 값
// 흐르는 것도 낟알과 죽은 씹는다. 이보다 무른 것(Pa)만 그대로 넘어간다. 잠정
const CHEW = 0.34 / 120,
  SIP = 0.0625,
  LOOSE = 1e4,
  /* 입이 닿는 거리 · 한입에 들어가는 크기(m) · 이로 베어 물 수 있는 단단함(Pa). 앞니의 힘 150N을 이 끝 30㎟에. 잠정 */ MOUTH = 0.35,
  BITE = 0.05,
  TEETH = 5e6;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, from } = read;
  const rate = (k) => {
    const f = things.form(k);
    return f.flows ? (truth.mats[known.kinds[things.of(k).kind].mat].hard < LOOSE ? SIP : CHEW) : CHEW / (things.kg(k) / things.of(k).n);
  };
  // 배의 빈 데(kg)
  const left = (who) => Math.max(0, bellyOf(things.dry(who)) - things.gut(who).reduce((s, o) => s + things.kg(o.k), 0));
  // 이것을 입에 넣을 수 있나
  const can = (who, k, p) => {
    const f = things.form(k),
      o = things.of(k);
    if (f.flows) {
      /* 땅에 놓인 그릇의 것은 손으로 뜨고, 제가 든 그릇은 입에 댄다. 남이 들거나 진 것은 입이 닿아야 한다 */ let i = k;
      while (things.of(i).at.in !== undefined) i = things.of(i).at.in;
      if (things.still(i) || things.of(i).at.hand?.includes(who)) return true;
    }
    if (bodies.of(k)) return false; /* 산 몸은 통째로 한 몸이다. 깨무는 것은 힘의 일이다 */
    /* 한 줌의 잎처럼 낱낱인 것은 하나씩 들어간다 */ if (!f.flows && Math.min(f.wide, known.kinds[o.kind].bits ?? Infinity) > BITE && truth.mats[known.kinds[o.kind].mat].hard > TEETH) return false;
    if (o.at.hand?.includes(who)) return true;
    const e = eyeOf(things.at(who, time.now()).p, things.pose(who), bodies.of(who).tall);
    return (p[0] - e[0]) * (p[0] - e[0]) + (p[1] - e[1]) * (p[1] - e[1]) + (p[2] - e[2]) * (p[2] - e[2]) < MOUTH * MOUTH;
  };
  // 삼킬 것 { k, o, r 빠르기, n 배에 들어가는 만큼 } 이나 { pool, r, n }
  const what = (g, who) => {
    const f = from.find(who, g.what, g.eyes);
    if (!f) {
      /* 고인 물을 손으로 떠 마신다 */ const w = from.pool(who, g.what);
      return w ? { pool: w, r: SIP, n: Math.min(w.kg, left(who)) } : null;
    }
    const o = things.of(f.k);
    /* 둘이 쥔 것은 혼자 못 삼킨다 */ if (o.at.hand?.length > 1 || !can(who, f.k, f.p)) return null;
    return { k: f.k, o, r: rate(f.k), n: Math.min(o.n, (left(who) / things.kg(f.k)) * o.n) };
  };
  const want = (g, who, sec) => {
    const w = what(g, who);
    if (!w) return [];
    const n = Math.min(g.n ?? 1, w.r * sec, w.n);
    return n <= 1e-9 && sec > 0 ? [] : [w.pool ? { on: 'pool' + w.pool.on, kind: 'flow', n, rate: SIP, have: w.pool.kg, pool: w.pool } : { on: w.k, kind: 'flow', n, rate: w.r }];
  };
  const eat = (g, who, got) => {
    let n = 0;
    for (const w of got) {
      n += w.n;
      if (w.n > 1e-9 && w.pool) submit([['ground.pour', w.pool.on, -w.n], ['things.gain', { kind: w.pool.kind, n: w.n }, { gut: who }]], who);
      else if (w.n > 1e-9) submit([['things.move', w.on, w.n, things.of(w.on).at, { gut: who }]], who);
    }
    return { ...g, n: (g.n ?? 1) - n };
  };
  return {
    begin: () => {},
    due: (g, who) => {
      const w = what(g, who);
      if (!w) return 1;
      const all = w.pool ? w.pool.kg : w.o.n;
      /* 같은 것을 함께 먹는 이가 있으면 그만큼 빨리 바닥난다 */ return Math.min((g.n ?? 1) / w.r, w.n / w.r, all / (w.r * (1 + from.others(who, w.pool ? 'pool' + w.pool.on : w.k))));
    },
    wants: want,
    /* 하나도 못 삼켰으면 안 된 것이다 */ done: (g, who, got) => (got.some((w) => w.n > 1e-9) ? eat(g, who, got) : false),
    sofar: eat,
  };
};
