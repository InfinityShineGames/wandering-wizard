// 괴로움에서 할 일로. 몸의 괴로움은 모두 같은 저울에 얹히고, 무엇이 그것을 덜어 주는지는 겪은 기억에만 있다
// 내 괴로움이든 남의 괴로움이든 같은 기억에서 같은 길로 나온다. 남의 것에는 가까움과 인정이 곱해진다
import { STUFF as X, HOMES, SPOTS, FUEL, FAMILY, PEOPLE } from './land.js';
import * as M from './mind.js';
import { liveAt, named, face } from './known.js';
import { hearth } from './matter.js';
import { alike, holdsOf, RODS } from './stuff.js';
import { tall } from './hurt.js';
import { barred } from './span.js';
const cl = (v, a, b) => (v < a ? a : v > b ? b : v),
  P_ = (q) => 'p' + q,
  go = (to, o) => ({ a: '이동', to, ...o }),
  mv = (x, n, from, to, o) => ({ a: '옮김', x, n, from, to, ...o });
// 자라는 만큼 할 수 있는 것이 는다. a 살이면 다 하고, 어릴수록 덜 나선다
export const ripe = (me, a) => cl((me.age - a + 6) / 6, 0, 1);
// 몸의 괴로움: 지금 값과, 그것을 덜어 준 기억이 적힌 칸
export const AILS = { 허기: 'h', 목마름: 'd', 추움: 'warm', 앓음: 'cure' };
export const val = (me, S) => (S === '앓음' ? me.sick : (me.g[S] ?? 0));
// 겪어서 나아졌다. how 무엇으로(e 먹고, w 입고, @ 거기 있어서)
export function eased(me, S, how, v) {
  if (!(v > 0)) return;
  const E = ((me.mem.ease ??= {})[S] ??= {});
  E[how] = Math.round(((E[how] ?? v) * 0.5 + v * 0.5) * 10) / 10;
}
// 나라면 이것으로 저 괴로움이 얼마나 덜리나. 같은 저울로 잰다
const gain = (v, k) => M.press(v) - M.press(Math.max(0, v - k));
const warmAt = (me, c, ref) => {
  const f = me.mem.fire?.[ref];
  return f && c.t < f.until ? 1 : 0;
};
// 불을 지피는 길: 때는 것을 하나 가져다 놓고 불을 붙인다
function kindling(me, c, ref) {
  const id = P_(me.id),
    home = me.home;
  let x = null,
    from = null;
  for (const [y] of alike(FUEL)) {
    if (M.held2(me, ref, y) >= 1 && ref === home) {
      x = y;
      from = ref;
      break;
    }
    if (M.held2(me, home, y) >= 1) {
      x = y;
      from = home;
      break;
    }
  }
  if (!x) return null;
  const b = { ref },
    s = [],
    F = M.spark(me, c, ref, b, x, from);
  if (!F) return null;
  if (F.more && M.held2(me, from, x) < 1 + F.more) return null;
  if (me.at !== from) s.push(go(from));
  s.push(mv(x, 1 + F.more, from, id), ...F.pre);
  if (ref !== (F.end ?? from)) s.push(go(ref));
  s.push(mv(x, 1, id, ref, { b }), ...F.s);
  if (F.more) s.push(mv(x, F.more, id, ref, { b }));
  return { s, m: (me.at === from ? 0 : c.dist(from)) + (ref === from ? 0 : c.span(from, ref)) + 2 + F.m };
}
// 입어 본 적 없는 옷도 입어 본 것과 닮은 만큼 따뜻하리라 여긴다
const E2 = (me, S, x, worn) => {
  const E = me.mem.ease[S],
    v = Math.max(...worn.map((h) => E[h] * (0.55 + 0.4 * M.looks(h.slice(2), x))));
  ((me.mem.hope ??= {})[S] ??= {})['w:' + x] = Math.round(v * 10) / 10;
};
// ---- 제 괴로움
export function relief(me, c, add) {
  const id = P_(me.id),
    home = me.home,
    cost = (m) => M.costOf(me, m, c),
    D = (r) => (me.at === r ? 0 : c.dist(r)),
    to = (r) => (me.at === r ? [] : [go(r)]);
  for (const S of ['추움', '앓음']) {
    const v = val(me, S);
    if (M.press(v) < 1.5) continue;
    const E = me.mem.ease?.[S] ?? {},
      F = AILS[S];
    for (const x in me.mem.tried) {
      const k = me.mem.tried[x][F] ?? 0;
      if (k <= 0 || me.mem.tried[x].ill > 10) continue;
      for (const w of M.reach(me, x, 1, c))
        add(S, gain(v, k) * w.p + (S === '앓음' ? 14 : 0) - cost(w.m) - w.sh, [...w.s, mv(x, 1, id, 'm' + me.id)], { x, sly: w.sly, ask: w.ask });
    }
    const worn = Object.keys(E).filter((h) => h[0] === 'w');
    if (worn.length) for (const x of M.GARB) if (!E['w:' + x]) E2(me, S, x, worn);
    for (const how in { ...E, ...me.mem.hope?.[S] }) {
      const k = E[how] ?? me.mem.hope[S][how],
        x = how.slice(how[0] === '@' ? 1 : 2);
      if (how[0] === 'w') {
        if (me.wet < 25 || M.held2(me, home, x) < 1 || !HOMES[home] || barred(me, home)) continue;
        add(S, gain(v, k) + me.wet * 0.1 - cost(D(home)), [...to(home), mv(x, 1, home, id), mv(x, 1, id, 'b' + me.id)], { x });
      }
      if (how[0] === '@') {
        if (barred(me, x)) continue;
        const sit = { a: '쉼', pose: '앉기', at: x, n: 40, warm: 1 };
        if (warmAt(me, c, x)) add(S, gain(v, k) - cost(D(x)), [...to(x), sit]);
        else {
          const K = kindling(me, c, x);
          if (K) add(S, gain(v, k) - cost(K.m) - 2, [...K.s, sit]);
        }
      }
    }
  }
}
// ---- 비를 맞고 있다: 젖으면 추워질 것을 안다. 하던 일의 값과 같은 저울에 얹는다
export function shelter(me, c, add) {
  if (!c.wet || me.down) return;
  const L = [
    ...(HOMES[me.home] ? [me.home] : []),
    ...Object.keys(HOMES).filter((h) => h !== me.home && M.dwellOf(me, h).some((q) => M.rel(me, q).like > 30 && M.rel(me, q).sore < 40)),
    ...Object.keys(me.mem.place).filter((s) => me.mem.place[s].see.roof),
    ...Object.keys(me.mem.fr ?? {}).filter((k) => me.mem.fr[k].whole && me.mem.fr[k].tilt > 0.05 && (SPOTS[k] || k[0] === 'n') && !me.mem.fr[k].drip),
  ]
    .filter((s) => s !== me.at && !barred(me, s))
    .sort((a, b) => c.dist(a) + (HOMES[a] && a !== me.home ? 5 : 0) - c.dist(b) - (HOMES[b] && b !== me.home ? 5 : 0));
  if (!L.length) return;
  const g = me.g.추움 ?? 0,
    v = M.press(Math.min(100, g + 34)) - M.press(g) + (100 - me.wet) * (0.1 + 0.06 * me.t.겁);
  add('비', v - M.costOf(me, c.dist(L[0]), { ...c, wet: 0 }), [go(L[0], { away: '비' }), { a: '쉼', pose: '앉기', at: L[0], n: 24 }]);
}
// ---- 남의 괴로움. 보거나 들어서 아는 만큼만
const seenAil = (s, S) =>
  S === '허기'
    ? (s.hun ?? 0)
    : S === '목마름'
      ? (s.dry ?? 0)
      : S === '추움'
        ? (s.cold ?? 0)
        : s.down
          ? 78
          : s.sick
            ? Math.max(48, s.bad ?? 0)
            : (s.bad ?? 0);
export const caring = (me, q, t) => {
  const kin = M.kin(me.id, q),
    kid = PEOPLE[q].age < 14,
    mine = (FAMILY.parent[q] ?? []).includes(me.id);
  return (
    (kid && kin ? 1 : cl(1.6 - me.g.허기 / 100, 0.6, 1)) * (kin ? 1 : (M.rel(me, q).like / 100) * 0.45 + me.t.인정 * 0.4) +
    (mine ? 0.5 : 0) +
    (kid ? 0.15 : 0) +
    ((me.mem.thank?.[q]?.t ?? -1e9) > t - 14400 ? 0.12 : 0)
  );
};
export function tending(me, c, add) {
  const t = c.t,
    id = P_(me.id),
    home = me.home,
    cost = (m) => M.costOf(me, m, c),
    R = ripe(me, 10);
  if (R < 0.05) return;
  for (const k in me.mem.seen) {
    const s = me.mem.seen[k],
      Q = +k;
    if (Q === me.id || me.mem.gone?.[Q] || t - s.t > 720 || (me.mem.nogo?.[Q] ?? -1e9) > t - M.wait4(me, Q)) continue;
    const care = caring(me, Q, t) * R;
    if (care < 0.22) continue;
    const spot = s.at ?? liveAt(me, Q);
    if (!spot && !(s.stuck || s.down)) continue;
    const vis = c.near.find((v) => v.id === Q),
      far = vis ? 2 : c.dist(spot ?? P_(Q)),
      full = t - s.t < 300 ? Math.max(0, (s.crowd ?? 0) - 2) * 6 : 0,
      bad = s.down || s.sick || (s.bad ?? 0) > 40,
      same = liveAt(me, Q) === home && !!HOMES[home];
    // 그 사람의 괴로움마다, 내가 겪어 아는 것으로 던다
    for (const S in AILS) {
      const v = seenAil(s, S),
        given = s.gave?.[S] ?? -1e9;
      if (v < 50 || t - given < 200 || (s.sleep && S !== '앓음')) continue;
      const F = AILS[S],
        u = M.press(v) * 0.75 + (bad ? 18 : 0),
        hand = (x) => (bad && !X[x].dress ? 'm' + Q : P_(Q));
      const items =
        S === '추움'
          ? [...M.GARB.filter((x) => M.held2(me, home, x) >= 1), ...Object.keys(me.mem.tried).filter((x) => me.mem.tried[x].warm > 0)]
          : S === '앓음'
            ? Object.keys(me.mem.tried).filter((x) => me.mem.tried[x].cure > 0)
            : S === '허기'
              ? M.foods(me).filter((x) => X[x].soft && !M.eff(me, x).ill)
              : M.drinks(me);
      for (const x of items)
        for (const w of M.reach(me, x, M.isChild(Q) || bad || S !== '허기' ? 1 : 2, c, { whom: Q, own: true })) {
          if (S === '허기' && w.ref === home && same && !bad && !vis) continue;
          add(
            '걱정',
            u * care - M.loss(me, x, w.n) * (same ? 0 : 0.7) - cost(w.m + far) - w.sh - 2 - full,
            [...w.s, go(P_(Q)), mv(x, S === '허기' ? w.n : 1, id, hand(x), { ail: S })],
            { whom: Q },
          );
        }
      void F;
      // 추운 사람 곁에 불을 피우거나 불가로 부른다
      if (S === '추움' && !bad)
        for (const how in me.mem.ease?.추움 ?? {})
          if (how[0] === '@') {
            const ref = how.slice(1);
            if (barred(me, ref) || (HOMES[ref] && ref !== home && ref !== liveAt(me, Q))) continue;
            const K = warmAt(me, c, ref) ? { s: [], m: 0 } : kindling(me, c, ref);
            if (K)
              add(
                '걱정',
                u * care * 0.8 - cost(K.m + far + c.dist(ref) * 0.5) - 4,
                [
                  ...K.s,
                  ...(vis && s.at === ref
                    ? []
                    : [go(P_(Q)), { a: '말', to: Q, tone: '부탁', c: { a: '이동', w: Q, to: ref, with: me.id, warm: 1 } }]),
                ],
                { whom: Q },
              );
          }
      // 쓰러진 사람에게는 물부터 먹인다
      if (S === '앓음' && bad && !(s.gave?.목마름 > t - 300) && !(t - s.t < 300 && !(s.dry > 40)) /* 보니 목이 마르지 않다 */)
        for (const x of M.drinks(me))
          for (const w of M.reach(me, x, 1, c, { own: true }))
            add('걱정', 32 * care - cost(w.m + far) - full, [...w.s, go(P_(Q)), mv(x, 1, id, 'm' + Q, { ail: '목마름' })], { whom: Q });
    }
    // 지치거나 다친 사람이 짐을 지고 있으면 받아 들고 함께 간다
    if (vis && s.load && (vis.tired || s.lame) && !bad && !M.isChild(me.id)) {
      const x = s.load,
        n = Math.min(s.loadn ?? 1, Math.floor((M.strong(me) - M.kg(me.hand)) / X[x].w)),
        h2 = liveAt(me, Q);
      if (n >= 1 && h2)
        add(
          '걱정',
          (10 + Math.min(12, n * X[x].w)) * care - cost(far + c.dist(h2) * 0.5) - 2,
          [go(P_(Q)), mv(x, n, P_(Q), id, { help: 1 }), go(h2), mv(x, n, id, h2)],
          { whom: Q },
        );
    }
    // 데려다 눕힌다: 들 힘이 있을 때만
    const nest = liveAt(me, Q) ?? (c.spare > 0 ? home : null),
      mass = 22 * tall(PEOPLE[Q]) * tall(PEOPLE[Q]),
      lift = M.strong(me) * 5.7 >= mass;
    if (nest && (s.down || s.stuck) && !s.bed && t - s.t < 240 && M.kg(me.hand) < 4) {
      const pole =
        s.stuck && me.mem.toodeep?.[Q] > t - 240 && !Object.keys(RODS()).some((x) => M.held(me, x) >= 1)
          ? Object.keys(RODS())
              .filter((x) => X[x].w <= 12)
              .flatMap((x) => M.reach(me, x, 1, c))
              .sort((a, b) => a.m - b.m)[0]
          : null;
      if (lift || (s.stuck && !s.down))
        add(
          '걱정',
          46 * care + 8 - cost(c.dist(s.at ?? nest)) - (pole ? cost(pole.m) : 0),
          [...(pole?.s ?? []), go(P_(Q)), mv(P_(Q), 1, 'ground', nest), ...(s.stuck && !s.down ? [] : [go(nest), mv(P_(Q), 1, id, 'bed')])],
          { whom: Q },
        );
      // 혼자서는 못 하는 일이면 할 수 있는 사람을 부르러 간다
      else if (!(me.mem.fetch?.[Q] > t - 90)) {
        let b = null,
          bd = 1e9;
        for (const o in me.mem.rel) {
          const w = me.mem.seen[o],
            r = w && t - w.t < 240 && w.at ? w.at : liveAt(me, +o);
          if (
            +o === Q ||
            +o === me.id ||
            !face(me, +o) ||
            PEOPLE[o].age < 12 ||
            w?.down ||
            me.mem.gone?.[o] ||
            !r ||
            (me.mem.nogo?.[o] ?? -1e9) > t - M.wait4(me, +o)
          )
            continue;
          const d = (c.near.some((v) => v.id === +o) ? 1 : c.dist(r)) + Math.max(0, 18 - PEOPLE[o].age) * 6;
          if (d < bd) {
            bd = d;
            b = +o;
          }
        }
        if (b)
          add(
            '걱정',
            46 * care + 6 - cost(bd),
            [
              go(P_(b)),
              {
                a: '말',
                to: b,
                tone: '알림',
                c: {
                  a: '몸',
                  ...(s.stuck && !s.down ? { s: '갇힘', stuck: 1 } : { s: '쓰러짐', down: 1 }),
                  w: Q,
                  at: s.at,
                  t: s.t,
                  d: [[P_(Q), '몸', -60]],
                },
                fetch: Q,
              },
            ],
            { whom: b },
          );
      }
    }
    if (bad && s.bed && liveAt(me, Q) && t - (s.visited ?? -1e9) > 900 && !c.hush)
      add(
        '걱정',
        13 * care - cost(c.dist(liveAt(me, Q))) - full,
        [go(P_(Q)), { a: '말', to: Q, tone: '달램', c: { s: '앓음', w: Q } }, { a: '닿음', to: P_(Q), how: 1 }],
        { whom: Q },
      );
    // 들은 일이 마음에 걸린다: 제 눈으로 보러 간다
    if (!vis && s.hurt && (s.bad ?? 0) > 8 && !s.bed && t - (s.visited ?? -1e9) > 900 && t - s.hurt < 1440)
      add('걱정', (10 + (s.bad ?? 0) * 0.3) * care - cost(far), [go(P_(Q)), { a: '말', to: Q, tone: '달램', c: { s: '앓음', w: Q } }], {
        whom: Q,
        looks: Q,
      });
  }
  void named;
  void hearth;
}
// ---- 새는 데 밑에 받칠 것: 물을 담을 수 있는 것이면 된다
export function catching(me, c, add) {
  const id = P_(me.id),
    home = me.home;
  if (!c.rain || !HOMES[home]) return;
  for (const h of [home, ...Object.keys(me.mem.drip ?? {}).filter((k) => k !== home)]) {
    const q = me.mem.drip?.[h];
    if (!q || q.pan || c.t - q.t > 600) continue;
    const F = Object.keys(X)
      .filter((x) => holdsOf(x) && M.held2(me, home, x) >= 1 + (holdsOf(x) > 5 ? 0 : 1))
      .sort((a, b) => holdsOf(b) - holdsOf(a));
    if (!F.length) continue;
    const x = F[0],
      own = h === home,
      w = own ? 1 : Math.max(0, ...M.dwellOf(me, h).map((p) => caring(me, p, c.t)));
    add(
      '불편',
      (8 + q.v * 0.14) * (0.55 + 0.6 * me.t.부지런) * w - M.costOf(me, (me.at === home ? 0 : c.dist(home)) + (own ? 0 : c.span(home, h) + 2), c),
      [...(me.at === home ? [] : [go(home)]), mv(x, 1, home, id), ...(own ? [] : [go(h)]), mv(x, 1, id, h, { pan: 1 })],
      { x },
    );
  }
}
