// 믿음(docs/BIG.md 의 ㄴ). 무엇이 어디 있는 줄 아나, 거기까지 무엇이 있나, 그리고 내다본 것과 다르게 된 만큼을 마음에 남은 것들에 나눠 고친다
import { make as linesOf } from './lines.js';
import { once } from './once.js';
import { gap, STROLL } from './memory.js';
import { heading } from './jam.js';
import { rift, spanAt, spin } from '../0-kernel/shape.js';
import { AWAY, DAY, LATE } from './recall.js';
import { edge } from './worth.js';
import { exp, ln } from '../0-kernel/num.js';
import { blur, count, DULL, grain, STEP } from '../0-kernel/gist.js';
import { catches, NEED } from '../0-kernel/sight.js';
import { unsure, shows, jolts, credit } from './credit.js';
const /* 한 번도 안 찾아본 사람이 찾는 데 들 줄로 여기는 분. 찾아볼수록 겪은 것으로 바뀐다. 잠정 */ SEEK = 90;
export const /* 겪어 본 틈(m)에서 이만큼 더 멀어도 같은 줄로 친다. 겪어 재기가 틈을 0.15씩 벌리는 것의 반 · 이보다 멀면 재 보지 않는다 */ SLACK = 0.075;
const FARTHEST = 5;
export const /* 겪어 재 본 가장 먼 틈 둘레. 이보다 멀면 서로 달라지게 하지 않는다 */ REACH = 1;
const /* 얹힌 것으로 보는 옆 거리. 걷은 것을 이만큼 옆에, 가져온 것을 사는 데에서 이만큼 옆에 놓는다(m). 잠정 */ COVER = 0.2;
export const /* 놀랄 일이 없어도 한 시간마다는 몸이 어떻게 달라졌는지 돌아본다(초) */ SPAN = 3600;
/* 느낌이 d 만큼 달라지는 데 걸린 때의 몇 곱을 더 안 달라져야 멎은 것인가. 느낌은 칸으로만 오므로 한 칸 넘어간 것은 반 칸만 온 것일 수도 있다: 그 빠르기로 줄곧 오고 있어도 다음 칸까지는 두 곱이 걸린다. 여러 칸을 넘었으면 걸린 만큼이면 된다 */ const still = (d) => Math.max(1, (2 * DULL) / Math.max(DULL, Math.abs(d) - DULL));
const /* 이 안이면 같은 데다(m) */ HERE = 0.5;
const /* 겪은 것이 이만큼 지나면 반으로 흐려진다(초). 서른 날. 잠정 */ FADE = 2592000;
const /* 물려받은 앎은 날마다 한 번씩 겪어 온 것으로 친다: 날마다 하나씩 더해지고 서른 날에 반이 될 때 모이는 번 수 */ HELD = 30;
export const /* 마지막으로 돌아본 것 { t, from, was 그 앞의 느낌, now 지금의 느낌, L 그동안 한 것과 그때 믿던 것, know 고친 앎, jolt 놀랐나 }. 들여다보는 도구(tools/why.mjs)만 읽는다. 마음도 법칙도 안 읽고 저장하지 않는다 */ looked = new WeakMap();
export const make = (C, M, X, R) => {
  const A = C.lore;
  const { eats, kin, band, pool, sky, akin, belief, breadth, usual, fresh: just } = R;
  const N = linesOf(A);
  // 있는 것들: 믿는 것들과 손에 든 것. 지금의 모습과 겪은 것 가운데 무엇을 닮았는지를 붙인다
  const every = (m) => once(m, 'every', () => [...inHand(m), ...X.stock(m).map((s) => {
      const e = s.id === undefined ? null : m.more.find((q) => q.id === s.id),
        o = s.i !== undefined ? m.look[s.i] : e?.look,
        l = s.in ? o?.in?.find((c) => c.like === s.like) : o,
        k = A.kin({ like: s.like, n: s.n, look: l });
      const i = k.i,
        id = s.id ?? 'i' + s.i;
      /* 언제부터 이 모습인가. 남은 때는 마지막으로 본 때가 아니라 이 모습이 된 때부터 센다 */ if (!s.in && !s.shore && m.phase[id]?.kin !== i) {
        const old = m.phase[id];
        m.phase[id] = { kin: i, t: s.t };
        if (old && A.base(old.kin) !== A.base(i)) once(m, 'turns', () => []).push({ id, was: old.kin, now: i, sec: s.t - old.t });
      }
      return { ...s, q: e?.q ?? (s.i !== undefined ? C.first[s.i].q : undefined), look: l, kin: i, was: m.phase[id]?.t ?? s.t, since: s.id === undefined ? m.born : (e?.from ?? m.t), ...(e?.laid === undefined ? {} : { laid: e.laid }) };
    })]);
  // 여기서 떠올릴 때의 있는 것들. 여기서 봐서 못 가릴 만큼 작은 것(catches)은 하나씩 떠오르지 않고, 그것에서 가장 가까운 가리는 것의 곁 · 안 · 위에 있는 살림(by)으로 뭉쳐 떠오른다. 그것보다 내가 더 가까우면 내 곁의 것이라 따로다
  // 뭉친 것에서는 가지마다 가장 두드러진 것 하나와, 같은 것이 모두 얼마나 있는지(all)를 제 한 끼에 댄 어림으로 안다. 저마다 어디 있는지는 거기 가까이 가서 풀릴 때까지 모른다. 제 손으로 놓은 것은 놓은 지 LATE 시간에 걸쳐 멀리 있는 만큼 흐려진다
  /* 그것이 몇이면 한 끼인가(가장 많이 덜어 주는 느낌을 끝에서 끝까지). 삼켜 덜어지는 것이 없는 것은 하나가 한 몫이다 */ const meal = (m, i) => ((most) => (most > 0 ? 100 / most : 1))(Math.max(0, ...Object.entries(eats(m, i) ?? {}).map(([g, v]) => (g === 'sec' ? 0 : -v))));
  /* 뭉친 것 모두의 양. 많이 모인 것일수록 크게 보여(하나의 겉 × 수) 덜 어긋난다 */ const heap = (m, { s, d, w }, n) => count(n, 1, meal(m, s.kin), grain(blur((w * Math.sqrt(n)) / (NEED * d))), false);
  // n 만큼 덜어 낸 것. 뭉친 것이면 모두에서 던다
  const minus = (s, n) => ((a) => (a > 0.05 ? [s.all === undefined ? { ...s, n: a } : { ...s, all: a, n: Math.min(s.n, a) }] : []))((s.all ?? s.n) - n);
  const things = (m) => once(m, 'things', () => {
    const me = m.self.p,
      flat = (a, b) => Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[2] - b[2]) * (a[2] - b[2])),
      Q = every(m).map((s, i) => ({ s, i, d: gap(s.p, me), w: s.hand !== undefined || s.shore ? Infinity : wide(s) })),
      dim = ({ s, d }) => d * (s.laid === undefined ? 1 : Math.min(1, (m.t - s.laid) / 3600 / LATE)),
      clear = (q) => catches(dim(q), q.w, 1),
      /* 눈에 띄는 것부터. 곁에 가리는 것이 없으면 작은 것도 제 둘레의 표가 된다 */ L = Q.filter((q) => !clear(q)).sort((a, b) => b.w - a.w || a.d - b.d || a.i - b.i);
    if (!L.length) return Q.map((q) => q.s);
    const marks = Q.filter((q) => q.w < Infinity && !q.s.in && clear(q)),
      out = new Map(),
      best = new Map();
    for (const q of L) {
      let k = null,
        e = flat(q.s.p, me);
      for (const o of marks) {
        const x = flat(o.s.p, q.s.p);
        if (x < e) [k, e] = [o, x];
      }
      if (!k) {
        marks.push(q);
        continue;
      }
      const name = k.i + ' ' + q.s.kin,
        was = best.get(name);
      out.set(q.i, null);
      const all = (was?.all ?? 0) + q.s.n;
      best.set(name, !was || q.s.n > was.q.s.n || (q.s.n === was.q.s.n && e < was.e) ? { q, e, by: k.s, all } : { ...was, all });
    }
    for (const { q, by, all } of best.values()) out.set(q.i, { ...q.s, by, all: heap(m, { ...q, d: dim(q) }, all) });
    return Q.flatMap((q) => (out.has(q.i) ? (out.get(q.i) ? [out.get(q.i)] : []) : [q.s]));
  });
  /* 손에 든 것과 거기 담긴 것 */
  const inHand = (m, self = m.self) => self.hands.flatMap((q, hand) => {
    const at = { p: m.self.p, hand, was: m.t, since: m.t, t: m.t };
    return [{ like: q.like, n: q.n ?? 1, look: q, kin: kin(q), ...at }, ...(q.in ?? []).map((c) => ({ like: c.like, n: c.n, in: 1, look: c, kin: kin(c), ...at }))];
  });
  /* 몸에 지닌 것 모두: 쥔 것, 입은 것, 업은 것과 거기 담긴 것. 어디로 가도 함께 간다 */
  const carried = (m, self) => [...inHand(m, self), ...['worn', 'back'].flatMap((on) => (self[on] ?? []).flatMap((o, i) => [o, ...(o.in ?? [])].map((q) => ({ like: q.like, n: q.n ?? 1, look: q, kin: kin(q), p: m.self.p, was: m.t, since: m.t, t: m.t, /* 몸의 어디에 몇째로 걸친 것인가 */ on: { [on]: i }, ...(q === o ? {} : { in: 1 }) }))))];
  const borne = (m) => once(m, 'borne', () => carried(m, m.self));
  /* 사는 데: 거기서 사는 것이 가장 싸게 먹히는 데(cand 가 한 시간마다 견준다) */
  const base = (m) => m.den?.p ?? (m.bed !== null && m.bed !== undefined ? C.first[m.bed].p : (m.places[0]?.p ?? m.self.p));
  /* 몸의 느낌 모두: 필요마다, 그리고 앓는 만큼과 욱신거리는 만큼. 상처의 수치는 마음이 모른다 */
  const all = (b) => ({ ...b.g, sick: b.sick ?? 0, hurt: b.aches ?? 0 });
  const felt = (m) => Object.keys(m.self.g);
  // a 가 b 위에 얹혀 있나. on 은 얹었다고 그려 본 것
  const over = (a, b) => a.on === b || (a !== b && (a.p[0] - b.p[0]) * (a.p[0] - b.p[0]) + (a.p[2] - b.p[2]) * (a.p[2] - b.p[2]) < COVER * COVER && a.p[1] > b.p[1] + size(b).top * 0.5);
  // 두 겉 사이의 틈(m). 놓을 때도, 대어 있는지 볼 때도 이것 하나로 잰다
  const BOX = new WeakMap();
  const boxes = (s) => BOX.get(s) ?? BOX.set(s, C.placed(s.i !== undefined ? C.first[s.i] : s, s.p, s.q)).get(s);
  const SIZE = new Map();
  const size = (s) => {
    let o = SIZE.get(s.like);
    if (o === undefined) SIZE.set(s.like, (o = C.form({ like: s.like })));
    return o;
  };
  const wide = (s) => size(s).wide;
  /* 같은 두 것의 틈은 한 번만 잰다. 그려 본 앞날마다 거의 다 그대로 있는 것들이다 */ const GAPS = new WeakMap();
  const between = (a, b) => {
    const L = GAPS.get(a) ?? GAPS.set(a, new Map()).get(a);
    if (!L.has(b)) {
      let d = Infinity;
      if (gap(a.p, b.p) <= wide(a) + wide(b) + FARTHEST) {
        const B = boxes(b);
        for (const x of boxes(a)) for (const y of B) if (d > 0) d = Math.min(d, rift(x, y, d));
        d = Math.max(0, d);
      }
      L.set(b, d);
    }
    return L.get(b);
  };
  /* 저기 p 에 있는 내 몸의 겉에서 그것의 겉까지(m). 몸은 선 채로든 앉은 채로든 이만큼 굵다. 누우면 옆으로 눕는다(hands 의 stay). 겪어 잴 때도 겉에서 겉까지다: 가운데끼리 재면 큰 것 곁에 갈수록 잰 것보다 바싹 다가선다 */
  const ME = C.form({ like: C.body });
  const off = (s, p) => {
    const F = size(s),
      q = s.q;
    let x = p[0] - s.p[0],
      y = Math.max(p[1], Math.min(p[1] + ME.hi[1], s.p[1])) - s.p[1],
      z = p[2] - s.p[2];
    if (q && (q[0] || q[1] || q[2])) [x, y, z] = spin([-q[0], -q[1], -q[2], q[3]], [x, y, z]);
    x = Math.max(0, F.lo[0] - x, x - F.hi[0]);
    y = Math.max(0, F.lo[1] - y, y - F.hi[1]);
    z = Math.max(0, F.lo[2] - z, z - F.hi[2]);
    return Math.max(0, Math.sqrt(x * x + y * y + z * z) - ME.hi[0]);
  };
  // 겪은 줄 r 처럼 대어 있나. 줄의 over 는 b 를 a 위에 얹은 것이다. 겪어 본 틈보다 조금 더 먼 데까지는 같은 일이 나는 줄로 여긴다
  const laid = (m, a, b, r) => (r.put.over ? over(b, a) : !over(b, a) && !over(a, b) && (between(a, b) <= r.put.gap + SLACK || /* 물가의 물은 한 점이 아니다. 그 물에 들어 있으면 닿은 것이다 */ (!!b.shore && a.p[1] < (C.y(a.p[0], a.p[2]) ?? 0) + C.land.deep(m, a.p[0], a.p[2]) - 0.02)));
  // 아까 손이 닿는 데를 못 찾은 것. 길이 트인 것을 보면 그 기억은 지워진다
  const shut = (m, p) => m.fails.some((f) => f.q?.[0] === 'reach' && gap(f.q[1], p) < 0.05);
  const load = (q) => (q?.in ?? []).reduce((s, c) => s + c.n, 0);
  // 누운 몸 me 가 깔고 있는 것과 몸 위에 얹힌 것 { under, over }. 무르거나 작은 것은 몸이 눌러 들어가므로, 몸통 밑에 있으면 그 위로 솟아 있지 않아도 깐 것이다
  const lain = (m, me) => {
    const L = me.pose === 'lie' ? things(m).filter((s) => !s.in && !s.shore && s.hand === undefined && gap(s.p, me.p) <= wide(s) + 0.2) : [],
      /* 몸이 얹힌 면은 그것의 가장 높은 데(침대의 베개)가 아니라 몸통 밑에 있는 데다. 몸통이 비켜 있으면 가장 높은 데로 본다 */ under = (s) => boxes(s).flatMap((b) => spanAt(b, me.p[0], me.p[2])?.[1] ?? []),
      lift = (s) => me.p[1] - Math.max(...((L) => (L.length ? L : [s.p[1] + size(s).top]))(under(s))),
      lies = (s) => lift(s) < 0.05 && (lift(s) > -0.05 || (gap(s.p, me.p) < ME.hi[0] && s.p[1] < me.p[1] + 0.05));
    return { under: L.filter(lies), over: L.filter((s) => !lies(s) && s.p[1] > me.p[1] + 0.1) };
  };
  // 지금 어떻게 있고 곁에 무엇이 있나 [[무엇, 얼마나], …]. 곁의 것은 몇인지, 나머지는 0 ~ 1. 달라진 것의 덕은 이것들에 돌아간다
  const about = (m, me) => {
    const p = me.p,
      L = new Map(),
      /* 곁의 것은 있는 만큼 저마다 몸을 달라지게 한다. 내다볼 때(ahead 의 rates)와 같은 자다 */ by = (s, d) => ((k) => L.set(k, (L.get(k) ?? 0) + 1))('n ' + A.same(s.kin) + ' ' + band(s.kin, d)),
      pose = me.act?.do === 'go' ? 'go' : me.pose;
    if (me.act?.do === 'force') L.set('w', 1);
    for (const s of things(m)) {
      if (s.in || s.hand !== undefined) continue;
      const g = A.gaps(s.kin),
        d = gap(s.p, p),
        far = 2 * (g.at(-1) ?? AWAY.at(-1));
      /* 곁에 있는 것은 무엇이든 탓할 수 있다 */ if (d < far + wide(s) + ME.hi[0]) ((x) => x < far && by(s, x))(off(s, p));
    }
    for (const [how, Q] of Object.entries(lain(m, me))) for (const s of Q) L.set(how[0] + ' ' + A.same(s.kin), 1);
    /* 몸에 걸친 것은 늘 입던 것에서 얼마나 더하고 덜한지로 센다 */ const c = (k, n) => ((x) => (x ? L.set(k, x) : L.delete(k)))((L.get(k) ?? 0) + n);
    for (const s of me.hands === m.self.hands ? borne(m) : carried(m, me)) s.on ? c('c ' + A.same(s.kin), 1) : by(s, 0);
    for (const i of usual) c('c ' + i, -1);
    if (pool(m, p) !== null) L.set('u ' + A.same(pool(m, p)), 1);
    return [...sky(m, p).map(([i, w]) => ['p ' + pose + ' ' + i, w]), ...L, ...Object.keys(me.g).filter((g) => edge(me.g[g]) > 0.01).map((g) => ['x ' + g, edge(me.g[g])])];
  };
  /* 하던 일대로면 나는 어느 쪽으로 얼마나 빨리 가나 [x, z]. 멈춰 보내는 동안에도 그다음에 갈 걸음이다 */
  const strides = (m) => ((g) => ((u) => (u ? u.map((x) => (x * g.pace * STROLL) / 0.3) : [0, 0]))(g && heading(m.self.p, g.path)))(m.self.act && m.doing?.acts.slice(m.self.act.i).find((o) => o.act.do !== 'rest' && o.act.do !== 'pose')?.act);
  /* 닿을 줄로 본 물건들 { key 무엇이 얼마나 빠르게, k 무엇, v 빠르기, t 닿을 때, q 본 그것 }. 위에서 오는 것은 남은 높이를 남은 때로 나눈 만큼 빠르다 */
  const coming = (m, me = strides(m)) =>
    m.movers.flatMap((q) => {
      if (q.soon === undefined) return [];
      const { p, v, soon, dir, ...look } = q,
        /* 오는 것이 사람이면 사람의 몸이다 */ k = kin(q.like === undefined ? { like: C.body } : look),
        y = Math.max(0, p[1] - m.self.p[1] - ME.hi[1]) / Math.max(1, soon),
        /* 내가 다가가는 것도 닿는 빠르기다 */ [a, b] = [v[0] - me[0], v[1] - me[1]],
        w = Math.sqrt(a * a + b * b + y * y);
      return [{ key: 'b ' + A.same(k) + ' ' + R.fast(k, w), k, v: w, t: m.t + soon, q, me, /* 내가 서 있으면 */ still: Math.sqrt(v[0] * v[0] + v[1] * v[1] + y * y) }];
    });
  /* 아무것도 안 해도 한 시간에 달라지던 만큼 [느는 쪽, 주는 쪽]. 자세와 하늘 가운데 가장 큰 것 */
  const IDLE = {};
  for (const pose of ['stand', 'sit', 'lie']) for (const i of A.skies.keys()) for (const [g, v] of Object.entries(A.bare(pose, i))) IDLE[g] = [Math.max(IDLE[g]?.[0] ?? 0, v), Math.max(IDLE[g]?.[1] ?? 0, -v)];
  // 덕을 돌릴 거리 하나: 무엇을 얼마나, 지금 믿는 것, 얼마나 겪어 봤나. 처음 기억에 있는 것은 날마다 겪어 온 것이다
  const cue = (m, key, x) => {
    const late = key.startsWith('l '),
      [k, a, d] = (late ? key.slice(2) : key).split(' '),
      s = m.seen[key],
      /* 처음 기억에 잰 것인가. 잴 때는 떠난 뒤와 삼킨 뒤 여섯 시간까지 지켜봤으므로, 나중에 오는 것도 그것을 재 봤으면 재 본 것이다. 재 본 적 없는 것은 모르는 것이다: 힘쓴 것, 무엇인지 모르고 맞은 것, 입거나 삼키거나 깔고 덮어 본 적 없는 것, 곁에서만 겪고 몸에 닿아 본 적은 없는 것 */ old = k !== 'w' && k !== 'hit' && !(k === 'c' && !A.clad(+a)) && !('euo'.includes(k) && !A.tried(k, +a)) && !(k === 'b' && !A.struck(+a, +d)) && !(k === 'n' && (d === '0' ? !A.touch(+a) : A.gaps(+a).length && !A.gaps(+a).includes(+d))),
      /* 겪어 본 것과 얼마나 닮았나 */ like = k === 'n' || k === 'c' || k === 'u' || k === 'o' || k === 'e' || k === 'b' ? akin(m, +a) : 1,
      got = { wide: (g) => breadth(m, key, g), ...(old ? { held: HELD, like } : {}) };
    /* 겪어 본 적 없는 것도 한 번으로 치는 만큼은 그런 몸짓의 여느 만큼이다. 다만 삼킨 것은 얼마가 한 번인지도 모른다(개로 세든 kg으로 세든 같다): 이번에 삼킨 만큼이 한 번이다. 짧게 스친 것은 그만큼만 탓하고 그만큼만 안다. 처음 닿은 1초에 크게 덴 것은 그래도 그것이 진다: 놀란 것은 저마다의 몫대로 나누고, 잘 아는 것들의 몫은 더 작다 */ if (!s) return { key, x, b: belief(m, key), n: {}, ...(old || k !== 'e' ? { one: (late ? LATE : 1) * (k === 'w' ? 1 : A.span(k)) } : {}), ...got };
    const f = 1 / (1 + (m.t - s.t) / FADE);
    return { key, x, b: belief(m, key), one: s.one, n: Object.fromEntries(Object.entries(s.n).map(([g, n]) => [g, n * f])), ...got };
  };
  const how = (m) => ({ idle: IDLE, doubt: 1 - 0.8 * (1 - m.nature.고집) });
  // 해 보면 될 줄로 여기는 몫 0 ~ 1. 안 되더라는 것도 겪은 것이다: 삼키려 해도 안 넘어가고 올라 누우려 해도 안 되던 것과 닮은 만큼은 이것도 안 될 줄 알고, 안 닮은 만큼은 여느 것만큼 될 줄 안다
  const able = (m, key) => ((n, w) => ((c, all) => (c === null ? all : akin(m, n) * c + (1 - akin(m, n)) * all))(A.can(n, w), A.canLike(n, w)))(+key.split(' ')[1], key[0]);
  // 그것이 느낌 g 에 어떨지 모르는 만큼. 많이 겪은 것일수록, 안 될 줄 아는 것일수록 작다
  const dim = (m, key, g) => able(m, key) * unsure(once(m, 'dim ' + key, () => cue(m, key, 1)), g, how(m));
  /* x 만큼 h 시간에 걸쳐 더 해 보면 그 모르는 폭 가운데 드러나는 몫. 해 보고 아직 돌아보지 않은 만큼은 곧 드러날 것이라, 그 위에 더 드러날 만큼만이다. 바닥에 가 있는 느낌은 더 풀리는지 느낄 수 없다. 남은 만큼만 드러난다(credit 의 blind 와 같다) */
  const bares = (m, key, g, x, h) => ((c, was) => Math.min(1, (m.self.g[g] ?? 0) / dim(m, key, g)) * (shows(c, g, was + x, h, how(m)) - (was > 0 ? shows(c, g, was, h, how(m)) : 0)))(once(m, 'dim ' + key, () => cue(m, key, 1)), m.ep?.L.find((e) => g in e.g)?.sum[key] ?? 0);
  // 느낌 g 를 풀 것을 찾아 나서면 얼마 만에 찾나(분). 찾아본 만큼 겪은 것으로 바뀐다
  const search = (m, g) => ((h) => (h ? (SEEK + h.min) / (1 + h.got) : SEEK))(m.hunt[g]);
  // 거기를 old 분 만에 다시 보면 느낌 g 를 풀 것이 새로 있을 만큼 0 ~ 1. 오래 안 본 데일수록 크고, 여태 다시 보고도 못 찾은 때(saw)가 쌓일수록 작다. 하루보다 오래된 것은 다 같다
  const fresh = (m, g, old) => ((h, n) => 1 - exp((1 + (h?.got ?? 0)) * ln((SEEK + (h?.saw ?? 0)) / (SEEK + (h?.saw ?? 0) + n))))(m.hunt[g], Math.min(DAY, Math.max(0, old)));
  // 물건끼리 무엇이 어떻게 됐나, 될 줄 알았는데 안 됐나. 한 가지 일은 한 번만 센다
  const watch = (m) => {
    const L = every(m),
      id = (s) => s.id ?? 'i' + s.i;
    for (const o of once(m, 'turns', () => [])) {
      const s = L.find((q) => !q.in && !q.shore && q.hand === undefined && id(q) === o.id);
      if (!s || A.ages(o.was, o.now)) continue;
      const by = L.filter((q) => q !== s && !q.in && q.hand === undefined && gap(q.p, s.p) < wide(s) + wide(q) + REACH && between(s, q) <= REACH).map((q) => ({ b: q.kin, gap: between(s, q), over: over(q, s) || over(s, q) }));
      if (by.length) N.turned(m, o.was, o.now, o.sec, by);
    }
    for (const { r, s } of once(m, 'duds', () => [])) {
      const f = m.phase[id(s)],
        k = `${r.a} ${r.b}`;
      if (!f || f.dud?.includes(k)) continue;
      f.dud = [...(f.dud ?? []), k];
      N.miss(m, r);
    }
  };
  const born = (m) => {
    m.know = {};
    m.seen = {};
    m.tried = {};
    m.hunt = {};
    m.den = null;
    m.trace = {};
    m.phase = {};
    m.lines = {};
    m.sky = null;
    m.felt = null;
    m.kv = 0;
    m.ep = null;
    m.full = 0;
  };
  // 닿은 것에서 배운다: 삼키고 나서 달라진 만큼, 떠 보니 더 안 들어가는 것, 제가 방금 놓은 것
  const learn = (m, v) => {
    const was = m.sky;
    m.sky = v.weather ?? was;
    let deed = 0,
      jolted = 0;
    const g1 = all(v.self),
      /* 닿아 있는 동안의 아픔은 그때 있던 것의 탓이다. 떼어서 그친 것은 무엇의 덕도 아니므로 남은 것(g1)에는 안 든다 */ sting = { ...g1, hurt: Math.max(g1.hurt, v.self.pain ?? 0) },
      h = (m.t - (m.ep?.last ?? m.t)) / 3600;
    /* 돌아보는 것은 느낌마다 따로다. 배고픔이 놀라워 돌아보았다고, 아직 안 온 추위까지 안 온 것으로 치지 않는다. 같은 때부터 세는 느낌들은 한 칸에 둔다 { t 언제부터, g 그때의 느낌, sum 그 뒤로 한 것, new 막 한 것, once 그 뒤로 한 번에 한 것들, deed 그것을 한 때, on { 느낌: { at 그 뒤로 칸이 마지막으로 바뀐 때, from 그것을 바꾸던 일을 한 때 } } } */ m.ep ??= { last: m.t, now: [], felt: sting, L: [{ t: m.t, g: g1, pain: sting.hurt, sum: {} }] };
    const only = (o, G) => Object.fromEntries(G.map((g) => [g, o[g]])),
      /* 한 것마다 무엇을 얼마나 한 것인지로 푼다(recall 의 shares): 닮은 것을 한 만큼은 닮은 만큼 겪은 것을 한 것이기도 하다 */ cues = (sum) => {
        const S = new Map();
        for (const [key, x] of Object.entries(sum)) for (const [j, w] of R.shares(m, key)) S.set(j, (S.get(j) ?? 0) + x * w);
        return [...S].map(([key, x]) => cue(m, key, x));
      },
      than = (e) => ({ h: (m.t - e.t) / 3600, ...how(m) }),
      /* 그때의 느낌. 닿아 있어 아프던 것(e.pain)이 그대로 아프면 달라진 것이 없다: 돌아볼 때마다 새로 덴 것으로 세지 않는다. 떼어서 그친 것은 무엇의 덕도 아니고, 그 아픔이 남긴 욱신거림은 아플 때 이미 탓했다 */ from = (e) => (e.g.hurt === undefined ? e.g : { ...e.g, hurt: Math.max(e.g.hurt, Math.min(e.pain ?? 0, sting.hurt)) }),
      /* 그동안 한 것(sum)과 그때부터 달라진 것으로 느낌 G 의 앎을 고친다 */ settle = (e, G, L, now, o, jolt, also) => {
        const g0 = only(from(e), G),
          { know, seen } = credit(L, g0, now, o);
        looked.set(m, { t: m.t, from: e.t, was: g0, now, L, know, jolt, ...(also ? { also: looked.get(m) } : {}) });
        for (const [key, g, x] of know) m.know[key] = { ...m.know[key], [g]: Math.round(x * 100) / 100 };
        /* 얼마가 한 번인지(one)도 앎에서 센 것들이 읽는다. 그것만 달라져도 다시 센다 */ const anew = Object.keys(seen).some((key) => m.seen[key]?.one !== seen[key].one);
        for (const key in seen) m.seen[key] = { ...seen[key], t: m.t };
        if (know.length || anew) m.kv++;
      };
    let settled = 0;
    /* 달라진 때에 있던 것만 까닭이 된다. 앞서 느낀 뒤로 한 칸을 넘게 달라졌으면 어림이 아니라 그사이에 온 것이므로, 거기까지는 거기까지 한 것으로 먼저 돌아보고, 온 것은 그사이에 한 것으로 따로 센다. 한 번에 한 것(삼킨 것)은 한참 뒤에도 오므로 함께 남는다. 한 칸씩 넘어간 것은 언제 왔는지 모르므로 그대로 이어 센다 */ for (const e of [...m.ep.L]) {
      const G = Object.keys(e.g).filter((g) => Math.abs(sting[g] - m.ep.felt[g]) > STEP),
        due = Object.fromEntries(Object.entries(e.sum).filter(([k]) => e.once?.[k.startsWith('l ') ? k.slice(2) : k])),
        past = Object.fromEntries(Object.entries(e.sum).filter(([k]) => !(k in due)));
      if (!G.length || !Object.keys(past).length) continue;
      settle(e, G, cues(past), only(m.ep.felt, G), { ...than(e), h: (m.ep.last - e.t) / 3600 }, false, settled);
      settled = 1;
      m.ep.L.push({ t: m.ep.last, g: Object.fromEntries(G.map((g) => [g, g === 'hurt' ? e.g.hurt : m.ep.felt[g]])), ...(G.includes('hurt') ? { pain: m.ep.felt.hurt } : {}), sum: due, ...(e.once ? { once: e.once } : {}), ...(e.new ? { new: e.new } : {}), /* 막 한 것이 없으면 온 것은 앞서 느낀 뒤로 온 것이다. 그만큼을 더 안 달라지면 멎은 것이다 */ deed: e.deed ?? m.ep.last, on: {} });
      for (const g of G) {
        delete e.g[g];
        if (e.on) delete e.on[g];
      }
    }
    m.ep.L = m.ep.L.filter((e) => Object.keys(e.g).length);
    const count = (k, n) => {
        for (const e of m.ep.L) e.sum[k] = (e.sum[k] ?? 0) + n;
      },
      did = (k, n) => {
        count(k, n);
        m.trace[k] = (m.trace[k] ?? 0) + n;
      };
    /* 한 번에 하는 일은 끝에 남는 것과 잠깐 왔다 도로 풀리는 것을 함께 한다. 그래서 바로 온 것은 둘이 함께 받고, 풀리는 동안에 온 것은 풀리는 쪽이 받는다 */ const once1 = (k, n, ago = 0) => {
      did(k, n);
      count('l ' + k, -n * LATE);
      for (const e of m.ep.L) {
        e.new = { ...e.new, [k]: (e.new?.[k] ?? 0) + n };
        e.once = { ...e.once, [k]: 1 };
        /* 하는 동안에도 벌써 온다. 걸린 때는 하기 시작한 때부터 센다. 한참 앞에 한 것을 아직 기다리고 있었으면 이제 이것부터 센다 */ if (e.deed === undefined || m.t - ago - e.deed > SPAN) Object.assign(e, { deed: m.t - ago, /* 앞의 일로 달라지던 것이 언제 멎었는지는 새 일을 해도 그대로다 */ on: e.on ?? {} });
      }
      deed = 1;
    };
    /* 남아 있던 것은 흐려진 만큼 나중에 온 것의 덕을 받는다 */ for (const k in m.trace) {
      const n = m.trace[k] / (1 + h / LATE),
        x = (m.trace[k] - n) * LATE;
      if (x > 0) count('l ' + k, x);
      if (n > 0.01) m.trace[k] = n;
      else delete m.trace[k];
    }
    /* 그사이 끝낸 몸짓마다 그 걸린 만큼은 그것을 한 데와 그때의 자세에 있은 것이다. 남는 동안은 지금 하는 데이고, 끝낸 것이 없으면 아까 있던 그대로다 */ const spend = (L, n) => {
      if (n > 0) for (const [k, w] of L) did(k, n * w);
    };
    /* 부딪힌 것을 느꼈으면, 닿을 줄로 보고 있던 것 가운데 가장 먼저 올 것에 맞은 것이다. 못 본 것에 맞았으면 무엇인지는 몰라도 맞은 줄은 안다: 곁에 가만히 있던 것들만 탓하지 않는다 */ if (v.felt.some((f) => f.what === 'hit')) count((m.ep.due ?? []).reduce((a, o) => (!a || o.t < a.t ? o : a), null)?.key ?? 'hit', 1);
    let left = h,
      pose = m.ep.pose,
      hands = v.self.hands;
    /* 몸짓마다 그때 손에 있던 것: 지금 손에 있는 것에서 거꾸로, 그 뒤에 쥔 것은 빼고 놓은 것은 도로 든다 */ const had = v.did.map(() => hands);
    /* 쥐었는데 놓은 적 없이 손에 없는 것은 그사이 손에서 빠진 것이다(데어서 펴진 손, 미끄러진 것). 빠지기까지는 손에 닿아 있었다. 모습은 쥐려고 할 때 거기서 본 그대로다(m.felt.aim) */ const slipped = v.did.flatMap((d, i) => (d.got ?? []).filter((x) => !v.did.slice(i + 1).some((e) => (e.left ?? []).some((y) => y.like === x.like)) && !v.self.hands.some((q) => q.like === x.like)).map((x) => ({ ...(m.felt?.aim?.find((a) => a.like === x.like && d.act.what?.p && gap(a.p, d.act.what.p) < HERE)?.look ?? {}), like: x.like, n: x.n })));
    for (const [i, d] of [...v.did.entries()].reverse()) {
      const lost = (d.left ?? []).map((x) => m.felt?.hands.find((q) => q.like === x.like) ?? ((s) => s && { ...s.look, like: x.like, n: x.n })(things(m).find((s) => s.like === x.like && !s.in && s.hand === undefined))).filter(Boolean);
      /* 쥐는 동안 손은 쥐려는 것에 닿아 있다 */ const got = (d.got ?? []).map((x) => hands.find((q) => q.like === x.like) ?? slipped.find((q) => q.like === x.like)).filter(Boolean);
      if (d.got?.length || lost.length) hands = [...hands.filter((q) => !(d.got ?? []).some((x) => x.like === q.like)), ...lost];
      had[i] = got.length ? [...hands, ...got] : hands;
    }
    /* 오래 걸린 몸짓은 앞서 돌아본 때보다 먼저 시작했다. 그 앞머리는 그때 이미 센 것이라, 넘치는 만큼을 먼저 한 것부터 던다. 방금 한 것이 밀려나지 않는다 */ let early = Math.max(0, v.did.reduce((s, d) => s + d.sec / 3600, 0) - h);
    for (const [i, d] of v.did.entries()) {
      if (d.do === 'pose' && !d.no) pose = d.act.pose;
      const cut = Math.min(early, d.sec / 3600),
        n = Math.min(left, d.sec / 3600 - cut);
      early -= cut;
      spend(about(m, { ...v.self, hands: had[i], p: d.at, pose, act: { do: d.do } }), n);
      left -= n;
    }
    spend(v.did.length ? about(m, slipped.length ? { ...v.self, hands: [...v.self.hands, ...slipped] } : v.self) : m.ep.now, left);
    for (const [i, d] of v.did.entries()) {
      const g = d.act,
        ago = v.did.slice(i).reduce((s, o) => s + o.sec, 0);
      /* 조금 맛본 것도 맛본 것이다 */ if (g.do === 'gulp' && d.n > 0) {
        /* 겪은 것은 그때 지각한 모습으로 남는다: 삼키기 앞에 손에 있던 것, 거기 담겼던 것, 아니면 거기 있던 것 */ const h = m.felt?.hands[g.what.hand],
          like = g.what.in ?? g.what.like ?? h?.like,
          look = g.what.hand === undefined ? m.felt?.at : g.what.in ? h?.in?.find((c) => c.like === like) : h;
        if (like) once1('e ' + A.same(A.kin({ like, n: d.n, look: look ?? {} }).i), d.n, ago);
      }
      /* 해 봤는데 아무 일이 없던 것도 겪은 것이다 */ if (g.do === 'part' && g.what?.gut && !d.cut) {
        once1('s part', 1, ago);
      }
      /* 손에 든 것에 떠 담으려 했다 */ if (g.how === 'lay' && g.to?.in?.hand !== undefined) /* 어림한 눈으로는 조금 는 것이 안 보이므로, 손에 들어온 것이 있었나로 안다 */ m.full = d.no || !(d.got.length || d.left.length) ? g.to.in.hand + 1 : 0;
      /* 제가 놓은 것은 놓은 때부터 거기 있는 줄 안다 */ if (g.how === 'lay' && g.to?.p && !d.no && !d.cut && m.felt)
        for (const o of d.left ?? []) {
          const old = m.felt.hands.find((q) => q.like === o.like);
          const at = m.more.filter((q) => q.like === o.like && gap(q.p, g.to.p) < 0.1);
          if (at.some((q) => q.n > 0)) continue;
          if (!at.length) m.more.push({ id: m.nid++ });
          Object.assign(at[0] ?? m.more.at(-1), { like: o.like, p: [...g.to.p], put: [...g.to.p], q: [0, 0, 0, 1], look: { ...(old?.in ? { in: old.in } : {}), ...(old?.lit ? { lit: old.lit } : {}), ...(o.n !== 1 ? { n: o.n } : {}) }, n: o.n, t: m.t, from: m.t, laid: m.t });
        }
      if (g.how === 'grip') m.full = 0;
    }
    /* 손에 든 것과, 놓인 채로 삼키려는 것의 모습. 삼키는 동안에는 삼키기 앞의 것으로 둔다 */ if (v.self.act?.do !== 'gulp' || v.did.length || !m.felt) {
      const w = v.self.act?.do === 'gulp' ? m.doing?.acts?.[v.self.act.i]?.act.what : null;
      const aim = (m.doing?.acts ?? []).flatMap((o) => (o.act.how === 'grip' && o.act.what?.p ? ((l) => (l ? [{ like: o.act.what.like, p: o.act.what.p, look: l }] : []))(things(m).find((s) => s.like === o.act.what.like && !s.in && s.hand === undefined && gap(s.p, o.act.what.p) < HERE)?.look) : []));
      m.felt = { hands: v.self.hands, ...(w?.p ? { at: things(m).find((s) => s.like === w.like && !s.in && gap(s.p, w.p) < HERE)?.look } : {}), /* 쥐려는 것들의 지금 모습 */ ...(aim.length ? { aim } : {}) };
    }
    /* 내다본 것과 크게 다르거나, 한 일로 달라지던 것이 멎었거나, 한동안 지났고 어긋난 것이 넘길 만큼이면 돌아본다. 달라지는 데 걸린 만큼을 더 안 달라졌으면 멎은 것이다. 삼키는 동안에는 기다린다 */ if (deed || v.self.act?.do !== 'gulp') {
      const done = [];
      for (const e of m.ep.L) {
        const L = cues(e.sum),
          g0 = from(e),
          now = only(sting, Object.keys(e.g)),
          /* 놀라면 하던 것을 다시 생각한다. 믿음이 흔들리는 것과 같은 놀람이다. 방금 한 것이 덜 온 것은 아직 안 온 것이다: 했다고 쳐도 안 했다고 쳐도 놀라워야 놀란 것이다 */ was = e.new && cues(Object.fromEntries(Object.entries(e.sum).map(([k, x]) => [k, x - (e.new[k] ?? 0) + (k.startsWith('l ') ? (e.new[k.slice(2)] ?? 0) * LATE : 0)]))),
          { jolts: all, fits } = credit(L, g0, now, than(e)),
          odd = all.filter((g) => !was || jolts(was, g0, only(now, [g]), than(e)).length),
          G = Object.keys(e.g).filter((g) => {
            if (e.on && sting[g] !== m.ep.felt[g]) e.on[g] = { at: m.t, from: e.deed };
            /* 한동안 지났어도, 어긋난 만큼이 저절로 그랬으려니 넘길 만큼은 넘는데 놀랄 만큼은 아니면 닫지 않고 더 쌓는다: 한 번씩 끊어 견주면 번번이 어림 탓으로 넘긴다 */ return odd.includes(g) || (e.on?.[g] !== undefined && m.t - e.on[g].at >= (e.on[g].at - e.on[g].from) * still(sting[g] - e.g[g])) || (m.t - (e.deed ?? e.t) > SPAN && fits.includes(g));
          });
        /* 한동안 지나도록 안 온 것은 더 기다리지 않는다. 그 뒤로는 방금 한 것이 아니다. 오고 있던 것은 멎을 때까지 기다린다: 여기서 놓으면 놀랍지도 넘길 만하지도 않은 것은 끝내 안 돌아본다 */ if (m.t - e.deed > SPAN) for (const k of ['new', ...(Object.keys(e.on ?? {}).some((g) => g in e.g && !G.includes(g)) ? [] : ['deed', 'on'])]) delete e[k];
        if (odd.length) jolted = 1;
        if (!G.length) continue;
        settle(e, G, L, only(now, G), than(e), odd.length > 0, settled || done.length > 0);
        for (const g of G) delete e.g[g];
        done.push(...G);
      }
      m.ep.felt = sting;
      if (done.length) m.ep.L = [...m.ep.L.filter((e) => Object.keys(e.g).length), { t: m.t, g: only(g1, done), ...(done.includes('hurt') ? { pain: sting.hurt } : {}), sum: {} }];
    }
    /* 삼키는 동안에는 덕을 나누지 않는다. 그래도 그것이 하는 줄 알던 것 말고 딴 데가 놀랍게 나빠지면 하던 것을 다시 생각한다 */ else {
      const w = m.doing?.acts?.[v.self.act.i]?.act.what,
        o = w && (w.hand === undefined ? m.felt?.at && { ...m.felt.at, like: w.like } : w.in ? m.felt?.hands[w.hand]?.in?.find((c) => c.like === w.in) : m.felt?.hands[w.hand]),
        now = (o && just(m, kin(o))) ?? {};
      if (m.ep.L.some((e) => jolts(cues(e.sum), from(e), only(sting, Object.keys(e.g).filter((g) => sting[g] > e.g[g] && !(now[g] > 0))), than(e)).length)) jolted = 1;
    }
    m.ep.last = m.t;
    m.ep.pose = v.self.pose;
    m.ep.now = about(m, v.self);
    m.ep.due = coming(m).map(({ key, t }) => ({ key, t }));
    return jolted || (was && m.sky && A.skyOf(was)[0][0] !== A.skyOf(m.sky)[0][0]) ? 1 : 0;
  };
  // 눈으로 둘러본 데는 가 본 데다. 고르기만 하고 못 간 데는 아니다
  // 새로 적힌 것이 있으면(seen { old 보기 앞의 믿음, left 하던 일의 남은 걸음 [[어디서, 자세, 몸짓, 몇 시간], …] }) 하던 일을 다시 생각할 만한가를 돌려준다(docs/MIND.md 4-0)
  const visited = (m, v, seen) => {
    for (const [k, q] of m.places.entries()) if ((q.p[0] - m.self.p[0]) * (q.p[0] - m.self.p[0]) + (q.p[2] - m.self.p[2]) * (q.p[2] - m.self.p[2]) < Math.max(1.5, q.r * 0.8) * Math.max(1.5, q.r * 0.8)) m.been[k] = v.t;
    /* 곁까지 와서 둘러보았는데도 안 보이는 데는 볼 것이 없는 데다 */ for (const q of X.edge(m)) if (gap(m.self.p, [q.p[0], m.self.p[1], q.p[2]]) < 2.2) m.when[q.cell] = v.t;
    /* 앞서 둘러본 데(m.stood)서는 먼 살림에 뭉쳐 있던 것이 다가와서 풀렸다. 새로 떠오른 것이라 새로 본 것과 같다 */ const name = (s) => (s.id ?? 'i' + s.i) + (s.in ? ' ' + s.like : ''),
      was = seen && m.stood && gap(m.stood, m.self.p) > 0 ? new Set(things({ ...m, self: { ...m.self, p: m.stood } }).map(name)) : null,
      out = was ? things(m).filter((s) => !s.by && s.hand === undefined && !s.shore && !was.has(name(s))) : [];
    m.stood = [...m.self.p];
    if (!seen) return 0;
    if (!seen.fresh.length) {
      seen.nu = out;
      return 0;
    }
    /* 새로 적힌 것 가운데 있는 것으로서 달라진 것: 없던 것이 있거나, 딴 데 있거나, 딴 모습(겪은 것 가운데 닮은 것이 다르다)이다. 같은 것을 다시 본 것은 새 일이 아니다 */ const mark = (q) => {
        const M = new Map();
        for (const s of every(q)) if (s.hand === undefined && !s.shore) ((k) => M.set(k, [...(M.get(k) ?? []), s]))(s.id ?? 'i' + s.i);
        return M;
      },
      a = mark(seen.old),
      b = mark(m);
    seen.nu = seen.fresh.flatMap((f) => (f.face !== undefined ? [] : [f.id ?? 'i' + f.i])).filter((k) => b.has(k) && (!a.has(k) || b.get(k).some((s) => !a.get(k).some((o) => o.kin === s.kin && !o.in === !s.in && gap(o.p, s.p) < HERE)))).flatMap((k) => b.get(k)).concat(out);
    /* 계속할 수 있나: 남은 걸음이 가리키던 것이, 보기 앞에는 있는 줄 알았는데 이제 거기 없다 */ const has = (q, w) => every(q).some((s) => s.like === w.like && s.hand === undefined && gap(s.p, w.p) < HERE);
    if (m.doing.acts.slice(m.self.act.i).some(({ act: g }) => [g.what, g.on].some((w) => w?.p && w.like !== undefined && has(seen.old, w) && !has(m, w)))) return 1;
    /* 하던 일의 앞날이 놀랄 만큼 나빠졌나: 남은 걸음마다 곁에 있을 것을 보기 앞의 믿음과 지금의 믿음으로 세어, 달라진 만큼만 겪은 것으로 치고 놀람과 같은 자(jolts)로 잰다. 값은 그 사람이 아는 것과 겪은 수에서 나오고 역치는 누구나 같다 */ const sum = (q) => {
        const S = {};
        for (const [p, pose, act, h] of seen.left) for (const [k, w] of about(q, { ...m.self, p, pose, act: { do: act } })) S[k] = (S[k] ?? 0) + w * h;
        return S;
      },
      now = sum(m),
      old = sum(seen.old),
      D = [...new Set([...Object.keys(old), ...Object.keys(now)])].flatMap((k) => ((x) => (Math.abs(x) > 1e-9 ? [cue(m, k, x)] : []))((now[k] ?? 0) - (old[k] ?? 0))),
      g = all(m.self);
    return D.length && jolts(D, g, g, { h: seen.left.reduce((s, q) => s + q[3], 0), ...how(m) }).some((n) => D.reduce((s, c) => s + (c.b?.[n] ?? 0) * c.x, 0) > 0) ? 1 : 0;
  };
  return { N, things, minus, every, borne, base, all, felt, over, boxes, size, wide, off, between, laid, shut, load, lain, about, coming, dim, bares, search, fresh, watch, born, learn, visited };
};
