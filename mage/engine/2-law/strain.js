// 받침. 무엇이 놓이거나 떼이거나 맞거나 바람이 불면, 닿고 이어진 것들이 그 힘을 버티는지 센다. 버티지 못하는 데가 풀리거나 뽑히거나 부러지고, 붙들 것이 없는 것은 움직이기 시작한다
// 셋보다 많은 함수를 제출하는 까닭: 풀림 · 부러짐 · 움직임이 한 번의 계산에서 함께 나온다
import { balance, rooted } from '../0-kernel/strain.js';
import { longOf } from '../0-kernel/cleave.js';
import { solid, struck } from '../0-kernel/tumble.js';
import { spin, mul, moved as lay } from '../0-kernel/shape.js';
export const needs = {
  read: ['things.of', 'things.visc', 'things.bears', 'things.at', 'things.kg', 'things.dry', 'things.form', 'things.boxes', 'things.near', 'things.still', 'things.lies', 'things.on', 'things.kept', 'things.moved', 'things.all', 'things.load', 'bodies.of', 'time.now', 'joins.of', 'joins.get', 'joins.was', 'ground.midOf', 'ground.y', 'ground.run', 'ground.water', 'sky.wind', 'sky.blows', 'blows.all', 'from.hangs', 'from.group', 'from.weighs', 'from.frame', 'from.inner', 'from.spot', 'from.touches', 'from.together', 'from.currents', 'from.mass', 'from.pushes', 'from.driven', 'from.cut', 'from.bound', 'from.borne', 'from.bent', 'from.loads', 'from.float', 'from.flex', 'from.jolt', 'things.seat', 'from.floors', 'from.clear', 'from.soil', 'from.glide', 'from.hard', 'from.now', 'from.nicks', 'from.rides'],
  submit: ['joins.untie', 'joins.tie', 'things.shape', 'things.gain', 'things.lose', 'things.turn', 'things.move', 'news.put', 'blows.spend', 'bodies.feel'],
  on: ['things.place', 'joins', 'ground', 'blows.put'],
};
// 이보다 약한 바람은 서 있는 것을 흔들지 못한다(m/s) · 바람의 세기를 재는 눈금(m/s). 잠정
const BREEZE = 4,
  NOTCH = 0.5,
  /* 먼저 견주어 보는 바람(m/s). 답을 바꾸지 않고 다시 세는 수만 준다 */ PROBE = 10,
  /* 바람의 쪽을 재는 눈금: 1을 이만큼으로 나눈다(4면 열네 도쯤) */ WAYS = 4,
  /* 한쪽만 무거워지면 힘이 한데로 몰린다. 달라진 몫의 이만큼까지 버거워질 수 있다고 넉넉히 본다. 근거 없음 */ TILT = 10,
  /* 지고 있는 무게를 몇으로 나눈 눈금인가. 잠정 */ STEP = 10,
  /* 때린 것의 세기로 얻은 빠르기가 이보다 느리면 문질림에 멎는다(m/s) */ NUDGE = 0.12,
  /* 외워 두는 답의 수. 넘치면 모두 잊고 다시 센다 */ KEEP = 400,
  /* 밟은 무게를 따라 내려가는 가장 많은 수. 잠정 */ DEEP = 12;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, joins, ground, sky, from, blows } = read;
  const solidly = (k) => {
    return things.lies(k) && (things.visc(k) === undefined || joins.of(k).length > 0);
  };
  const matOf = (k, i = 0) => truth.mats[things.form(k).parts[i]?.mat ?? known.kinds[things.of(k).kind].mat];
  // 같은 놓임에는 같은 답이다. 무리의 자리 · 쪽 · 무게 · 닿은 데 · 걸린 힘 · 지금 세기와 파인 만큼이 끝자리까지 같으면 앞의 답을 쓰고, 하나라도 다르면 다시 센다. 저장하지 않는다
  const told = new Map(),
    once = (sort, sig, make) => {
      const o = told.get(sort);
      if (o && o.sig === sig) return o.v;
      if (told.size >= KEEP) told.clear();
      const v = make();
      told.set(sort, { sig, v });
      return v;
    };
  // 하중 셈이 읽는 모든 것. 무게와 닿은 데와 버티는 힘(이음 · 박힌 흙)은 F 에, 조각의 지금 세기와 벤 데는 뒤에 있다. 끝자리까지 같으면 앞의 답을 쓴다
  const reads = (F) => JSON.stringify([F.P, F.L, F.K.map((k) => ((o) => [things.at(k, time.now()).q, from.now(k), o.s.work, o.shape ? things.form(k).boxes.length : 0])(things.of(k)))]);
  // 하중과, 조각마다 휘는 만큼
  const reckon = (F) =>
    once(F.K.join(), reads(F), () => {
      const r = balance(F.P, F.L);
      return { r, bend: F.K.map((k) => (things.form(k).flows || bodies.of(k) ? null : from.bent(k, from.loads(k, F, r)))) };
    });
  // 한 무리를 센다. push [[번호, 점, 힘], …], had 벌써 본 닿은 데, rub 문질림이 이만큼으로 줄었다 치고
  const weigh = (seeds, push = [], up, had = new Map(), rub = 1) => {
    const { ks, T } = from.group(seeds, had, up);
    /* 지금 손으로 밀고 있는 이들의 힘도 함께 걸린다 */ push = [...push, ...ks.flatMap((k) => from.pushes(k).map((h) => [k, h.p, h.F])),
      /* 물은 바람이 없어도 띄우고 민다 */ ...ks.flatMap((k) => from.currents(k, 0).map(([p, F]) => [k, p, F]))];
    const
      R = { ks, untie: [], up: new Map(), snap: new Map(), loose: [], worst: 0 },
      gone = new Set(),
      less = new Set();
    let F, r, bend;
    for (let n = 0; n < 40; n++) {
      F = from.frame(
        ks.filter((k) => !less.has(k)),
        { T, gone, less, push },
      );
      if (rub < 1) for (const l of F.L) if (l.kind === 'lean') l.mu *= rub;
      if (!F.K.length) break;
      ({ r, bend } = reckon(F));
      const bad = [];
      F.L.forEach((l, i) => {
        if (l.kind === 'tie' && r.r[i] > 1) bad.push({ r: r.r[i], tie: l.i });
        if (l.kind === 'root' && r.r[i] > 1 && !bodies.of(F.K[l.a])) bad.push({ r: r.r[i], up: F.K[l.a], root: [l.p[0], ground.y(l.p[0], l.p[2]) ?? l.p[1], l.p[2]], lean: r.lean[l.a] });
        if (l.kind !== 'lean') R.worst = Math.max(R.worst, r.r[i]);
      });
      F.K.forEach((k, i) => {
        /* 움직이는 것도 붙든 데가 주는 만큼은 꺾인다: 못 하나에 걸려 돌아가려는 널 */ const b = bend[i];
        if (b) R.worst = Math.max(R.worst, b.r);
        if (b && b.r > 1) bad.push({ r: b.r, snap: k, s: b });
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
    /* 흙이 붙드는 것은 뽑히기 앞에는(up) 안 간다. 그 위의 것이 미끄러질 뿐이다 */ if (F?.K.length && r) R.loose = F.K.filter((k, i) => r.moves[i] && things.bears(k) >= 1 && /* 몸은 넘어지지 않게 가누고, 받은 힘을 발이 버티는 데까지 버틴다 */ (!bodies.of(k) || from.pushes(k).some((h) => from.glide.bears(k, h.F.map((v) => -v)) < 1)) && !F.L.some((l) => l.kind === 'root' && l.a === i));
    R.F = F;
    R.r = r;
    return R;
  };
  // 맞닿은 두 겉이 미끄러지기까지 얼마나 갔나: 옆으로 받은 힘 ÷ (문질림 × 누르는 힘). 0 옆으로 받는 힘이 없다 ~ 1 겨우 멎어 있다. R 바람 없이 센 답
  const slides = (g, R) => {
    if (falls(R)) return 1;
    const { F, r } = R;
    if (!r) return 0;
    const M = new Map();
    F.L.forEach((l, i) => {
      if (l.kind !== 'lean') return;
      const f = r.f[i],
        N = f[0] * l.n[0] + f[1] * l.n[1] + f[2] * l.n[2],
        at = `${l.a} ${l.of} ${l.n}`,
        m = M.get(at) ?? { t: [0, 0, 0], most: 0 };
      m.t = m.t.map((v, j) => v + f[j] - N * l.n[j]);
      m.most += l.mu * N;
      M.set(at, m);
    });
    const used = Math.max(0, ...[...M.values()].map(({ t, most }) => (most > 0 ? Math.sqrt(t[0] * t[0] + t[1] * t[1] + t[2] * t[2]) / most : 0))),
      /* 달라진 몫이 1 ÷ TILT 를 넘으면 어차피 다시 센다. 거기까지 문질림이 줄어도 되는 만큼 */ ease = 1 / (1 + 2 / TILT);
    /* 한 겉이 다 썼어도 딴 데가 나눠 받아 버틸 수 있다. 문질림을 그만큼 줄여 다시 세어 보고, 그래도 서면 그만큼은 남은 것이다 */ return used <= ease ? used : falls(weigh(g.ks, [], 0, g.T, ease)) ? 1 : ease;
  };
  // 무너지거나 움직이는 데가 있나
  const falls = (R) => R.untie.length > 0 || R.up.size > 0 || R.snap.size > 0 || R.loose.length > 0;
  // 물이 띄우고 있나
  const afloat = (k) => {
    const p = things.at(k, time.now()).p,
      y = from.float.at(k, p);
    return y !== null && p[1] <= y + 0.03;
  };
  const launch = (k, go = {}) => {
    const t = time.now(),
      o = things.of(k);
    /* 제 무게를 못 버티는 더미는 한 몸으로 구르지 못한다. 밑이 없어지면 떨어짐의 법칙이 곧게 내린다 */ if (!o || o.at.way || o.at.hand || things.bears(k) < 1) return;
    const w = things.at(k, t),
      /* 위에 얹혀 있던 것도 저마다 움직인다 */ top = things.on(k).filter((c) => c.at.hung === undefined && !bodies.of(c.k)).map((c) => c.k);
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
  // 정말 움직이나: 가만히 있을 수 없다고 나온 것들을 함께 조금 흘려 본다. 받침의 계산은 문질림으로 아슬아슬하게 버티는 것을 움직인다고 할 수 있다. push 걸린 힘 [[번호, 점, 힘], …]
  const moves = (ks, wind, push = []) => {
    /* 함께 흘려 보아 움직인 것만 움직이면, 가만히 있던 것이 막아 결국 제자리일 수 있다. 움직인 것끼리만 다시 흘려 보아 달라지지 않을 때까지 추린다 */ let L = ks;
    for (;;) {
      const M = drift(L, wind, push);
      if (M.length === L.length || !M.length) return M;
      L = M;
    }
  };
  const drift = (ks, wind, push) => {
    if (!ks.length) return [];
    /* 떨어짐의 법칙이 옮길 때와 같은 계산이다. 다르면 하나는 멎었다 하고 하나는 아니라 하여 끝없이 되풀이한다 */ const { N, was, r } = from.together(ks, time.now(), time.now(), undefined, (b) => {
      from.driven(b, wind);
      for (const [k, p, F] of push) if (k === b.k) (b.push ??= []).push({ r: spin([-b.q[0], -b.q[1], -b.q[2], b.q[3]], p.map((v, i) => v - b.p[i])), F, v: 5 });
    });
    return N.B.slice(0, ks.length)
      .filter((b, i) => {
        const w = was[i],
          far = [0, 1, 2].reduce((n, j) => n + Math.abs(b.p[j] - w.p[j]), 0),
          turned = [0, 1, 2].reduce((n, j) => n + Math.abs(b.q[j] - w.q[j]), 0);
        return far > 0.03 || turned > 0.03 || (!r.quiet && b.v[0] * b.v[0] + b.v[1] * b.v[1] + b.v[2] * b.v[2] > 0.0025);
      })
      .map((b) => b.k);
  };
  const tell = (k, p, what, loud) => submit([['news.put', { t: time.now(), kind: 'event', p, what: { like: things.of(k).kind, n: 1, ...what }, loud }]], k);
  // 부러진다
  const snap = (k, { i, at: s }) => {
    const p = things.at(k, time.now()).p,
      g = longOf(things.form(k).parts[i]),
      ops = from.cut(k, i, Math.max(-0.85 * g.l, Math.min(0.85 * g.l, s)), { snapped: 1 });
    if (!ops) return;
    submit([...ops, ['blows.spend', k]], k);
    submit([['news.put', { t: time.now(), kind: 'event', p, what: { like: things.of(k).kind, n: 1, how: 'snap' }, loud: Math.min(1, 0.2 + 0.02 * things.kg(k)) }]], k);
    /* 꺾은 힘이 아직 걸려 있으면 두 쪽은 그 힘에 밀려 간다. 갈라진 데가 맞물려 버티지 못한다 */ for (const i of new Set([k, ...from.touches(k).map((x) => x.k)])) if (things.of(i)?.at.p && things.still(i) && from.pushes(i).length) launch(i);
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
      ops.push(['things.shape', R.k, undefined, from.bound(j).snaps ? { frayed: 1 } : { bent: Math.round(j.by.turns ?? 1) }], ['things.move', R.k, R.n, R.at, { p: w.p, q: w.q }]);
    }
    submit(ops, j.a);
    tell(j.a, from.spot(j.a, j.pa), { how: 'slip' }, 0.2);
  };
  // 센 대로 한다. push 는 셀 때 건 힘. 돌려주는 것: 움직이기 시작한 것들
  const act = (R, wind, push) => {
    for (const i of R.untie) undo(i);
    for (const [k, s] of R.snap) snap(k, s);
    for (const [k, b] of R.up) {
      const n = Math.sqrt(b.lean[0] * b.lean[0] + b.lean[2] * b.lean[2]) || 1;
      tell(k, things.at(k, time.now()).p, { how: 'up' }, 0.3);
      launch(k, { w: [(0.15 * b.lean[0]) / n, 0, (0.15 * b.lean[2]) / n], root: b.root, wind });
    }
    const go = moves(
        /* 뜬 것은 물의 법칙이 데려간다. 매인 채 뜬 것은 끈을 물고 도는 것이라 여기서 센다 */ R.loose.filter((k) => things.of(k) && things.still(k) && (joins.of(k).length || !afloat(k))),
        wind,
        push,
      );
    for (const k of go) if (things.of(k) && things.still(k)) launch(k, { wind });
    return go;
  };
  // 맞은 몸도 받은 만큼의 빠르기를 얻는다. 발이 문지르며 멎을 때까지 밀려나고, 그 사이에 디딜 데가 없으면 떨어진다. 막는 것이 있으면 거기까지다
  const shoved = (k, b) => {
    const o = things.of(k),
      n = Math.sqrt(b.dir[0] * b.dir[0] + b.dir[2] * b.dir[2]),
      v = (b.P * n) / things.load(k);
    if (!(v > NUDGE) || !o.at.p || joins.of(k).length) return;
    const t = time.now(),
      w = things.at(k, t),
      ops = [],
      { p, base } = from.glide.to(k, [(b.dir[0] / n) * v, (b.dir[2] / n) * v]);
    if (Math.abs(p[0] - w.p[0]) + Math.abs(p[2] - w.p[2]) > 0.02) ops.push(['things.move', k, 1, o.at, base !== null ? things.seat(base, p, w.q, t) : { p, q: w.q }]);
    if (bodies.of(k).alive) ops.push(['bodies.feel', k, { what: 'push', dir: b.dir.map((x) => Math.round(x * 100) / 100), n: Math.round(b.P) }]);
    if (ops.length) submit(ops, k);
  };
  // 땅에 박히거나 놓인 것을 그 땅이 받치는 힘 { down 지금 받치는 힘(N), B 1m 더 들어갈 때마다 옆이 더 붙드는 힘(N/m), at }. 땅만 딛고 있지 않으면 null
  const footing = (k) => {
    if (joins.of(k).length) return null;
    const L = from.touches(k),
      G = L.filter((x) => !x.k && x.n[1] > 0.5);
    if (!G.length || L.some((x) => x.k && x.n[1] > 0.5)) return null;
    const at = things.at(k, time.now()),
      E = from.soil(at.p),
      R = G.map(({ b: x, d }) => {
        const around = (x.round ? 1.57 : 2) * 2 * (x.e[0] + x.e[2]);
        return { around, down: rooted({ deep: Math.max(0, d), around, foot: x.round && Math.abs(x.v[1]) > 0.7 ? 3.1416 * x.h[0] * x.h[0] : 4 * x.e[0] * x.e[2], ...E }).down };
      });
    return { at, down: R.reduce((s, x) => s + x.down, 0), B: E.grip * 1.6 * R.reduce((s, x) => s + x.around, 0), /* 다 들어가 땅과 나란해지면 누르는 것이 땅에 닿는다 */ top: Math.max(...things.boxes(k, time.now()).map((x) => x.c[1] + x.e[1])) - (ground.y(at.p[0], at.p[2]) ?? -Infinity) };
  };
  // x 만큼 들어간 자리로 옮기는 줄
  const deeper = (k, { at }, x) => ((o) => ['things.move', k, o.n, o.at, { ...o.at, p: [at.p[0], at.p[1] - x, at.p[2]], q: at.q, ...(o.at.on !== undefined ? { on: undefined } : {}) }])(things.of(k));
  // 얹힌 무게가 땅이 버티는 힘을 넘으면, 옆이 붙드는 힘까지 더해 버틸 때까지 가라앉는다
  const settles = (k) => {
    if (!things.of(k) || !solidly(k)) return;
    const S = footing(k),
      x = S && Math.min(S.top, (9.8 * from.weighs(k) - S.down) / S.B);
    if (x > 1e-4) submit([deeper(k, S, x)], k);
  };
  // 땅에 선 것을 위에서 치면 들어간다: 땅이 버티는 힘을 넘을 때, 받은 일을 다 쓸 때까지. 무엇이 어떻게 쳤는지는 묻지 않는다. 들어간 깊이. 맞은 데가 먼저 뭉개지면 그 힘까지만 밑으로 가므로 0
  const driven = (k, b, i) => {
    const S = b.dir[1] < 0 && b.J > 0 ? footing(k) : null;
    if (!S || S.down > (b.foot ?? 0) * Math.min(b.hard, from.hard(k))) return 0;
    const { down, B } = S,
      m = (b.P * b.P) / (2 * b.J),
      /* 말뚝박기의 식: 무거운 것으로 칠수록 많이 넘어간다. 들어가며 옆이 닿는 만큼 더 뻑뻑해진다: a·x + B·x²/2 = 일 */ J = (b.J * b.dir[1] * b.dir[1] * m) / (m + things.kg(k)),
      x = Math.min(S.top, (Math.sqrt(down * down + 2 * B * J) - down) / B);
    if (!(x > 1e-4)) return 0;
    /* 흙이 먹은 일은 깨는 데 다시 쓰지 않는다 */ submit([deeper(k, S, x), ['blows.spend', k, i, Math.max(0, 1 - (down * x + (B * x * x) / 2) / b.J)]], k);
    return x;
  };
  // 맞은 것. 붙들리거나 받쳐진 것은 휘며 멈추는 힘을, 그냥 놓인 것은 밀려난 빠르기를 얻는다
  const hits = () => {
    const P = [];
    for (const [i, b] of blows.all().entries()) {
      const o = things.of(b.on);
      /* 떨어지다 부딪힌 것이 얼마나 튀었는지는 떨어짐의 계산에 벌써 들어 있다 */ if (!o || b.fell || b.back || !(b.P > 0 || b.J > 0)) continue;
      if (bodies.of(b.on)) {
        shoved(b.on, b);
        continue;
      }
      if (!solidly(b.on) || driven(b.on, b, i)) continue;
      const f = things.form(b.on),
        L = from.touches(b.on),
        k = from.flex(b.on, b.p, b.dir, L);
      if (!k) {
        const w = things.at(b.on, time.now()),
          g = from.inner(b.on),
          me = solid({ boxes: f.boxes.map((x, i) => ({ ...x, c: [...x.c], m: g.ms[i] })), kg: from.mass(b.on), p: w.p, q: w.q }),
          /* 때린 것의 빠르기와 무게는 받은 세기 J 와 미는 양 P 에 들어 있다. 맞은 것이 가벼우면 다 받지 않고 함께 갈 만큼만 받는다 */ v0 = b.J > 0 ? (2 * b.J) / b.P : 0,
          one = struck(me, b.p, b.dir),
          r = b.p.map((v, i) => v - me.p[i]),
          /* 1N·s 에 맞은 데가 얻는 빠르기 */ g2 = b.dir.reduce((s, d, i) => s + d * (one.v[i] + one.w[(i + 1) % 3] * r[(i + 2) % 3] - one.w[(i + 2) % 3] * r[(i + 1) % 3]), 0),
          P = b.J > 0 ? Math.min(b.P, v0 / (v0 / b.P + g2)) : b.P,
          s = struck(me, b.p, b.dir.map((v) => v * P)),
          v = Math.sqrt(s.v[0] * s.v[0] + s.v[1] * s.v[1] + s.v[2] * s.v[2]);
        if (v > NUDGE) launch(b.on, s);
        continue;
      }
      /* 때린 것보다 맞은 것이 무거우면 세기의 대부분은 때린 쪽이 도로 가져간다 */ const m0 = b.J > 0 ? (b.P * b.P) / (2 * b.J) : 0,
        E = b.J > 0 ? (b.J * m0) / (m0 + things.kg(b.on)) : 0,
        N = from.jolt(E, k);
      /* 맞은 데가 뚫리는 것은 깨짐의 법칙(harm)이 본다 */ P.push([b.on, b.p, b.dir.map((v) => v * N)]);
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
  // 자리 a 에 있던 것 위의 at 이 세계의 어디였나
  const was = (a, at) => {
    const f = a.on !== undefined && things.of(a.on) ? things.at(a.on, time.now()) : { p: [0, 0, 0], q: [0, 0, 0, 1] },
      up = ({ p, q }, x) => ({ p: spin(q, x.p).map((v, i) => v + p[i]), q: x.q ? mul(q, x.q) : q });
    return up(up(f, a), at);
  };
  const react = (moved, names) => {
    const t = time.now(),
      S = new Set() /* 온 무리를 다시 셀 것 */,
      A = new Set() /* 저와 제 위의 것만 */,
      N = new Set() /* 매달린 채 무게가 달라진 것 */,
      put = (k) => solidly(k) && S.add(k),
      stir = (k, d) => {
        /* 담긴 것과 매달린 것의 무게는 그것을 받치는 것까지 간다. 지나는 꼭지와 줄기와 못은 그 무게를 버텨야 한다 */ let i = k;
        for (let h; i !== undefined && things.of(i); i = h ? h.to : things.of(i).at.in) {
          h = from.hangs(i);
          if (h) N.add(i);
          else if (things.of(i).at.p) break;
        }
        if (i !== undefined && solidly(i) && matters(i, d)) S.add(i);
      },
      around = (p, r) => {
        for (const n of things.near(p, r, t)) put(n.k);
      };
    const left = new Map() /* 이번에 처음 떠난 자리 */;
    for (const m of moved) if (!left.has(m.k)) left.set(m.k, m.from);
    /* 밑의 것이 가거나 들리거나 기울거나 모양을 바꿔 더는 안 받치면, 얹혀 있던 것은 따라가지 않고 있던 데에서 떨어진다 */ for (const k of new Set(names.get('things.place') ?? [])) {
      const body = things.of(k) && bodies.of(k);
      if (!things.of(k) || (things.still(k) && !body)) continue;
      for (const c of things.on(k)) {
        if (from.rides(c.k)) {
          if (body) A.add(c.k);
          continue;
        }
        const w = left.get(k)?.p ? was(left.get(k), c.at) : things.at(c.k, t);
        submit([['things.move', c.k, c.n, c.at, { p: w.p, q: w.q }]], c.k);
        if (!bodies.of(c.k)) launch(c.k);
      }
    }
    for (const m of moved) {
      const o = things.of(m.k),
        a = m.from,
        body = o && bodies.of(m.k),
        kg = o ? things.load(m.k) : (m.kg ?? 0);
      if (o && solidly(m.k)) {
        if (joins.of(m.k).length) S.add(m.k);
        else if (!body) A.add(m.k);
        for (const i of new Set(from.touches(m.k).filter((x) => x.k && x.n[1] >= 0.5).map((x) => x.k))) stir(i, kg);
      }
      if (o && !o.at.p) stir(o.at.in, kg);
      else if (o && from.hangs(m.k)) stir(m.k, kg);
      if (!a) continue;
      for (const h of [a.in, a.hung]) if (h !== undefined && things.of(h)) stir(h, -kg);
      /* 묶고 있던 끈이 타거나 끊겨 없어졌다 */ if (!o && a.hung !== undefined && things.of(a.hung) && joins.of(a.hung).some((j) => j.by.k === m.k)) put(a.hung);
      if (!a.p || a.hung !== undefined) continue;
      const b = a.on === undefined ? { p: [0, 0, 0], q: [0, 0, 0, 1] } : things.of(a.on) && things.at(a.on, t);
      if (!b) continue;
      const p = a.on === undefined ? a.p : spin(b.q, a.p).map((v, i) => v + b.p[i]);
      /* 아주 없어진 것은 제 크기만큼의 둘레를 다 본다 */ if (!o) {
        around(p, m.wide);
        if (a.on !== undefined) stir(a.on, -kg);
        continue;
      }
      if (things.bears(o.k) < 1) {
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
    if (names.has('ground')) dug = true;
    for (const c of new Set(names.get('ground') ?? [])) {
      const [x, z] = ground.midOf(c);
      around([x, ground.y(x, z) ?? 0, z], 0.5);
    }
    const H = names.has('blows.put') ? hits() : [];
    if (names.has('blows.put')) for (const b of blows.all()) put(b.on);
    /* 실린 무게를 못 버티는 데에서 떨어져, 얹힌 것과 함께 간다 */ for (const k of [...N].sort((a, b) => a - b)) {
      if (!things.of(k) || !things.still(k) || 9.8 * things.load(k) <= (from.hangs(k)?.N ?? Infinity)) continue;
      const w = things.at(k, t);
      tell(k, w.p, { how: 'snap' }, 0.2);
      if (things.bears(k) < 1) submit([['things.move', k, things.of(k).n, things.of(k).at, { p: w.p, q: w.q }]], k);
      else launch(k);
    }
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
        for (const i of R.ks) settles(i);
      }
  };
  // 바람과 물이 미는 동안: 무리마다 이 바람을 버티는지 한 번 세고, 바람이나 무리가 달라지면 다시 센다. 붙든 답은 저장하지 않고, 다시 세어도 같다
  let seen = -1,
    dug = false /* 앞에 본 뒤로 땅이 파이거나 돋았나 */;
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
      /* 닿은 데는 거기 닿았던 것이나 새로 닿은 것이 움직였거나 땅이 파였을 때만 다시 본다 */ const M = new Set(m.ks);
      for (const g of new Set(OF.values())) if (dug || [...g.T].some(([k, L]) => M.has(k) || L.some((x) => M.has(x.k)))) g.T = new Map();
      for (const k of M) if (solidly(k)) for (const x of from.touches(k)) if (OF.has(x.k)) OF.get(x.k).T = new Map();
      dug = false;
      for (const k of new Set(m.ks)) {
        if (OF.has(k)) for (const i of drop(OF.get(k))) Q.add(i);
        Q.add(k);
      }
      seen = m.to;
    }
    for (const k of [...Q].sort((a, b) => a - b)) {
      if (OF.has(k) || !solidly(k) || bodies.of(k)) continue;
      const { ks, T } = from.group([k]);
      for (const i of ks) if (OF.has(i)) drop(OF.get(i));
      const g = { ks, T, stood: new Map() };
      for (const i of ks) OF.set(i, g);
    }
    return new Set(OF.values());
  };
  // 흐르는 물에 잠겨 있나
  const streams = (k) => {
    const p = things.at(k, time.now()).p,
      v = ground.run(p[0], p[2]);
    return v[0] * v[0] + v[1] * v[1] > 0.0004;
  };
  // 하중 셈이 정말 읽는 수들: 무게 · 물이 미는 힘 · 문질림 · 이음과 박힌 흙이 버티는 힘 · 조각의 지금 세기 · 벤 데에 남은 몫. 셈이 쓰는 것(frame · now)에서 바로 꺼내므로 따로 적은 열쇠가 없다
  const gauge = (g) => {
    const F = from.frame(g.ks, { T: g.T, push: g.ks.flatMap((k) => from.currents(k, 0).map(([p, f]) => [k, p, f])) }),
      W = 9.8 * F.P.reduce((n, p) => n + p.kg, 0);
    return { rel: [...F.P.map((p) => p.kg), ...F.L.flatMap((l) => [l.mu ?? 0, ...(l.cap === undefined ? [] : Object.values(typeof l.cap === 'object' ? l.cap : { l: l.cap }))]), ...F.K.flatMap((k) => [from.now(k).hard, ...from.nicks(k).map((x) => x[1])])], abs: F.P.flatMap((p) => p.push.flatMap(([, f]) => f.map((v) => v / W))) };
  };
  // 앞에 센 때 a 와 지금 b 가 가장 많이 다른 몫
  const apart = (a, b) => (a.rel.length !== b.rel.length || a.abs.length !== b.abs.length ? Infinity : Math.max(0, ...a.rel.map((v, i) => (v === b.rel[i] ? 0 : Math.abs(v - b.rel[i]) / Math.max(1e-9, Math.min(Math.abs(v), Math.abs(b.rel[i]))))), ...a.abs.map((v, i) => Math.abs(v - b.abs[i]))));
  const slow = () => {
    const v = Math.ceil(sky.wind() / NOTCH) * NOTCH,
      calm = v < BREEZE,
      /* 바람의 쪽도 눈금으로 읽는다. 힘이 눈에 띄게 달라질 때만 다시 센다 */ d = sky.blows().map((x) => Math.round(x * WAYS) / WAYS),
      to = d.join();
    let broke = false;
    for (const g of flocks()) {
      /* 이번에 무엇이 무너졌으면 닿은 데가 달라졌을 수 있다 */ if (broke) g.T = new Map();
      g.now = gauge(g);
      const off = g.at ? apart(g.at, g.now) : Infinity,
        s = g.stood.get(to),
        /* 앞에 가장 버거운 데가 worst 였던 답이 지금도 맞나. 역치에 가까울수록 조금만 달라져도 다시 센다 */ keeps = (worst) => worst * (1 + 2 * off) + TILT * off <= 1,
        /* 미끄러짐도 그렇다. w 를 버텼으면 거기서 문질림을 다 썼다 쳐도, 그보다 여린 v 에서는 바람이 미는 힘이 빠르기의 제곱으로 준 만큼이 남는다. 나머지는 바람 없이 쓰던 몫(slid)이다 */ rubs = (part) => (part + (1 - part) * (g.slid ?? 0)) * (1 + 2 * off) <= 1;
      if (!keeps(g.calm ?? 0) || !rubs(0) || (s && (!keeps(s.worst) || (v <= s.w && !rubs((v / s.w) * (v / s.w)))))) {
        /* 처음 보는 무리도 센다. 얼마나 버거운지는 저장에 없으므로, 안 세면 이은 세계가 겨우 버티는 것을 멀쩡한 줄 안다 */ const R = g.ks.some((k) => !bodies.of(k)) ? weigh(g.ks, [], 0, g.T) : null;
        Object.assign(g, { at: g.now, calm: R?.worst ?? 0, slid: R ? slides(g, R) : 0, stood: new Map() });
        if (R && falls(R)) {
          act(R);
          broke = true;
          continue;
        }
      }
      /* 그쪽에서 불던 이만한 바람을 벌써 버텼으면 그보다 여린 바람은 다시 세지 않는다 */ if (v <= (g.stood.get(to)?.w ?? -1)) continue;
      /* 바람이 없으면 흐르는 물에 잠긴 것만 본다. 매이지도 박히지도 않은 것은 물에 떠내려간다: 그것은 물의 법칙이 한다 */ const free = g.ks.length === 1 && !joins.of(g.ks[0]).length && !(g.T.get(g.ks[0]) ?? from.touches(g.ks[0])).some((x) => !x.k && x.d > 0.08);
      if (calm && (free || !g.ks.some(streams))) continue;
      /* 넉넉히 센 바람부터 견주어 본다. 그것을 버티면 거기까지는 더 셀 것이 없다 */ for (const w of [Math.max(PROBE, 1.5 * v), v + NOTCH, v]) {
        const push = g.ks.flatMap((k) => from.currents(k, w, { d, gust: 1 }).flatMap(([p, F, wet]) => (wet ? [] : [[k, p, F]]))),
          R = push.length || g.ks.some(streams) ? weigh(g.ks, push, 0, g.T) : null;
        /* 센 바람은 못 버티고 이 바람만 버텼으면 얼마나 남았는지 모른다. 무엇이든 달라지면 다시 센다 */ g.stood.set(to, { w, worst: w === v ? 1 : (R?.worst ?? 0) });
        if (!R || !falls(R)) break;
        if (w === v) {
          act(R, 1);
          broke = true;
        }
      }
    }
  };
  // 걷는 몸이 그 위를 지난다. 밟고 지나는 점 p 에 몸무게를 실어, 그것이 휘어 부러지거나 떨어지는지 본다. 돌려주는 것: 디딘 것이 무너졌나
  // 그 무게는 그것을 받치는 것과 묶고 있는 것으로 땅까지 내려간다. 하나씩 따라가며 센다
  const tread = (who, k, p) => {
    if (!solidly(k)) return false;
    const Q = [[k, [[k, p, [0, -9.8 * things.load(who), 0]]]]],
      seen = new Set([k]);
    let fell = false;
    while (Q.length && seen.size < DEEP) {
      const [i, push] = Q.shift();
      if (!things.of(i) || !solidly(i)) continue;
      const R = weigh([i], push, 2),
        next = (s, f) => {
          if (!s || seen.has(s) || bodies.of(s)) return;
          seen.add(s);
          Q.push([s, f]);
        };
      (R.F?.L ?? []).forEach((l, j) => {
        if (l.a !== R.F.K.indexOf(i) || l.b >= 0) return;
        /* 제 위에 얹힌 것은 저를 셀 때 함께 세므로 누르는 힘을 그대로 넘기고, 묶인 것에는 이음이 받은 힘을 넘긴다 */ if (l.kind === 'lean' && l.of && l.n[1] > 0.5) next(l.of, push);
        else if (l.kind === 'tie') {
          const o = joins.get(l.i),
            s = o.a === i ? o.b : o.a;
          next(s, [[s, l.p, R.r.f[j].map((v) => -v)]]);
        }
      });
      const go = act({ ...R, loose: R.loose.filter((x) => x === i) }, 0, push);
      if (R.untie.length + R.snap.size + R.up.size + go.length) fell = true;
    }
    return fell || !things.of(k) || !things.still(k);
  };
  return { run: (a, names) => (names ? react(a, names) : slow()), weigh, tread };
};
