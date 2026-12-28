// 사는 일. 앞으로 사는 데 드는 것이 가장 많이 주는 다음 걸음을 찾는다(docs/MIND.md 5절)
// 하는 것은 둘뿐이다. 풀기: 내 몸을 어디에 어떻게 둔다(삼키기 · 거기 앉거나 눕기). 이루기: 무엇을 무엇에 댄다(곁에 · 위에 · 속에 · 사는 데로)
// 어느 느낌을 무엇으로 푸는지 여기에 적혀 있지 않다. 겪은 줄(lore)이 모든 느낌에 대해 말한다
import { press, pile, brim, edge, tour, toil, weight, ALL } from '../worth.js';
import { once } from '../once.js';
import { darkAt } from '../../0-kernel/day.js';
import { STUFFED } from '../../0-kernel/body.js';
import { overlap } from '../../0-kernel/shape.js';
import { gap } from '../memory.js';
import { credit, shocked, unsure } from '../credit.js';
const PACE = 81 /* 걷는 빠르기(m/분) */,
  BEND = 1.25 /* 길은 곧은 거리보다 이만큼 길다고 어림한다 */,
  DAY = 1440,
  /* 한 번도 안 찾아본 사람이 찾는 데 들 줄로 여기는 분. 찾아볼수록 겪은 것으로 바뀐다. 잠정 */ SEEK = 90,
  /* 집거나 놓는 데 드는 분. 잠정 */ HAND = 0.2,
  /* 겪어 본 틈(m)에서 이만큼 더 멀어도 같은 줄로 친다. 겪어 재기가 틈을 0.15씩 벌리는 것의 반 · 이보다 멀면 재 보지 않는다 */ SLACK = 0.075,
  /* 언제까지일 줄로 어림한 때의 이만큼까지만 믿고 미룬다. 잠정 */ SAFE = 0.8,
  FARTHEST = 5,
  /* 겪어 본 데가 없는 것의 거리의 칸(m) */ AWAY = [0.4, 0.8, 1.6],
  /* 겪어 재 본 가장 먼 틈 둘레. 이보다 멀면 서로 달라지게 하지 않는다 */ REACH = 1,
  /* 얹힌 것으로 보는 옆 거리. 걷은 것을 이만큼 옆에, 가져온 것을 사는 데에서 이만큼 옆에 놓는다(m). 잠정 */ COVER = 0.2,
  ASIDE = 0.7,
  LAY = 1.2,
  /* 지금 하나, 조금 뒤에 하나를 견줄 때들(분). 잠정 */ WHEN = [0, 30, 120, 480],
  /* 놀랄 일이 없어도 한 시간마다는 몸이 어떻게 달라졌는지 돌아본다(초) */ SPAN = 3600,
  /* 먹은 것을 두고두고 탓하는 만큼은 이만큼(시간) 지나면 넷에 하나로 준다. 끊기는 데는 없다. 다 더하면 이만큼이다. 잠정 */ LATE = 3,
  /* 겪은 것이 이만큼 지나면 반으로 흐려진다(초). 서른 날. 잠정 */ FADE = 2592000,
  /* 물려받은 앎은 날마다 한 번씩 겪어 온 것으로 친다: 날마다 하나씩 더해지고 서른 날에 반이 될 때 모이는 번 수 */ HELD = 30,
  /* 한 번 앓거나 다치면 하루에 이만큼 낫는 줄로 여긴다. 겪은 것이 있으면 그것으로 바뀐다. 잠정 */ MEND = 30,
  /* 모르는 만큼 가운데 나은 쪽만 더한 평균(가운데가 0인 어림에서 0.4 배) */ HOPE = 0.4,
  /* 한 번에 할 수 있는 만큼 가운데 얼마나 할지 견주는 몫들 */ SHARE = [0.1, 0.2, 0.35, 0.5, 0.75, 1],
  /* 한 번에 삼키는 가장 많은 만큼(흐르는 것 kg, 온전한 것 개). 잠정 */ GULP = 1.2,
  BITES = 3;
/* 둘레 여덟 쪽 [cos, sin]. 바로 앞부터 좌우로 */ const D = 0.70710678,
  ROUND = [[1, 0], [D, D], [D, -D], [0, 1], [0, -1], [-D, D], [-D, -D], [-1, 0]];
export const make = (C, M, W, X) => {
  const A = C.lore;
  if (!A) return {};
  const lidded = X.T.lid,
    MINE = new WeakMap();
  const walk = (a, b) => (gap(a, b) * BEND) / PACE,
    flows = (s) => !!C.kinds[s.like].flows,
    kin = (q) => A.kin({ like: q.like, n: q.n, look: q }).i,
    // 있는 것들: 믿는 것들과 손에 든 것. 지금의 모습과 겪은 것 가운데 무엇을 닮았는지를 붙인다
    things = (m) => once(m, 'things', () => [...inHand(m), ...X.stock(m).map((s) => {
        const e = s.id === undefined ? null : m.more.find((q) => q.id === s.id),
          o = s.i !== undefined ? m.look[s.i] : e?.look,
          l = s.in ? o?.in?.find((c) => c.like === s.like) : o,
          k = A.kin({ like: s.like, n: s.n, look: l });
        const i = k.i,
          id = s.id ?? 'i' + s.i;
        /* 언제부터 이 모습인가. 남은 때는 마지막으로 본 때가 아니라 이 모습이 된 때부터 센다 */ if (!s.in && !s.shore && m.phase[id]?.kin !== i) m.phase[id] = { kin: i, t: s.t };
        return { ...s, q: e?.q ?? (s.i !== undefined ? C.first[s.i].q : undefined), look: l, kin: i, was: m.phase[id]?.t ?? s.t, since: s.id === undefined ? m.born : (e?.from ?? m.t) };
      })]),
    /* 손에 든 것과 거기 담긴 것 */ inHand = (m) => m.self.hands.flatMap((q, hand) => {
      const at = { p: m.self.p, hand, was: m.t, since: m.t, t: m.t };
      return [{ like: q.like, n: q.n ?? 1, look: q, kin: kin(q), ...at }, ...(q.in ?? []).map((c) => ({ like: c.like, n: c.n, in: 1, look: c, kin: kin(c), ...at }))];
    }),
    /* 몸에 지닌 것 모두: 쥔 것, 입은 것, 업은 것과 거기 담긴 것. 어디로 가도 함께 간다 */ borne = (m) =>
      once(m, 'borne', () => [...inHand(m), ...[...(m.self.worn ?? []), ...(m.self.back ?? [])].flatMap((q) => [q, ...(q.in ?? [])]).map((q) => ({ like: q.like, n: q.n ?? 1, look: q, kin: kin(q), p: m.self.p, was: m.t, since: m.t, t: m.t }))]),
    /* 사는 데: 거기서 사는 것이 가장 싸게 먹히는 데(cand 가 한 시간마다 견준다) */ base = (m) => m.den?.p ?? (m.bed !== null && m.bed !== undefined ? C.first[m.bed].p : (m.places[0]?.p ?? m.self.p)),
    /* 앞날을 얼마나 무겁게 보나(분). 성미가 급하면 가볍게 본다 */ ahead = (m) => DAY * (2 - 1.6 * m.nature.성미),
    lazy = (m) => 6 - 4 * m.nature.부지런,
    /* 다시 자기까지 남은 분: 어두워질 때까지 */ left = (m) => {
      const h = (m.t % 86400) / 3600;
      let n = 0;
      while (n < 15 && darkAt((h + n) % 24) < 0.7) n++;
      return Math.max(45, n * 60);
    },
    /* 움직이는 1분에 드는 것. 걸으면 서 있을 때와 무엇이 다르더라는 것에서 온다: 더 지치는 만큼, 그리고 걸으면 앓거나 다친다고 여기면 그만큼 */ move = (m, tired, left) => {
      const s = sky(m),
        on = bare(m, 'go', s),
        off = bare(m, 'stand', s),
        up = (g) => ((on[g] ?? off[g] ?? 0) - (off[g] ?? 0)) / 60;
      return toil(tired, left, lazy(m), up('tired'), -(bare(m, 'lie', '밤').tired ?? 0) / 60) + harm(m, { sick: up('sick') * 60, hurt: up('hurt') * 60 }) / 60;
    },
    now = (m) => once(m, 'now', () => move(m, m.self.g.tired, left(m))),
    usual = (m) => once(m, 'usual', () => move(m, 25, 480)),
    dark = (m) => darkAt((m.t % 86400) / 3600) > 0.7,
    sky = (m, p) => (m.sky?.rain && !(p && lidded(m, p)) ? '비' : dark(m) ? '밤' : '낮'),
    /* 겪어 고친 것이 물려받은 것을 덮는다. m.know { 무엇: { 느낌: 하나마다 달라지는 만큼 } }. 고칠 때마다 m.kv 가 오른다 */ mine = (m, key, from, f = (e) => e) => {
      let c = MINE.get(m);
      if (!c || c.v !== m.kv) MINE.set(m, (c = { v: m.kv, L: new Map() }));
      if (!c.L.has(key)) c.L.set(key, m.know[key] ? f({ ...(from() ?? {}), ...m.know[key] }) : from());
      return c.L.get(key);
    },
    /* 앎이 그대로인 동안은 한 번만 센다 */ kept = (m, key, f) => {
      let c = MINE.get(m);
      if (!c || c.v !== m.kv) MINE.set(m, (c = { v: m.kv, L: new Map() }));
      c.K ??= new Map();
      let r = c.K.get(key);
      if (r === undefined) c.K.set(key, (r = f() ?? null));
      return r;
    },
    /* 겪어 본 것이 아니면, 가장 닮은 것에 대해 아는 것을 닮은 만큼만 */ like = (m, i, f) => {
      const b = A.base(i);
      if (b === i) return null;
      const e = f(b),
        k = A.trust(i);
      return { e: e && Object.fromEntries(Object.entries(e).map(([g, v]) => [g, g === 'sec' ? v : v * k])) };
    },
    /* 아무것도 없이 그 자세로 있으면 한 시간에 */ bare = (m, pose, sk) => mine(m, 'p ' + pose + ' ' + sk, () => A.bare(pose, sk)),
    /* 깔고 · 덮고 누우면 한 시간에 */ laidOn = (m, i, how) => mine(m, how[0] + ' ' + A.same(i), () => { const l = like(m, i, (b) => laidOn(m, b, how)); return l ? l.e : A.laid(i, how); }),
    /* 그것에서 d 만큼 떨어져 있으면 한 시간에. 겪어 고친 것은 거리의 칸마다 */ beside = (m, i, d) => (d >= 2 * (A.gaps(i).at(-1) ?? AWAY.at(-1)) ? null : kept(m, i * 1e6 + Math.round(d * 1e4), () => {
      const l = like(m, i, (b) => beside(m, b, d)),
        e = l ? l.e : A.beside(i, d),
        k = m.know['n ' + A.same(i) + ' ' + band(i, d)];
      return k ? { ...e, ...plain(k) } : e;
    })),
    /* 거리의 칸: 겪어 본 거리들, 겪어 본 데가 없으면 손 닿는 데부터 두 배씩 */ band = (i, d) => (A.gaps(i).length ? A.gaps(i) : AWAY).reduce((a, g) => (Math.abs(g - d) < Math.abs(a - d) ? g : a)),
    /* 곁에 있을 만한 거리들: 겪은 줄에 있거나, 살면서 그렇더라고 안 것 */ gaps = (m, i) => {
      let c = MINE.get(m);
      if (!c || c.v !== m.kv) MINE.set(m, (c = { v: m.kv, L: new Map() }));
      if (!c.near) {
        c.near = new Map();
        for (const k in m.know) {
          const [t, a, g] = k.split(' ');
          if (t !== 'n' || A.gaps(+a).includes(+g) || !Object.keys(plain(m.know[k])).length) continue;
          (c.near.get(+a) ?? c.near.set(+a, []).get(+a)).push(+g);
        }
      }
      const more = c.near.get(A.same(i));
      return more ? [...A.gaps(i), ...more].sort((a, b) => a - b) : A.gaps(i);
    },
    /* 한 번에 이만큼도 안 달라지면 아무 보람도 탈도 없는 것이다 */ plain = (e) => e && Object.fromEntries(Object.entries(e).filter(([n, v]) => n === 'sec' || v >= 1 || v <= -1)),
    /* 삼키면 그 자리에서 하나마다 */ bite = (m, i) => mine(m, 'e ' + A.same(i), () => { const l = like(m, i, (b) => bite(m, b)); return l ? l.e && plain(l.e) : A.eats(i); }, plain),
    /* 삼킨 것이 나중에 한 시간마다 하는 것(한창일 때). 여섯 시간에 걸쳐 온다 */ after = (m, i) => mine(m, 'l ' + A.same(i), () => { const l = like(m, i, (b) => after(m, b)); return l ? l.e : (A.late?.(i) ? Object.fromEntries(Object.entries(A.late(i)).map(([g, v]) => [g, v / LATE])) : null); }),
    /* 삼킨 것이 두고두고 하는 것까지 더하면. 남아 있는 만큼은 고르게 줄어든다 */ eats = (m, i) => kept(m, 'eats ' + i, () => {
      const l = after(m, i),
        o = { ...bite(m, i) };
      for (const g in l) o[g] = (o[g] ?? 0) + l[g] * LATE;
      const e = plain(o);
      return Object.keys(e).some((g) => g !== 'sec') ? e : null;
    }),
    /* 이미 먹어서 아직 듣고 있는 것이 앞으로 마저 할 만큼 */ due = (m, g) => m.meals.reduce((s, o) => s + ((after(m, o.i)?.[g] ?? 0) * o.n * LATE) / (1 + (m.t - o.t) / (LATE * 3600)), 0),
    /* 제 몸으로 하는 것 */ self = (m) => A.self().map((o) => ({ do: o.do, e: mine(m, 's ' + o.do, () => o.e, plain) })),
    /* 아무것도 안 하면 분마다 오르는 만큼. 밤에만 오르는 것은 밤의 몫만 */ rise = (m, g) => Math.max(0, ((bare(m, 'stand', '낮')[g] ?? 0) + (bare(m, 'stand', '밤')[g] ?? 0)) / 120),
    /* 몸의 느낌 모두: 필요마다, 그리고 앓는 만큼과 다친 만큼 */ all = (b) => ({ ...b.g, sick: b.sick ?? 0, hurt: Math.min(100, Object.values(b.wounds ?? {}).reduce((s, v) => s + v, 0)) }),
    /* 지금의 몸. 이미 삼킨 것이 마저 풀 만큼은 풀린 것으로, 마저 앓게 할 만큼은 앓는 것으로 친다. 앞으로 더 아쉬워질 만큼은 그때 가서 겪는다. 삼키기 · 있기 · 앞날 셈이 모두 이것에서 시작한다 */ state = (m) =>
      once(m, 'state', () => Object.fromEntries(Object.entries(all(m.self)).map(([g, x]) => [g, Math.max(0, Math.min(100, x + (m.self.g[g] === undefined ? due(m, g) : Math.min(0, due(m, g)))))]))),
    /* 그만큼 앓거나 다치면 다 나을 때까지 견디는 것. 하루에 낫는 만큼은 누워 있어 보니 그렇더라는 것에서 */ ail = (m, g, x) => {
      const r = Math.max(MEND / 4, -24 * (bare(m, 'lie', '밤')[g] ?? 0) || MEND) / DAY;
      return pile(x, -r, Math.min(100, Math.max(0, x)) / r);
    },
    /* 함께 오는 해 [[지금보다 더 앓고 다치는 만큼을 나을 때까지, 더 나빠질 데가 남은 만큼(분마다)], …]. 앓는 것도 다치는 것도 저마다 끝이 있다 */ toll = (m, e, n = 1) => {
      const G = state(m);
      return Object.keys(e)
        .filter((g) => e[g] > 0 && g !== 'sec' && (m.self.g[g] === undefined || rise(m, g) === 0))
        .map((g) => [ail(m, g, (G[g] ?? 0) + e[g] * n) - ail(m, g, G[g] ?? 0), Math.max(0, 100 - press(G[g] ?? 0))]);
    },
    harm = (m, e, n = 1) => toll(m, e, n).reduce((s, [q]) => s + q, 0),
    /* 느낌 g 가 끝까지 가 있으면 분마다 더 드는 것: 그대로 두면 앓거나 다친다고 아는 만큼 */ brink = (m, g) => Object.values(mine(m, 'x ' + g, () => A.brink(g)) ?? {}).reduce((s, r) => s + Math.max(0, r), 0) * (DAY / 60),
    /* 느낌 g 가 x 에서 분마다 r 씩 달라지는 것을 t 분 견디는 것. 끝이 가까울수록 앓을 만큼도 든다. 삼키기 · 있기 · 하루 셈이 모두 이것으로 잰다 */ bear = (m, g, x, r, t) => ((b) => pile(x, r, t) + (b ? b * brim(x, r, t) : 0))(brink(m, g)),
    felt = (m) => Object.keys(m.self.g);
  // a 가 b 위에 얹혀 있나. on 은 얹었다고 그려 본 것
  const over = (a, b) => a.on === b || (a !== b && (a.p[0] - b.p[0]) * (a.p[0] - b.p[0]) + (a.p[2] - b.p[2]) * (a.p[2] - b.p[2]) < COVER * COVER && a.p[1] > b.p[1] + size(b).top * 0.5);
  // 두 겉 사이의 틈(m). 놓을 때도, 대어 있는지 볼 때도 이것 하나로 잰다
  const BOX = new WeakMap(),
    boxes = (s) => BOX.get(s) ?? BOX.set(s, C.placed(s.i !== undefined ? C.first[s.i] : s, s.p, s.q)).get(s),
    SIZE = new Map(),
    size = (s) => SIZE.get(s.like) ?? SIZE.set(s.like, C.form({ like: s.like })).get(s.like),
    wide = (s) => size(s).wide,
    between = (a, b) => (gap(a.p, b.p) > wide(a) + wide(b) + FARTHEST ? Infinity : Math.max(0, Math.min(...boxes(a).flatMap((x) => boxes(b).map((y) => -overlap(x, y))))));
  // 겪은 줄 r 처럼 대어 있나. 줄의 over 는 b 를 a 위에 얹은 것이다. 겪어 본 틈보다 조금 더 먼 데까지는 같은 일이 나는 줄로 여긴다
  const laid = (a, b, r) => (r.put.over ? over(b, a) : !over(b, a) && !over(a, b) && between(a, b) <= r.put.gap + SLACK);
  // 있는 것들의 목록 S 에 앞날을 붙인 표 [{ s, kin, p, n, from 몇 분 뒤부터, to 몇 분 뒤까지, hid 덮였나, grown 딴것이 된 것인가 }]
  // S 는 믿는 것들이거나, 무엇을 옮겼다고 그려 본 것이다. since 는 그 자리에 있게 된 때라 앞날일 수도 있다. 대어 있는 것들이 서로를 어떻게 바꾸는지는 겪은 줄에서 읽는다
  // 믿는 그대로의 표는 한 번만 센다. 옮겨 본 목록이면, 바뀐 것에서 먼 것은 그 표의 줄을 그대로 쓴다
  const world = (m, S) => {
    const B = once(m, 'base', () => ({ set: new Set(things(m)), N: new Map(), E: new Map() })),
      here = new Set(S),
      odd = [...S.filter((s) => !B.set.has(s)), ...[...B.set].filter((s) => !here.has(s))],
      fresh = odd.filter((s) => here.has(s)),
      mixes = (s) => !s.in && s.hand === undefined,
      near = (s, q) => q !== s && mixes(q) && gap(s.p, q.p) < wide(s) + wide(q) + REACH,
      /* 닿을 만한 데 있는 것들 */ round = (s) => {
        const N = B.N.get(s) ?? [...B.set].filter((q) => near(s, q));
        if (B.set.has(s)) B.N.set(s, N);
        return odd.length ? [...N.filter((q) => here.has(q)), ...fresh.filter((q) => near(s, q))] : N;
      },
      age = (s) => (m.t - s.since) / 60,
      lids = new Map(),
      /* 덮어 두면 오래가더라는 것으로 덮였나. 적어도 그만큼 간 것을 봤으므로 그 갑절쯤 갈 줄로 여긴다 */ lid = (f) => {
        if (lids.has(f)) return lids.get(f);
        let u = null;
        if (mixes(f))
          for (const q of round(f)) {
            const r = A.pair(f.kin, q.kin).find((o) => o.back);
            if (r && over(q, f)) u = { s: q, keep: r.back.at / 30 };
          }
        lids.set(f, u);
        return u;
      },
      /* 이대로 두면 몇 분 뒤에 그 보람이 없어지나 */ till = (s) => {
        /* 흐르는 물가는 마르지 않고, 새지 않더라는 것에 담긴 것은 그대로 있다 */ if (s.shore || s.in) return Infinity;
        const u = lid(s),
          own = Math.max(0, A.ends(s.kin) - (m.t - s.was) / 60);
        return u && own + age(u.s) >= 0 ? Math.max(0, u.keep - age(u.s)) : own;
      },
      rows = (s) => {
        const L = [];
        let turn = Infinity,
          rest = 0;
        if (mixes(s))
          for (const b of round(s)) {
            /* 덮여서 안 보이는 것(back)은 딴것이 된 것이 아니다 */ const r = A.pair(s.kin, b.kin).find((o) => o.then && !o.back && laid(s, b, o));
            if (!r || lid(b) || !(till(b) > 0)) continue;
            /* 벌써 됐어야 하는데 본 때까지 그대로였으면 여기서는 안 되는 것이다 */ if (r.then[0][0] * 1.5 + 120 < s.t - Math.max(s.since, b.since)) continue;
            for (const [at, j] of r.then) {
              const from = Math.max(0, at / 60 - Math.min(age(s), age(b)));
              if (from >= till(b)) break;
              if (j === A.base(s.kin)) continue;
              /* 겪어 본 것과 닮은 만큼만 그렇게 될 줄로 여긴다 */ const k = A.trust(s.kin) * A.trust(b.kin);
              if (from < turn) {
                L.push({ s, kin: j, p: s.p, n: s.n * k, from, to: from + A.ends(j), grown: 1 });
                rest = s.n * (1 - k);
              }
              turn = Math.min(turn, from);
            }
          }
        const to = Math.min(till(s), turn),
          from = Math.max(0, -age(s)),
          u = lid(s);
        if (to > from) L.push({ s, kin: s.kin, p: s.p, n: s.shore ? Infinity : s.n, from, to, ...(u ? { hid: 1, lid: u.s } : {}) });
        if (rest > 0.01 * s.n && till(s) > to) L.push({ s, kin: s.kin, p: s.p, n: rest, from: Math.max(from, to), to: till(s), ...(u ? { hid: 1, lid: u.s } : {}) });
        return L;
      };
    return S.flatMap((s) => {
      const calm = B.set.has(s) && !odd.some((c) => gap(s.p, c.p) < wide(s) + wide(c) + 2 * REACH);
      if (!calm) return rows(s);
      if (!B.E.has(s)) B.E.set(s, rows(s));
      return B.E.get(s);
    });
  };
  // 표 하나를 쓰임마다 갈라 둔 것: 닮은 것마다 · 곁에 있으면 달라지는 것 · 깔고 눕는 것 · 덮는 것 · 삼키는 것
  const SORT = new WeakMap();
  const sorted = (m, T) => {
    if (SORT.has(T)) return SORT.get(T);
    const kin = new Map(),
      base = new Map(),
      I = { kin, base, heat: [], bed: [], wrap: [], food: [] };
    for (const t of T) {
      (kin.get(t.kin) ?? kin.set(t.kin, []).get(t.kin)).push(t);
      ((b) => (base.get(b) ?? base.set(b, []).get(b)).push(t))(A.base(t.kin));
      if (gaps(m, t.kin).length && !t.s.in && t.s.hand === undefined) I.heat.push(t);
      if (!t.s.in) {
        if (t.s.hand === undefined && laidOn(m, t.kin, 'under')) I.bed.push(t);
        if (laidOn(m, t.kin, 'over')) I.wrap.push(t);
      }
      if (eats(m, t.kin)) I.food.push(t);
    }
    SORT.set(T, I);
    return I;
  };
  // 옮겼다고 그려 본 목록. was 를 빼고(여럿이면 하나만) 그것을 min 분 뒤부터 거기 둔다
  const moved = (m, was, now, min, n) => [...things(m).flatMap((s) => (s !== was ? [s] : n !== undefined && s.n > n + 0.05 ? [{ ...s, n: s.n - n }] : [])), { ...was, hand: undefined, ...now, since: m.t + min * 60, t: m.t, was: was.was ?? m.t, ...(n !== undefined ? { n } : {}) }];
  // 아까 손이 닿는 데를 못 찾은 것. 길이 트인 것을 보면 그 기억은 지워진다
  const shut = (m, p) => m.fails.some((f) => f.q?.[0] === 'reach' && gap(f.q[1], p) < 0.05);
  // 거기 가서(min 분) 손이나 몸으로 하는 데 드는 분. 거기서 안 됐던 것이면 몇 번쯤 해야 될 것 같은 만큼 더 든다
  const hard = (m, what, t, min) => (min + HAND) * (t.s.hand === undefined ? X.odds(m, what, t.p, t.s.like) : 1);
  // 이런 것(j)이 되게 하는 가장 싼 길. from 에서 나설 때 { r 그 줄, a 댈 것, b 거기 있는 것, min 손 가는 분, wait 되기까지의 분 }
  const makes = (m, T, j, from) => {
    let best = null;
    for (const r of A.made(j)) {
      if (r.b === undefined || !(r.put.gap <= 0.5) || !A.grips(r.a)) continue;
      const I = sorted(m, T).base;
      for (const b of I.get(r.b) ?? [])
        if (b.from === 0 && b.s.hand === undefined) {
          for (const a of I.get(r.a) ?? []) {
            if (a.s === b.s || a.s.in || a.from > 0 || a.n < 0.95) continue;
            if (a.s.hand === undefined && (shut(m, a.p) || /* 벌써 대어 있는데 안 된 것이거나, 딴것이 되어 가는 것이다 */ laid(a.s, b.s, r) || T.some((q) => q.grown && q.s === a.s))) continue;
            let min = hard(m, 'grip', a, walk(from, a.p)) + walk(a.p, b.p) + (a.s.hand === undefined && from === m.self.p && m.self.hands.length ? 2 : 1) * HAND + (b.lid ? 2 * HAND : 0);
            /* 닮은 만큼만 될 것 같으니, 그만큼 여러 번 해야 될 것 같다 */ min /= A.trust(a.kin) * A.trust(b.kin);
            if (!best || min < best.min) best = { r, a, b, min, wait: r.at / 60, lid: b.lid ?? null };
          }
        }
    }
    return best;
  };
  // 거기 그렇게 있으면 느낌마다 분마다 얼마나 달라지나: 맨몸의 것에, 깐 것 · 덮은 것 · 곁의 것이 저마다 보태거나 던다
  // 그 바닥을 덮은 물. 없으면 null. 거기 앉거나 누우면 물에 몸을 대는 것이다
  const pool = (m, p) => (C.shore.length && C.land.deep(m, p[0], p[2]) > 0.02 ? A.kin({ like: C.shore.reduce((a, o) => (gap(o.p, p) < gap(a.p, p) ? o : a)).like, n: 1 }).i : null);
  const rates = (m, T, p, pose, sk, { bed, wrap, extra } = {}) => {
    const e = { ...bare(m, pose, sk) },
      add = (q) => {
        for (const n in q ?? {}) e[n] = (e[n] ?? 0) + q[n];
      };
    for (const t of sorted(m, T).heat) if (!t.hid && t.from === 0) add(beside(m, t.kin, gap(t.p, p)));
    for (const s of borne(m)) add(beside(m, s.kin, gaps(m, s.kin)[0] ?? 0));
    if (extra) add(beside(m, extra.kin, gap(extra.p, p)));
    if (!bed && pool(m, p) !== null) add(laidOn(m, pool(m, p), 'under'));
    if (pose === 'lie') {
      if (bed) add(laidOn(m, bed.kin, 'under'));
      if (wrap) add(laidOn(m, wrap.kin, 'over'));
    }
    for (const n in e) e[n] /= 60;
    return e;
  };
  // 그 위에 딴것이 얹혀 있나. 얹혔으면 거기 누워도 그것 위에 눕는 것이다
  const topped = (T, t) => T.find((q) => q !== t && q.p[1] > t.p[1] + size(t.s).top * 0.5 && !q.s.in && q.s.hand === undefined && q.from === 0 && gap(q.p, t.p) < wide(t.s) && !flows(q.s) && boxes(q.s).some((x) => boxes(t.s).some((y) => overlap({ ...x, c: [x.c[0], y.c[1], x.c[2]] }, y) > 0)));
  // 앉거나 누울 만한 데들 { p, pose, bed 깔 것, wrap 덮을 것, extra 먼저 만들 것, make, min 거기까지의 손과 걸음 }
  const spots = (m, T, from, night, guess) => {
    const L = [],
      I = sorted(m, T),
      wraps = I.wrap.filter((t) => t.from === 0 && A.grips(t.kin) && Object.values(laidOn(m, t.kin, 'over') ?? {}).some((v) => v < 0)).sort((a, b) => walk(from, a.p) - walk(from, b.p)),
      put = (p, x, min) => {
        for (const pose of ['sit', 'lie']) {
          if (x.bed && pose !== 'lie') continue;
          L.push({ p, pose, ...x, min });
          if (pose === 'lie' && wraps[0]) L.push({ p, pose, ...x, wrap: wraps[0], min: min - walk(from, p) + walk(from, wraps[0].p) + walk(wraps[0].p, p) + 2 * HAND });
        }
      };
    put(from, {}, 0);
    /* 있을 만한 데는 어디든이다. 곁의 것이 미치는 데면 둘레 여덟 쪽의 가깝고 먼 데도 같은 자로 견준다(아무것도 안 미치면 어디나 같다) */ if (!night && I.heat.some((t) => t.from === 0 && !t.hid && beside(m, t.kin, gap(t.p, from))))
      for (const r of [1.5, 3, 6])
        for (const [c, s] of ROUND) {
          const x = from[0] + r * c,
            z = from[2] + r * s,
            y = C.y(x, z);
          if (y === null || y === undefined || y > from[1] + 0.5) continue;
          const w = pool(m, [x, y, z]);
          for (const pose of ['stand', 'sit', 'lie']) L.push({ p: [x, y, z], pose, min: walk(from, [x, y, z]), ...(w !== null && !laidOn(m, w, 'under') ? { odd: 'u ' + A.same(w) } : {}) });
        }
    for (const t of new Set([...I.heat, ...I.bed])) {
      if (t.s.in || t.hid) continue;
      if (t.from > 0) {
        /* 곧 될 것 곁에서 기다린다 */ if (t.grown && t.from < 60) for (const g of gaps(m, t.kin)) put(aside(t.p, from, g), { extra: t, wait: t.from }, walk(from, t.p));
        continue;
      }
      if (laidOn(m, t.kin, 'under') && !topped(T, t)) put(t.p, { bed: t }, (walk(from, t.p) + HAND) * X.odds(m, 'pose', t.p) - HAND);
      for (const g of gaps(m, t.kin)) put(aside(t.p, from, g), {}, walk(from, t.p));
    }
    for (const j of A.all()) {
      if (!gaps(m, j).length) continue;
      const w = makes(m, T, j, from);
      if (!w) continue;
      const x = { extra: { kin: j, p: w.b.p }, make: w, wait: w.wait };
      for (const g of gaps(m, j)) put(aside(w.b.p, from, g), x, w.min);
      /* 잠자리에 누워서도 그 곁이면 */ for (const t of I.bed) if (t.from === 0 && !t.hid && !topped(T, t) && beside(m, j, gap(t.p, w.b.p))) put(t.p, { ...x, bed: t }, w.min + walk(w.b.p, t.p));
    }
    if (m.sky?.rain || night) for (const p of X.T.roofs(m, 3)) put(p, {}, walk(from, p));
    /* 곁에 있거나 깔거나 덮으면 어떨지 모르는 것들. 저마다 가장 가까운 것 하나 */ if (guess)
      for (const [i, Q] of I.kin) {
        const t = Q.filter((t) => t.from === 0 && !t.hid && !t.s.in && t.s.hand === undefined && !shut(m, t.p)).sort((a, b) => walk(from, a.p) - walk(from, b.p))[0],
          k = A.same(i);
        if (!t) continue;
        const go = walk(from, t.p);
        if (!gaps(m, i).length) L.push({ p: aside(t.p, from, band(i, 0)), pose: 'sit', min: go, odd: 'n ' + k + ' ' + band(i, 0) });
        if (flows(t.s) || t.s.shore) continue;
        if (!laidOn(m, i, 'under') && !topped(T, t)) L.push({ p: t.p, pose: 'lie', bed: t, min: (go + HAND) * X.odds(m, 'pose', t.p) - HAND, odd: 'u ' + k });
        if (!laidOn(m, i, 'over') && A.grips(i)) L.push({ p: from, pose: 'lie', wrap: t, min: hard(m, 'grip', t, go) + HAND, odd: 'o ' + k });
      }
    return L;
  };
  const aside = (p, from, d) => {
    const n = gap(p, from);
    return n < 0.05 ? [p[0] + d, p[1], p[2]] : [p[0] + ((from[0] - p[0]) / n) * d, C.y(p[0], p[2]) ?? p[1], p[2] + ((from[2] - p[2]) / n) * d];
  };
  // 삼켜서 느낌 g 를 줄이는 길들. 있는 것과, 있는 것으로 만들 수 있는 것, 제 몸으로 하는 것. from 에서 나설 때
  // guess 면 모르는 만큼 나을 수도, 앓거나 다칠 수도 있다고 여기는 것까지 더한다. 그러면 풀어 줄 줄 모르던 것도 같은 자로 견주게 된다
  // { t 표의 줄, make 만들 길, min 손 가는 분, sec 삼키는 분, a 하나에 주는 만큼, e 함께 오는 것, all, from, to }
  const ways = (m, T, g, from, guess) => {
    const L = [],
      put = (t, j, w) => {
        let e = eats(m, j) ?? {},
          a = -(e[g] ?? 0);
        if (guess) {
          const key = 'e ' + A.same(j),
            d = dread(m, key);
          a += wish(m, key, g);
          e = { ...e, sick: (e.sick ?? 0) + d.sick, hurt: (e.hurt ?? 0) + d.hurt };
        }
        /* 다 삼켜도 달라진 줄 모를 만큼이면 삼킬 것이 못 된다 */ if (!(a * Math.min(w ? w.a.n : t.n, flows(w ? w.a.s : t.s) ? GULP : BITES) >= 1)) return;
        L.push({ t, make: w, min: (w ? w.min + HAND : hard(m, flows(t.s) ? 'gulp' : 'grip', t, walk(from, t.p)) * X.odds(m, 'gulp', null, t.s.like)) + (e.sec ?? 0) / 60, a, sec: (e.sec ?? 0) / 60, e, all: a * (w ? w.a.n : t.n), from: w ? w.wait : t.from, to: w ? Math.min(w.a.to, w.b.to) : t.to, ...(eats(m, j)?.[g] < 0 ? { sure: 1 } : {}) });
      };
    if (guess)
      for (const [i, Q] of sorted(m, T).kin) {
        if (eats(m, i) || !(flows(Q[0].s) || A.grips(i))) continue;
        const t = Q.filter((t) => t.from === 0 && !t.hid && (t.s.hand !== undefined || !shut(m, t.p))).sort((a, b) => walk(from, a.p) - walk(from, b.p))[0];
        if (t) put(t, i, null);
      }
    for (const t of sorted(m, T).food) if (t.s.hand !== undefined || !shut(m, t.p)) put(t, t.kin, null);
    for (const o of self(m)) {
      const a = -(o.e[g] ?? 0) + (guess ? wish(m, 's ' + o.do, g) : 0);
      if (a >= 1) L.push({ self: o.do, min: HAND, a, sec: 0, e: o.e, all: Infinity, from: 0, to: Infinity, ...(o.e[g] < 0 ? { sure: 1 } : {}) });
    }
    for (const j of A.all()) if (eats(m, j)?.[g] < 0) ((w) => w && put(null, j, w))(makes(m, T, j, from));
    return L;
  };
  // 삼켜야 풀리는 느낌인가: 그런 줄을 하나라도 아나
  const byMouth = (m, g) => self(m).some((o) => o.e[g] < 0) || [...A.all()].some((j) => eats(m, j)?.[g] < 0);
  // 느낌 g 가 낮에는 분마다 d 씩, 밤에는 거기 누워 e 씩 달라지며 되풀이될 때 하루에 드는 것. 날마다 쌓이기만 하면 끝까지 간다
  const daily = (m, g, d, e, len) => {
    const UP = DAY - len;
    let x = 0,
      was = 0;
    for (let k = 0; k < 3; k++) {
      was = x;
      x = Math.max(0, Math.min(100, Math.max(0, Math.min(100, x + d * UP)) + e * len));
    }
    if (x > was + 0.5 || x >= 100) return (100 + brink(m, g)) * DAY;
    return bear(m, g, x, d, UP) + bear(m, g, x + d * UP, e, len);
  };
  // 하룻밤을 어디서 어떻게 자는 것이 가장 나은가에 따라 하루에 드는 것. M 느낌마다 삼키는 길로 풀 때 하루에 드는 것: 둘 가운데 싼 쪽으로 산다
  const night = (m, T, M, from) => {
    const
      len = A.sleeps('밤') || 480,
      G = felt(m),
      day = bare(m, 'stand', '낮');
    let best = Infinity;
    for (const o of spots(m, T, from, 1)) {
      if (o.pose !== 'lie') continue;
      const e = rates(m, T, o.p, 'lie', lidded(m, o.p) || !m.sky?.rain ? '밤' : '비', o),
        v = usual(m) * o.min + G.reduce((s, g) => s + Math.min(M[g] ?? Infinity, daily(m, g, (day[g] ?? 0) / 60, e[g] ?? 0, len)), 0) + harm(m, Object.fromEntries(Object.entries(e).filter(([g]) => !G.includes(g)).map(([g, k]) => [g, k * len])));
      if (v < best) best = v;
    }
    return best;
  };
  // 앞으로 사는 데 드는 것. 때마다 쓸 수 있는 가장 싼 길로 산다고 본다. 아는 길이 없는 때는 찾아야 한다
  const living = (m, T, b = base(m)) => {
    const H = ahead(m),
      u = usual(m),
      crew = X.who.crew(m),
      all = weight(ALL, H),
      each = {},
      M = {};
    for (const g of felt(m)) {
      const r = rise(m, g);
      if (!(r > 0) || !byMouth(m, g)) continue;
      /* 때와 드는 것이 같은 길은 한데 모아 센다 */ const same = new Map();
      for (const o of ways(m, T, g, b)) {
        const c = tour(u * (2 * o.min - o.sec), toll(m, o.e), r).c,
          k = o.from + ' ' + o.to + ' ' + Math.round(c * 50),
          q = same.get(k);
        if (q) q.left += o.all;
        else same.set(k, { from: o.from, to: o.to, c, left: o.all });
      }
      const L = [...same.values()].sort((x, y) => x.c - y.c),
        none = tour(u * search(m), [], r).c;
      let t = 0,
        sum = 0;
      while (t < ALL) {
        const o = L.find((q) => q.from <= t + 1e-9 && q.to > t + 1e-9 && q.left > 1e-6),
          c = o ? o.c : none;
        /* 이 길을 다 쓰거나, 없어지거나, 더 싼 길이 생길 때까지 */ let e = ALL;
        if (o) e = Math.min(e, o.to, t + o.left / (r * crew));
        for (const q of L) if (q.c < c && q.from > t && q.from < e && q.left > 0) e = q.from;
        if (o) o.left -= (e - t) * r * crew;
        sum += c * (1 + 0.6 * (crew - 1)) * (weight(e, H) - weight(t, H));
        t = e;
      }
      M[g] = (sum / all) * DAY;
      each[g] = { c: L.find((q) => q.from <= 0 && q.to > 0)?.c ?? none };
    }
    /* 밤마다: 곁에 있어 나은 것들이 있는 동안과 하나씩 없어진 뒤 */ const F = [...new Set(T.filter((t) => gaps(m, t.kin).length && t.to < ALL).map((t) => t.to))].sort((a, c) => a - c);
    let t = 0,
      sum = 0;
    for (const e of [...F, ALL]) {
      if (weight(e, H) - weight(t, H) < 1e-6) continue;
      sum += (night(m, T.filter((q) => q.to > t + 1e-9).map((q) => (q.from <= t ? { ...q, from: 0 } : q)), M, b) / DAY) * (weight(e, H) - weight(t, H));
      t = e;
    }
    return { sum, each };
  };
  const roomOf = (like, k, i) => ((o) => (o ? Math.min(o.kept, C.kinds[like].holds ?? Infinity) * Math.min(1, o.later) : 0))(A.keeps(k, i));
  const load = (q) => (q?.in ?? []).reduce((s, c) => s + c.n, 0);
  // 앞날을 바꾸는 걸음들: 무엇을 무엇에 대면 표가 어떻게 달라지나. { key, at, min, after(t 분 뒤에 했을 때의 표), plan }
  const moves = (m, T) => {
    const p = m.self.p,
      b = base(m),
      L = [],
      hand = (i) => m.self.hands.findIndex((q) => kin(q) === i),
      /* 사는 데 쓰이는 것들 */ use = new Set([...felt(m).flatMap((g) => ways(m, T, g, b).flatMap((o) => [o.t, o.make?.a, o.make?.b])), ...sorted(m, T).heat, ...sorted(m, T).bed, ...sorted(m, T).wrap].filter((o) => o?.s && !o.s.in && !o.grown)),
      cost = (a, i, to) => {
        const h = hand(i);
        return h >= 0 ? { h, min: walk(p, to) + HAND } : { h, min: hard(m, 'grip', a, walk(p, a.p)) + walk(a.p, to) + (m.self.hands.length ? 2 : 1) * HAND };
      };
    const handy = new Map();
    for (const f of use) {
      const o = handy.get(f.kin);
      if (gap(f.p, b) >= 1.5 * LAY && f.s.hand === undefined && (!o || walk(p, f.p) + walk(f.p, b) < walk(p, o.p) + walk(o.p, b))) handy.set(f.kin, f);
    }
    for (const f of use) {
      /* 없어질 것 위에 무엇을 대면 오래가더라 */ if (f.to < ALL && !f.hid)
        for (const r of A.lines(f.kin)) {
          if (!r.back || !A.grips(r.b) || r.back.at / 30 <= f.to) continue;
          const a = T.filter((q) => !q.s.in && !q.grown && q.from === 0 && A.base(q.kin) === r.b && (q.s.hand !== undefined || !shut(m, q.p))).sort((c, d) => hard(m, 'grip', c, walk(p, c.p)) + walk(c.p, f.p) - hard(m, 'grip', d, walk(p, d.p)) - walk(d.p, f.p))[0];
          if (!a) continue;
          const { h, min } = cost(a, a.kin, f.p);
          L.push({ key: { on: spot(f.p) }, at: f.p, min, by: f.to, after: (t) => (t + min > f.to ? null : moved(m, a.s, { p: f.p, on: f.s }, t + min)), plan: () => bring(m, h, a, f, 1) });
        }
      /* 먼 것을 사는 데 가까이. 손에 안 잡히는 것은 담기더라는 것에 담아서. 같은 것이 여럿이면 들르기 가장 쉬운 것 하나만 */ if (gap(f.p, b) < 1.5 * LAY || !eats(m, f.kin) || (f.s.hand === undefined && handy.get(f.kin) !== f)) continue;
      if (!f.s.shore && !flows(f.s)) {
        if (!A.grips(f.kin)) continue;
        const { h, min } = cost(f, f.kin, b);
        L.push({ key: { near: f.s.like }, at: f.p, min, after: (t) => moved(m, f.s, { p: home(b) }, t + min), plan: () => bring(m, h, f, null, 0) });
        continue;
      }
      if (f.s.hand !== undefined) continue;
      const h = m.self.hands.map((q, i) => ({ i, room: roomOf(q.like, f.kin, kin(q)) })).filter((q) => q.room > 0.3)[0]?.i ?? -1,
        V = T.filter((q) => !q.s.in && !q.grown && q.s.hand === undefined && A.grips(q.kin) && roomOf(q.s.like, f.kin, q.kin) > 0 && !shut(m, q.p))
          .map((q) => ({ q, v: roomOf(q.s.like, f.kin, q.kin) / (hard(m, 'grip', q, walk(p, q.p)) + walk(q.p, f.p) + walk(f.p, b) + 2 * HAND) }))
          .sort((c, d) => d.v - c.v)[0]?.q;
      if (h < 0 && !V) continue;
      /* 떠 보니 더 안 들어가거나 거의 찼다 */ if (h >= 0 && load(m.self.hands[h]) > 0.05 && (load(m.self.hands[h]) > 0.85 * roomOf(m.self.hands[h].like, f.kin, kin(m.self.hands[h])) || m.full === h + 1)) continue;
      const v = h >= 0 ? m.self.hands[h] : { like: V.s.like, in: V.s.look?.in ?? (V.s.i !== undefined ? C.holds.get(V.s.i) : null) },
        room = roomOf(v.like, f.kin, h >= 0 ? kin(v) : V.kin),
        min = h >= 0 ? walk(p, f.p) + walk(f.p, b) + 2 * HAND : hard(m, 'grip', V, walk(p, V.p)) + walk(V.p, f.p) + walk(f.p, b) + (m.self.hands.length ? 3 : 2) * HAND,
        R = felt(m).reduce((s, g) => s + (eats(m, f.kin)[g] < 0 ? (rise(m, g) * X.who.crew(m)) / -eats(m, f.kin)[g] : 0), 0),
        /* 그 그릇에 든 것은 비우고 새로 담는다. 다른 데 담긴 것은 그동안 마신 만큼 준다 */ rest = (t) => things(m).filter((q) => !(h >= 0 ? q.hand === h : q === V.s || (q.in && gap(q.p, V.p) < 0.05))).map((q) => (q.in && q.kin === f.kin ? { ...q, n: Math.max(0, q.n - R * t) } : q));
      L.push({ key: { near: f.s.like }, at: f.p, min, after: (t) => [...rest(t), { like: v.like, p: home(b), n: 1, kin: h >= 0 ? kin(v) : V.kin, since: m.t + (t + min) * 60, t: m.t, was: m.t }, { like: f.s.like, in: 1, kin: f.kin, p: home(b), n: room, since: m.t + (t + min) * 60, t: m.t, was: m.t }], plan: () => draw(m, h, V, f) });
    }
    /* 깔고 누울 것 위에 얹힌 것을 옆으로 치운다 */ for (const t of sorted(m, T).bed) {
      if (t.grown) continue;
      const q = topped(T, t);
      if (!q || q.grown || !A.grips(q.kin)) continue;
      L.push({ key: { off: spot(q.p) }, at: q.p, min: hard(m, 'grip', q, walk(p, q.p)) + 2 * HAND, after: (n) => moved(m, q.s, { p: home(t.p) }, n + walk(p, q.p) + 2 * HAND), plan: () => take(m, q.s, q.s.n) });
    }
    /* 담아 든 것을 사는 데에 놓는다 */ for (const q of T) {
      if (!q.s.in || q.s.hand === undefined || gap(p, b) < 1.5 * LAY || !eats(m, q.kin)) continue;
      const min = walk(p, b) + HAND;
      L.push({ key: { near: q.s.like }, at: p, min, after: (t) => things(m).map((s) => (s.hand === q.s.hand ? { ...s, hand: undefined, p: home(b), since: m.t + (t + min) * 60 } : s)), plan: () => bring(m, q.s.hand, null, null, 0) });
    }
    /* 무엇을 무엇에 대면 쓰이는 딴것이 되더라 */ for (const j of A.all()) {
      if (!gaps(m, j).length && !felt(m).some((g) => eats(m, j)?.[g] < 0)) continue;
      const w = makes(m, T, j, p);
      if (!w || T.some((q) => A.base(q.kin) === j && q.grown)) continue;
      L.push({ key: { on: spot(w.b.p), with: w.a.s.hand === undefined ? spot(w.a.p) : 'hand' }, at: w.b.p, min: w.min, ...(w.b.to < ALL ? { by: w.b.to } : {}), after: (t) => (t + w.min > w.b.to ? null : tried(m, w, t)), plan: () => join(m, w) });
    }
    return L;
  };
  // 그렇게 대어 놓은 뒤의 목록. 덮었던 것은 걷는다
  const tried = (m, w, t) => moved(m, w.a.s, { p: w.b.p }, t + w.min, 1).filter((s) => s !== w.lid);
  const home = (b) => [b[0] + LAY, b[1], b[2]],
    spot = (p) => p.map((v) => Math.round(v * 2)),
    toward = (m, p, d) => aside(p, m.self.p, d);
  const take = (m, s, n = 1) => {
    const P = W.reach(m, s.p, s);
    return P && [...X.free(m), ...X.go(m, P), { act: { do: 'join', how: 'grip', what: { p: s.p, like: s.like }, n } }];
  };
  // 무엇을 거기로. f 위나 곁, 없으면 사는 데. 끝까지 갈 길이 있을 때만 나선다
  const bring = (m, h, a, f, over) => {
    const to = f ? f.p : base(m);
    if (h < 0) return (f ? W.reach(m, to, f.s) : W.near(m, to, LAY)) && take(m, a.s, flows(a.s) ? a.n : Math.min(a.n, BITES));
    const o = m.self.hands[h];
    if (f) {
      const q = over ? [to[0], to[1] + C.form({ like: f.s.like }).top, to[2]] : to,
        P = W.reach(m, q, f.s);
      return P && [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: h }, to: { p: q } } }];
    }
    const P = W.near(m, to, LAY),
      e = P && spare(m, o.like, P.at(-1) ?? m.self.p, to);
    return e && [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: h }, to: { p: e }, ...(o.n > 1 ? { n: o.n } : {}) } }];
  };
  // 선 데 e 에서 손이 닿는 빈 바닥. to 쪽부터 둘레를 돌며, 있는 것 위도 아니고 딴것과 겹치지도 않는 데
  const spare = (m, like, e, to) => {
    const n = gap(e, to),
      u = n < 0.05 ? [1, 0] : [(to[0] - e[0]) / n, (to[2] - e[2]) / n],
      near = things(m).filter((s) => !s.in && !s.shore && s.hand === undefined && gap(s.p, e) < wide(s) + 2);
    for (const r of [0.5, 0.8])
      for (const [c, s] of ROUND) {
        const x = e[0] + (u[0] * c - u[1] * s) * r,
          z = e[2] + (u[0] * s + u[1] * c) * r,
          p = [x, C.y(x, z) ?? e[1], z],
          L = boxes({ like, p });
        if (!near.some((q) => boxes(q).some((y) => L.some((b) => overlap({ ...b, c: [b.c[0], y.c[1], b.c[2]] }, y) > 0)))) return p;
      }
    return null;
  };
  const draw = (m, h, V, f) => {
    const P = W.reach(m, f.p, f.s);
    if (!P || !W.near(m, base(m), LAY)) return null;
    return h < 0 ? take(m, V.s) : [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { p: f.p, like: f.s.like }, to: { in: { hand: h } } } }];
  };
  // 무엇을 무엇 곁이나 위에. 덮여 있으면 먼저 걷는다
  const join = (m, w) => {
    const h = m.self.hands.findIndex((q) => A.base(kin(q)) === w.r.a);
    if (w.lid) {
      const i = m.self.hands.findIndex((q) => q.like === w.lid.like);
      return i >= 0 ? [{ act: { do: 'join', how: 'lay', what: { hand: i }, to: { p: toward(m, w.b.p, ASIDE) } } }] : take(m, w.lid, w.lid.n);
    }
    /* 쥐러 가기 앞에 놓을 데까지 되는지 본다 */ const at = around(m, h < 0 ? w.a.s.like : m.self.hands[h].like, w.b.s, w.r.put.gap);
    if (!at) return null;
    if (h < 0) return take(m, w.a.s);
    return [...X.go(m, at.P), { act: { do: 'join', how: 'lay', what: { hand: h }, n: 1, to: { p: at.p } } }];
  };
  // 저것 b 에서 겉끼리 그 틈만큼 떨어진 데 { p, P 거기까지의 길 }. 나 있는 쪽부터 둘레를 돌며, 딴것과 안 겹치고 손이 닿는 데를 찾는다
  const around = (m, like, b, space) => {
    const u = toward(m, b.p, 1).map((v, i) => v - b.p[i]),
      near = things(m).filter((s) => s !== b && !s.in && !s.shore && !flows(s) && gap(s.p, b.p) < wide(s) + 2 * wide({ like }) + wide(b) + space);
    for (const [c, s] of ROUND) {
      const at = (d) => [b.p[0] + (u[0] * c - u[2] * s) * d, C.y(b.p[0], b.p[2]) ?? b.p[1], b.p[2] + (u[0] * s + u[2] * c) * d];
      let d = wide({ like }) + wide(b) + space,
        to = at(d);
      for (let k = 0; k < 6; k++) {
        const more = between({ like, p: to }, b) - space;
        if (more < 0.01) break;
        d -= more;
        to = at(d);
      }
      const L = boxes({ like, p: to });
      if (near.some((q) => boxes(q).some((y) => L.some((x) => overlap(x, y) > 0.01)))) continue;
      const P = W.reach(m, to, b);
      if (P) return { P, p: to };
    }
    return null;
  };
  const eat = (m, o, n) => {
    const s = o.t.s;
    if (s.hand !== undefined) return [{ act: { do: 'gulp', what: s.in ? { hand: s.hand, in: s.like } : { hand: s.hand, like: s.like }, n } }];
    const P = W.reach(m, s.p, s),
      what = { p: s.p, like: s.like };
    if (!P) return null;
    if (flows(s)) return [...X.go(m, P), { act: { do: 'gulp', what, n } }];
    return [...X.free(m), ...X.go(m, P), { act: { do: 'join', how: 'grip', what, n } }, { act: { do: 'gulp', what: { hand: 0, like: s.like }, n } }];
  };
  // 그것의 긴 쪽 [x, z]. 누울 때 이쪽으로 눕는다
  const along = (s) => {
    const L = boxes(s);
    let b = [1, 0],
      far = 0;
    for (const x of L)
      for (const [n, u] of [[0, x.u], [1, x.v], [2, x.w]]) if (x.h[n] > far && u[0] * u[0] + u[2] * u[2] > 0.5) {
        far = x.h[n];
        b = [u[0], u[2]];
      }
    return b;
  };
  // 거기 가서 그렇게 있는다. 덮을 것이 있으면 먼저 쥐고, 누운 뒤에 덮는다
  const stay = (m, o, sec) => {
    const rest = { act: { do: 'rest' }, for: sec },
      h = o.wrap ? m.self.hands.findIndex((q) => kin(q) === o.wrap.kin) : -1,
      on = o.wrap && m.self.pose === 'lie' && gap(o.wrap.p, m.self.p) < 0.8;
    if (o.wrap && h < 0 && !on) return take(m, o.wrap.s);
    const cover = h >= 0 ? [{ act: { do: 'join', how: 'lay', what: { hand: h }, to: { p: [m.self.p[0], m.self.p[1] + 0.3, m.self.p[2]] } } }] : [];
    if (m.self.pose === o.pose && (gap(m.self.p, o.p) < 0.6 || o.p === m.self.p)) return [...cover, rest];
    if (o.bed) {
      const top = o.p[1] + C.form({ like: o.bed.s.like }).top,
        P = W.beside(m, [o.p[0], top, o.p[2]]);
      return P && [...X.go(m, P), { act: { do: 'pose', pose: o.pose, at: [o.p[0], top, o.p[2]], dir: along(o.bed.s) } }, ...(h >= 0 ? [{ act: { do: 'join', how: 'lay', what: { hand: h }, to: { p: [o.p[0], top + 0.3, o.p[2]] } } }] : []), rest];
    }
    const P = o.p === m.self.p ? [] : W.near(m, o.p, 0.35);
    if (!P) return null;
    const e = P.at(-1) ?? m.self.p;
    return [...X.go(m, P), { act: { do: 'pose', pose: o.pose } }, ...(h >= 0 ? [{ act: { do: 'join', how: 'lay', what: { hand: h }, to: { p: [e[0], e[1] + 0.3, e[2]] } } }] : []), rest];
  };
  // 지금 어떻게 있고 곁에 무엇이 있나 [[무엇, 얼마나 0 ~ 1], …]. 달라진 것의 덕은 이것들에 돌아간다
  const about = (m, me) => {
    const p = me.p,
      L = ['p ' + (me.act?.do === 'go' ? 'go' : me.pose) + ' ' + sky(m, p)];
    if (me.act?.do === 'force') L.push('w');
    for (const s of things(m)) {
      if (s.in || s.hand !== undefined) continue;
      const g = A.gaps(s.kin),
        d = gap(s.p, p);
      /* 곁에 있는 것은 무엇이든 탓할 수 있다 */ if (d < 2 * (g.at(-1) ?? AWAY.at(-1))) L.push('n ' + A.same(s.kin) + ' ' + band(s.kin, d));
      if (me.pose !== 'lie' || s.shore || d > wide(s) + 0.2) continue;
      const lift = p[1] - s.p[1] - C.form({ like: s.like }).top;
      /* 깔고 누운 것 · 몸 위에 얹힌 것 */ if (lift > -0.05 && lift < 0.05) L.push('u ' + A.same(s.kin));
      else if (s.p[1] > p[1] + 0.1) L.push('o ' + A.same(s.kin));
    }
    for (const s of borne(m)) L.push('n ' + A.same(s.kin) + ' ' + band(s.kin, 0));
    if (pool(m, p) !== null) L.push('u ' + A.same(pool(m, p)));
    return [...[...new Set(L)].map((k) => [k, 1]), ...Object.keys(me.g).filter((g) => edge(me.g[g]) > 0.01).map((g) => ['x ' + g, edge(me.g[g])])];
  };
  // 그것에 대해 지금 믿는 것
  const belief = (m, key) => {
    const [k, a, b] = key.split(' ');
    return k === 'p' ? bare(m, a, b) : k === 'n' ? beside(m, +a, +b) : k === 'u' ? laidOn(m, +a, 'under') : k === 'o' ? laidOn(m, +a, 'over') : k === 'e' ? bite(m, +a) : k === 'x' ? mine(m, key, () => A.brink(a)) : k === 's' ? self(m).find((o) => o.do === a)?.e : k === 'l' ? after(m, +a) : m.know[k];
  };
  /* 아무것도 안 해도 한 시간에 달라지던 만큼. 자세와 하늘 가운데 가장 큰 것 */ const IDLE = {};
  for (const pose of ['stand', 'sit', 'lie']) for (const s of ['낮', '밤', '비']) for (const [g, v] of Object.entries(A.bare(pose, s))) IDLE[g] = Math.max(IDLE[g] ?? 0, v, -v);
  // 덕을 돌릴 거리 하나: 무엇을 얼마나, 지금 믿는 것, 얼마나 겪어 봤나. 처음 기억에 있는 것은 날마다 겪어 온 것이다
  const cue = (m, key, x) => {
    const [k, a] = key.split(' '),
      s = m.seen[key],
      /* 처음 기억에 있던 것인가. 힘쓴 것은 거기 없다 */ old = k !== 'w' && (k !== 'l' || !!A.late),
      /* 겪어 본 것과 얼마나 닮았나 */ like = k === 'n' || k === 'u' || k === 'o' || k === 'e' || k === 'l' ? A.trust(+a) : 1,
      got = old ? { held: HELD, like } : {};
    if (!s) return { key, x, b: belief(m, key), n: {}, one: k === 'w' ? 1 : k === 'l' ? LATE : A.span(k), ...got };
    const f = 1 / (1 + (m.t - s.t) / FADE);
    return { key, x, b: belief(m, key), one: s.one, n: Object.fromEntries(Object.entries(s.n).map(([g, n]) => [g, n * f])), ...got };
  };
  const how = (m) => ({ idle: IDLE, doubt: 1 - 0.8 * m.nature.성미 });
  // 그것이 느낌 g 에 어떨지 모르는 만큼. 많이 겪은 것일수록 작다
  const dim = (m, key, g) => unsure(once(m, 'dim ' + key, () => cue(m, key, 1)), g, how(m));
  // 모르는 만큼 나을 수도 있다고 여기는 만큼, 겁이 많을수록 모르는 만큼 앓거나 다칠 수도 있다고 여기는 만큼
  const wish = (m, key, g) => HOPE * dim(m, key, g),
    dread = (m, key) => ({ sick: 2 * m.nature.겁 * HOPE * dim(m, key, 'sick'), hurt: 2 * m.nature.겁 * HOPE * dim(m, key, 'hurt') });
  // 찾아 나서면 얼마 만에 찾나(분). 찾아본 만큼 겪은 것으로 바뀐다
  const search = (m) => (SEEK + m.hunt.min) / (1 + m.hunt.got);
  const cand = (m, x0) => {
    /* 안 됐던 것은 드는 것에 벌써 세었다 */ const x = { ...x0, need: (what, o, ...a) => x0.need(what, { ...o, weighed: 1 }, ...a) },
      G = state(m),
      v = now(m),
      p = m.self.p,
      T = once(m, 'world', () => world(m, things(m))),
      /* 어디를 사는 데로 삼을까: 다니는 데와 자던 데와 여기 가운데 */ Z = (() => {
        if (m.den && m.t - m.den.t < SPAN) return living(m, T);
        const Q = [base(m), ...m.places.map((q) => q.p), p].map((q) => ({ q, z: living(m, T, q) })).reduce((a, c) => (c.z.sum < a.z.sum - 1e-6 ? c : a));
        m.den = { p: Q.q.map((v) => Math.round(v * 100) / 100), t: m.t };
        return living(m, T);
      })(),
      /* 그렇게 대면 딴 데서 잃는 것(잠자리에 불이 옮는다) */ spoil = (w) => once(m, 'spoil ' + JSON.stringify([w.a.p, w.b.p, w.r.a, w.r.b, w.r.put]), () => Math.max(0, living(m, world(m, tried(m, w, 0))).sum - Z.sum)),
      /* 한 몫의 값: 그것이 하나(1kg) 줄면 앞으로 사는 데 얼마나 더 드나 */ price = (t) =>
        t.s.shore
          ? 0
          : once(m, 'price ' + t.kin, () => {
              const n = Math.min(1, t.s.n);
              return Math.max(0, living(m, world(m, things(m).flatMap((s) => (s !== t.s ? [s] : s.n > n + 0.05 ? [{ ...s, n: s.n - n }] : [])))).sum - Z.sum) / n;
            }),
      wait = [],
      sk = sky(m, p),
      r0 = (g) => (bare(m, 'stand', sk)[g] ?? 0) / 60,
      /* 느낌이 그만큼인 채로 하루를 견디는 것. 한 일이 나아지게 했는지를 이것으로 안다 */ whole = (g, k) => bear(m, g, k, 0, DAY),
      /* 그 길로 삼키는 것의 이름 */ keyOf = (o) => (o.self ? { self: 1 } : o.t?.s.hand !== undefined ? { hand: o.t.s.hand } : { at: spot((o.t ?? o.make.b).p) });
    x.gauge('for', Z.sum);
    for (const g of felt(m)) x.gauge(g, whole(g, G[g]));
    /* 찾아 나섰던 것은 얼마나 걸렸고 찾았나 */ if (m.doing?.hunt && m.hunt.t !== m.t) m.hunt = { min: m.hunt.min + (m.t - m.doing.t) / 60, got: m.hunt.got + (ways(m, T, m.doing.what, p).some((o) => !o.self && o.from <= 0) ? 1 : 0), t: m.t };
    /* 이루기: 무엇을 무엇에 댄다. 앞으로 드는 것이 주는 만큼. 언제 하느냐에 따라 다르므로 가장 나은 때에서 이르거나 늦는 만큼이 잃는 것이다 */ const K = new Map();
    for (const o of moves(m, T)) {
      /* 늦으면 못 하는 때(by)는 어림이므로 그보다 조금 앞까지 */ const end = (o.by ?? Infinity) * SAFE - o.min,
        at = [...WHEN.filter((t) => t === 0 || t < end), ...(end > 0 && end < 1e6 ? [end] : [])],
        gain = at.map((t) => {
          const N = o.after(t);
          return N ? Z.sum - living(m, world(m, N)).sum - (t ? usual(m) : v) * o.min * X.spent(m, 'for', o.key) : 0;
        }),
        top = Math.max(...gain);
      if (!(top > 0)) continue;
      const k = JSON.stringify(o.key);
      if (!K.has(k) || K.get(k).top < top) K.set(k, { ...o, at: at, to: o.at, gain, top });
    }
    for (const o of K.values()) {
      const best = o.at[o.gain.indexOf(o.top)],
        when = (t) => {
          if (o.by !== undefined && t > o.by) return 0;
          const i = Math.max(0, o.at.findLastIndex((n) => n <= t + 1e-9)),
            j = Math.min(i + 1, o.at.length - 1),
            w = j > i ? Math.max(0, Math.min(1, (t - o.at[i]) / (o.at[j] - o.at[i]))) : 0;
          return Math.max(0, o.gain[i] + (o.gain[j] - o.gain[i]) * w);
        };
      if (best > 0) wait.push(best);
      x.need('for', { D: o.min, win: o.top, loss: (t) => o.top - when(Math.max(0, t - o.min)) }, o.plan, o.key, o.to);
    }
    /* 지닌 것을 가지고 거기 가면 거기 있는 것과 지닌 것이 서로 어떻게 되나(불붙은 것을 든 채 눕는 잠자리) */ const drag = (o) => {
      const B = borne(m).filter((c) => T.some((t) => t.from === 0 && !t.s.in && t.s.hand === undefined && gap(t.p, o.p) < wide(t.s) + REACH && (A.pair(t.kin, c.kin).some((r) => r.then) || A.pair(c.kin, t.kin).some((r) => r.then))));
      if (!B.length) return 0;
      return once(m, 'drag ' + JSON.stringify(spot(o.p)), () => Math.max(0, living(m, world(m, [...things(m).filter((s) => s.hand === undefined), ...B.map((c) => ({ ...c, hand: undefined, in: undefined, p: [o.p[0], o.p[1] + (o.bed ? size(o.bed.s).top : 0), o.p[2]], ...(o.bed ? { on: o.bed.s } : {}) }))])).sum - Z.sum));
    };
    /* 있을 데와 그렇게 있는 법. 저마다 느낌이 분마다 얼마나 달라지나 */ const R = stray(m),
      /* 까닭을 모르는 채 지금 달라지고 있는 만큼은 여기서는 이대로 이어지고, 떨어진 데일수록 덜하다고 여긴다 */ drift = (e, q) => ((k) => Object.fromEntries([...new Set([...Object.keys(e), ...Object.keys(R)])].map((g) => [g, (e[g] ?? 0) + (R[g] ?? 0) * k])))(1 / (1 + (gap(p, q) / REACH) * (gap(p, q) / REACH))),
      S = spots(m, T, p, 0, 1).map((o) => ((s) => ({ o, s, e: drift(rates(m, T, o.p, o.pose, s, o), o.p) }))(sky(m, o.p))),
      /* 어디에 어떻게 있으면 풀리는지 아는 느낌들 */ eased = new Set(S.flatMap(({ e }) => felt(m).filter((g) => e[g] < 0))),
      /* 삼킬 길 하나로 느낌 g 를 푸는 데 드는 것 */ mouths = (g) => once(m, 'mouths ' + g, () => ways(m, T, g, p, 1).filter((o) => (o.self || m.self.belly < STUFFED) && o.from < o.to).map((o) => ({ o, use: o.self ? 0 : price(o.make?.a ?? o.t) }))),
      /* 느낌 g 를 달고 사는 데 분마다 드는 것: 들르고 삼키는 때, 축나는 것, 함께 오는 해, 그 사이 견디는 것을 다 더해 아는 길 가운데 가장 싼 길로. 가만히 있어서 풀리는 것이면 그 수고만 */ keep = (g) =>
        once(m, 'keep ' + g, () =>
          r0(g) > 0
            ? Math.min(tour(usual(m) * (eased.has(g) ? HAND : search(m)), [], r0(g)).c, ...mouths(g).filter(({ o }) => o.sure && o.from <= 0).map(({ o, use }) => tour(usual(m) * (o.min - o.sec), toll(m, o.e), r0(g)).c + ((use + usual(m) * o.sec) * r0(g)) / o.a))
            : 0,
        ),
      /* 느낌 g 가 k 만큼 풀린 채가 되면 앞으로 덜 드는 것 */ ease = (g, k) => (G[g] > 0 ? (r0(g) > 0 ? (keep(g) * Math.min(G[g], k)) / r0(g) : bear(m, g, G[g], r0(g), DAY) - bear(m, g, G[g] - k, r0(g), DAY)) : 0);
    /* 풀기 둘: 삼킨다. 삼키는 것이 푸는 느낌마다 가장 나은 길. 아는 것도 모르는 것도, 찾아 나서는 것도 한 자로 견준다 */ const swallow = [];
    for (const g of felt(m)) {
      if (!byMouth(m, g) && !(r0(g) > 0)) continue;
      const known = (o) => o.sure && !(o.from > 0 && !o.make);
      let best = null;
      for (const { o, use } of mouths(g)) {
        const min1 = o.min * X.spent(m, g, keyOf(o)),
          D = o.min + (o.make ? o.make.wait + walk(o.make.b.p, p) : o.from),
          at = Math.max(0, G[g] + r0(g) * D),
          most = o.self ? 1 : Math.min(o.make ? 1 : o.t.n, flows(o.t?.s ?? o.make.a.s) ? GULP : BITES);
        /* 얼마나 할지도 견준다: 많이 하면 다음이 멀어지고, 드는 때와 축나는 것과 딴 느낌에 하는 것도 는다 */ for (const n of o.self ? [1] : SHARE.map((k) => k * most)) {
          if (!(o.a * n >= 1)) continue;
          const y = Math.max(0, at - o.a * n),
            more = o.sec * (n - 1),
            /* 딴 느낌에 하는 것: 다음 때가 멀어지거나 가까워지는 만큼 */ side = felt(m).reduce((s, q) => (q === g || !o.e[q] || !(r0(q) > 0) ? s : s + (keep(q) * Math.max(-G[q], o.e[q] * n)) / r0(q)), 0),
            all = use * n + v * (min1 + more) + bear(m, g, G[g], r0(g), D + more) + (r0(g) > 0 ? keep(g) * (y / r0(g)) : 0) + side + harm(m, o.e, n) + (o.make ? spoil(o.make) : 0);
          if (!best || all < best.all) best = { all, use: use * n, o, n, min1, win: whole(g, G[g]) - whole(g, y), D: D + more, K: usual(m) * (min1 - o.sec) * Math.max(1, at / (o.a * n)), B: toll(m, o.e, n).map(([q, r]) => [q * Math.max(1, at / (o.a * n)), r]) };
        }
      }
      const { o, n } = best ?? {},
        S1 = search(m),
        /* 찾아 나서서 찾으면 */ look = eased.has(g) ? Infinity : v * S1 + bear(m, g, G[g], Math.max(0, r0(g)), S1),
        q = best && known(o) ? tour(best.K, best.B, Math.max(1e-6, r0(g))) : tour(usual(m) * (eased.has(g) ? HAND : S1), [], Math.max(1e-6, r0(g)));
      if (r0(g) > 0) wait.push(o?.from > 0 && !o.make ? o.from : (q.at - G[g]) / r0(g));
      /* 아직 견딜 만하다. 저절로 풀리는 느낌이면 그 사이 덜 견디는 만큼과 드는 것을 견준다 */ if (r0(g) > 0 ? press(G[g]) + brink(m, g) * edge(G[g]) <= q.c : !best || v * best.min1 + best.use + harm(m, o.e, n) >= bear(m, g, G[g], r0(g), DAY) - bear(m, g, G[g] - o.a * n, r0(g), DAY)) continue;
      if (look < (best && (known(o) || best.all < ease(g, G[g])) ? best.all : Infinity) && seek(m, x, g, r0(g))) continue;
      /* 모르는 것이면 안 하고 견디는 것보다 나을 때만 */ if (!best || (!known(o) && best.all >= ease(g, G[g]))) continue;
      /* 곧 될 것을 기다린다 */ if (!o.make && o.from > 0) continue;
      const at = o.self ? undefined : (o.t ?? o.make.b).p;
      swallow.push(() => x.need(g, { D: best.D, win: best.win, loss: (t) => bear(m, g, G[g], r0(g), t) }, () => (o.self ? [{ act: { do: 'part', how: 'drop', what: { gut: 1 } } }] : o.make ? join(m, o.make) : eat(m, o, n)), keyOf(o), at));
    }
    /* 풀기 하나: 어디에 어떻게 있는다. 모든 느낌이 함께 달라지는 것을 더해, 선 채로 여기 이대로 있는 것과 견준다. 곧 할 일이 있으면 그때까지만 있는 것도 따로 견준다 */ const soon = Math.min(...wait.filter((n) => n > 0)),
      R0 = drift(rates(m, T, p, 'stand', sk), p),
      /* t 분 있는 동안 다치고 앓으며 견디는 것과, 그 뒤에 남는 것 */ HARM = ['sick', 'hurt'],
      ill = (e, t) => HARM.reduce((s, g) => (e[g] > 0 ? s + pile(G[g], e[g], t) - pile(G[g], 0, t) : s), 0) + harm(m, Object.fromEntries(HARM.map((g) => [g, e[g] ?? 0])), t);
    for (const most of soon < Infinity ? [Infinity, soon] : [Infinity]) {
      let best = null;
      for (const { o, s, e } of S) {
        const D = o.min + (o.wait ?? 0),
          L = felt(m).filter((g) => e[g] < 0 && G[g] > 0),
          full = o.pose === 'lie' && A.sleeps(s) ? A.sleeps(s) : o.odd ? 30 : Math.min(DAY / 4, Math.max(0, ...L.map((g) => (G[g] + r0(g) * D) / -e[g]))) || 30,
          long = Math.min(full, most - D);
        if (!(long > 0) || (most < Infinity && full <= long)) continue;
        /* 거기 있어서 덜 견디는 만큼과, 여기 있으면 더 다치고 앓을 만큼 */ const less = (t) => felt(m).reduce((u, g) => u + bear(m, g, G[g], R0[g] ?? 0, t) - bear(m, g, G[g], e[g] ?? 0, t), 0) + ill(R0, t) - ill(e, t),
          name = { pose: o.pose, ...(o.odd ? { try: o.odd } : {}), ...(o.make ? { on: spot(o.make.b.p), with: o.make.a.s.hand === undefined ? spot(o.make.a.p) : 'hand' } : o.p === p || gap(o.p, p) < 0.6 ? {} : { at: spot(o.p) }) },
          lead = o.odd ? felt(m).reduce((a, g) => ((k) => (k > a.k ? { g, k } : a))(ease(g, wish(m, o.odd, g) * (long / 60))), { g: 'wet', k: 0 }) : { g: L.sort((a, c) => press(G[c]) - press(G[a]))[0] ?? 'wet', k: 0 },
          /* 어떨지 모르는 것이면: 나을 수도 있는 만큼을 더하고, 앓거나 다칠 수도 있는 만큼을 뺀다 */ odd = o.odd ? felt(m).reduce((u, g) => u + ease(g, wish(m, o.odd, g) * (long / 60)), 0) - harm(m, dread(m, o.odd), long / 60) : 0,
          gain = less(long) + odd - v * o.min * X.spent(m, lead.g, name) - (o.make ? spoil(o.make) : 0) - drag(o),
          rate = gain / (D + long);
        if (gain > 0 && (!best || rate > best.rate) && (o.p === p || o.bed || once(m, 'way ' + JSON.stringify(o.p), () => !!W.near(m, o.p, 0.35)))) best = { o, rate, name, D: D + long, less, long, lead: lead.g, win: G[lead.g] === undefined ? 0 : whole(lead.g, G[lead.g]) - whole(lead.g, Math.max(0, G[lead.g] + (e[lead.g] ?? 0) * long - (o.odd ? wish(m, o.odd, lead.g) * (long / 60) : 0))) };
      }
      if (!best) continue;
      const { o } = best;
      x.need(best.lead, { D: best.D, win: best.win, loss: best.less, stay: 1, ...(most < Infinity ? { may: 1 } : {}) }, () => (o.make ? join(m, o.make) : stay(m, o, Math.round(60 * Math.max(1, Math.min(o.pose === 'lie' && most === Infinity ? 480 : 30, best.long, n))))), { ...best.name, ...(most < Infinity ? { until: 1 } : {}) }, o.p === p ? undefined : o.p);
    }
    for (const f of swallow) f();
    /* 다음에 무엇이 아쉬워지거나 할 때가 될 때까지 있는다 */ const n = Math.max(1, Math.min(DAY, ...wait.filter((n) => n > 0)));
    /* 어떻게 있나: 선 채로 있는 것보다 나은 자세가 있으면 그렇게 */ const best = ['sit', 'lie'].reduce((a, pose) => ((u) => (u > a.u ? { pose, u } : a))(felt(m).reduce((u, g) => u + bear(m, g, G[g], r0(g), n) - bear(m, g, G[g], (bare(m, pose, sk)[g] ?? 0) / 60, n), 0)), { pose: 'stand', u: 0 }).pose;
    x.need('rest', { D: n, loss: () => 0, stay: 1, ...(x.L.length ? { may: 1 } : {}) }, () => [...(m.self.pose === best ? [] : [{ act: { do: 'pose', pose: best } }]), { act: { do: 'rest' }, for: Math.round(60 * Math.min(60, n)) }], {});
  };
  // 아는 대로라면 그랬어야 할 것과 달리, 지금 느낌마다 분마다 달라지고 있는 만큼. 돌아본 뒤로 겪은 것에서 센다. 알아챌 만큼 어긋난 것만
  const stray = (m) => {
    const h = (m.t - m.ep.t) / 3600,
      now = all(m.self),
      o = {};
    if (!(h > 0)) return o;
    const L = Object.entries(m.ep.sum).map(([key, x]) => ({ b: belief(m, key), x }));
    for (const g in now) {
      const off = now[g] - (m.ep.g[g] ?? 0) - L.reduce((s, c) => s + (c.b?.[g] ?? 0) * c.x, 0);
      if (off >= 1) o[g] = off / h / 60;
    }
    return o;
  };
  const seek = (m, x, g, r) => {
    const p = m.self.p,
      E = X.edge(m).filter((q) => !X.sour(m, 'way', q.p)),
      Q = m.places.map((q, k) => ({ k, p: q.p, old: m.t - (m.been[k] ?? -1e6) })).filter((q) => q.old > 3600 && !X.sour(m, 'way', q.p)).sort((a, c) => walk(p, a.p) - a.old / 7200 - (walk(p, c.p) - c.old / 7200))[0],
      o = { hunt: 1, loss: (t) => bear(m, g, state(m)[g], r, t) };
    if (Q) x.need(g, { ...o, D: walk(p, Q.p) + 1 }, () => ((P) => P && [...X.go(m, P), { act: { do: 'rest' }, for: 5 }])(W.near(m, Q.p, 1.2)), { place: Q.k }, Q.p);
    else if (E.length) x.need(g, { ...o, D: walk(p, E[0].p) + 1 }, () => X.roam(m, E, 5), { edge: 1 });
    return !!(Q || E.length);
  };
  return {
    cand,
    born: (m) => {
      m.know = {};
      m.seen = {};
      m.tried = {};
      m.hunt = { min: 0, got: 0, t: null };
      m.den = null;
      m.meals = [];
      m.phase = {};
      m.sky = null;
      m.felt = null;
      m.kv = 0;
      m.ep = null;
      m.full = 0;
    },
    // 닿은 것에서 배운다: 삼키고 나서 달라진 만큼, 떠 보니 더 안 들어가는 것, 제가 방금 놓은 것
    near: (m, v) => {
      const was = m.sky;
      m.sky = v.weather ?? was;
      let deed = 0,
        jolted = 0;
      const g1 = all(v.self),
        h = (m.t - (m.ep?.last ?? m.t)) / 3600;
      m.ep ??= { t: m.t, last: m.t, g: g1, now: [], sum: {} };
      for (const [k, w] of m.ep.now) m.ep.sum[k] = (m.ep.sum[k] ?? 0) + h * w;
      /* 먹은 것이 아직 몸에 남아 있는 만큼 */ m.meals = m.meals.filter((o) => m.t - o.t < 86400);
      for (const o of m.meals) m.ep.sum['l ' + o.i] = (m.ep.sum['l ' + o.i] ?? 0) + (h * o.n) / ((1 + (m.t - o.t) / (LATE * 3600)) * (1 + (m.t - o.t) / (LATE * 3600)));
      for (const d of v.did) {
        const g = d.act;
        if (g.do === 'gulp' && d.n > 0.05) {
          const like = g.what.like ?? m.felt?.hands[g.what.hand]?.like,
            i = like ? A.kin({ like, n: d.n, look: {} }).i : -1;
          if (i >= 0) {
            m.ep.sum['e ' + A.same(i)] = (m.ep.sum['e ' + A.same(i)] ?? 0) + d.n;
            m.meals.push({ i: A.same(i), n: d.n, t: m.t });
          }
          deed = 1;
        }
        /* 해 봤는데 아무 일이 없던 것도 겪은 것이다 */ if (g.do === 'part' && g.what?.gut && !d.cut) {
          m.ep.sum['s part'] = (m.ep.sum['s part'] ?? 0) + 1;
          deed = 1;
        }
        /* 손에 든 것에 떠 담으려 했다 */ if (g.how === 'lay' && g.to?.in?.hand !== undefined) m.full = d.no || (m.felt && load(v.self.hands[g.to.in.hand]) - load(m.felt.hands[g.to.in.hand]) < 0.05) ? g.to.in.hand + 1 : 0;
        /* 제가 놓은 것은 놓은 때부터 거기 있는 줄 안다 */ if (g.how === 'lay' && g.to?.p && !d.no && !d.cut && m.felt)
          for (const o of d.left ?? []) {
            const old = m.felt.hands.find((q) => q.like === o.like);
            const at = m.more.filter((q) => q.like === o.like && gap(q.p, g.to.p) < 0.1);
            if (at.some((q) => q.n > 0)) continue;
            if (!at.length) m.more.push({ id: m.nid++ });
            Object.assign(at[0] ?? m.more.at(-1), { like: o.like, p: [...g.to.p], q: [0, 0, 0, 1], look: { ...(old?.in ? { in: old.in } : {}), ...(old?.lit ? { lit: old.lit } : {}), ...(o.n !== 1 ? { n: o.n } : {}) }, n: o.n, t: m.t, from: m.t });
          }
        if (g.how === 'grip') m.full = 0;
      }
      if (v.self.act?.do !== 'gulp') m.felt = { hands: v.self.hands };
      /* 무엇을 마쳤거나, 내다본 것과 크게 다르거나, 한동안 지났으면 돌아본다. 삼키는 동안에는 기다린다 */ if (deed || v.self.act?.do !== 'gulp') {
        const L = Object.entries(m.ep.sum).map(([key, x]) => cue(m, key, x)),
          o = { h: (m.t - m.ep.t) / 3600, idle: IDLE, doubt: 1 - 0.8 * m.nature.성미 },
          /* 놀라면 하던 것을 다시 생각한다. 믿음이 흔들리는 것과 같은 놀람이다 */ jolt = shocked(L, m.ep.g, g1, o);
        if (jolt) jolted = 1;
        if (deed || m.t - m.ep.t > SPAN || jolt) {
          const { know, seen } = credit(L, m.ep.g, g1, o);
          for (const [key, g, x] of know) m.know[key] = { ...m.know[key], [g]: Math.round(x * 100) / 100 };
          for (const key in seen) m.seen[key] = { ...seen[key], t: m.t };
          if (know.length) m.kv++;
          m.ep = { t: m.t, last: m.t, g: g1, now: [], sum: {} };
        }
      }
      m.ep.last = m.t;
      m.ep.now = about(m, v.self);
      return jolted || (was && m.sky && !was.rain !== !m.sky.rain) ? 1 : 0;
    },
    // 눈으로 둘러본 데는 가 본 데다. 고르기만 하고 못 간 데는 아니다
    round: (m, v) => {
      for (const [k, q] of m.places.entries()) if ((q.p[0] - m.self.p[0]) * (q.p[0] - m.self.p[0]) + (q.p[2] - m.self.p[2]) * (q.p[2] - m.self.p[2]) < Math.max(1.5, q.r * 0.8) * Math.max(1.5, q.r * 0.8)) m.been[k] = v.t;
      /* 곁까지 와서 둘러보았는데도 안 보이는 데는 볼 것이 없는 데다 */ for (const q of X.edge(m)) if (gap(m.self.p, [q.p[0], m.self.p[1], q.p[2]]) < 2.2) m.when[q.cell] = v.t;
      return 0;
    },
  };
};
