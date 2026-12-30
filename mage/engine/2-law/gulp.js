// 삼키기. 입에 넣은 것이 몸속으로 간다. 끊기면 그때까지 삼킨 만큼은 몸속에 있다. 배가 부른지는 몸속에 든 것이 정한다
// 온전한 것은 제 손에 있거나 입이 닿아야 하고, 한입에 들어가거나 베어 물 수 있어야 한다. 배가 차면 더 안 들어간다
import { bowOf, eyeOf, PINCH, spans } from '../0-kernel/arm.js';
import { bellyOf } from '../0-kernel/body.js';
import { TEETH } from '../0-kernel/stuff.js';
import { clasp } from '../1-world/2-from/pushes.js';
export const needs = { read: ['things.of', 'things.at', 'things.pose', 'things.still', 'things.form', 'things.firm', 'things.visc', 'things.span', 'things.kg', 'things.dry', 'things.fed', 'things.lump', 'bodies.of', 'time.now', 'from.find', 'from.pool', 'from.others', 'from.pushes'], submit: ['things.move', 'things.gain', 'ground.pour'] };
// 씹어 삼키는 빠르기 kg/s: 빵 0.34kg을 2분에. 마시는 빠르기: 0.25L를 4초에. 지금 엔진의 값
// 묽은 것은 흘러 넘어가고, 끈끈할수록(Pa·s) 느려져 끝에는 씹는 만큼이 된다. THICK 에서 반이다. 잠정
const CHEW = 0.34 / 120,
  SIP = 0.0625,
  THICK = 1,
  /* 입이 닿는 거리 · 한입에 들어가는 크기(m). 잠정 */ MOUTH = 0.35,
  BITE = 0.05;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, from } = read;
  const rate = (k) => {
    const v = things.visc(k),
      chew = CHEW / (things.kg(k) / things.of(k).n);
    return v === undefined ? chew : Math.max(chew, SIP / (1 + v / THICK));
  };
  // 배의 빈 데(L)
  const left = (who) => Math.max(0, bellyOf(things.dry(who)) - things.fed(who));
  // 이것을 입에 넣을 수 있나
  const can = (who, k, p) => {
    const o = things.of(k);
    if (things.span(k) < PINCH) {
      /* 하나씩 못 집을 만큼 잔 것은 움켜 먹는다. 땅에 놓인 그릇의 것은 손으로 뜨고, 제가 든 그릇은 입에 댄다. 남이 들거나 진 것은 입이 닿아야 한다 */ let i = k;
      while (things.of(i).at.in !== undefined) i = things.of(i).at.in;
      if (things.still(i) || things.of(i).at.hand?.includes(who)) return true;
    }
    if (bodies.of(k)) return false; /* 산 몸은 통째로 한 몸이다. 깨무는 것은 힘의 일이다 */
    if (things.span(k) > BITE && things.firm(k) > TEETH) return false;
    const t = time.now(),
      up = things.pose(who),
      e = eyeOf(things.at(who, t).p, up, bodies.of(who).tall);
    if (o.at.hand?.includes(who)) {
      /* 혼자 쥔 것은 입으로 가져온다. 함께 쥔 것에는 허리를 굽혀 입을 대고, 딴 손은 팔이 닿는 데까지만 따라온다. 내 손아귀보다 세게 당기는 손에서는 못 가져온다 */ const H = o.at.hand.filter((h) => h !== who),
        [x, z] = [p[0] - e[0], p[2] - e[2]],
        n = Math.sqrt(x * x + z * z) || 1,
        s = Math.min(1, (bowOf(up, bodies.of(who).tall)?.[0] ?? 0) / n),
        q = [e[0] + x * s, e[1], e[2] + z * s];
      if (!H.length || (H.every((h) => spans(things.at(h, t).p, things.pose(h), bodies.of(h).tall, q)) && from.pushes(k).reduce((n, f) => n + (f.who === who ? 0 : Math.sqrt(f.F[0] * f.F[0] + f.F[1] * f.F[1] + f.F[2] * f.F[2])), 0) <= clasp(bodies.of(who)))) return true;
    }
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
    if (!can(who, f.k, f.p)) return null;
    return { k: f.k, o, r: rate(f.k), n: Math.min(o.n, left(who) / things.lump(f.k, 1)) };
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
