// 받침. 무엇이 놓이거나 떼이거나 맞거나 바람이 불면, 닿고 이어진 것들이 그 힘을 버티는지 센다. 버티지 못하는 데가 풀리거나 뽑히거나 부러지고, 붙들 것이 없는 것은 움직이기 시작한다
// 셋보다 많은 함수를 제출하는 까닭: 풀림 · 부러짐 · 움직임이 한 번의 계산에서 함께 나온다
import { balance, bends } from '../0-kernel/strain.js';
import { longOf, notchOf } from '../0-kernel/cleave.js';
import { flow, solid, struck } from '../0-kernel/tumble.js';
import { spin, mul, moved as lay } from '../0-kernel/shape.js';
import { peak, springOf } from '../0-kernel/harm.js';
import { firmness } from '../0-kernel/force.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.kg', 'things.form', 'things.boxes', 'things.near', 'things.still', 'things.on', 'things.kept', 'things.moved', 'things.all', 'things.load', 'bodies.of', 'time.now', 'joins.of', 'joins.get', 'joins.was', 'ground.midOf', 'ground.y', 'sky.wind', 'sky.blows', 'blows.all', 'from.group', 'from.frame', 'from.inner', 'from.spot', 'from.touches', 'from.scene', 'from.currents', 'from.mass', 'from.pushes', 'from.driven', 'from.cut', 'from.borne'],
  submit: ['joins.untie', 'joins.tie', 'things.shape', 'things.gain', 'things.lose', 'things.turn', 'things.move', 'news.put'],
  on: ['things.place', 'joins', 'ground', 'blows.put'],
};
// 이보다 약한 바람은 서 있는 것을 흔들지 못한다(m/s) · 바람의 세기를 재는 눈금(m/s). 잠정
const BREEZE = 4,
  NOTCH = 0.5,
  /* 지고 있는 무게를 몇으로 나눈 눈금인가. 잠정 */ STEP = 10,
  /* 때린 것의 세기로 얻은 빠르기가 이보다 느리면 문질림에 멎는다(m/s) */ NUDGE = 0.12,
  /* 이만큼 단단히 감긴 끈은 미끄러지지 않고 끊어진다. 잠정 */ TIGHT = 0.8;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, joins, ground, sky, from, blows } = read;
  const solidly = (k) => {
    const o = things.of(k);
    return !!o && things.still(k) && (!known.kinds[o.kind].flows || joins.of(k).length > 0) && o.at.hung === undefined && o.at.twig === undefined;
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
      L.push([+s, Math.max(0.05, 1 - o.s.work[key] / notchOf(g, Y))]);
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
  const weigh = (seeds, push = [], up) => {
    const { ks, T } = from.group(seeds, new Map(), up);
    /* 지금 손으로 밀고 있는 이들의 힘도 함께 걸린다 */ push = [...push, ...ks.flatMap((k) => from.pushes(k).map((h) => [k, h.p, h.F]))];
    const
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
      /* 위에 얹혀 있던 것도 저마다 움직인다 */ top = things.on(k).filter((c) => c.at.hung === undefined && !bodies.of(c.k) && !known.kinds[c.kind].flows).map((c) => c.k);
    submit([['things.move', k, o.n, o.at, { way: [w.p], from: t, v: 0, end: t + 1, q: w.q, falls: 1, go: { v: go.v ?? [0, 0, 0], w: go.w ?? [0, 0, 0], ...(go.wind ? { wind: 1 } : {}), ...(go.root ? { root: go.root, sunk: 1 } : {}) } }]], k);
    for (const c of top) launch(c);
    /* 그 위에 있던 몸은 제 무게로 따로 떨어진다. 무엇이 저를 받치는지는 떨어짐의 법칙이 본다 */ for (const c of things.on(k)) {
      if (!bodies.of(c.k) || c.at.way) continue;
      const d = things.at(c.k, t);
      submit([['things.move', c.k, 1, c.at, { p: d.p, q: d.q }]], k);
    }
    /* 땅에서 잰 자리로 걸려 있던 것은 이제 걸린 것을 따라간다 */ for (const c of things.kept(k)) {
      if (c.at.hung !== k || c.at.on !== undefined) continue;
      const u = [-w.q[0], -w.q[1], -w.q[2], w.q[3]],
        d = things.at(c.k, t);
      submit([['things.move', c.k, c.n, c.at, { hung: k, on: k, p: spin(u, d.p.map((v, i) => v - w.p[i])), q: mul(u, d.q) }]], k);
    }
  };
  // 정말 움직이나: 조금 흘려 본다. 받침의 계산은 아슬아슬한 것을 움직인다고 할 수 있다
  const moves = (k, wind) => {
    const N = from.scene([k], time.now()),
      b = from.driven(N.B[0], wind),
      p = [...b.p],
      q = [...b.q];
    const r = flow({ ...N, sec: 0.6 });
    return !r.quiet || Math.abs(b.p[0] - p[0]) + Math.abs(b.p[1] - p[1]) + Math.abs(b.p[2] - p[2]) > 0.03 || Math.abs(b.q[0] - q[0]) + Math.abs(b.q[1] - q[1]) + Math.abs(b.q[2] - q[2]) > 0.03;
  };
  const tell = (k, p, what, loud) => submit([['news.put', { t: time.now(), kind: 'event', p, what: { like: things.of(k).kind, n: 1, ...what }, loud }]], k);
  // 부러진다
  const snap = (k, s) => {
    const p = things.at(k, time.now()).p,
      g = longOf(things.form(k).parts[0]),
      ops = from.cut(k, 0, Math.max(-0.85 * g.l, Math.min(0.85 * g.l, s)), { snapped: 1 });
    if (!ops) return;
    submit(ops, k);
    submit([['news.put', { t: time.now(), kind: 'event', p, what: { like: things.of(k).kind, n: 1, how: 'snap' }, loud: Math.min(1, 0.2 + 0.02 * things.kg(k)) }]], k);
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
  // sure 는 다시 흘려 보지 않아도 된다는 뜻이다
  const act = (R, wind, laden) => {
    for (const i of R.untie) undo(i);
    for (const [k, s] of R.snap) snap(k, s);
    for (const [k, b] of R.up) {
      const n = Math.sqrt(b.lean[0] * b.lean[0] + b.lean[2] * b.lean[2]) || 1;
      tell(k, things.at(k, time.now()).p, { how: 'up' }, 0.3);
      launch(k, { w: [(0.15 * b.lean[0]) / n, 0, (0.15 * b.lean[2]) / n], root: b.root, wind });
    }
    const sure = laden || R.untie.length + R.snap.size + R.up.size > 0;
    for (const k of R.loose) if (things.of(k) && things.still(k) && (sure || joins.of(k).length || moves(k, wind))) launch(k, { wind });
  };
  // 맞은 것. 붙들린 것은 휘며 멈추는 힘을, 그냥 놓인 것은 밀려난 빠르기를 얻는다
  const hits = () => {
    const P = [];
    for (const b of blows.all()) {
      const o = things.of(b.on);
      /* 떨어지다 부딪힌 것이 얼마나 튀었는지는 떨어짐의 계산에 벌써 들어 있다 */ if (!o || b.fell || bodies.of(b.on) || !solidly(b.on)) continue;
      const f = things.form(b.on),
        L = from.touches(b.on),
        held = joins.of(b.on).length || L.some((x) => !x.k && x.d > 0.08);
      if (!held) {
        const w = things.at(b.on, time.now()),
          g = from.inner(b.on),
          s = struck(solid({ boxes: f.boxes.map((x, i) => ({ ...x, c: [...x.c], m: g.ms[i] })), kg: from.mass(b.on), p: w.p, q: w.q }), b.p, b.dir.map((v) => v * b.P)),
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
  // 받치는 것이 새로 세어야 할 만큼 무게가 달라졌나. 지고 있는 무게의 열에 하나쯤 되는 눈금을 넘을 때만 센다. 눈금은 자리에 박혀 있어 조금씩 쌓여도 언젠가 넘는다
  const matters = (k, d) => {
    const now = things.load(k),
      was = Math.max(0, now - d);
    let s = Math.max(0.1, things.kg(k));
    while (2 * s <= Math.max(now, was)) s *= 2;
    return Math.floor((STEP * now) / s) !== Math.floor((STEP * was) / s);
  };
  const react = (moved, names) => {
    const t = time.now(),
      S = new Set() /* 온 무리를 다시 셀 것 */,
      A = new Set() /* 저와 제 위의 것만 */,
      put = (k) => solidly(k) && S.add(k),
      stir = (k, d) => {
        /* 담긴 것과 달린 것의 무게는 그것을 받치는 것까지 간다 */ let i = k;
        while (i !== undefined && things.of(i) && !things.of(i).at.p) i = things.of(i).at.in ?? things.of(i).at.hung ?? things.of(i).at.twig;
        if (i !== undefined && solidly(i) && matters(i, d)) S.add(i);
      },
      around = (p, r) => {
        for (const n of things.near(p, r, t)) put(n.k);
      };
    for (const m of moved) {
      const o = things.of(m.k),
        a = m.from,
        body = o && bodies.of(m.k),
        kg = o ? things.load(m.k) : (m.kg ?? 0);
      /* 몸이 움직이거나 자세를 바꾸면 그 위에 얹혀 있던 것이 흘러내린다 */ if (body) for (const c of things.on(m.k)) A.add(c.k);
      if (o && solidly(m.k)) {
        if (joins.of(m.k).length) S.add(m.k);
        else if (!body) A.add(m.k);
        for (const i of new Set(from.touches(m.k).filter((x) => x.k && x.n[1] >= 0.5).map((x) => x.k))) stir(i, kg);
      }
      if (o) for (const h of [o.at.in, o.at.hung, o.at.twig]) if (h !== undefined) stir(h, kg);
      if (!a) continue;
      for (const h of [a.in, a.hung, a.twig]) if (h !== undefined && things.of(h)) stir(h, -kg);
      if (!a.p || a.hung !== undefined || a.twig !== undefined) continue;
      const b = a.on === undefined ? { p: [0, 0, 0], q: [0, 0, 0, 1] } : things.of(a.on) && things.at(a.on, t);
      if (!b) continue;
      const p = a.on === undefined ? a.p : spin(b.q, a.p).map((v, i) => v + b.p[i]);
      /* 아주 없어진 것은 모양을 모르므로 둘레를 다 본다 */ if (!o) {
        if (!known.kinds[m.like]?.flows) around(p, 0.7);
        if (a.on !== undefined) stir(a.on, -kg);
        continue;
      }
      if (known.kinds[o.kind].flows) {
        if (a.on !== undefined) stir(a.on, -kg);
        continue;
      }
      const q = a.on === undefined ? (a.q ?? [0, 0, 0, 1]) : a.q ? mul(b.q, a.q) : b.q,
        f = things.form(m.k),
        /* 떠난 자리에서 닿아 있던 것들 */ B = f.boxes.map((x, i) => ({ ...lay(x, p, q), round: !!f.parts[i]?.rod, i }));
      for (const x of from.touches(m.k, B)) {
        if (!x.k) continue;
        if (x.n[1] >= 0.5) stir(x.k, -kg);
        else if (!body) put(x.k);
      }
      /* 닿아 있지는 않았어도 그 바로 위에 떠 있던 것은 이제 받치는 것이 없는 줄 드러난다. 몸은 자세가 바뀌면 떠난 모양을 모르므로 늘 이렇게 본다 */ for (const n of things.near(p, body ? 0.9 : f.reach, t)) if (solidly(n.k) && !bodies.of(n.k) && !joins.of(n.k).length && !from.borne(n.k)) A.add(n.k);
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
    if (names.has('blows.put')) for (const b of blows.all()) put(b.on);
    const done = new Set();
    for (const [Q, up] of [
      [S, 0],
      [A, 1],
    ])
      for (const k of [...Q].sort((a, b) => a - b)) {
        if (done.has(k) || !solidly(k)) continue;
        const R = weigh([k], H, up);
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
  // 걷는 몸이 그 위를 지난다. 밟고 지나는 점 p 에 몸무게를 실어, 그것이 휘어 부러지거나 떨어지는지 본다. 돌려주는 것: 디딘 것이 무너졌나
  const tread = (who, k, p) => {

    if (!solidly(k)) return false;
    const R = weigh([k], [[k, p, [0, -9.8 * things.load(who), 0]]], 2);
    act({ ...R, loose: R.loose.filter((i) => i === k) }, 0, 1);
    return !things.of(k) || !things.still(k) || R.snap.has(k);
  };
  return { run: (a, names) => (names ? react(a, names) : slow()), weigh, tread };
};
