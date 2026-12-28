// 댄다. 이것을 저 점에 가져다 댄다. 대는 법칙은 이 하나다
// 끊기면 그때까지 옮긴 만큼은 옮겨져 있다. 그다음은 거기 있는 것과 대는 것의 물성이 정한다: 쥐는 손이 있으면 건네지고, 속이 트인 데면 담기고, 무르고 넓은 것이 선 몸에 닿으면 걸쳐지고, 어깨가 버티면 지고, 아니면 닿는 데에 얹힌다
// 셋보다 많은 함수를 내는 까닭: 몸짓은 하나인데 옮겨 가는 데마다 자리의 이름이 다르다
import { boxOf, overlap, moved, spin, NOTURN } from '../0-kernel/shape.js';
import { armOf, dives, haul, smooths, pours } from '../0-kernel/arm.js';
import { toils } from '../0-kernel/toil.js';
import { might } from '../1-world/2-from/pushes.js';
import { skinOf, sheet, wraps, shoulder } from '../0-kernel/drape.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.kg', 'things.dry', 'things.load', 'things.form', 'things.pose', 'things.room', 'things.cave', 'things.thin', 'things.bulk', 'things.seat', 'things.near', 'things.boxes', 'things.still', 'things.in', 'things.back', 'things.worn', 'things.held', 'bodies.of', 'time.now', 'from.find', 'from.can', 'from.gap', 'from.base', 'from.seat', 'from.pool', 'from.up', 'from.float', 'from.lift', 'from.tied', 'from.full', 'ground.level', 'ground.y'],
  submit: ['things.let', 'things.grip', 'things.move', 'things.gain', 'things.shape', 'ground.pour', 'bodies.feel', 'bodies.need', 'news.put'],
};
// 찬 데면 빈 데를 짚어 보는 눈금과 가장 먼 만큼(m). 잠정
const PUSH = 0.1,
  FAR = 0.9,
  /* 상 위에 놓으려던 것을 바닥에 놓지는 않는다: 가리킨 데보다 이만큼 넘게 낮은 데는 다른 데다(m) */ SAME = 0.3,
  /* 짚어 보는 쪽들. 몸에서 바깥으로, 그다음 양옆으로 번갈아 [앞, 오른쪽] */ WAYS = [[1, 0], [0.7071, 0.7071], [0.7071, -0.7071], [0, 1], [0, -1], [-0.7071, 0.7071], [-0.7071, -0.7071], [-1, 0]],
  /* 이만큼은 어긋나도 맞닿은 것이다(m) */ TOUCH = 0.03,
  /* 가리킨 데보다 이만큼 위에서 내리기 시작한다(m). 낮은 것 위를 가리킨 줄 모르고 놓아도 그 위에 놓인다 */ ABOVE = 0.15,
  /* 등에 질 수 있는 무게(kg, 성한 몸). 옛 엔진(limbs.HOW 얹음)의 5.7 × 12 = 68은 여느 날의 몸(고단함 20 · 허기 40, 성한 힘의 0.91)에서였다 */ BACK = 75,
  /* 키의 이만큼 넘게 잠기면 진 것을 물이 함께 받친다. 잠정 */ WAIST = 0.6,
  /* 두 손으로 떠 나르는 한 움큼(L). 잠정 */ PALM = 0.4,
  /* 이만큼은 그릇에 남기지 않고 턴다(kg) · 온전한 것이 굴러 나오는 높이(m): 허리께에 든 그릇의 가장자리. 잠정 */ DREG = 0.01,
  SPOUT = 0.9,
  /* 자는 살이 느끼는 가장 작은 누름(Pa). 잠정 */ LIGHT = 200;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, ground, from } = read,
    now = time.now,
    far = (a, b) => Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2])),
    matOf = (k) => truth.mats[known.kinds[things.of(k).kind].mat];
  const holds = (who, k) => things.held(who).some((o) => o.k === k && o.at.hand.length === 1);
  // 대는 것. { self } 제 손 | { pool } 고인 물 | { k, o, n, held 내 손에, mine 나 혼자, run 기울이거나 떠야 옮겨지나, solid 그러면 하나씩 굴러 나오나, pot 그것이 든 그릇 }. p 있던 데
  const what = (g, who) => {
    if (g.what?.self) return { self: 1, p: things.at(who, now()).p };
    const f = g.what && from.find(who, g.what, g.eyes);
    if (!f) {
      const w = g.what && from.pool(who, g.what);
      return w ? { pool: w, run: 1, n: Math.min(g.n ?? Infinity, w.kg), one: 1, p: g.what.p } : null;
    }
    const o = things.of(f.k),
      flows = things.form(f.k).flows,
      held = !!o.at.hand?.includes(who),
      /* 든 그릇을 기울이면 온전한 것도 나온다 */ solid = !flows && o.at.in !== undefined && holds(who, o.at.in),
      /* 온전한 것은 하나씩이다 */ n = Math.min(flows ? (g.n ?? o.n) : Math.ceil((g.n ?? o.n) - 1e-6), o.n);
    return { k: f.k, d: f.d ?? 0, p: f.p, o, n, held, flows, mine: held && o.at.hand.length === 1, run: (flows && !held) || solid, solid, one: things.bulk(f.k, 1), pot: o.at.in };
  };
  // 몸의 모양은 눕힌 모양으로 내려놓는다
  const shape = (x, p, q) => (bodies.of(x.k) ? from.up(x.k, 'lie').map(boxOf) : things.form(x.k).boxes).map((b) => moved(b, p, q ?? NOTURN));
  // 둘레의 몸들. 몸도 받친다
  const flesh = (p, r, but) => things.near(p, r, now()).filter((o) => bodies.of(o.k) && o.k !== but && things.still(o.k));
  // 가리킨 데보다 조금 위에서 내려, 모양의 어디든 먼저 닿는 데서 선다
  const down = (x, p, q) => {
    /* 돌려 놓는 것은 점의 밑으로도 내려간다. 가장 낮은 데가 가리킨 데보다 조금 위에 오게 든다 */ const low = Math.min(0, ...shape(x, [0, 0, 0], q).map((b) => b.c[1] - b.e[1])),
      y = p[1] + ABOVE - low,
      h = from.gap(x.k, shape(x, [p[0], y, p[2]], q), 0, flesh(p, things.form(x.k).reach, x.k).flatMap((o) => things.boxes(o.k, now())));
    return h === null ? null : [p[0], y - h, p[2]];
  };
  const full = (x, L, at) => !x.flows && from.full(x.k, L, at, now());
  const free = (x, a, p, q) => {
    const at = down(x, a, q);
    return at && at[1] > p[1] - SAME && !full(x, shape(x, at, q), at) ? at : null;
  };
  // 놓일 자리. 가리킨 데가 찼으면 거기서 가장 가까운 빈 데. 옮긴 데에도 손이 닿아야 한다
  const spot = (g, who, x, p) => {
    const me = things.at(who, now()),
      dx = p[0] - me.p[0],
      dz = p[2] - me.p[2],
      n = Math.sqrt(dx * dx + dz * dz),
      /* 제 발밑을 가리켰으면 보고 선 쪽 */ f = spin(me.q, [0, 0, 1]),
      [ux, uz] = n > 0.05 ? [dx / n, dz / n] : [f[0], f[2]],
      here = free(x, p, p, g.to.q);
    if (here) return here;
    for (let d = PUSH; d <= FAR + 1e-9; d += PUSH)
      for (const [a, b] of WAYS) {
        const at = free(x, [p[0] + (ux * a - uz * b) * d, p[1], p[2] + (uz * a + ux * b) * d], p, g.to.q);
        if (at && from.can(who, at, { k: x.k })) return at;
      }
    return null;
  };
  // 그 그릇의 입 { k, at 입의 가운데, low 속의 바닥, wide }. 위로 트이지 않았으면 null
  const mouth = (k, x) => {
    const h = things.cave(k, x.pool || x.flows ? undefined : things.thin(x.k));
    if (!h?.rim) return null;
    const w = things.at(k, now()),
      d = spin(w.q, h.rim);
    /* 그 점이 입 안에 드나. 둥근 입은 네모보다 좁다 */ const over = (p) => {
      const [x, , z] = spin([-w.q[0], -w.q[1], -w.q[2], w.q[3]], p.map((v, i) => (i === 1 ? 0 : v - w.p[i] - d[i]))),
        a = x / h.half[0],
        b = z / h.half[1];
      return h.mouth < 3.6 * h.half[0] * h.half[1] ? a * a + b * b < 1 : Math.abs(a) < 1 && Math.abs(b) < 1;
    };
    return { k, over, at: w.p.map((v, i) => v + d[i]), low: w.p[1] + h.low, wide: h.wide, room: things.room(k, x.pool || x.flows ? undefined : things.thin(x.k)) };
  };
  // 그 점에서 내리면 들어갈 입. 부은 것은 높은 데서도 떨어져 들고, 놓는 것은 놓은 데까지만 간다
  const cup = (x, p) =>
    things
      .near(p, 0.05, now())
      .filter((o) => o.k !== x.k && o.k !== x.pot && things.still(o.k) && !bodies.of(o.k) && !bodies.of(x.k))
      .map((o) => mouth(o.k, x))
      .filter((m) => m && m.over(p) && p[1] > m.low - TOUCH && (x.run || (p[1] < m.at[1] + ABOVE && things.form(x.k).wide <= m.wide)))
      .sort((a, b) => b.at[1] - a.at[1])[0] ?? null;
  // 손이 그 몸에 닿나. 물에 뜬 이는 물속으로 고개를 박는다
  const reaches = (who, k) => {
    const p = things.at(who, now()).p,
      q = things.at(k, now()).p;
    if (from.can(who, [q[0], q[1] + 0.15, q[2]], { k })) return true;
    const y = ground.level(p[0], p[2]),
      a = armOf(bodies.of(who).tall);
    return y !== null && y > p[1] + 0.3 && p[1] > ground.y(p[0], p[2]) + 0.3 && (p[0] - q[0]) * (p[0] - q[0]) + (p[2] - q[2]) * (p[2] - q[2]) <= a * a && dives(bodies.of(who).tall, y, q[1]) && q[1] <= p[1] + 1;
  };
  // 이 사람이 지면 어깨에 걸리는 무게(kg). 허리 넘는 물속에서는 그것이 밀어내는 물만큼 가볍다
  const felt = (who, k, part = 1) => {
    const p = things.at(who, now()).p,
      y = ground.level(p[0], p[2]),
      deep = y !== null && y - ground.y(p[0], p[2]) > WAIST * bodies.of(who).tall;
    return part * Math.max(0, things.load(k) - (deep ? 1000 * from.float.hull(k) : 0));
  };
  // 펴면 얼마나 넓은가(m²). 속에 무엇이 든 것과 몸은 펴지지 않는다
  const spread = (x) => (bodies.of(x.k) || x.flows || things.in(x.k).length ? 0 : sheet((things.form(x.k).bulk / 1000) * (known.kinds[x.o.kind].fill ?? x.o.shape?.[0].fill ?? things.form(x.k).parts[0].fill ?? 1), matOf(x.k)));
  // 몸에 댄다. 선 몸이면 어깨로 간다: 감기면 걸쳐지고, 어깨보다 넓으면 버티는 만큼 지고, 아니면 흘러내린다. 누운 몸이면 그 위에 얹힌다
  const onto = (g, who, x, q) => {
    const b = bodies.of(q),
      w = things.at(q, now()),
      F = things.form(q),
      top = [w.p[0], w.p[1] + F.hi[1], w.p[2]],
      r = F.parts[0].r;
    if (!['stand', 'sit', 'kneel'].includes(things.pose(q))) {
      const p = from.can(who, top, { k: q }) ? free(x, top, top, g.to.q) : null;
      return p && { at: p, p };
    }
    const p = [w.p[0], w.p[1] + 0.85 * F.hi[1], w.p[2]],
      A = spread(x);
    if (q !== who && !from.can(who, p, { k: q })) return null;
    if (x.mine && wraps(A, matOf(x.k), r, skinOf(b.tall, things.dry(q)))) return { worn: q, p, area: A };
    const all = things.back(q).reduce((s, o) => s + felt(q, o.k), 0) + felt(q, x.k, x.n / x.o.n),
      wide = bodies.of(x.k) ? bodies.of(x.k).tall : things.form(x.k).wide;
    return wide < shoulder(r) || all > BACK * might(b) ? null : { back: q, p, load: all / (BACK * might(b)) };
  };
  // 거기 무엇이 있나. { hand } { touch } { into } { worn } { back } { at } 가운데 하나. 댈 수 없으면 null
  const where = (g, who, x) => {
    const to = g.to ?? {},
      one = (w) => (w === 1 ? who : from.find(who, w, g.eyes)?.k);
    if (x.self) {
      const q = one(to.hand ?? to.worn ?? to);
      if (!q || !bodies.of(q)) return null;
      const p = things.at(q, now()).p;
      /* 가슴에 손이 닿아야 한다 */ return from.can(who, [p[0], p[1] + 0.47 * things.form(q).hi[1], p[2]], { k: q }) ? { touch: q, p } : null;
    }
    if (to.hand) {
      const q = one(to.hand);
      return x.held && q && bodies.of(q)?.alive ? { hand: q } : null;
    }
    /* 제 머리 위에서 붓는다 */ if (to.self) {
      const p = things.at(who, now()).p,
        q = [p[0], p[1] + things.form(who).hi[1], p[2]];
      return x.run ? { at: q, p: q, me: 1 } : null;
    }
    if (to.worn || to.back) {
      const q = one(to.worn ?? to.back);
      return q && q !== x.k && bodies.of(q) && !x.run ? onto(g, who, x, q) : null;
    }
    let p = to.p;
    if (to.in) {
      const c = from.find(who, to.in),
        m = c && c.k !== x.k && c.k !== x.pot ? mouth(c.k, x) : null;
      /* 몸은 속의 바닥에 눕는다 */ if (m && !bodies.of(x.k)) return { into: m, p: m.at };
      /* 속이 없는 것에 담으려 하면 그 위에 놓인다. 부은 것은 흘러내린다 */ if (!c || c.k === x.k || c.k === x.pot) return null;
      p = m ? [m.at[0], m.low, m.at[2]] : [c.p[0], Math.max(...things.boxes(c.k, now()).map((b) => b.c[1] + b.e[1])), c.p[2]];
    }
    if (!p || !from.can(who, p, { k: x.run ? x.pot : x.k })) return null;
    const m = cup(x, p);
    if (m) return { into: m, p, over: 1 };
    if (x.run) return { at: p, p };
    const at = spot(g, who, x, p);
    return at && { at, p: at };
  };
  // 부은 것이 흐르는 빠르기(L/s). 기울인 그릇의 입과 받는 그릇의 입 가운데 좁은 쪽. 그릇을 아무도 안 들었으면 손으로 퍼 나른다. 못 하면 0
  const speed = (who, x, y) => {
    const tilt = x.pot !== undefined && holds(who, x.pot) ? (things.cave(x.pot)?.wide ?? 0) : 0,
      dip = y.into && (things.of(y.into.k).at.hand ? holds(who, y.into.k) : tilt) ? y.into.wide : 0;
    if (tilt || dip) return pours(Math.min(tilt || Infinity, y.into ? y.into.wide : Infinity));
    const bare = 1 - Math.min(2, things.held(who).length) / 2;
    return (y.into || y.me) && !x.solid ? (bare * PALM) / (2 * haul(far(x.p, y.p))) : 0;
  };
  // 무엇을 어디에. 할 수 없으면 null
  const plan = (g, who) => {
    const x = what(g, who),
      y = x && where(g, who, x);
    if (!y) return null;
    if (x.run) {
      const rate = speed(who, x, y);
      return rate ? { x, y, rate: rate / x.one, most: Math.min(x.pool ? x.pool.kg : x.o.n, y.into && !y.over ? Math.max(0, y.into.room) / x.one : Infinity) } : null;
    }
    if (x.self || y.hand) return { x, y };
    /* 제 몸에 있던 것과 손에 든 것은 옮기면 된다. 다른 데 있는 것은 어깨에만 바로 진다. 그 밖의 데로는 먼저 쥐어야 한다 */ const at = x.o.at,
      own = x.held || at.back === who || at.worn === who;
    if (!own) {
      if (!y.back || x.k === who || at.way || at.hand || at.back !== undefined || at.worn !== undefined || from.tied(x.k) || (bodies.of(x.k) && !reaches(who, x.k))) return null;
    }
    /* 지거나 걸칠 것을 남과 함께 쥐고 있으면 못 한다 */ return (y.back || y.worn) && x.held && !x.mine ? null : { x, y, own };
  };
  const steady = (g, who) => !!g.what?.self || (!g.to?.hand && !what(g, who)?.run);
  // 그것을 그 자리로. 손에서 떠나는 것은 모두 놓기다: 여럿이 쥔 것은 제 손만 떼고, 같은 초에 남이 쥐는 것과 함께 풀린다
  const send = (who, x, n, to) => (x.held ? ['things.let', x.k, who, to, n] : ['things.move', x.k, n, x.o.at, to]);
  // 살에 닿았다. 자는 사람은 가볍게 덮는 것에는 안 깬다
  const feels = (q, x, more) => {
    const F = things.form(x.k),
      area = (F.hi[0] - F.lo[0]) * (F.hi[2] - F.lo[2]);
    return bodies.of(q).asleep && (things.load(x.k) * 9.8) / area < LIGHT ? [] : [['bodies.feel', q, { what: 'touch', ...more }]];
  };
  // 온전한 것은 하나씩만 나온다. 바닥에 남을 만큼 적으면 마저 턴다
  const amount = (x, n) => (x.pool ? n : x.solid ? (n < x.o.n - 1e-9 ? Math.floor(n + 1e-9) : n) : n > 1e-9 && x.o.n - n < DREG ? x.o.n : n);
  // 굴러 나온 것이 멎는 데: 그릇의 가장자리에서 내려오다 처음 닿는 데
  const rolls = (x, p) => (x.solid ? (down(x, [p[0], p[1] + SPOUT, p[2]]) ?? p) : [p[0], p[1] + 0.05, p[2]]);
  const flowing = (g, who, got) => {
    const a = plan(g, who);
    if (!a?.x.run) return { ...g };
    const { x, y } = a,
      from0 = amount(x, got.find((w) => w.on === (x.pool ? 'pool' + x.pool.on : x.k))?.n ?? 0),
      room = y.into ? (got.find((w) => w.on === 'room' + y.into.k)?.n ?? 0) / x.one : 0,
      /* 다 차면 넘친다. 그릇을 대고 뜨는 것은 차면 그친다 */ n = y.into && !y.over ? Math.min(from0, x.solid ? Math.floor(room + 1e-9) : room) : from0,
      m = Math.min(n, x.solid ? Math.floor(room + 1e-9) : room);
    if (!(n > 1e-9)) return { ...g };
    const ops = x.pool ? [['ground.pour', x.pool.on, -n]] : [],
      put = (n, to) => ops.push(x.pool ? ['things.gain', { kind: x.pool.kind, n, s: {} }, to] : ['things.move', x.k, n, x.o.at, to]);
    if (m > 1e-9) put(m, { in: y.into.k });
    /* 넘친 것은 따로 낸다. 담기는 것과 함께 물으면 다 담으려는 것이 된다 */ if (n - m > 1e-9 && m > 1e-9) submit(ops.splice(0), who);
    if (n - m > 1e-9) put(n - m, { p: rolls(x, [y.p[0], y.into ? y.into.at[1] : y.p[1], y.p[2]]) });
    submit(ops, who);
    return { ...g, ...(g.n === undefined ? {} : { n: Math.max(0, g.n - n) }) };
  };
  // 내민 손에서 그 손이 쥔 만큼 내 손을 뗀다. 남은 것은 아직 내민 채다
  const passing = (g, who, got) => {
    const w = got.find((o) => o.to !== undefined && o.n > 1e-9);
    if (!w) return g;
    submit([['things.let', w.on, who, null, w.n, w.to]], who);
    return { ...g, n: (g.n ?? things.of(w.on).n) - w.n };
  };
  return {
    // 때가 차야 되는 것인가. 붓기와 내밀기는 그동안에도 조금씩 간다
    once: steady,
    /* 뻗은 손은 다음 초에 눈에 들어온다 */ begin: (g, who) => {
      const { x, y } = plan(g, who) ?? {},
        t = now();
      if (y?.hand) submit([['news.put', { t: t + 1, kind: 'deed', offer: 1, by: who, p: things.at(x.k, t).p, like: x.o.kind, n: x.n, wide: things.form(x.k).wide, a: { hand: [who], who: [who] }, b: { hand: [y.hand], who: [y.hand] }, loud: 0, far: 9 }]], who);
    },
    // 걸리는 초: 옮기는 거리와 무게, 펴 두를 넓이, 흐르는 빠르기에서 나온다. 내민 손은 끝을 모른다
    due: (g, who) => {
      const a = plan(g, who);
      if (!a) return 1;
      const { x, y } = a;
      if (y.hand) return null;
      const d = haul(far(x.p, y.p));
      if (x.self) return d;
      if (x.run) return Math.min(g.n ?? Infinity, a.most) / a.rate;
      return haul(far(x.p, y.p), y.load ?? things.load(x.k) / Math.max(1e-6, from.lift(who))) + (y.area ? smooths(y.area) : 0);
    },
    wants: (g, who, sec) => {
      const a = plan(g, who);
      if (!a) return [];
      const { x, y } = a;
      if (x.self) return [{ on: y.touch, kind: 'whole', n: 1, d: 0, have: 99 }];
      if (y.hand) return [{ on: x.k, kind: 'let', n: x.n, to: y.hand }];
      if (x.run) {
        const n = Math.min(a.most, amount(x, Math.min(g.n ?? Infinity, a.most, a.rate * sec)));
        if (n <= 1e-9 && sec > 0) return [];
        const L = [x.pool ? { on: 'pool' + x.pool.on, kind: 'flow', n, rate: a.rate, have: x.pool.kg } : { on: x.k, kind: 'flow', n, rate: a.rate }];
        if (y.into) L.push({ on: 'room' + y.into.k, kind: 'flow', n: n * x.one, rate: a.rate * x.one, have: y.into.room });
        return L;
      }
      const L = a.own ? [] : [{ on: x.k, kind: 'whole', n: x.n, d: x.d }];
      if (y.worn || y.back) return L.length ? L : [{ on: x.k, kind: 'whole', n: x.n, d: x.d }];
      if (y.into) L.push({ on: 'room' + y.into.k, kind: 'flow', have: y.into.room, n: things.bulk(x.k, x.n), rate: things.bulk(x.k, x.n) + 1 });
      else L.push({ on: 'room', kind: 'room', k: x.k, p: y.at, from: things.at(who, now()).p, boxes: shape(x, y.at, g.to.q) });
      return L;
    },
    done: (g, who, got) => {
      const a = plan(g, who),
        t = now(),
        both = got.find((o) => o.both);
      if (!a) return false;
      const { x, y } = a;
      if (x.self) {
        if (!got.length) return false;
        submit(
          [
            ['bodies.feel', y.touch, { what: 'touch' }],
            ['news.put', { t, kind: 'deed', touch: 1, by: who, p: things.at(who, t).p, b: { hand: [y.touch], who: [y.touch] }, loud: 0, far: 9 }],
          ],
          who,
        );
        return;
      }
      if (x.run) return got.length && got.some((w) => w.n > 1e-9) ? flowing(g, who, got) : false;
      if (y.hand) {
        /* 때가 다하도록 안 받았다. 손을 펴면 거기서 떨어지고, 안 펴면 아직 내 손에 있다 */ if (!g.let) return false;
        const w = things.at(x.k, t);
        submit([['things.let', x.k, who, { p: w.p, q: w.q }, x.n]], who);
        return false;
      }
      /* 똑같이 가까운 둘이 한 초에 하나를 들려 했다. 누구의 것도 아니라 함께 맞든 채다 */ if (both && !a.own) {
        if (both.both[0] === who) submit([['things.grip', both.on, both.bothN, both.both]], who);
        return;
      }
      if (!a.own && !got.some((w) => w.on === x.k && w.n > 0)) return false;
      if (y.worn || y.back) {
        const q = y.worn ?? y.back;
        if (!got.length) return false;
        /* 어깨까지 올린 만큼 힘이 든다 */ const J = things.load(x.k) * 9.8 * Math.max(0, y.p[1] - things.at(x.k, t).p[1]);
        submit([['bodies.need', who, toils(J, bodies.of(who), things.dry(who))], send(who, x, y.worn ? Math.min(1, x.n) : x.n, y.worn ? { worn: q, /* 먼저 입은 것이 살에 가깝다 */ i: 1 + Math.max(-1, ...things.worn(q).map((w) => w.at.i ?? 0)) } : { back: q }), ...(q === who ? [] : feels(q, x)), ...(bodies.of(x.k) ? feels(x.k, x, { up: 1 }) : [])], who);
        return;
      }
      if (y.into) {
        const w = got.find((o) => o.on === 'room' + y.into.k),
          one = things.bulk(x.k, 1),
          m = w ? (x.flows ? w.n / one : Math.floor(w.n / one + 1e-9)) : 0;
        if (m <= 1e-9) return false;
        submit([send(who, x, Math.min(x.n, m), { in: y.into.k })], who);
        return;
      }
      const w = got.find((o) => o.p),
        p = w && down(x, w.p, g.to.q);
      /* 같은 초의 남과 나누느라 물러난 데가 벽 속이면 안 된 것이다 */ if (!p || full(x, shape(x, p, g.to.q), p)) return false;
      const q = g.to.q ?? (bodies.of(x.k) ? things.at(x.k, t).q : undefined),
        /* 몸이 받치면 그 몸에서 잰 자리다. 몸이 움직이면 함께 흔들리고, 일어나면 흘러내린다 */ U = flesh(p, things.form(x.k).reach, x.k).filter((o) => things.boxes(o.k, t).some((c) => Math.abs(c.c[1] + c.e[1] - p[1]) < TOUCH && shape(x, p, g.to.q).some((b) => overlap(b, c) > -TOUCH)));
      submit([send(who, x, x.n, U.length ? from.seat(x.k, p, q ?? NOTURN) : things.seat(from.base(x.k, p, g.to.q), p, q, t)), ...(bodies.of(x.k) ? [['things.shape', x.k, from.up(x.k, 'lie')], ...feels(x.k, x)] : []), ...U.flatMap((o) => (o.k === who ? [] : feels(o.k, x)))], who);
    },
    // 그때까지 부은 만큼, 넘어간 만큼
    sofar: (g, who, got) => (g.to?.hand ? passing(g, who, got) : steady(g, who) ? g : flowing(g, who, got)),
  };
};
