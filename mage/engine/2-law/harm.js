// 다침과 부서짐. 방금 부딪힌 것마다 받은 세기가 몸에는 상처로, 그릇과 돌에는 금으로 남는다. 떨어진 것도 던진 것도 휘두른 것도 넘어진 몸도 같은 식이다. 누가 왜 그랬는지는 모른다
// 셋보다 많은 함수를 제출하는 까닭: 한 번 맞은 것이 상처 · 앓음 · 쓰러짐 · 손에 든 것 놓침으로 한꺼번에 나타난다
import { FATAL, DOWN, dent, pile, vital, partsOf, soaks, keen, partAt, lowOf, cracks, dents, shards, leans } from '../0-kernel/harm.js';
import { longOf, spotOn } from '../0-kernel/cleave.js';
import { bearersOf } from '../1-world/1-own/things.js';
import { spin, volumeOf } from '../0-kernel/shape.js';
import { pow } from '../0-kernel/num.js';
export const needs = {
  read: ['things.of', 'things.still', 'things.at', 'things.form', 'things.unit', 'things.pose', 'things.held', 'things.seat', 'things.in', 'things.kg', 'things.dry', 'things.load', 'things.near', 'bodies.of', 'joins.of', 'time.now', 'blows.all', 'from.hard', 'from.touches', 'from.now', 'from.nicks', 'from.rind', 'from.flex', 'from.round', 'from.cut', 'from.up', 'from.floors', 'from.burden', 'from.weighs', 'from.mass', 'from.feels'],
  submit: ['bodies.hurt', 'bodies.feel', 'bodies.wake', 'bodies.die', 'things.let', 'things.shape', 'things.move', 'things.gain', 'things.lose', 'news.put', 'blows.clear', 'things.turn', 'joins.untie', 'joins.tie'],
  on: ['blows.put', 'things.place', 'things.load', 'bodies.hurt'],
};
// 이만큼 세게 맞으면 든 것을 놓친다(J). 옛 hurt.js
const SHAKEN = 60,
  /* 버티는 힘의 r 배를 받으면 한 번에 r의 이만큼 제곱씩 지친다(Basquin). 0.86배로 이천 번, 0.7배면 사실상 끝없이. 재질을 안 가른다. 잠정 */ TIRES = 50,
  /* 이보다 덜 지친 것은 적지 않는다 */ FAINT = 1e-6;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, joins, from, blows } = read;
  // 몸의 어디를 맞았나: 몸의 막대에서 발부터 잰 높이와, 옆으로 벗어난 만큼
  const where = (k, p) => {
    const w = things.at(k, time.now()),
      f = things.form(k).parts[0],
      l = spin([-w.q[0], -w.q[1], -w.q[2], w.q[3]], p.map((v, i) => v - w.p[i])),
      [a, b] = f.rod,
      d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      n = d[0] * d[0] + d[1] * d[1] + d[2] * d[2],
      s = ((l[0] - a[0]) * d[0] + (l[1] - a[1]) * d[1] + (l[2] - a[2]) * d[2]) / n;
    return partAt(1 - (1 - Math.max(0, Math.min(1, s))) * (1 - lowOf(f.rod, bodies.of(k).tall)), Math.abs(l[0]));
  };
  const hurt = (k, L) => {
    const b = bodies.of(k),
      t = time.now(),
      skin = from.hard(k),
      ops = [],
      S = {} /* 부위마다 이번에 상한 만큼 */;
    let top = 0,
      hit = null;
    for (const o of L) {
      const part = o.part ?? where(k, o.p),
        /* 눌리는 압력과 닿은 넓이가 정한다. 누가 움직였는지, 떨어졌는지 휘둘렀는지는 묻지 않는다 */ takes = (N) => (N === undefined ? o.J : leans(N, { hard: Math.min(skin, o.hard), round: 1 / (1 / from.round(k) + 1 / o.round) })) * (o.hard === Infinity ? 1 : soaks(skin, o.hard)) * (o.foot ? keen(o.foot) : 1),
        E = takes(o.N),
        /* 앞에 누르던 만큼이 낸 상처는 벌써 났다 */ was = o.was ? dent(part, takes(o.was), things.dry(k)) : 0;
      S[part] = pile(S[part], (dent(part, E, things.dry(k)) - was) / (1 - was));
      if (E > top) {
        top = E;
        hit = { part, o };
      }
    }
    /* 아프지 않아도 닿은 것은 느낀다. 자는 이는 깰 만할 때만 */ const up = b.alive && from.feels.up(k, { hit: top });
    for (const n in S)
      /* 만분의 일도 안 되는 것은 셈의 찌꺼기다 */ if (S[n] > 1e-4) ((d) => ops.push(['bodies.hurt', k, n, d, up ? d : 0]))((100 - (b.wounds[n] ?? 0)) * S[n]);
    if (up && top > 1) ops.push(['bodies.feel', k, { what: 'hit', where: hit.part, n: Math.round(top), dir: hit.o.dir.map((v) => Math.round(v * 100) / 100) }]);
    if (up && b.asleep) ops.push(['bodies.wake', k, t]);
    if (ops.length) submit(ops, k);
    if (top > SHAKEN) drop(k);
  };
  const drop = (k) => {
    for (const o of things.held(k)) ((w) => submit([['things.let', o.k, k, { p: w.p, q: w.q }]], k))(things.at(o.k, time.now()));
  };
  // 많이 앓으면 쓰러지고, 머리나 몸통이 거의 다 상하면 숨진다. 맞았든 데었든 얼었든 같다
  const ails = (k) => {
    const b = bodies.of(k),
      t = time.now(),
      W = partsOf(b);
    if (!b.alive) return;
    if (vital(W) > FATAL) return void submit([['bodies.die', k, t, (W.head ?? 0) > (W.body ?? 0) ? 'head' : 'body']], k);
    if (b.sick <= DOWN) return;
    drop(k);
    if (things.pose(k) !== 'lie' && !things.of(k).at.hand && things.of(k).at.back === undefined) {
      const w = things.at(k, t),
        o = things.of(k),
        f = from.floors(w.p[0], w.p[2], k).find((s) => !s.slight && s.y <= w.p[1] + 0.1);
      submit([['things.move', k, 1, o.at, things.seat(f?.k ?? 0, [w.p[0], f?.y ?? w.p[1], w.p[2]], w.q, t)], ['things.shape', k, from.up(k, 'lie')]], k);
    }
  };
  // 물건이 이 세기에 부서지나(부서졌으면 true). 부서지면 맞은 데에서 갈라지고, 담겼던 것이 쏟아진다
  const crack = (k, b) => {
    const o = things.of(k),
      K = truth.kinds[o.kind] ?? {},
      f = things.form(k);
    /* 벌써 낱낱인 것은 더 갈라질 것이 없다 */ if (things.unit(k) < 1) return false;
    const w = things.at(k, time.now()),
      p = spin([-w.q[0], -w.q[1], -w.q[2], w.q[3]], (b.at ?? b.p).map((v, i) => v - w.p[i])),
      x = spotOn(f.parts, p),
      m = truth.mats[K.rind?.mat ?? f.parts[x.i].mat ?? known.kinds[o.kind].mat],
      B = f.boxes[x.i],
      l = spin([-w.q[0], -w.q[1], -w.q[2], w.q[3]], b.dir),
      along = (v) => (v[0] * l[0] + v[1] * l[1] + v[2] * l[2]) * (v[0] * l[0] + v[1] * l[1] + v[2] * l[2]),
      /* 얇은 쪽부터 { v 축, h 그쪽 반 길이 } */ [thin, mid] = [B.u, B.v, B.w].map((v, i) => ({ v, h: B.h[i] })).sort((a, c) => a.h - c.h),
      rind = from.rind(k, x.i, p, l),
      g = longOf(f.parts[x.i]),
      own = from.hard(k, x.i),
      flex = (things.still(k) && from.flex(k, b.p, b.dir)) || Infinity;
    /* 걸친 것이 얹힌 무게에 휘어 부러지는 것은 받침의 법칙(strain)이 센다 */ if (!m.hold || (b.N && flex !== Infinity)) return false;
    /* 가장 깊이 벤 데 [가운데에서 잰 점, 남은 몫] */ const nick = (x.i ? [] : from.nicks(k)).reduce((a, n) => (n[1] < a[1] ? n : a), [0, 1]),
      /* 결을 따라, 결을 가로질러 지금 버티는 세기 */ [N, C] = [1, 0].map((grain) => from.now(k, x.i, { grain, cut: nick[1] }));
    const hit = {
        hard: Math.min(own, b.hard),
        /* 두 겉이 둥글수록 좁게 닿는다. 무른 쪽이 눌리며 삼킨다 */ round: 1 / (1 / from.round(k, x.i) + 1 / (b.round ?? Infinity)),
        /* 결이 있는 것은 얇게 두른 데와 판이 결을 따라 갈라진다. 휘는 뻣뻣함은 두 쪽의 가운데다 */ hold: C.hold,
        stiff: Math.sqrt(N.stiff * C.stiff),
        th: rind?.th ?? 2 * thin.h,
        span: mid.h,
        shell: rind?.shell ?? 0,
        part: rind?.part,
        stand: rind && m.across && { hold: C.hold + (N.hold - C.hold) * rind.stand, stiff: N.stiff },
        /* 맞은 데의 바로 밑이 받쳐진 판은 휠 데가 없다 */ bedded: things.still(k) && !joins.of(k).length && from.flex(k, b.p, b.dir) === Infinity,
        kg: b.P > 0 ? (b.P * b.P) / (2 * b.J) : Infinity,
        dens: m.dens,
        flex,
      },
      E = b.N ? leans(b.N, hit) : (b.E ?? b.J),
      /* 판은 제 면에 곧게 맞은 몫만 휜다. 제 면을 따라 맞은 몫은 그쪽 길이를 다 쪼개야 깨지고, 결을 따라 맞으면 결 사이가 벌어진다 */ up = rind ? 0 : 1 - along(thin.v),
      split = up && { ...hit, bedded: true, flex: Infinity, span: Math.sqrt([B.u, B.v, B.w].reduce((n, v, i) => n + (v === thin.v ? 0 : along(v) * B.h[i] * B.h[i]), 0) / up), hold: C.hold + (N.hold - C.hold) * (1 - along(g.x)) },
      /* 질긴 것은 끊기기 앞에 우그러지며 삼킨다. 벌써 우그러진 만큼은 덜 삼킨다 */ gives = dents({ ...hit, draw: m.draw }) * (1 - (o.marks?.dent ?? 0)),
      over = (e) => Math.max(cracks({ ...hit, E: e * (1 - up) }), split ? cracks({ ...split, E: e * up }) : 0);
    /* 한 번에 못 깨는 세기도 금을 조금씩 키운다. 받은 몫을 거듭 더해 1이면 깨진다(Miner) */ const r = over(E),
      /* 이어서 무거워지는 것은 한 번 눌리는 것이다. 앞에 눌린 만큼은 벌써 더했다 */ worn = r <= 1 ? (o.marks?.worn ?? 0) + pow(r, TIRES) - (b.was ? pow(over(leans(b.was, hit)), TIRES) : 0) : 1;
    if (worn < 1) {
      if (worn - (o.marks?.worn ?? 0) > FAINT) submit([['things.shape', k, undefined, { worn }]], k);
      return false;
    }
    if (gives && over(E - gives) <= 1) {
      submit([['things.shape', k, undefined, { dent: Math.min(1, Math.round(1e3 * (1 - (1 - (o.marks?.dent ?? 0)) * Math.max(0, 1 - E / gives))) / 1e3) }]], k);
      return false;
    }
    /* 깨지는 데 든 만큼을 뺀 것이 더 잘게 부순다 */ let [lo, hi] = [0, E - gives];
    for (let i = 0; i < 20; i++) over((lo + hi) / 2) > 1 ? (hi = (lo + hi) / 2) : (lo = (lo + hi) / 2);
    /* 껍데기 속의 것은 껍데기와 함께 갈리지 않는다 */ const many = K.rind ? 2 : shards({ E: E - gives - hi, splits: m.across?.splits ?? m.splits, th: hit.th, vol: f.parts.reduce((n, p) => n + volumeOf(p), 0) }),
      cut = from.cut(k, x.i, /* 벤 데가 있으면 거기가 먼저 간다 */ nick[1] < 1 ? nick[0] : Math.max(-0.6 * g.l, Math.min(0.6 * g.l, x.s)), { broken: 1, ...(o.marks?.worn ? { worn: 0 } : {}) }, { many });
    if (!cut && o.marks?.broken) return false;
    const t = time.now(),
      ops = [];
    /* 담겼던 것은 있던 데에서 떨어진다. 어디에 고이고 무엇이 받는지는 떨어짐과 물의 법칙이 한다 */ for (const c of cut ? things.in(k) : []) ops.push(['things.move', c.k, c.n, c.at, { p: [w.p[0], w.p[1] + 0.02, w.p[2]], q: w.q }]);
    submit(ops, k);
    submit(cut ?? [['things.shape', k, undefined, { broken: 1 }]], k);
    submit([['news.put', { t, kind: 'event', p: w.p, what: { like: o.kind, n: 1, how: 'broke' }, loud: Math.min(1, 0.15 + 0.3 * (m.ring ?? 0) + 0.002 * E) }]], k);
    return true;
  };
  // by 가 k 를 p 에서 힘 N 으로 누른다. 산 몸도 물건도 같은 식이다: 눌려 자국 나며 삼킨 세기만큼 상한다. was 벌써 누르고 있던 힘: 그만큼이 상하게 한 것은 앞에 셌다
  const leant = (k, by, p, N, near = from.touches, was = 0) => ({ on: k, p, dir: [0, -1, 0], N, was, round: from.round(by, 0, [0, -1, 0]), /* 같은 힘이 위와 밑을 다 지난다. 더 단단한 쪽에 닿은 데가 먼저 간다 */ hard: Math.max(from.hard(by), ...near(k).filter((x) => x.n[1] > 0.5).map((x) => from.hard(x.k, 0, x.P[0]))) });
  // 그 무게가 딛고 있는 것들 [번호, 몫]: 담기고 쥐인 것은 저를 지닌 것을 따라간다
  const bases = (k, part = 1) => {
    const o = things.of(k),
      B = o ? bearersOf(o.at) : [];
    return B.length ? B.flatMap((h) => bases(h, part / B.length)) : o && things.still(k) ? [[k, part]] : [];
  };
  // 누르는 무게가 달라진 데서 밑으로 내려가며 저마다 받치고 있는 무게. 새로 놓인 것은 온 무게가, 더 무거워진 것은 늘어난 만큼이 새로 누른다. 같은 무게가 그대로 있는 동안은 다시 세지 않는다
  const pressed = (moved, grown = []) => {
    const L = [],
      more = new Map(),
      seen = new Set(),
      now = new Map(),
      had = new Map(),
      T = new Map(),
      /* 그 초에는 닿은 데가 그대로다 */ near = (k) => T.get(k) ?? T.set(k, from.touches(k)).get(k),
      down = (Q, fresh) => {
        for (const i of Q)
          for (const x of near(i)) {
            if (!x.k || !(x.n[1] > 0.5) || seen.has(x.k)) continue;
            seen.add(x.k);
            Q.push(x.k);
            L.push(leant(x.k, i, [0, 1, 2].map((n) => x.P.reduce((s, p) => s + p[n], 0) / x.P.length), 9.8 * from.burden(x.k, now, near), near, fresh ? 0 : 9.8 * from.burden(x.k, had, near, more)));
          }
      };
    down([...new Set(moved.map((m) => m.k))].filter((k) => things.of(k) && things.still(k)), 1);
    for (const [k, kg] of grown) for (const [b, part] of bases(k)) more.set(b, (more.get(b) ?? 0) + kg * part);
    down([...more].filter(([, kg]) => kg > 0).map(([k]) => k).sort((a, b) => a - b));
    return L.filter((b) => b.N > b.was);
  };
  const put = (L) => {
    const by = new Map();
    for (const b of L) if (things.of(b.on)) (by.get(b.on) ?? by.set(b.on, []).get(b.on)).push(b);
    for (const [k, A] of [...by].sort((a, b) => a[0] - b[0])) {
      if (bodies.of(k)) hurt(k, A);
      /* 한 초에 여러 번 맞았으면 그 하나하나가 깰 수 있다. 센 것부터, 깨질 때까지 */ else [...A].sort((x, y) => (y.J ?? 0) - (x.J ?? 0)).some((b) => crack(k, b));
    }
  };
  return {
    // 걷는 who 의 한 발이 k 를 디딘다. 온 무게가 거기 실린다
    step: (who, k, p) => put([leant(k, who, p, 9.8 * things.load(who))]),
    run: (moved, names) => {
      const L = blows.all();
      if (L.length) submit([['blows.clear']], 0);
      put([...L, ...pressed(moved, names.get('things.load'))]);
      for (const k of new Set(names.get('bodies.hurt') ?? [])) ails(k);
    },
  };
};
