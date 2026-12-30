// 할 일을 고를 때 어느 갈래나 함께 쓰는 자: 가는 데 드는 것, 있다고 믿는 것들, 안 됐던 데, 걸음과 손의 차례
import { gap, there, odds as again } from './memory.js';
import { clear, FAR as SIGHT } from '../0-kernel/sight.js';
import { make as people } from './people.js';
import { jams } from './jam.js';
import { make as foods } from './food.js';
import { once } from './once.js';
export const cl = (x, a, b) => (x < a ? a : x > b ? b : x);
// 아직 꺼려지는 일인가. 적힌 때가 지난 것은 몇 번째인지를 셀 때만 쓴다
// 진 것이나 업은 사람을 제 옆 이만큼 떨어진 데에 내려놓는다(m). 잠정
export const SET = 0.75;
const /* 등에서 내려서는 한 걸음(m). 법칙 free 의 STEP 과 같다. 잠정 */ DOWN = 0.55;
export const live = (m, f) => (f.k !== undefined ? m.t - f.t < 7200 : f.sour === undefined || m.t - f.t < f.sour);
const x15 = (v) => v * Math.sqrt(v);
// 못 견디게 된 만큼 0 ~ 100. 18까지는 아무렇지 않다. 지금 엔진의 식
export const press = (v) => (v <= 18 ? 0 : ((v - 18) / 82) * ((v - 18) / 82) * 100);
// 눕고 싶은 만큼. 낮에는 할 일이 있어 덜 끌린다
export const drowse = (m, dark) => press(m.self.g.sleepy) * (0.3 + 0.7 * dark) + press(m.self.g.tired) * 0.3;
// 무엇이든 일어나 손을 대는 수고. 필요와 같은 자로 잰 값이고 어느 갈래나 이것으로 견준다. 잠정
export const BOTHER = 3;
/* 선 사람의 눈 높이(m). 길을 물어보는 안 본 데의 수. 걸어서 못 갈 데는 금방 알 수 있어 많아도 된다 */ const EYE = 1.55,
  FAR = 60;
export const make = (C, M, W) => {
  // 처음부터 아는 칸: 여태 다니던 데와 잠자리에 서서 둘러보면 보이는 바닥. 벽 너머는 못 봤다. 마음에는 다니던 데만 적혀 있고 칸은 여기서 센다. 외운 것이라 저장하지 않는다
  // 살면서 새로 다니게 된 데(fresh)의 둘레는 그때 제 눈으로 본 만큼만 안다(m.when)
  const KNEW = new Map();
  const knew = (m) => {
    const L = [...m.places.filter((o) => !o.fresh).map((o) => o.p), ...(m.bed === null ? [] : [C.first[m.bed].p])],
      key = JSON.stringify(L),
      c = KNEW.get(key);
    if (c) return c;
    const n = C.rows * C.rows,
      A = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const p = C.midAt(i);
      if (L.some((q) => gap(p, q) < SIGHT && clear(C.see, [q[0], q[1] + EYE, q[2]], [p[0], (p[1] ?? 0) + 0.05, p[2]], null))) A[i] = 1;
    }
    KNEW.set(key, A);
    return A;
  };
  const aware = (m, c) => m.when[c] !== undefined || once(m, 'knew', () => knew(m))[c] === 1;
  // 가는 데 드는 것: 멀수록, 지칠수록, 게으를수록, 어두울수록. 지금 엔진의 식
  const cost = (m, d, dark) => d * (0.052 - 0.028 * m.nature.부지런 + 0.13 * x15(m.self.g.tired / 100)) + dark * d * (0.03 + 0.15 * m.nature.겁);
  // 물가마다 2m 안의 다른 물가들
  const BESIDE = C.shore.map((o, i) => C.shore.flatMap((q, j) => (i !== j && gap(o.p, q.p) <= 2 ? [j] : [])));
  // 있다고 믿는 것들: 그 자리에 놓인 것과 그릇에 든 것
  const stock = (m) => once(m, 'stock', () => {
    const L = [];
    for (const o of C.first) {
      if (!o.p || m.on[o.i] !== 1) continue;
      const l = m.look[o.i],
        /* 마지막으로 본 때. 보지 못했으면 처음부터 알던 것이다 */ t = Math.max(l?.t ?? 0, m.when[o.cell] ?? 0, m.born);
      L.push({ like: o.kind, p: o.p, n: l ? (l.n ?? 1) : o.n, i: o.i, t, dry: 1, ...(o.marks ? { marks: o.marks } : {}) });
      for (const c of C.within(m, o.i) ?? []) if (c.n > 0.05) L.push({ like: c.like, p: o.p, n: c.n, i: o.i, t, in: 1 });
    }
    for (const o of m.more) {
      if (o.n <= 0) continue;
      L.push({ like: o.like, p: o.p, n: o.n, id: o.id, t: o.t, ...(o.marks ? { marks: o.marks } : {}) });
      for (const c of o.look?.in ?? []) if (c.n > 0.05) L.push({ like: c.like, p: o.p, n: c.n, id: o.id, t: o.t, in: 1 });
    }
    /* 가까운 물가 셋. 본 적 있는 데만. 둘레 2m 안에서 가장 가까운 데가 그 물가다 */ const S = C.shore.map((o) => (aware(m, o.cell) ? gap(m.self.p, o.p) : null)),
      ahead = (a, b) => S[a] - S[b] || C.shore[a].p[0] - C.shore[b].p[0] || C.shore[a].p[2] - C.shore[b].p[2];
    for (const i of C.shore.map((_, i) => i).filter((i) => S[i] !== null && BESIDE[i].every((j) => S[j] === null || ahead(i, j) < 0)).sort(ahead).slice(0, 3)) L.push({ like: C.shore[i].like, p: C.shore[i].p, n: C.shore[i].n, shore: 1 });
    return L;
  });
  // 안 됐던 데는 한동안 안 고른다
  const sour = (m, what, p, like) => {
    for (const f of m.fails) if (f.do === what && live(m, f) && (like === undefined || f.like === like) && there(f.p, p)) return true;
    return false;
  };
  // 거기서(p. 없으면 어디서든) 안 됐던 몸짓을 다시 하려면 몇 번쯤 해야 될 것 같나
  const odds = (m, what, p, like) => Math.max(1, ...m.fails.filter((f) => f.do === what && f.k !== undefined && (like === undefined || f.like === like) && (!p || there(f.p, p))).map((f) => again(f, m.t)));
  // 해 봤는데 내다본 만큼 나아지지 않았던 일을 다시 하려면 몇 번쯤 해야 될 것 같나
  const spent = (m, what, key) => ((f) => (f ? again(f, m.t) : 1))(m.tried?.[what + JSON.stringify(key)]);
  // 본 데와 맞닿은 안 본 데. 가까운 것부터. 낯선 땅에 온 사람은 여기로 나아간다
  const edge = (m) => {
    const N = C.rows,
      L = [];
    for (let c = 0; c < N * N; c++)
      for (const d of aware(m, c) ? [1, -1, N, -N] : []) {
        const q = c + d;
        if (q < 0 || q >= N * N || aware(m, q) || (Math.abs(d) === 1 && Math.floor(q / N) !== Math.floor(c / N))) continue;
        const p = C.midAt(q);
        L.push([gap(m.self.p, p), q, p]);
      }
    L.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return L.filter(([, q], i) => i === 0 || L[i - 1][1] !== q).map(([, q, p]) => ({ cell: q, p }));
  };
  // 안 본 데로 나아가는 차례. 가까운 데부터 걸어서 닿는 데를 찾는다. 갔는데도 안 보인 데는 한동안 다시 안 간다
  const roam = (m, E, sec) => {
    for (const q of E.slice(0, FAR)) {
      if (sour(m, 'way', q.p)) continue;
      const P = W.near(m, q.p, 1.5);
      m.fails.push({ do: 'way', p: q.p, t: m.t });
      if (P) return [...go(m, P), { act: { do: 'rest' }, for: sec }];
    }
    return null;
  };
  const free = (m) => m.self.hands.map((_, i) => ({ act: { do: 'part', how: 'drop', what: { hand: 0 } } }));
  // 업힌 몸이 내려설 쪽: 발 디딜 만하고 물이 얕은 데. 방금 안 된 쪽은 뺀다. 디딜 데가 없으면 null
  const down = (m) => {
    const p = m.self.p;
    let b = null,
      bw = Infinity;
    for (const [a, s] of [[1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071], [0, -1], [0.7071, -0.7071]]) {
      const q = [p[0] + a * DOWN, p[1], p[2] + s * DOWN],
        w = C.land.deep(m, q[0], q[2]);
      if (C.land.y(m, q[0], q[2]) === null || sour(m, 'down', q) || w >= bw) continue;
      bw = w;
      b = [a, s];
    }
    return b && { act: { do: 'part', how: 'drop', what: { self: 1 }, dir: b } };
  };
  // 걷기. 누웠거나 앉았으면 먼저 내려선다. 벌써 거기 있으면 걷지 않는다
  const go = (m, P, pace = 0.3) => {
    const s = W.start(m),
      /* 거기서 막혔던 만큼 더 기다린다. 5초에서 두 배씩 20초까지 */ wait = Math.min(20, 5 * (1 << Math.min(6, Math.max(0, jams(m, P) - 1)))),
      /* 남에게 업혀 있으면 먼저 내려선다 */ off = m.self.borne ? down(m) : null,
      far = P.some((q) => (q[0] - s.p[0]) * (q[0] - s.p[0]) + (q[2] - s.p[2]) * (q[2] - s.p[2]) > 0.02);
    return [...(off ? [off] : []), ...(s.via ? [{ act: { do: 'pose', pose: 'sit', at: s.via } }] : []), ...(s.off ? [{ act: { do: 'pose', pose: 'stand', at: s.off } }] : []), /* 돌아갈 데 없이 막고 선 사람이 있으면 잠깐 기다렸다 간다 */ ...(far && W.held(m, P) ? [{ act: { do: 'rest' }, for: wait, queue: 1 }] : []), ...(far ? [{ act: { do: 'go', path: P, pace } }] : [])];
  };
  // 진 것을 내려놓을 데: 제 옆 네 쪽 가운데 안 잠기고 놓아 보니 안 되던 데가 아닌 데. 고른 데부터. 거리는 물에서 건진 사람을 내려놓는 만큼. 잠정
  const beside = (m) => {
    const [x, y, z] = m.self.p,
      L = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a * SET, C.y(x + a * SET, z + b * SET) ?? y, z + b * SET]).filter((p) => C.land.deep(m, p[0], p[2]) < 0.05 && !sour(m, 'lay', p));
    return L.find((p) => W.flat(m, p[0], p[1], p[2])) ?? L[0] ?? null;
  };
  // 사람에 대한 기억과 말(people.js)
  const who = people(C);
  // 들은 것과 본 것에서 곧바로 생기는 뜻. 후보를 고르기 앞에 갈래의 near 가 심는다. 같은 것이 있으면 고쳐 쓴다. when 은 다시 떠올릴 때
  const plant = (m, a) => {
    const key = JSON.stringify(a.key ?? {}),
      o = m.aims.find((q) => q.part === a.part && q.what === a.what && JSON.stringify(q.key) === key);
    if (o) return Object.assign(o, { aim: a.aim, v: a.v ?? o.v, when: a.when ?? null, wait: null });
    /* lips 는 입으로만 하는 뜻이다 */
    const n = { id: m.nid++, part: a.part, what: a.what, key: a.key ?? {}, v: a.v ?? 1, since: m.t, did: [], aim: a.aim, when: a.when ?? null, wait: null, ...(a.lips ? { lips: 1 } : {}) };
    m.aims.push(n);
    return n;
  };
  const uproot = (m, a) => (m.aims = m.aims.filter((q) => q !== a));
  // 할 대꾸를 품는다. 정말 말할지는 고를 때 정한다(talk)
  /* push 는 꼭 하고 싶은 만큼 */ const reply = (m, f, c, push = 0) => plant(m, { part: 'talk', what: '대꾸', key: { w: f, k: c.feel !== undefined ? 'feel' : c.want ? 'want' : c.will ? 'will' : '' }, aim: { w: f, c, push }, when: m.t + 1, lips: 1 });
  // 그 사람이 있다고 믿는 데의 d 안까지 가는 차례. 벌써 곁이면 빈 차례. 모르거나 길이 없으면 null
  const visit = (m, f, d = 1.4) => {
    const s = who.where(m, f);
    if (!s) return null;
    if (who.flat(s.p, m.self.p) <= d && !s.home) return [];
    const P = W.near(m, s.p, s.home ? 2 : d);
    return P && go(m, P);
  };
  // 집에 있다고 믿는 먹을 것이 허기를 얼마나 푸나
  const larder = (m, L) => (m.home === null || !m.homes[m.home] ? 0 : L.reduce((s, o) => s + (m.eats[o.like]?.h > 2 && !m.eats[o.like].ill && who.flat(o.p, m.homes[m.home].p) < m.homes[m.home].r ? m.eats[o.like].h * o.n : 0), 0));
  // 우리 집에 이것이 하나 더 있으면 얼마나 좋은가. 먹을 것은 식구가 먹을 만큼 모자란 만큼, 다른 것은 값어치만큼이고 많을수록 덜하다. 앞은 옛 엔진(mind.crave0)의 식, 뒤는 잠정
  const crave = (m, x, L, more = 0) => {
    const h = m.home === null ? null : m.homes[m.home],
      have = (h ? L.reduce((s, o) => s + (o.like === x && who.flat(o.p, h.p) < h.r ? o.n : 0), 0) : 0) + more,
      e = m.eats[x];
    if (e?.h > 2 && !e.ill) return (e.h / 30) * 9.5 * cl(1 - (larder(m, L) + more * e.h) / (who.crew(m) * 150), 0, 1);
    return ((C.kinds[x]?.worth ?? 0.2) * 3) / (1 + Math.max(0, have));
  };
  // n 개를 내주면 잃는 것
  const lose = (m, x, L, n) => {
    let v = 0;
    for (let i = 1; i <= n; i++) v += crave(m, x, L, -i) + (C.kinds[x]?.worth ?? 0.2) * 0.25;
    return v;
  };
  // 우리 것이거나 써도 되는 것. 낯선 데 놓인 것도
  const mine = (m, L) => L.filter((o) => who.shy(m, o) === 0);
  return { ...foods(C), crave, lose, mine, cost, stock, edge, roam, sour, odds, spent, free, beside, go, gap, who, plant, uproot, reply, visit, larder };
};
