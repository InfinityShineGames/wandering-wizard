// 받침. 무엇이 놓이거나 떼이거나 맞거나 바람이 불면, 닿고 이어진 것들이 그 힘을 버티는지 센다. 버티지 못하는 데가 풀리거나 뽑히거나 부러지고, 붙들 것이 없는 것은 움직이기 시작한다
// 셋보다 많은 함수를 제출하는 까닭: 풀림 · 부러짐 · 움직임이 한 번의 계산에서 함께 나온다
import { balance, bends } from '../0-kernel/strain.js';
import { cleave, longOf, settle, shifted } from '../0-kernel/cleave.js';
import { flow, solid, struck } from '../0-kernel/tumble.js';
import { spin } from '../0-kernel/shape.js';
import { peak, springOf } from '../0-kernel/harm.js';
import { firmness } from '../0-kernel/force.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.kg', 'things.form', 'things.boxes', 'things.near', 'things.still', 'things.on', 'things.kept', 'things.moved', 'things.all', 'bodies.of', 'time.now', 'joins.of', 'joins.get', 'joins.was', 'ground.midOf', 'ground.y', 'sky.wind', 'sky.blows', 'blows.all', 'from.group', 'from.frame', 'from.inner', 'from.spot', 'from.touches', 'from.scene', 'from.currents'],
  submit: ['joins.untie', 'joins.tie', 'things.shape', 'things.gain', 'things.move', 'news.put'],
  on: ['things.place', 'joins', 'ground', 'blows.put'],
};
// 이보다 약한 바람은 서 있는 것을 흔들지 못한다(m/s) · 바람의 세기를 재는 눈금(m/s). 잠정
const BREEZE = 4,
  NOTCH = 0.5,
  /* 때린 것의 세기로 얻은 빠르기가 이보다 느리면 문질림에 멎는다(m/s) */ NUDGE = 0.12,
  /* 이만큼 단단히 감긴 끈은 미끄러지지 않고 끊어진다. 잠정 */ TIGHT = 0.8;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, joins, ground, sky, from, blows } = read;
  const solidly = (k) => {
    const o = things.of(k);
    return !!o && things.still(k) && !known.kinds[o.kind].flows && o.at.hung === undefined && o.at.twig === undefined;
  };
  const matOf = (k, i = 0) => truth.mats[things.form(k).parts[i]?.mat ?? known.kinds[things.of(k).kind].mat];
  const single = (k) => things.form(k).parts.length === 1 && !things.form(k).flows;
  // 파인 데: 받은 일 가운데 날이 판 것 [가운데에서 잰 점, 남은 몫]
  const thin = (k) => {
    const o = things.of(k),
      L = [];
    for (const key in o.s.work ?? {}) {
      const [how, i, s] = key.split(':');
      if (how !== 'cut' || +i) continue;
      const g = longOf(things.form(k).parts[0]),
        Y = firmness(matOf(k), o.s.wet ?? 0);
      L.push([+s, Math.max(0.05, 1 - o.s.work[key] / (o.n * g.area * Y * 0.5 * g.deep))]);
    }
    return L;
  };
  // 이 조각이 받은 힘에 얼마나 휘나
  const bent = (k, F) => {
    const o = things.of(k),
      m = matOf(k),
      hold = truth.kinds[o.kind]?.hold ?? m.hold;
    if (!hold) return null;
    const b = things.boxes(k, time.now())[0],
      p = things.form(k).parts[0],
      x = p.rod
        ? { v: b.v, l: b.h[1], rod: p.r }
        : (([l, w, th]) => ({ v: l[0], l: l[1], b: w[1], th: th[1], n: th[0] }))(
            [
              [b.u, b.h[0]],
              [b.v, b.h[1]],
              [b.w, b.h[2]],
            ].sort((a, c) => c[1] - a[1]),
          );
    /* 덩이는 휘지 않는다 */ if (!p.rod && x.l < 3 * x.th) return null;
    return bends({ c: b.c, ...x, kg: things.kg(k), hold, stiff: m.stiff, thin: thin(k) }, F);
  };
  // 한 무리를 센다. push [[번호, 점, 힘], …]
  const weigh = (seeds, push = []) => {
    const { ks, T } = from.group(seeds),
      R = { ks, untie: [], up: new Map(), snap: new Map(), loose: [], worst: 0 },
      gone = new Set(),
      less = new Set();
    let F, r;
    for (let n = 0; n < 40; n++) {
      F = from.frame(
        ks.filter((k) => !less.has(k)),
        { T, gone, less, push },
      );
      if (!F.K.length) break;
      r = balance(F.P, F.L);
      const bad = [];
      F.L.forEach((l, i) => {
        if (l.kind === 'tie' && r.r[i] > 1) bad.push({ r: r.r[i], tie: l.i });
        if (l.kind === 'root' && r.r[i] > 1 && !bodies.of(F.K[l.a])) bad.push({ r: r.r[i], up: F.K[l.a], root: [l.p[0], ground.y(l.p[0], l.p[2]) ?? l.p[1], l.p[2]], lean: r.lean[l.a] });
        if (l.kind !== 'lean') R.worst = Math.max(R.worst, r.r[i]);
      });
      F.K.forEach((k, i) => {
        if (!single(k) || bodies.of(k)) return;
        const A = [];
        F.L.forEach((l, j) => {
          if (l.a === i) A.push([l.p, r.f[j], r.m[j]]);
          else if (l.b === i) A.push([l.p, r.f[j].map((v) => -v), r.m[j].map((v) => -v)]);
        });
        for (const [p, f] of F.P[i].push) A.push([p, f]);
        const b = bent(k, A);
        if (b) R.worst = Math.max(R.worst, b.r);
        if (b && b.r > 1) bad.push({ r: b.r, snap: k, s: b.s });
      });
      if (!bad.length) break;
      /* 가장 버거운 데부터. 거기가 풀리면 남은 것이 다시 나눠 받는다 */ const top = Math.max(...bad.map((b) => b.r));
      for (const b of bad) {
        if (b.r < 0.8 * top) continue;
        if (b.tie !== undefined) {
          gone.add(b.tie);
          R.untie.push(b.tie);
        } else {
          const k = b.up ?? b.snap;
          less.add(k);
          if (b.up) R.up.set(k, b);
          else R.snap.set(k, b.s);
        }
      }
    }
    if (F?.K.length && r) R.loose = F.K.filter((k, i) => r.moves[i] && !bodies.of(k));
    R.F = F;
    R.r = r;
    return R;
  };
  const launch = (k, go = {}) => {
    const t = time.now(),
      o = things.of(k);
    if (!o || o.at.way || o.at.hand) return;
    const w = things.at(k, t),
      /* 위에 얹혀 있던 것도 저마다 움직인다 */ top = things.on(k).filter((c) => !bodies.of(c.k) && !known.kinds[c.kind].flows).map((c) => c.k);
    submit([['things.move', k, o.n, o.at, { way: [w.p], from: t, v: 0, end: t + 1, q: w.q, falls: 1, go: { v: go.v ?? [0, 0, 0], w: go.w ?? [0, 0, 0], ...(go.wind ? { wind: 1 } : {}), ...(go.root ? { root: go.root, sunk: 1 } : {}) } }]], k);
    for (const c of top) launch(c);
  };
  // 정말 움직이나: 조금 흘려 본다. 받침의 계산은 아슬아슬한 것을 움직인다고 할 수 있다
  const moves = (k, wind) => {
    const N = from.scene([k], time.now()),
      b = N.B[0],
      p = [...b.p],
      q = [...b.q];
    if (wind) {
      const F = from.currents(k);
      if (F.length) b.f = F.reduce((s, [, f]) => [s[0] + f[0], s[1] + f[1], s[2] + f[2]], [0, 0, 0]);
    }
    const r = flow({ ...N, sec: 0.6 });
    return !r.quiet || Math.abs(b.p[0] - p[0]) + Math.abs(b.p[1] - p[1]) + Math.abs(b.p[2] - p[2]) > 0.03 || Math.abs(b.q[0] - q[0]) + Math.abs(b.q[1] - q[1]) + Math.abs(b.q[2] - q[2]) > 0.03;
  };
  const tell = (k, p, what, loud) => submit([['news.put', { t: time.now(), kind: 'event', p, what: { like: things.of(k).kind, n: 1, ...what }, loud }]], k);
  // 둘로 부러진다. 붙들린 쪽이 번호를 잇고, 떨어져 나간 쪽이 새것이 된다
  const snap = (k, s) => {
    const t = time.now(),
      o = things.of(k),
      parts = things.form(k).parts,
      w = things.at(k, t),
      g = longOf(parts[0]),
      side = (p) => (p[0] - g.c[0]) * g.x[0] + (p[1] - g.c[1]) * g.x[1] + (p[2] - g.c[2]) * g.x[2] < s,
      at = Math.max(-0.85 * g.l, Math.min(0.85 * g.l, s)),
      [A, B] = cleave(parts, 0, at);
    if (!B) return;
    const J = joins.of(k),
      mine = (j) => side(j.a === k ? j.pa : j.pb),
      held = [1, 0].map((v) => J.filter((j) => mine(j) === !!v).length),
      /* 땅에 박힌 쪽 */ low = from.touches(k).some((x) => !x.k && x.d > 0.08) ? side(spin([-w.q[0], -w.q[1], -w.q[2], w.q[3]], [0, -9, 0])) : null,
      front = low ?? (held[0] !== held[1] ? held[0] > held[1] : at >= 0),
      [stay, off] = front ? [A, B] : [B, A],
      C = settle(off),
      st = Object.fromEntries(Object.entries(o.s).filter(([n]) => n !== 'work')),
      marks = { ...o.marks, snapped: 1 },
      ops = [
        ['things.shape', k, stay, { snapped: 1 }],
        ['things.gain', { kind: o.kind, n: 1, shape: C.parts, s: st, marks }, { p: shifted(w.p, w.q, C.off), q: w.q }],
      ];
    for (const j of J) {
      if (mine(j) === front) continue;
      ops.push(['joins.untie', j.i]);
      const { i, ...rest } = j;
      ops.push(['joins.tie', { ...rest, ...(j.a === k ? { a: { of: 1 }, pa: j.pa.map((v, n) => v - C.off[n]) } : { b: { of: 1 }, pb: j.pb.map((v, n) => v - C.off[n]) }) }]);
      void i;
    }
    submit(ops, k);
    tell(k, w.p, { how: 'snap' }, Math.min(1, 0.2 + 0.02 * things.kg(k)));
  };
  // 이음이 풀린다. 감았던 끈은 거기서 떨어지고 감긴 자국이 남는다
  const undo = (i) => {
    const j = joins.get(i);
    if (!j) return;
    const t = time.now(),
      R = j.by.k !== undefined ? things.of(j.by.k) : null,
      ops = [['joins.untie', i]];
    if (R && R.at.hung !== undefined) {
      const w = things.at(R.k, t);
      ops.push(['things.shape', R.k, undefined, (j.firm ?? 1) >= TIGHT ? { frayed: 1 } : { bent: Math.round(j.by.turns ?? 1) }], ['things.move', R.k, R.n, R.at, { p: w.p, q: w.q }]);
    }
    submit(ops, j.a);
    tell(j.a, from.spot(j.a, j.pa), { how: 'slip' }, 0.2);
  };
  const act = (R, wind) => {
    for (const i of R.untie) undo(i);
    for (const [k, s] of R.snap) snap(k, s);
    for (const [k, b] of R.up) {
      const n = Math.sqrt(b.lean[0] * b.lean[0] + b.lean[2] * b.lean[2]) || 1;
      tell(k, things.at(k, time.now()).p, { how: 'up' }, 0.3);
      launch(k, { w: [(0.15 * b.lean[0]) / n, 0, (0.15 * b.lean[2]) / n], root: b.root, wind });
    }
    const sure = R.untie.length + R.snap.size + R.up.size > 0;
    for (const k of R.loose) if (things.of(k) && things.still(k) && (sure || joins.of(k).length || moves(k, wind))) launch(k, { wind });
  };
  // 맞은 것. 붙들린 것은 휘며 멈추는 힘을, 그냥 놓인 것은 밀려난 빠르기를 얻는다
  const hits = () => {
    const P = [];
    for (const b of blows.all()) {
      const o = things.of(b.on);
      if (!o || bodies.of(b.on) || !solidly(b.on)) continue;
      const f = things.form(b.on),
        L = from.touches(b.on),
        held = joins.of(b.on).length || L.some((x) => !x.k && x.d > 0.08);
      if (!held) {
        const w = things.at(b.on, time.now()),
          g = from.inner(b.on),
          s = struck(solid({ boxes: f.boxes.map((x, i) => ({ ...x, c: [...x.c], m: g.ms[i] })), kg: things.kg(b.on), p: w.p, q: w.q }), b.p, b.dir.map((v) => v * b.P)),
          v = Math.sqrt(s.v[0] * s.v[0] + s.v[1] * s.v[1] + s.v[2] * s.v[2]);
        if (v > NUDGE && b.dir[1] > -0.8) launch(b.on, s);
        continue;
      }
      const K = truth.kinds[o.kind] ?? {},
        g = longOf(f.parts[0]),
        m = matOf(b.on),
        k = K.stiff ?? (f.parts[0].rod && m.stiff ? springOf({ stiff: m.stiff, r: f.parts[0].r, l: g.l, post: joins.of(b.on).length < 2 }) : 2e5);
      const N = peak(b.J, k);
      /* 엮은 벽과 얇은 판은 맞은 데가 뚫린다 */ if (K.tear && N > K.tear) {
        const w = things.at(b.on, time.now()),
          p = spin([-w.q[0], -w.q[1], -w.q[2], w.q[3]], b.p.map((v, i) => v - w.p[i]));
        snap(b.on, (p[0] - g.c[0]) * g.x[0] + (p[1] - g.c[1]) * g.x[1] + (p[2] - g.c[2]) * g.x[2]);
      } else P.push([b.on, b.p, b.dir.map((v) => v * N)]);
    }
    return P;
  };
  const react = (moved, names) => {
    const t = time.now(),
      S = new Set(),
      put = (k) => solidly(k) && S.add(k),
      around = (p, r) => {
        for (const n of things.near(p, r, t)) put(n.k);
      };
    for (const m of moved) {
      const o = things.of(m.k),
        a = m.from,
        r = o ? things.form(m.k).reach : 0.6;
      put(m.k);
      if (!a || (o && known.kinds[o.kind].flows && !a.p)) continue;
      if (a.hung !== undefined) put(a.hung);
      if (a.p && a.hung === undefined && a.twig === undefined) {
        const b = a.on === undefined ? { p: [0, 0, 0], q: [0, 0, 0, 1] } : things.of(a.on) && things.at(a.on, t);
        if (b) around(a.on === undefined ? a.p : spin(b.q, a.p).map((v, i) => v + b.p[i]), Math.min(3, r + 0.1));
        if (a.on !== undefined) put(a.on);
      }
      if (o?.at.on !== undefined) put(o.at.on);
      if (o?.at.hung !== undefined) put(o.at.hung);
    }
    for (const i of names.get('joins') ?? []) {
      const j = joins.get(i) ?? joins.was(i);
      if (j) for (const k of [j.a, j.b]) if (k) put(k);
    }
    for (const c of new Set(names.get('ground') ?? [])) {
      const [x, z] = ground.midOf(c);
      around([x, ground.y(x, z) ?? 0, z], 0.5);
    }
    const H = names.has('blows.put') ? hits() : [];
    for (const h of H) put(h[0]);
    const done = new Set();
    for (const k of [...S].sort((a, b) => a - b)) {
      if (done.has(k) || !solidly(k)) continue;
      const R = weigh([k], H);
      for (const i of R.ks) done.add(i);
      act(R);
    }
  };
  // 바람과 물이 미는 동안: 무리마다 이 바람을 버티는지 한 번 세고, 바람이나 무리가 달라지면 다시 센다. 붙든 답은 저장하지 않고, 다시 세어도 같다
  let seen = -1;
  const OF = new Map() /* 번호 → 무리 */,
    drop = (g) => {
      for (const k of g.ks) OF.delete(k);
      return g.ks;
    };
  const flocks = () => {
    const m = seen < 0 ? null : things.moved(seen),
      Q = new Set();
    if (!m) {
      OF.clear();
      for (const o of things.all()) Q.add(o.k);
      seen = things.moved(Infinity).to;
    } else {
      for (const k of new Set(m.ks)) {
        if (OF.has(k)) for (const i of drop(OF.get(k))) Q.add(i);
        Q.add(k);
      }
      seen = m.to;
    }
    for (const k of [...Q].sort((a, b) => a - b)) {
      if (OF.has(k) || !solidly(k) || bodies.of(k)) continue;
      const { ks } = from.group([k]);
      for (const i of ks) if (OF.has(i)) drop(OF.get(i));
      const g = { ks, was: null };
      for (const i of ks) OF.set(i, g);
    }
    return new Set(OF.values());
  };
  const slow = () => {
    const v = Math.ceil(sky.wind() / NOTCH) * NOTCH;
    if (v < BREEZE && !from.currents.wet) return;
    const d = sky.blows();
    for (const g of flocks()) {
      const sig = [v, d[0], d[1], ...g.ks.map((k) => Math.round(things.kg(k) * 10))].join();
      if (g.was === sig) continue;
      const push = g.ks.flatMap((k) => from.currents(k, v).map(([p, F]) => [k, p, F]));
      g.was = sig;
      if (!push.length) continue;
      const R = weigh(g.ks, push);
      if (R.untie.length || R.up.size || R.snap.size || R.loose.length) act(R, 1);
    }
  };
  return { run: (a, names) => (names ? react(a, names) : slow()), weigh };
};
