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
import { sleep, tell } from '../bent.js';
import { make as linesOf } from '../lines.js';
const PACE = 81 /* 걷는 빠르기(m/분) */,
  BEND = 1.25 /* 길은 곧은 거리보다 이만큼 길다고 어림한다 */,
  DAY = 1440,
  /* 한 번도 안 찾아본 사람이 찾는 데 들 줄로 여기는 분. 찾아볼수록 겪은 것으로 바뀐다. 잠정 */ SEEK = 90,
  /* 집거나 놓는 데 드는 분. 잠정 */ HAND = 0.2,
  /* 겪어 본 틈(m)에서 이만큼 더 멀어도 같은 줄로 친다. 겪어 재기가 틈을 0.15씩 벌리는 것의 반 · 이보다 멀면 재 보지 않는다 */ SLACK = 0.075,
  /* 언제까지일 줄로 어림한 때의 이만큼까지만 믿고 미룬다. 잠정 */ SAFE = 0.8,
  FARTHEST = 5,
  /* 겪어 본 데가 없는 것의 거리의 칸(m) */ AWAY = [0.4, 0.8, 1.6],
  /* 이 안이면 같은 데다(m) */ HERE = 0.5,
  /* 지금 하늘이 이만큼(분) 지나면 반쯤만 남아 있을 줄로 여긴다. 잠정 · 앞날을 이 때들(분)로 끊어 그린다 */ STAY = 120,
  CUTS = [60, 180, 360],
  /* 겪어 재 본 가장 먼 틈 둘레. 이보다 멀면 서로 달라지게 하지 않는다 */ REACH = 1,
  /* 얹힌 것으로 보는 옆 거리. 걷은 것을 이만큼 옆에, 가져온 것을 사는 데에서 이만큼 옆에 놓는다(m). 잠정 */ COVER = 0.2,
  ASIDE = 0.7,
  LAY = 1.2,
  /* 지금 하나, 조금 뒤에 하나를 견줄 때들(분). 잠정 */ WHEN = [0, 30, 120, 480],
  /* 놀랄 일이 없어도 한 시간마다는 몸이 어떻게 달라졌는지 돌아본다(초) */ SPAN = 3600,
  /* 한 일과 곁에 있던 것은 마음에 남아 이만큼(시간)에 걸쳐 흐려진다. 남은 만큼 나중에 달라진 것의 덕을 나눠 받는다. 잠정 */ LATE = 3,
  /* 겪은 것이 이만큼 지나면 반으로 흐려진다(초). 서른 날. 잠정 */ FADE = 2592000,
  /* 물려받은 앎은 날마다 한 번씩 겪어 온 것으로 친다: 날마다 하나씩 더해지고 서른 날에 반이 될 때 모이는 번 수 */ HELD = 30,
  /* 한 번 앓거나 다치면 하루에 이만큼 낫는 줄로 여긴다. 겪은 것이 있으면 그것으로 바뀐다. 잠정 */ MEND = 30,
  /* 한 번에 할 수 있는 만큼 가운데 얼마나 할지 견주는 몫들 */ SHARE = [0.1, 0.2, 0.35, 0.5, 0.75, 1],
  /* 한 번에 삼키는 가장 많은 만큼(흐르는 것 kg, 온전한 것 개). 잠정 */ GULP = 1.2,
  BITES = 3;
/* 둘레 여덟 쪽 [cos, sin]. 바로 앞부터 좌우로 */ const D = 0.70710678,
  ROUND = [[1, 0], [D, D], [D, -D], [0, 1], [0, -1], [-D, D], [-D, -D], [-1, 0]];
export const make = (C, M, W, X) => {
  const A = C.lore;
  if (!A) return {};
  const lidded = (m, p) => X.T.lid(m, p, once(m, 'blocks', () => M.blocks(m))),
    N = linesOf(A),
    MINE = new WeakMap(),
    UNDER = new WeakMap(),
    MIX = new WeakMap();
  // 셈은 몸 하나를 읽는다. 나도 몸이고, 남의 몸은 내가 믿는 대로다(as). m.whose 는 그 몸을 떠올린 사람이다
  const root = (m) => m.whose ?? m,
    walk = (m, a, b) => (gap(a, b) * BEND) / (m.pace ?? PACE),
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
        /* 언제부터 이 모습인가. 남은 때는 마지막으로 본 때가 아니라 이 모습이 된 때부터 센다 */ if (!s.in && !s.shore && m.phase[id]?.kin !== i) {
          const old = m.phase[id];
          m.phase[id] = { kin: i, t: s.t };
          if (old && A.base(old.kin) !== A.base(i)) once(m, 'turns', () => []).push({ id, was: old.kin, now: i, sec: s.t - old.t });
        }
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
    /* 견디는 힘 -1 ~ 1. 같은 몸에서 느끼는 만큼이 사람마다 다르다(worth) */ will = (m) => 2 * m.nature.의지 - 1,
    /* 닮은 것을 겪어 본 그것으로 칠 만큼 */ akin = (m, i) => A.trust(i, m.nature.응용력),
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
      return toil(tired, left, lazy(m), up('tired'), best(m, 'lie', 'tired'), will(m)) + harm(m, { sick: up('sick') * 60, hurt: up('hurt') * 60 }) / 60;
    },
    now = (m) => once(m, 'now', () => move(m, m.self.g.tired, left(m))),
    usual = (m) => once(m, 'usual', () => move(m, 25, 480)),
    /* 이 앎으로 센 것들. 앎이 바뀌면 다 버린다 */ shelf = (m) => {
      const r = root(m),
        c = MINE.get(r);
      if (c && c.v === m.kv) return c;
      const o = { v: m.kv, L: new Map(), K: new Map(), near: null, brink: new Map(), heal: new Map(), rise: new Map(), by: new Map(), at: new Map(), gap: new Map(), reach: new Map() };
      MINE.set(r, o);
      return o;
    },
    dark = (m) => darkAt((m.t % 86400) / 3600) > 0.7,
    /* 하늘은 이름이 아니라 지각한 양이다. 겪은 하늘들과 닮은 몫 [[몇째, 0 ~ 1], …]. p 가 덮인 데면 떨어지는 것이 안 닿는 하늘로 */ sky = (m, p) => ((L) => (p && lidded(m, p) ? under(m, L) : L))(once(m, 'sky', () => A.skyOf({ ...m.sky, light: m.light }))),
    under = (m, L) => {
      if (!UNDER.has(L)) UNDER.set(L, blend(L.map(([i, w]) => [A.skies[i].rain ? A.skyOf({ ...A.skies[i], rain: 0, wets: 0 }) : [[i, 1]], w])));
      return UNDER.get(L);
    },
    /* 몫들을 몫대로 섞은 것 */ blend = (Q) => {
      const o = new Map();
      for (const [L, x] of Q) for (const [i, w] of L) o.set(i, (o.get(i) ?? 0) + w * x);
      return [...o].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    },
    /* 그 시각의 여느 하늘. lid 덮인 데 */ hour = (m, h, lid) => ((L) => (lid ? under(m, L) : L))(A.hour(h)),
    HOURS = Array.from({ length: 24 }, (_, h) => h),
    /* 어두운 동안과 밝은 동안의 여느 하늘 */ DARK = blend(((L) => L.map((h) => [A.hour(h), 1 / L.length]))(HOURS.filter((h) => darkAt(h) > 0.7))),
    LIGHT = blend(((L) => L.map((h) => [A.hour(h), 1 / L.length]))(HOURS.filter((h) => !(darkAt(h) > 0.7)))),
    /* 그 하늘에 누우면 잠들어 깰 때까지의 분 */ sleeps = (L) => L.reduce((s, [i, w]) => s + w * A.sleeps(i), 0),
    /* 그 자세로 있으면 하루 가운데 가장 나은 때에 분마다 풀리는 만큼 */ best = (m, pose, g) => kept(m, pose + g, () => Math.max(...HOURS.map((h) => -(bare(m, pose, A.hour(h))[g] ?? 0) / 60)), 'heal'),
    /* 겪어 고친 것이 물려받은 것을 덮는다. m.know { 무엇: { 느낌: 하나마다 달라지는 만큼 } }. 고칠 때마다 m.kv 가 오른다 */ mine = (m, key, from, f = (e) => e) => {
      const L = shelf(m).L;
      if (!L.has(key)) L.set(key, m.know[key] ? f({ ...(from() ?? {}), ...m.know[key] }) : from());
      return L.get(key);
    },
    /* 앎이 그대로인 동안은 한 번만 센다. 칸마다 따로 둔다 */ kept = (m, key, f, on = 'K') => {
      const K = shelf(m)[on];
      let r = K.get(key);
      if (r === undefined) K.set(key, (r = f() ?? null));
      return r;
    },
    /* 겪어 본 것이 아니면, 가장 닮은 것에 대해 아는 것을 닮은 만큼만 */ like = (m, i, f) => {
      const b = A.base(i);
      if (b === i) return null;
      const e = f(b),
        k = akin(m, i);
      return { e: e && Object.fromEntries(Object.entries(e).map(([g, v]) => [g, g === 'sec' ? v : v * k])) };
    },
    /* 아무것도 없이 그 자세로 있으면 한 시간에. L 하늘의 몫 */ bare = (m, pose, L) => {
      if (!MIX.has(L)) MIX.set(L, L.map(([i, w]) => i + ':' + Math.round(w * 1000)).join());
      return kept(m, pose + MIX.get(L), () => {
        const o = {};
        for (const [i, w] of L) for (const [g, v] of Object.entries(later(m, 'p ' + pose + ' ' + i, naked(m, pose, i)))) o[g] = (o[g] ?? 0) + v * w;
        return o;
      }, 'at');
    },
    /* 그 하늘 하나에서 */ naked = (m, pose, i) => mine(m, 'p ' + pose + ' ' + i, () => A.bare(pose, i)) ?? {},
    /* 깔고 · 덮고 누우면 한 시간에 */ laidOn = (m, i, how) => mine(m, how[0] + ' ' + A.same(i), () => { const l = like(m, i, (b) => laidOn(m, b, how)); return l ? l.e : A.laid(i, how); }),
    /* 그것에서 d 만큼 떨어져 있으면 한 시간에. 겪어 고친 것은 거리의 칸마다 */ beside = (m, i, d) => (d >= 2 * (A.gaps(i).at(-1) ?? AWAY.at(-1)) ? null : kept(m, i * 1e6 + Math.round(d * 1e4), () => {
      const l = like(m, i, (b) => beside(m, b, d)),
        e = l ? l.e : A.beside(i, d),
        k = m.know['n ' + A.same(i) + ' ' + band(i, d)];
      return k ? { ...e, ...plain(k) } : e;
    })),
    /* 거리의 칸: 겪어 본 거리들, 겪어 본 데가 없으면 손 닿는 데부터 두 배씩 */ band = (i, d) => (A.gaps(i).length ? A.gaps(i) : AWAY).reduce((a, g) => (Math.abs(g - d) < Math.abs(a - d) ? g : a)),
    /* 곁에 있을 만한 거리들: 겪은 줄에 있거나, 살면서 그렇더라고 안 것 */ gaps = (m, i) => {
      const c = shelf(m);
      if (!c.near) {
        c.near = new Map();
        for (const k in m.know) {
          /* 나중에 오는 것(l n …)도 그것에 대한 앎이다 */ const [t, a, g] = (k.startsWith('l ') ? k.slice(2) : k).split(' '),
            L = c.near.get(+a) ?? [];
          if (t !== 'n' || A.gaps(+a).includes(+g) || L.includes(+g) || !Object.keys(plain(m.know[k])).length) continue;
          c.near.set(+a, [...L, +g]);
        }
      }
      const more = c.near.get(A.same(i));
      return more ? kept(m, i, () => [...A.gaps(i), ...more].sort((a, b) => a - b), 'gap') : A.gaps(i);
    },
    /* 한 번에 이만큼도 안 달라지면 아무 보람도 탈도 없는 것이다 */ plain = (e) => e && Object.fromEntries(Object.entries(e).filter(([n, v]) => n === 'sec' || v >= 1 || v <= -1)),
    /* 삼키면 그 자리에서 하나마다 */ bite = (m, i) => mine(m, 'e ' + A.same(i), () => { const l = like(m, i, (b) => bite(m, b)); return l ? l.e && plain(l.e) : A.eats(i); }, plain),
    /* 그것이 나중에 한 시간마다 하는 것(막 하고 난 때). 삼킨 것은 처음 기억에 있고, 나머지는 겪어야 안다. key 는 덕을 돌리는 열쇠다 */ after = (m, key) => mine(m, 'l ' + key, () => {
      const [k, a] = key.split(' ');
      if (k !== 'e') return null;
      const l = like(m, +a, (b) => after(m, 'e ' + b));
      return l ? l.e : (A.late?.(+a) ? Object.fromEntries(Object.entries(A.late(+a)).map(([g, v]) => [g, v / LATE])) : null);
    }),
    /* 그때 달라지는 것에 나중에 올 것까지 더하면 */ later = (m, key, e) => {
      const l = after(m, key);
      if (!l) return e;
      const o = { ...e };
      for (const g in l) o[g] = (o[g] ?? 0) + l[g] * LATE;
      return o;
    },
    /* 삼킨 것이 두고두고 하는 것까지 더하면. 남아 있는 만큼은 고르게 줄어든다 */ eats = (m, i) => kept(m, 'eats ' + i, () => {
      const e = plain(later(m, 'e ' + A.same(i), bite(m, i) ?? {}));
      return Object.keys(e).some((g) => g !== 'sec') ? e : null;
    }),
    /* 벌써 한 일이 앞으로 마저 할 만큼: 마음에 남은 것마다 */ due = (m, g) => Object.entries(m.trace).reduce((s, [key, n]) => s + (after(m, key)?.[g] ?? 0) * n * LATE, 0),
    /* 제 몸으로 하는 것 */ self = (m) => A.self().map((o) => ({ do: o.do, e: later(m, 's ' + o.do, mine(m, 's ' + o.do, () => o.e, plain)) })),
    /* 아무것도 안 하면 분마다 달라지는 만큼. 하루를 고르게 */ mean = (m, g) => kept(m, g, () => HOURS.reduce((s, h) => s + (bare(m, 'stand', A.hour(h))[g] ?? 0), 0) / 1440, 'rise'),
    rise = (m, g) => Math.max(0, mean(m, g)),
    /* 몸의 느낌 모두: 필요마다, 그리고 앓는 만큼과 다친 만큼 */ all = (b) => ({ ...b.g, sick: b.sick ?? 0, hurt: Math.min(100, Object.values(b.wounds ?? {}).reduce((s, v) => s + v, 0)) }),
    /* 지금의 몸. 이미 삼킨 것이 마저 풀 만큼은 풀린 것으로, 마저 앓게 할 만큼은 앓는 것으로 친다. 앞으로 더 아쉬워질 만큼은 그때 가서 겪는다. 삼키기 · 있기 · 앞날 셈이 모두 이것에서 시작한다 */ state = (m) =>
      once(m, 'state', () => Object.fromEntries(Object.entries(all(m.self)).map(([g, x]) => [g, Math.max(0, Math.min(100, x + (m.self.g[g] === undefined ? due(m, g) : Math.min(0, due(m, g)))))]))),
    /* 그만큼 앓거나 다치면 다 나을 때까지 견디는 것. 하루에 낫는 만큼은 누워 있어 보니 그렇더라는 것에서 */ ail = (m, g, x) => {
      const r = Math.max(best(m, 'stand', g), best(m, 'sit', g), best(m, 'lie', g), MEND / DAY);
      return pile(x, -r, Math.min(100, Math.max(0, x)) / r, will(m));
    },
    /* 함께 오는 해 [[지금보다 더 앓고 다치는 만큼을 나을 때까지, 더 나빠질 데가 남은 만큼(분마다)], …]. 앓는 것도 다치는 것도 저마다 끝이 있다 */ toll = (m, e, n = 1) => {
      const G = state(m);
      return Object.keys(e)
        .filter((g) => e[g] > 0 && g !== 'sec' && (m.self.g[g] === undefined || rise(m, g) === 0))
        .map((g) => [ail(m, g, (G[g] ?? 0) + e[g] * n) - ail(m, g, G[g] ?? 0), Math.max(0, 100 - press(G[g] ?? 0, will(m)))]);
    },
    harm = (m, e, n = 1) => toll(m, e, n).reduce((s, [q]) => s + q, 0),
    /* 느낌 g 가 끝까지 가 있으면 분마다 더 드는 것: 그대로 두면 앓거나 다친다고 아는 만큼 */ brink = (m, g) => kept(m, g, () => Object.values(later(m, 'x ' + g, mine(m, 'x ' + g, () => A.brink(g)) ?? {})).reduce((s, r) => s + Math.max(0, r), 0) * (DAY / 60), 'brink'),
    /* 느낌 g 가 x 에서 분마다 r 씩 달라지는 것을 t 분 견디는 것. 끝이 가까울수록 앓을 만큼도 든다. 삼키기 · 있기 · 하루 셈이 모두 이것으로 잰다 */ bear = (m, g, x, r, t) => ((b, w) => pile(x, r, t, w) + (b ? b * brim(x, r, t, w) : 0))(brink(m, g), will(m)),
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
          own = Math.max(0, A.ends(s.kin, sky(m, s.p)[0][0]) - (m.t - s.was) / 60);
        return u && own + age(u.s) >= 0 ? Math.max(0, u.keep - age(u.s)) : own;
      },
      rows = (s) => {
        const L = [];
        let turn = Infinity,
          rest = 0;
        if (mixes(s))
          for (const b of round(s)) {
            /* 덮여서 안 보이는 것(back)은 딴것이 된 것이 아니다 */ const r = N.pair(m, s.kin, b.kin).find((o) => o.then && !o.back && laid(s, b, o));
            if (!r || lid(b) || !(till(b) > 0)) continue;
            /* 벌써 됐어야 하는데 본 때까지 그대로였으면 여기서는 안 되는 것이다 */ if (N.slow(r) < s.t - Math.max(s.since, b.since)) {
              if (!odd.length) once(m, 'duds', () => []).push({ r, s });
              continue;
            }
            for (const [at, j] of r.then) {
              const from = Math.max(0, at / 60 - Math.min(age(s), age(b)));
              if (from >= till(b)) break;
              if (j === A.base(s.kin)) continue;
              /* 겪어 본 것과 닮은 만큼만 그렇게 될 줄로 여긴다 */ const k = akin(m, s.kin) * akin(m, b.kin) * N.sure(m, r);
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
      I = { kin, base, heat: [], /* 곁에 있어서 나은 것이 하나라도 있는 것. 그 곁으로 갈 까닭이 되는 것은 이것뿐이다 */ good: [], bed: [], wrap: [], food: [] };
    for (const t of T) {
      (kin.get(t.kin) ?? kin.set(t.kin, []).get(t.kin)).push(t);
      ((b) => (base.get(b) ?? base.set(b, []).get(b)).push(t))(A.base(t.kin));
      const near = kept(m, t.kin, () => ((L) => ({ far: 2 * (L.at(-1) ?? -1), good: L.some((g) => Object.values(beside(m, t.kin, g) ?? {}).some((v) => v < 0)) }))(gaps(m, t.kin)), 'reach');
      if (near.far >= 0 && !t.s.in && t.s.hand === undefined) {
        I.heat.push({ t, far: near.far });
        if (near.good) I.good.push(t);
      }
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
    for (const r of N.made(m, j)) {
      if (r.b === undefined || !(r.put.gap <= 0.5) || !A.grips(r.a)) continue;
      const I = sorted(m, T).base;
      for (const b of I.get(r.b) ?? [])
        if (b.from === 0 && b.s.hand === undefined) {
          for (const a of I.get(r.a) ?? []) {
            if (a.s === b.s || a.s.in || a.from > 0 || a.n < 0.95) continue;
            if (a.s.hand === undefined && (shut(m, a.p) || /* 벌써 대어 있는데 안 된 것이거나, 딴것이 되어 가는 것이다 */ laid(a.s, b.s, r) || T.some((q) => q.grown && q.s === a.s))) continue;
            let min = hard(m, 'grip', a, walk(m, from, a.p)) + walk(m, a.p, b.p) + (a.s.hand === undefined && from === m.self.p && m.self.hands.length ? 2 : 1) * HAND + (b.lid ? 2 * HAND : 0);
            /* 닮은 만큼만 될 것 같으니, 그만큼 여러 번 해야 될 것 같다 */ min /= akin(m, a.kin) * akin(m, b.kin) * N.sure(m, r);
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
    const by = (i, d) => d < 2 * (gaps(m, i).at(-1) ?? -1) && add(kept(m, i * 1e6 + Math.round(d * 1e4), () => later(m, 'n ' + A.same(i) + ' ' + band(i, d), beside(m, i, d) ?? {}), 'by')),
      on = (i, how) => add(kept(m, how + i, () => later(m, how[0] + ' ' + A.same(i), laidOn(m, i, how) ?? {}), 'at'));
    for (const { t, far } of sorted(m, T).heat) {
      if (t.hid || t.from !== 0) continue;
      const d = gap(t.p, p);
      if (d < far) by(t.kin, d);
    }
    for (const s of borne(m)) by(s.kin, gaps(m, s.kin)[0] ?? 0);
    if (extra) by(extra.kin, gap(extra.p, p));
    if (!bed && pool(m, p) !== null) on(pool(m, p), 'under');
    if (pose === 'lie') {
      if (bed) on(bed.kin, 'under');
      if (wrap) on(wrap.kin, 'over');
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
      wraps = I.wrap.filter((t) => t.from === 0 && A.grips(t.kin) && Object.values(laidOn(m, t.kin, 'over') ?? {}).some((v) => v < 0)).map((t) => ({ t, k: hard(m, 'grip', t, walk(m, from, t.p)) })).sort((a, b) => a.k - b.k),
      put = (p, x, min) => {
        const w = x.bed ? null : pool(m, p);
        if (w !== null && !laidOn(m, w, 'under')) x = { ...x, odd: 'u ' + A.same(w) };
        for (const pose of ['sit', 'lie']) {
          if (x.bed && pose !== 'lie') continue;
          L.push({ p, pose, ...x, min });
          if (pose === 'lie' && wraps[0]) L.push({ p, pose, ...x, wrap: wraps[0].t, min: min - walk(m, from, p) + wraps[0].k + walk(m, wraps[0].t.p, p) + HAND });
        }
      };
    put(from, {}, 0);
    /* 있을 만한 데는 어디든이다. 곁의 것이 미치는 데면 둘레 여덟 쪽의 가깝고 먼 데도 같은 자로 견준다(아무것도 안 미치면 어디나 같다) */ if (!night && I.heat.some(({ t }) => t.from === 0 && !t.hid && beside(m, t.kin, gap(t.p, from))))
      for (const r of [1.5, 3, 6])
        for (const [c, s] of ROUND) {
          const x = from[0] + r * c,
            z = from[2] + r * s,
            y = C.y(x, z);
          if (y === null || y === undefined || y > from[1] + 0.5) continue;
          const w = pool(m, [x, y, z]);
          for (const pose of ['stand', 'sit', 'lie']) L.push({ p: [x, y, z], pose, min: walk(m, from, [x, y, z]), ...(w !== null && !laidOn(m, w, 'under') ? { odd: 'u ' + A.same(w) } : {}) });
        }
    for (const t of new Set([...I.good, ...I.bed])) {
      if (t.s.in || t.hid) continue;
      if (t.from > 0) {
        /* 곧 될 것 곁에서 기다린다 */ if (t.grown && t.from < 60) for (const g of gaps(m, t.kin)) put(aside(t.p, from, g), { extra: t, wait: t.from }, walk(m, from, t.p));
        continue;
      }
      if (laidOn(m, t.kin, 'under') && !topped(T, t)) put(t.p, { bed: t }, (walk(m, from, t.p) + HAND) * X.odds(m, 'pose', t.p) - HAND);
      for (const g of gaps(m, t.kin)) put(aside(t.p, from, g), {}, walk(m, from, t.p));
    }
    for (const j of A.all()) {
      if (!gaps(m, j).length) continue;
      const w = makes(m, T, j, from);
      if (!w) continue;
      const x = { extra: { kin: j, p: w.b.p }, make: w, wait: w.wait };
      for (const g of gaps(m, j)) put(aside(w.b.p, from, g), x, w.min);
      /* 잠자리에 누워서도 그 곁이면 */ for (const t of I.bed) if (t.from === 0 && !t.hid && !topped(T, t) && beside(m, j, gap(t.p, w.b.p))) put(t.p, { ...x, bed: t }, w.min + walk(m, w.b.p, t.p));
    }
    /* 덮인 데 */ for (const p of X.T.roofs(m, 3)) put(p, {}, walk(m, from, p));
    /* 곁에 있거나 깔거나 덮으면 어떨지 모르는 것들. 저마다 가장 가까운 것 하나 */ if (guess)
      for (const [i, Q] of I.kin) {
        const t = Q.filter((t) => t.from === 0 && !t.hid && !t.s.in && t.s.hand === undefined && !shut(m, t.p)).sort((a, b) => walk(m, from, a.p) - walk(m, from, b.p))[0],
          k = A.same(i);
        if (!t) continue;
        const go = walk(m, from, t.p);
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
  // 삼키거나 제 몸으로 하는 것들. 있는 것과, 있는 것으로 만들 수 있는 것. from 에서 나설 때. guess 면 어떨지 모르는 것(odd)까지
  // { t 표의 줄, make 만들 길, self 제 몸으로, min 손 가는 분, sec 삼키는 분, e 하나마다 달라지는 것, n 얼마나 있나, from, to, odd }
  const mouths = (m, T, from, guess) => {
    const I = sorted(m, T),
      key = (guess ? 1 : 0) + JSON.stringify(from);
    I.mouth ??= new Map();
    if (I.mouth.has(key)) return I.mouth.get(key);
    const L = [],
      put = (t, j, w, odd) => {
        const e = eats(m, j) ?? {},
          n = w ? w.a.n : t.n,
          most = Math.min(n, flows(w ? w.a.s : t.s) ? GULP : BITES);
        /* 다 삼켜도 달라진 줄 모를 만큼이면 삼킬 것이 못 된다 */ if (!odd && !Object.entries(e).some(([g, v]) => g !== 'sec' && Math.abs(v) * most >= 1)) return;
        const sec = (e.sec ?? 0) / 60;
        L.push({ t, make: w, min: (w ? w.min + HAND : hard(m, flows(t.s) ? 'gulp' : 'grip', t, walk(m, from, t.p)) * X.odds(m, 'gulp', null, t.s.like)) + sec, sec, e, n, from: w ? w.wait : t.from, to: w ? Math.min(w.a.to, w.b.to) : t.to, ...(odd ? { odd } : {}) });
      };
    for (const t of I.food) if (t.s.hand !== undefined || !shut(m, t.p)) put(t, t.kin, null);
    for (const j of A.all()) if (eats(m, j)) ((w) => w && put(null, j, w))(makes(m, T, j, from));
    for (const o of self(m)) L.push({ self: o.do, min: HAND, sec: 0, e: o.e, n: Infinity, from: 0, to: Infinity });
    if (guess)
      for (const [i, Q] of I.kin) {
        /* 겪어 볼 만큼 겪은 것은 모르는 것이 아니다 */ if (!(flows(Q[0].s) || A.grips(i)) || dim(m, 'e ' + A.same(i), 'sick') < 1) continue;
        const t = Q.filter((t) => t.from === 0 && !t.hid && (t.s.hand !== undefined || !shut(m, t.p))).sort((a, b) => walk(m, from, a.p) - walk(m, from, b.p))[0];
        if (t) put(t, i, null, 'e ' + A.same(i));
      }
    I.mouth.set(key, L);
    return L;
  };
  // 그 가운데 느낌 g 를 줄이는 것들. a 하나에 주는 만큼, all 다 하면
  const ways = (m, T, g, from) => mouths(m, T, from).flatMap((o) => (o.e[g] < 0 ? [{ ...o, a: -o.e[g], all: -o.e[g] * o.n }] : []));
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
  // 하룻밤을 보낼 만한 데마다 [수고, { 느낌: 거기서 날마다 자면 하루에 드는 것 }, 거기서 다치고 앓을 만큼]
  const beds = (m, T, from) => {
    const len = sleeps(DARK) || 480,
      G = felt(m),
      day = bare(m, 'stand', LIGHT),
      R = [];
    for (const o of spots(m, T, from, 1)) {
      if (o.pose !== 'lie') continue;
      const e = rates(m, T, o.p, 'lie', lidded(m, o.p) ? under(m, DARK) : DARK, o);
      R.push([usual(m) * o.min, Object.fromEntries(G.map((g) => [g, daily(m, g, (day[g] ?? 0) / 60, e[g] ?? 0, len)])), harm(m, Object.fromEntries(Object.entries(e).filter(([g]) => !G.includes(g)).map(([g, k]) => [g, k * len])))]);
    }
    return R;
  };
  // 어디서 어떻게 자는 것이 가장 나은가에 따라 하루에 드는 것. M 느낌마다 삼키는 길로 풀 때 하루에 드는 것: 둘 가운데 싼 쪽으로 산다
  const night = (R, M) => {
    let best = Infinity;
    for (const [w, D, h] of R) {
      let v = w + h;
      for (const g in D) v += Math.min(M[g] ?? Infinity, D[g]);
      if (v < best) best = v;
    }
    return best;
  };
  // 믿는 그대로의 표와 달라진 줄들. 무엇을 옮겨 보아도 대개 한두 줄이라, 그 줄이 건드리지 않는 것은 다시 세지 않는다
  const /* 무엇을 만드는 데 드나: 바탕 번호 → 만들어지는 것들 */ parts = (m) => kept(m, 'parts', () => {
      const P = new Map();
      for (const j of A.all()) for (const r of N.made(m, j)) for (const x of [r.a, r.b]) if (x !== undefined) (P.get(x) ?? P.set(x, new Set()).get(x)).add(j);
      return P;
    }),
    /* 그것이 있고 없고가 느낌 g 를 푸는 길을 바꾸나 · 잠자리를 바꾸나 */ role = (m, i) => kept(m, 'role ' + i, () => {
      const J = [i, ...(parts(m).get(A.base(i)) ?? [])];
      return { g: new Set(felt(m).filter((g) => J.some((j) => eats(m, j)?.[g] < 0))), bed: J.some((j) => gaps(m, j).length || laidOn(m, j, 'under') || laidOn(m, j, 'over')) };
    });
  const OLD = new WeakMap();
  // 앞으로 사는 데 드는 것. 때마다 쓸 수 있는 가장 싼 길로 산다고 본다. 아는 길이 없는 때는 찾아야 한다
  const living = (m, T, b = base(m)) => {
    const H = ahead(m),
      u = usual(m),
      crew = X.who.crew(m),
      all = weight(ALL, H),
      each = {},
      M = {},
      T0 = once(m, 'world', () => world(m, things(m))),
      /* 믿는 그대로에서 센 것. 같은 데에서 산다고 칠 때만 견줄 수 있다 */ was = T === T0 ? null : OLD.get(T0)?.get(b.join()),
      odd = was
        ? ((A0, A1) => [...T.filter((t) => !A0.has(t)), ...T0.filter((t) => !A1.has(t))])(was.set, new Set(T)).map((t) => ({ r: role(m, t.kin), t }))
        : null,
      /* 잠자리에 얹거나 걷는 것이면 무엇이든 잠자리가 달라진다 */ same = odd && !odd.some(({ r, t }) => r.bed || sorted(m, T0).bed.some((q) => gap(q.p, t.p) < wide(q.s) + wide(t.s)));
    for (const g of felt(m)) {
      const r = rise(m, g);
      if (!(r > 0) || !byMouth(m, g)) continue;
      if (odd && !odd.some((o) => o.r.g.has(g))) {
        M[g] = was.M[g];
        each[g] = was.each[g];
        continue;
      }
      /* 때와 드는 것이 같은 길은 한데 모아 센다 */ const same = new Map();
      for (const o of ways(m, T, g, b)) {
        const c = tour(u * (2 * o.min - o.sec), toll(m, o.e), r, will(m)).c,
          k = o.from + ' ' + o.to + ' ' + Math.round(c * 50),
          q = same.get(k);
        if (q) q.left += o.all;
        else same.set(k, { from: o.from, to: o.to, c, left: o.all });
      }
      const L = [...same.values()].sort((x, y) => x.c - y.c),
        none = tour(u * search(m, g), [], r, will(m)).c;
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
    /* 밤마다: 곁에 있어 나은 것들이 있는 동안과 하나씩 없어진 뒤 [언제까지, 잠자리들] */ const nights = same
      ? was.nights
      : (() => {
          const F = [...new Set(T.filter((t) => gaps(m, t.kin).length && t.to < ALL).map((t) => t.to))].sort((a, c) => a - c),
            L = [];
          let t = 0;
          for (const e of [...F, ALL]) {
            if (weight(e, H) - weight(t, H) < 1e-6) continue;
            L.push([e, beds(m, T.filter((q) => q.to > t + 1e-9).map((q) => (q.from > 0 && q.from <= t ? { ...q, from: 0 } : q)), b)]);
            t = e;
          }
          return L;
        })();
    let t = 0,
      sum = 0;
    for (const [e, R] of nights) {
      sum += (night(R, M) / DAY) * (weight(e, H) - weight(t, H));
      t = e;
    }
    if (T === T0) (OLD.get(T0) ?? OLD.set(T0, new Map()).get(T0)).set(b.join(), { set: new Set(T0), M, each, nights });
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
      /* 사는 데 쓰이는 것들 */ use = new Set([...felt(m).flatMap((g) => ways(m, T, g, b).flatMap((o) => [o.t, o.make?.a, o.make?.b])), ...sorted(m, T).good, ...sorted(m, T).bed, ...sorted(m, T).wrap].filter((o) => o?.s && !o.s.in && !o.grown)),
      cost = (a, i, to) => {
        const h = hand(i);
        return h >= 0 ? { h, min: walk(m, p, to) + HAND } : { h, min: hard(m, 'grip', a, walk(m, p, a.p)) + walk(m, a.p, to) + (m.self.hands.length ? 2 : 1) * HAND };
      };
    const handy = new Map();
    for (const f of use) {
      const o = handy.get(f.kin);
      if (gap(f.p, b) >= 1.5 * LAY && f.s.hand === undefined && (!o || walk(m, p, f.p) + walk(m, f.p, b) < walk(m, p, o.p) + walk(m, o.p, b))) handy.set(f.kin, f);
    }
    for (const f of use) {
      /* 없어질 것 위에 무엇을 대면 오래가더라 */ if (f.to < ALL && !f.hid)
        for (const r of A.lines(f.kin)) {
          if (!r.back || !A.grips(r.b) || r.back.at / 30 <= f.to) continue;
          const a = T.filter((q) => !q.s.in && !q.grown && q.from === 0 && A.base(q.kin) === r.b && (q.s.hand !== undefined || !shut(m, q.p))).sort((c, d) => hard(m, 'grip', c, walk(m, p, c.p)) + walk(m, c.p, f.p) - hard(m, 'grip', d, walk(m, p, d.p)) - walk(m, d.p, f.p))[0];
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
        /* 놓인 그릇이든 쥔 그릇이든 찬 만큼은 못 담는다 */ left = (q) => roomOf(q.s.like, f.kin, q.kin) - load({ in: q.s.look?.in ?? (q.s.i !== undefined ? C.holds.get(q.s.i) : null) }),
        V = T.filter((q) => !q.s.in && !q.grown && q.s.hand === undefined && A.grips(q.kin) && left(q) > 0.15 * roomOf(q.s.like, f.kin, q.kin) && !shut(m, q.p))
          .map((q) => ({ q, v: left(q) / (hard(m, 'grip', q, walk(m, p, q.p)) + walk(m, q.p, f.p) + walk(m, f.p, b) + 2 * HAND) }))
          .sort((c, d) => d.v - c.v)[0]?.q;
      if (h < 0 && !V) continue;
      /* 떠 보니 더 안 들어가거나 거의 찼다 */ if (h >= 0 && load(m.self.hands[h]) > 0.05 && (load(m.self.hands[h]) > 0.85 * roomOf(m.self.hands[h].like, f.kin, kin(m.self.hands[h])) || m.full === h + 1)) continue;
      const v = h >= 0 ? m.self.hands[h] : { like: V.s.like, in: V.s.look?.in ?? (V.s.i !== undefined ? C.holds.get(V.s.i) : null) },
        room = roomOf(v.like, f.kin, h >= 0 ? kin(v) : V.kin),
        min = h >= 0 ? walk(m, p, f.p) + walk(m, f.p, b) + 2 * HAND : hard(m, 'grip', V, walk(m, p, V.p)) + walk(m, V.p, f.p) + walk(m, f.p, b) + (m.self.hands.length ? 3 : 2) * HAND,
        R = felt(m).reduce((s, g) => s + (eats(m, f.kin)[g] < 0 ? (rise(m, g) * X.who.crew(m)) / -eats(m, f.kin)[g] : 0), 0),
        /* 그 그릇에 든 것은 비우고 새로 담는다. 다른 데 담긴 것은 그동안 마신 만큼 준다 */ rest = (t) => things(m).filter((q) => !(h >= 0 ? q.hand === h : q === V.s || (q.in && gap(q.p, V.p) < 0.05))).map((q) => (q.in && q.kin === f.kin ? { ...q, n: Math.max(0, q.n - R * t) } : q));
      L.push({ key: { near: f.s.like }, at: f.p, min, after: (t) => [...rest(t), { like: v.like, p: home(b), n: 1, kin: h >= 0 ? kin(v) : V.kin, since: m.t + (t + min) * 60, t: m.t, was: m.t }, { like: f.s.like, in: 1, kin: f.kin, p: home(b), n: room, since: m.t + (t + min) * 60, t: m.t, was: m.t }], plan: () => draw(m, h, V, f) });
    }
    /* 깔고 누울 것 위에 얹힌 것을 옆으로 치운다 */ for (const t of sorted(m, T).bed) {
      if (t.grown) continue;
      const q = topped(T, t);
      if (!q || q.grown || !A.grips(q.kin)) continue;
      L.push({ key: { off: spot(q.p) }, at: q.p, min: hard(m, 'grip', q, walk(m, p, q.p)) + 2 * HAND, after: (n) => moved(m, q.s, { p: home(t.p) }, n + walk(m, p, q.p) + 2 * HAND), plan: () => leg(take(m, q.s, q.s.n)) });
    }
    /* 담아 든 것을 사는 데에 놓는다 */ for (const q of T) {
      if (!q.s.in || q.s.hand === undefined || gap(p, b) < 1.5 * LAY || !eats(m, q.kin)) continue;
      const min = walk(m, p, b) + HAND;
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
  // 한 일의 첫 걸음까지만이다. 끝까지 한 것과 견주지 않는다
  const leg = (acts) => acts && { acts, leg: 1 };
  // 무엇을 거기로. f 위나 곁, 없으면 사는 데. 끝까지 갈 길이 있을 때만 나선다
  const bring = (m, h, a, f, over) => {
    const to = f ? f.p : base(m);
    if (h < 0) return (f ? W.reach(m, to, f.s) : W.near(m, to, LAY)) && leg(take(m, a.s, flows(a.s) ? a.n : Math.min(a.n, BITES)));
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
    return h < 0 ? leg(take(m, V.s)) : [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { p: f.p, like: f.s.like }, to: { in: { hand: h } } } }];
  };
  // 무엇을 무엇 곁이나 위에. 덮여 있으면 먼저 걷는다
  const join = (m, w) => {
    const h = m.self.hands.findIndex((q) => A.base(kin(q)) === w.r.a);
    if (w.lid) {
      const i = m.self.hands.findIndex((q) => q.like === w.lid.like);
      return i >= 0 ? leg([{ act: { do: 'join', how: 'lay', what: { hand: i }, to: { p: toward(m, w.b.p, ASIDE) } } }]) : leg(take(m, w.lid, w.lid.n));
    }
    /* 쥐러 가기 앞에 놓을 데까지 되는지 본다 */ const at = around(m, h < 0 ? w.a.s.like : m.self.hands[h].like, w.b.s, w.r.put.gap);
    if (!at) return null;
    if (h < 0) return leg(take(m, w.a.s));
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
    if (o.wrap && h < 0 && !on) return leg(take(m, o.wrap.s));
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
      L = [],
      pose = me.act?.do === 'go' ? 'go' : me.pose;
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
    return [...sky(m, p).map(([i, w]) => ['p ' + pose + ' ' + i, w]), ...[...new Set(L)].map((k) => [k, 1]), ...Object.keys(me.g).filter((g) => edge(me.g[g]) > 0.01).map((g) => ['x ' + g, edge(me.g[g])])];
  };
  // 그것에 대해 지금 믿는 것
  const belief = (m, key) => {
    const [k, a, b] = key.split(' ');
    return k === 'l' ? after(m, key.slice(2)) : k === 'p' ? naked(m, a, +b) : k === 'n' ? beside(m, +a, +b) : k === 'u' ? laidOn(m, +a, 'under') : k === 'o' ? laidOn(m, +a, 'over') : k === 'e' ? bite(m, +a) : k === 'x' ? mine(m, key, () => A.brink(a)) : k === 's' ? mine(m, key, () => A.self().find((o) => o.do === a)?.e, plain) : m.know[k];
  };
  /* 아무것도 안 해도 한 시간에 달라지던 만큼. 자세와 하늘 가운데 가장 큰 것 */ const IDLE = {};
  for (const pose of ['stand', 'sit', 'lie']) for (const i of A.skies.keys()) for (const [g, v] of Object.entries(A.bare(pose, i))) IDLE[g] = Math.max(IDLE[g] ?? 0, v, -v);
  // 덕을 돌릴 거리 하나: 무엇을 얼마나, 지금 믿는 것, 얼마나 겪어 봤나. 처음 기억에 있는 것은 날마다 겪어 온 것이다
  const cue = (m, key, x) => {
    const late = key.startsWith('l '),
      [k, a] = (late ? key.slice(2) : key).split(' '),
      s = m.seen[key],
      /* 처음 기억에 잰 것인가. 재 본 적 없는 것은 모르는 것이다: 힘쓴 것, 그리고 나중에 오는 것 가운데 처음 기억에 없는 것 */ old = k !== 'w' && (!late || (k === 'e' && !!A.late?.(+a))),
      /* 겪어 본 것과 얼마나 닮았나 */ like = k === 'n' || k === 'u' || k === 'o' || k === 'e' ? akin(m, +a) : 1,
      got = old ? { held: HELD, like } : {};
    if (!s) return { key, x, b: belief(m, key), n: {}, one: (late ? LATE : 1) * (k === 'w' ? 1 : A.span(k)), ...got };
    const f = 1 / (1 + (m.t - s.t) / FADE);
    return { key, x, b: belief(m, key), one: s.one, n: Object.fromEntries(Object.entries(s.n).map(([g, n]) => [g, n * f])), ...got };
  };
  // 코와 눈이 타고나기를 끌리거나 꺼리는 만큼 -1 ~ 1. 겪어 본 적 없는 것에서만 쓰인다. 무엇에인지는 몸의 자료이고(m.lure), 얼마나 크게 끌리는지는 사람마다 다르다
  const takes = (m, s) => {
    if (!s) return 0;
    const l = s.look ?? {};
    return ([...(C.kinds[s.like].see ?? []).map((w) => m.lure[w] ?? 0), ...Object.keys(l).map((w) => (typeof l[w] === 'number' ? (m.lure[w] ?? 0) * l[w] : 0))].reduce((a, v) => a + v, 0) * 2 * m.nature.끌림) / 100;
  };
  const pull = (m, s) => Math.round(100 * Math.max(-1, Math.min(1, takes(m, s)))) / 100;
  const how = (m) => ({ idle: IDLE, doubt: 1 - 0.8 * (1 - m.nature.고집) });
  // 그것이 느낌 g 에 어떨지 모르는 만큼. 많이 겪은 것일수록 작다
  const dim = (m, key, g) => unsure(once(m, 'dim ' + key, () => cue(m, key, 1)), g, how(m));
  // 느낌 g 를 풀 것을 찾아 나서면 얼마 만에 찾나(분). 찾아본 만큼 겪은 것으로 바뀐다
  const search = (m, g) => ((h) => (h ? (SEEK + h.min) / (1 + h.got) : SEEK))(m.hunt[g]);
  // 돌아볼 때마다, 내다본 것과 정말 온 것을 적어 둔다. 값은 다음에 고를 때 매긴다(weigh)
  const heed = (m, L, { know, way }, g0, g1) => {
    const o = { min: ((m.t - m.ep.t) / 60) | 0, g: {} };
    for (const g in g1) {
      const raw = way[g] ?? g1[g],
        off = g1[g] - raw,
        end = Math.max(edge(g0[g] ?? 0), edge(g1[g])) > 1e-3;
      if (off >= 1 || off <= -1 || end) o.g[g] = [g0[g] ?? 0, raw, g1[g]].map((v) => Math.round(v * 100) / 100);
    }
    /* 어떨지 몰라서 해 본 것 */ const c = L.find((q) => q.key === m.doing?.key?.try && q.x > 0);
    if (c) o.try = { d: Object.fromEntries(Object.keys(g1).map((g) => [g, Math.round(173.2 * unsure(c, g, how(m)) * Math.min(1, c.x)) / 100])), w: m.doing.lure ?? 0 };
    /* 고쳐 안 것마다: 얼마나, 지난번에도 같은 쪽으로 고쳤나, 닮은 것에 비춰 알던 것이면 닮은 쪽으로 고쳤나 */ o.fix = know.flatMap(([key, g, v]) => {
      const c = L.find((q) => q.key === key),
        was = c.b?.[g] ?? 0,
        d = (v - was) * c.x,
        last = m.seen[key]?.up?.[g] ?? 0,
        kin = c.like < 1 && Math.abs(was * c.x) >= 1 ? (d > 0 === was > 0 ? 1 : -1) : 0;
      return (d >= 1 || d <= -1) && (last || kin) ? [[g, Math.round(d * 100) / 100, last ? (d > 0 === last > 0 ? 1 : -1) : 0, kin]] : [];
    });
    if (Object.keys(o.g).length || o.try) m.marks.push(o);
  };
  // 물건끼리 무엇이 어떻게 됐나, 될 줄 알았는데 안 됐나. 한 가지 일은 한 번만 센다
  const watch = (m) => {
    const L = things(m),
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
  // 몸 m 하나가 드는 것을 세는 자. 한 번 고르는 동안 한 번만 만든다. 나에게도, 떠올린 남의 몸에도 같다
  const tally = (m) => once(m, 'tally', () => {
    const G = state(m),
      v = now(m),
      p = m.self.p,
      T = once(m, 'world', () => ((T) => (watch(m), T))(world(m, things(m)))),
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
      sk = sky(m, p),
      r0 = (g) => mean(m, g),
      /* 느낌이 그만큼인 채로 하루를 견디는 것. 한 일이 나아지게 했는지를 이것으로 안다 */ whole = (g, k) => bear(m, g, k, 0, DAY),
      /* 그 길로 삼키는 것의 이름 */ keyOf = (o) => (o.odd ? { try: o.odd } : o.self ? { self: 1 } : o.t?.s.hand !== undefined ? { hand: o.t.s.hand } : { at: spot((o.t ?? o.make.b).p) });
    /* 지닌 것을 가지고 거기 가면 거기 있는 것과 지닌 것이 서로 어떻게 되나(불붙은 것을 든 채 눕는 잠자리) */ const drag = (o) => {
      const B = borne(m).filter((c) => T.some((t) => t.from === 0 && !t.s.in && t.s.hand === undefined && gap(t.p, o.p) < wide(t.s) + REACH && (N.pair(m, t.kin, c.kin).some((r) => r.then) || N.pair(m, c.kin, t.kin).some((r) => r.then))));
      if (!B.length) return 0;
      return once(m, 'drag ' + JSON.stringify(spot(o.p)), () => Math.max(0, living(m, world(m, [...things(m).filter((s) => s.hand === undefined), ...B.map((c) => ({ ...c, hand: undefined, in: undefined, p: [o.p[0], o.p[1] + (o.bed ? size(o.bed.s).top : 0), o.p[2]], ...(o.bed ? { on: o.bed.s } : {}) }))])).sum - Z.sum));
    };
    /* 있을 데와 그렇게 있는 법. 저마다 느낌이 분마다 얼마나 달라지나 */ const R = m.odd,
      /* 까닭 모르게 달라지던 데의 기억: 거기서는 그만큼 또 달라지고, 떨어진 데일수록 덜하다고 여긴다 */ drift = (e, q) => Object.fromEntries([...new Set([...Object.keys(e), ...Object.keys(R)])].map((g) => [g, (e[g] ?? 0) + (R[g] ? ((d) => R[g].v / (1 + (d / R[g].r) * (d / R[g].r)) / (1 + (m.t - R[g].t) / FADE))(gap(R[g].p, q)) : 0)])),
      S = spots(m, T, p, 0, 1).map((o) => ((s) => ({ o, s, e: drift(rates(m, T, o.p, o.pose, s, o), o.p) }))(sky(m, o.p))),
      R0 = drift(rates(m, T, p, 'stand', sk), p),
      /* 거기 그렇게 n 분을 at 분 뒤부터 있으면 [[느낌마다 분마다, 몇 분], …]. 하늘은 한동안은 지금 같고, 뒤로 갈수록 그 시각의 여느 하늘이다. e 지금 하늘에서의 빠르기 */ lasting = (q, pose, e, at, n) => {
        const lid = lidded(m, q),
          h = (m.t % 86400) / 3600,
          L = [];
        for (let a = at, k = 0; a < at + n - 1e-9; k++) {
          const b = Math.min(at + n, Math.max(a + 1e-9, CUTS[k] ?? Infinity));
          if (b > a + 1e-8) {
            const mid = (a + b) / 2,
              w = 1 / (1 + (mid / STAY) * (mid / STAY)),
              x = bare(m, pose, sky(m, q)),
              y = bare(m, pose, hour(m, h + mid / 60, lid)),
              r = { ...e };
            for (const g of new Set([...Object.keys(x), ...Object.keys(y)])) r[g] = (r[g] ?? 0) + ((1 - w) * ((y[g] ?? 0) - (x[g] ?? 0))) / 60;
            L.push([r, b - a]);
          }
          a = b;
        }
        return L;
      },
      F = felt(m),
      ALL_G = [...F, 'sick', 'hurt'],
      cap = (v) => Math.max(0, Math.min(100, v)),
      /* 삼키거나 제 몸으로 하는 것 모두 */ O = mouths(m, T, p, 1)
        .filter((o) => (o.self || m.self.belly < STUFFED) && o.from < o.to)
        .map((o) => ({ o, use: o.self ? 0 : price(o.make?.a ?? o.t) })),
      /* 느낌 g 를 달고 살 때 가장 싼 길 { K 한 번 나서는 데 드는 것, k 하나 푸는 데 축나고 드는 것, s 한 분에 풀리는 만큼, lag 풀리기 시작하기까지, c 분마다 드는 것, at 이만큼이면 갈 때, none 아는 길이 없다 } */ rule = (g) =>
        once(m, 'rule ' + g, () => {
          const r = r0(g),
            u = usual(m),
            by = (K, B, k, s, lag, x) => ((q) => ({ K: K + B.reduce((a, [b]) => a + b, 0), k, s, lag, c: q.c + k * r, at: q.at, ...x }))(tour(K, B, r, will(m)));
          return [
            ...O.filter(({ o }) => !o.odd && o.e[g] < 0 && o.from <= 0).map(({ o, use }) => by(u * (o.min - o.sec), toll(m, o.e), (use + u * o.sec) / -o.e[g], -o.e[g] / Math.max(HAND, o.sec), o.min - o.sec)),
            ...S.filter(({ o, e }) => !o.odd && e[g] < 0).map(({ o, e }) => by(u * Math.max(HAND, o.min), [], 0, -e[g], o.min)),
            by(u * search(m, g), [], 0, 100 / HAND, search(m, g), { none: 1 }),
          ].reduce((a, c) => (c.c < a.c ? c : a));
        }),
      /* 느낌 g 가 x 인 채로 남으면 앞으로 더 드는 것. 저절로 느는 것은 가장 싼 길로 풀며 산다고 보고 센다: 갈 때가 되기 앞이면 갈 때가 가까워진 만큼, 지났으면 나서서 풀릴 때까지 */ owe = (g, x) => {
        if (m.self.g[g] === undefined) return ail(m, g, x);
        const r = r0(g);
        if (!(r > 0)) return bear(m, g, x, r, DAY);
        const q = rule(g),
          /* 나서서 다 풀릴 때까지 견디는 것 */ out = (y) => ((z) => bear(m, g, y, r, q.lag) + bear(m, g, z, -q.s, z / q.s))(cap(y + r * q.lag));
        return q.k * x + (x < q.at ? Math.max(0, q.K - ((q.c - q.k * r) * (q.at - x)) / r + pile(x, r, (q.at - x) / r, will(m))) + out(q.at) : q.K + out(x));
      },
      /* 그렇게 하면 드는 것 모두: 그 동안 견디는 것과, 그 뒤에 남은 느낌 때문에 앞으로 드는 것. L [[느낌마다 분마다, 몇 분], …], add 끝에 한꺼번에 달라지는 만큼. 무엇을 하든 이것 하나로 견준다 */ cost = (L, add) =>
        ALL_G.reduce((u, g) => {
          let x = G[g] ?? 0,
            s = 0;
          for (const [e, t] of L) {
            const r = e[g] ?? 0;
            s += m.self.g[g] === undefined ? pile(x, r, t, will(m)) : bear(m, g, x, r, t);
            x = cap(x + r * t);
          }
          return u + s + owe(g, cap(x + (add?.[g] ?? 0)));
        }, 0),
      idle = new Map(),
      /* 선 채로 여기 이대로 있는 것과 견주어 나은 만큼. t 분 걸리고, 수고와 축나는 것이 w 드는 것 */ gain = (L, add, w) => {
        const t = L.reduce((s, [, n]) => s + n, 0),
          k = Math.round(t * 100);
        if (!idle.has(k)) idle.set(k, cost(lasting(p, 'stand', R0, 0, t)));
        return idle.get(k) - cost(L, add) - w;
      },
      /* 어떨지 모르는 것(key)을 dose 만큼 해 보는 값. 훨씬 낫거나 그대로거나 훨씬 나쁘거나로 어림한다(여섯에 하나, 넷, 하나). 나으면 앞으로 그 길로 산다. 나을 쪽은 창의력만큼, 나쁠 쪽은 겁만큼 무겁게 친다. K 그 길로 한 번 나서는 수고 */ luck = (key, dose, K, look) => {
        const w = pull(m, look),
          good = (1 + w) * 2 * m.nature.창의력,
          bad = (1 - w) * 2 * m.nature.겁;
        return ALL_G.reduce((u, g) => {
          const d = 1.732 * dim(m, key, g) * Math.min(1, dose),
            x = G[g] ?? 0,
            r = m.self.g[g] === undefined ? 0 : r0(g),
            here = owe(g, x);
          if (!(d >= 1)) return u;
          const q = r > 0 ? rule(g) : null;
          return u + (good * (here - owe(g, cap(x - d)))) / 6 - (bad * (owe(g, cap(x + d)) - here)) / 6 + (q ? (good * Math.max(0, q.c - tour(K, [], r, will(m)).c - (K * r) / d) * ahead(m)) / 6 : 0);
        }, 0);
      },
      /* 무엇이 가장 많이 풀리나 */ lead = (add) => F.reduce((a, g) => ((k) => (k > a.k ? { g, k } : a))(owe(g, G[g]) - owe(g, cap(G[g] + (add[g] ?? 0)))), { g: null, k: 0 });
    return { G, v, p, T, Z, spoil, price, sk, r0, whole, keyOf, drag, R, drift, S, R0, lasting, F, ALL_G, cap, O, rule, owe, cost, gain, luck, lead };
  });
  // 겪은 것에 값을 매겨 성격을 옮길 거리로 삼는다. 손잡이마다 제가 매긴 값과 정말 온 것을 견준다
  const weigh = (m) => {
    if (!m.marks.length) return;
    const { owe, cap } = tally(m),
      more = (g, a, b) => owe(g, cap(b)) - owe(g, cap(a)),
      N = m.nature;
    for (const o of m.marks) {
      let bad = 0,
        good = 0,
        fear = 0,
        ill = 0,
        dread = 0,
        hope = 0;
      for (const [g, [was, raw, now]] of Object.entries(o.g)) {
        const v = more(g, raw, now);
        if (v > 0) bad += v;
        else good -= v;
        if (m.self.g[g] === undefined) ill += Math.max(0, more(g, was, now));
        else if (o.min > 0) fear += brink(m, g) * brim(was, (now - was) / o.min, o.min, will(m));
      }
      if (o.try)
        for (const [g, d] of Object.entries(o.try.d)) {
          const at = o.g[g]?.[1] ?? state(m)[g] ?? 0;
          dread += ((1 - o.try.w) * more(g, at, at + d)) / 6;
          hope += ((1 + o.try.w) * more(g, at - d, at)) / 6;
        }
      if (o.try) {
        /* 나쁠지 모른다던 것 · 좋을지 모른다던 것 · 끌리던 만큼 */ tell(m, '겁', bad, 2 * N.겁 * dread);
        tell(m, '창의력', good, 2 * N.창의력 * hope);
        tell(m, '끌림', good - bad, hope - dread, o.try.w);
      } /* 뜻밖의 일은 값을 매긴 적이 없다. 나쁜 쪽이 많았나 좋은 쪽이 많았나 */ else tell(m, '겁', bad, good);
      /* 이러다 탈이 나겠다던 것. 견디는 힘은 그 값을 줄인다. 딴 까닭으로 앓은 것까지 탓하지 않게 매긴 값의 갑절까지만 본다 */ tell(m, '의지', Math.min(ill, 2 * fear), fear, -1);
      for (const [g, d, again, kin] of o.fix) {
        const at = o.g[g]?.[1] ?? state(m)[g] ?? 0,
          v = Math.abs(more(g, at, at + d));
        /* 저절로 그랬으려니 했는데 또 그런 것 · 닮은 만큼만 그럴 줄 알았는데 더 그런 것 */ tell(m, '고집', again * v, 0, -1);
        tell(m, '응용력', kin * v, 0);
      }
    }
    m.marks = [];
  };
  const cand = (m, x0) => {
    weigh(m);
    /* 안 됐던 것은 드는 것에 벌써 세었다 */ const x = { ...x0, need: (what, o, ...a) => x0.need(what, { ...o, weighed: 1 }, ...a) },
      { G, v, p, T, Z, spoil, price, sk, r0, whole, keyOf, drag, R, drift, S, R0, lasting, F, ALL_G, cap, O, rule, owe, cost, gain, luck, lead } = tally(m),
      wait = [];
    x.gauge('for', Z.sum);
    for (const g of felt(m)) x.gauge(g, whole(g, G[g]));
    /* 찾아 나섰던 것은 얼마나 걸렸고 찾았나 */ if (m.doing?.hunt) {
      const g = m.doing.what,
        h = m.hunt[g] ?? { min: 0, got: 0 },
        from = Math.max(m.doing.t, h.t ?? 0),
        must = search(m, g),
        got = h.t === null || !(h.t >= m.doing.t) ? Math.min(1, Math.max(0, ways(m, T, g, p).length + 1 - m.doing.hunt)) : 0;
      m.hunt = { ...m.hunt, [g]: { min: Math.round(100 * (h.min + (m.t - from) / 60)) / 100, /* 나설 때 알던 것보다 는 만큼 찾은 것이다 */ got: h.got + got, t: m.t } };
      /* 나선 만큼 찾아지더라. 찾아진 것에 들었을 분과 정말 든 분 */ tell(m, '부지런', got * must * usual(m), ((m.t - from) / 60) * usual(m));
    }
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
    /* 까닭마다 가장 나은 것 하나 */ const top = new Map(),
      put = (o) => {
        const w = top.get(o.lead);
        if (o.v > 0 && (!w || o.v > w.v)) top.set(o.lead, o);
      };
    for (const g of F) {
      const r = r0(g);
      if (!(r > 0)) continue;
      const q = rule(g),
        soon = Math.min(...O.filter(({ o }) => !o.odd && !o.make && o.e[g] < 0 && o.from > 0).map(({ o }) => o.from));
      wait.push((q.at - G[g]) / r, ...(soon < Infinity ? [soon] : []));
      /* 푸는 길을 모르면 찾아 나선다. 가 볼 데가 있을 때만 */ if (q.none && G[g] >= q.at) put({ lead: g, v: gain(lasting(p, 'stand', R0, 0, search(m, g)), { [g]: -100 }, v * search(m, g)) / search(m, g), add: () => seek(m, x, g, r) });
    }
    /* 삼키기와 제 몸으로 하는 것. 얼마나 할지도 견준다 */ for (const { o, use } of O) {
      const name = keyOf(o),
        D = o.min - o.sec + (o.make ? o.make.wait + walk(m, o.make.b.p, p) : o.from),
        most = o.self ? 1 : Math.min(o.make ? 1 : o.t.n, flows(o.t?.s ?? o.make.a.s) ? GULP : BITES);
      /* 곧 될 것은 기다린다 */ if (!o.make && o.from > 0) continue;
      let best = null;
      for (const n of o.self ? [1] : SHARE.map((k) => k * most)) {
        const add = Object.fromEntries(Object.entries(o.e).filter(([g]) => g !== 'sec').map(([g, k]) => [g, k * n])),
          L = lead(add),
          w = use * n + v * ((o.min - o.sec) * X.spent(m, L.g ?? 'odd', name) + o.sec * n) + (o.make ? spoil(o.make) : 0),
          u = gain(lasting(p, 'stand', R0, 0, D + o.sec * n), add, w) + (o.odd ? luck(o.odd, n, v * o.min, o.t.s) : 0);
        if (!best || u > best.u) best = { u, n, add, g: L.g ?? 'odd', D: D + o.sec * n };
      }
      if (!best) continue;
      const { n, g, add } = best;
      put({
        lead: g,
        v: best.u / best.D,
        add: () => x.need(g, { D: best.D, ...(o.odd ? { lure: pull(m, o.t.s) } : {}), win: g === 'odd' ? 0 : whole(g, G[g]) - whole(g, cap(G[g] + add[g])), loss: (t) => (g === 'odd' ? 0 : bear(m, g, G[g], R0[g] ?? 0, t)) }, () => (o.self ? [{ act: { do: 'part', how: 'drop', what: { gut: 1 } } }] : o.make ? join(m, o.make) : eat(m, o, n)), name, o.self ? undefined : (o.t ?? o.make.b).p),
      });
    }
    for (const o of top.values()) o.add();
    /* 어디에 어떻게 있는다. 곧 할 일이 있으면 그때까지만 있는 것도 따로 견준다 */ const next = Math.min(...wait.filter((n) => n > 0));
    for (const most of next < Infinity ? [Infinity, next] : [Infinity]) {
      let best = null;
      for (const { o, s, e } of S) {
        const D = o.min + (o.wait ?? 0),
          full = o.pose === 'lie' && sleeps(s) >= 1 ? sleeps(s) : o.odd ? 30 : Math.min(DAY / 4, Math.max(0, ...F.filter((g) => e[g] < 0 && G[g] > 0).map((g) => (G[g] + (R0[g] ?? 0) * D) / -e[g]))) || 30,
          long = Math.min(full, most - D);
        if (!(long > 0) || (most < Infinity && full <= long)) continue;
        /* 한 번에 이만큼씩 하고 다시 따진다 */ const once1 = Math.min(o.pose === 'lie' && most === Infinity && sleeps(s) >= 1 ? 480 : 30, long),
          name = { pose: o.pose, ...(o.odd ? { try: o.odd } : {}), ...(o.make ? { on: spot(o.make.b.p), with: o.make.a.s.hand === undefined ? spot(o.make.a.p) : 'hand' } : o.odd || o.p === p || gap(o.p, p) < 0.6 ? {} : { at: spot(o.p) }) },
          g = lead(Object.fromEntries(F.map((g) => [g, (e[g] - (R0[g] ?? 0)) * long]))).g ?? 'wet',
          w = v * o.min * X.spent(m, g, name) + (o.make ? spoil(o.make) : 0) + drag(o),
          u = gain([...lasting(p, 'stand', R0, 0, D), ...lasting(o.p, o.pose, e, D, long)], null, w) + (o.odd ? luck(o.odd, long / 60, v * o.min, (o.bed ?? o.wrap)?.s) : 0);
        if (u > 0 && (!best || u / (D + long) > best.v) && (o.p === p || o.bed || once(m, 'way ' + JSON.stringify(o.p), () => !!W.near(m, o.p, 0.35)))) best = { o, e, name, g, v: u / (D + long), D: D + long, win: G[g] === undefined ? 0 : whole(g, G[g]) - whole(g, cap(G[g] + (e[g] ?? 0) * once1)), once1 };
      }
      if (!best) continue;
      const { o, e, g } = best;
      x.need(g, { D: best.D, win: best.win, loss: (t) => ALL_G.reduce((u, q) => u + (m.self.g[q] === undefined ? pile(G[q] ?? 0, R0[q] ?? 0, t, will(m)) - pile(G[q] ?? 0, e[q] ?? 0, t, will(m)) : bear(m, q, G[q], R0[q] ?? 0, t) - bear(m, q, G[q], e[q] ?? 0, t)), 0), stay: 1, ...(most < Infinity ? { may: 1 } : {}) }, () => (o.make ? join(m, o.make) : stay(m, o, Math.round(60 * Math.max(1, Math.min(best.once1, n))))), { ...best.name, ...(most < Infinity ? { until: 1 } : {}) }, o.p === p ? undefined : o.p);
    }
    /* 다음에 무엇이 아쉬워지거나 할 때가 될 때까지 있는다 */ const n = Math.max(1, Math.min(DAY, ...wait.filter((n) => n > 0)));
    x.due(n);
    /* 어떻게 있나: 선 채로 있는 것보다 나은 자세가 있으면 그렇게 */ const best = ['stand', 'sit', 'lie'].map((pose) => ({ pose, u: cost(lasting(p, pose, drift(rates(m, T, p, pose, sk), p), 0, n)) })).reduce((a, c) => (c.u < a.u ? c : a)).pose;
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
  // 까닭 모르게 달라진 것은 달라진 데에 남는다: m.odd { 느낌: { p 어디서, v 분마다 얼마나, r 어디까지 미치는 줄로 여기나(m), t 언제 } }
  // 옮겨도 그대로였으면 적어도 그 갑절쯤까지 미치고, 옮기니 없어졌으면 거기까지는 안 미친다. 그 자리에 다시 있어 보니 안 그러면 잊는다. 겪기 앞에는 손 닿는 언저리다
  const roved = (m) => {
    const R = stray(m),
      p = m.self.p,
      o = { ...m.odd };
    for (const g of new Set([...Object.keys(R), ...Object.keys(o)])) {
      const q = o[g],
        d = q ? gap(q.p, p) : 0;
      if (R[g]) o[g] = q ? { p: q.p, v: R[g], r: Math.max(q.r, 2 * d), t: m.t } : { p: [...p], v: R[g], r: REACH, t: m.t };
      else if (d < HERE) delete o[g];
      else o[g] = { ...q, r: Math.min(q.r, d) };
    }
    m.odd = o;
  };
  const seek = (m, x, g, r) => {
    const p = m.self.p,
      E = X.edge(m).filter((q) => !X.sour(m, 'way', q.p)),
      Q = m.places.map((q, k) => ({ k, p: q.p, old: m.t - (m.been[k] ?? -1e6) })).filter((q) => q.old > 3600 && !X.sour(m, 'way', q.p)).sort((a, c) => walk(m, p, a.p) - a.old / 7200 - (walk(m, p, c.p) - c.old / 7200))[0],
      o = { hunt: 1 + ways(m, once(m, 'world', () => world(m, things(m))), g, p).length, loss: (t) => bear(m, g, state(m)[g], r, t) };
    if (Q) x.need(g, { ...o, D: walk(m, p, Q.p) + 1 }, () => ((P) => P && [...X.go(m, P), { act: { do: 'rest' }, for: 5 }])(W.near(m, Q.p, 1.2)), { place: Q.k }, Q.p);
    else if (E.length) x.need(g, { ...o, D: walk(m, p, E[0].p) + 1 }, () => X.roam(m, E, 5), { edge: 1 });
    return !!(Q || E.length);
  };
  return {
    cand,
    born: (m) => {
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
      m.odd = {};
      m.full = 0;
    },
    // 닿은 것에서 배운다: 삼키고 나서 달라진 만큼, 떠 보니 더 안 들어가는 것, 제가 방금 놓은 것
    near: (m, v) => {
      const was = m.sky;
      if (m.rose === m.t && sleep(m)) m.kv++;
      m.sky = v.weather ?? was;
      let deed = 0,
        jolted = 0;
      const g1 = all(v.self),
        h = (m.t - (m.ep?.last ?? m.t)) / 3600;
      m.ep ??= { t: m.t, last: m.t, g: g1, now: [], sum: {} };
      const did = (k, n) => {
        m.ep.sum[k] = (m.ep.sum[k] ?? 0) + n;
        m.trace[k] = (m.trace[k] ?? 0) + n;
      };
      /* 남아 있던 것은 흐려진 만큼 나중에 온 것의 덕을 받는다 */ for (const k in m.trace) {
        const n = m.trace[k] / (1 + h / LATE),
          x = (m.trace[k] - n) * LATE;
        if (x > 0) m.ep.sum['l ' + k] = (m.ep.sum['l ' + k] ?? 0) + x;
        if (n > 0.01) m.trace[k] = n;
        else delete m.trace[k];
      }
      for (const [k, w] of m.ep.now) if (h > 0) did(k, h * w);
      for (const d of v.did) {
        const g = d.act;
        if (g.do === 'gulp' && d.n > 0.05) {
          const like = g.what.like ?? m.felt?.hands[g.what.hand]?.like,
            i = like ? A.kin({ like, n: d.n, look: {} }).i : -1;
          if (i >= 0) {
            did('e ' + A.same(i), d.n);
          }
          deed = 1;
        }
        /* 해 봤는데 아무 일이 없던 것도 겪은 것이다 */ if (g.do === 'part' && g.what?.gut && !d.cut) {
          did('s part', 1);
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
          o = { h: (m.t - m.ep.t) / 3600, ...how(m) },
          /* 놀라면 하던 것을 다시 생각한다. 믿음이 흔들리는 것과 같은 놀람이다 */ jolt = shocked(L, m.ep.g, g1, o);
        if (jolt) jolted = 1;
        if (deed || m.t - m.ep.t > SPAN || jolt) {
          roved(m);
          const C1 = credit(L, m.ep.g, g1, o),
            { know, seen } = C1;
          heed(m, L, C1, m.ep.g, g1);
          for (const [key, g, x] of know) m.know[key] = { ...m.know[key], [g]: Math.round(x * 100) / 100 };
          const up = {};
          for (const [key, g, x] of know) (up[key] ??= {})[g] = x > (L.find((c) => c.key === key).b?.[g] ?? 0) ? 1 : -1;
          for (const key in seen) m.seen[key] = { ...seen[key], up: { ...m.seen[key]?.up, ...up[key] }, t: m.t };
          if (know.length) m.kv++;
          m.ep = { t: m.t, last: m.t, g: g1, now: [], sum: {} };
        }
      }
      m.ep.last = m.t;
      m.ep.now = about(m, v.self);
      return jolted || (was && m.sky && A.skyOf({ ...was, light: m.light })[0][0] !== A.skyOf({ ...m.sky, light: m.light })[0][0]) ? 1 : 0;
    },
    // 눈으로 둘러본 데는 가 본 데다. 고르기만 하고 못 간 데는 아니다
    round: (m, v) => {
      for (const [k, q] of m.places.entries()) if ((q.p[0] - m.self.p[0]) * (q.p[0] - m.self.p[0]) + (q.p[2] - m.self.p[2]) * (q.p[2] - m.self.p[2]) < Math.max(1.5, q.r * 0.8) * Math.max(1.5, q.r * 0.8)) m.been[k] = v.t;
      /* 곁까지 와서 둘러보았는데도 안 보이는 데는 볼 것이 없는 데다 */ for (const q of X.edge(m)) if (gap(m.self.p, [q.p[0], m.self.p[1], q.p[2]]) < 2.2) m.when[q.cell] = v.t;
      return 0;
    },
  };
};
