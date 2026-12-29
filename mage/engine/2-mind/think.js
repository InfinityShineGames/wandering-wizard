// 무엇을 할까. 갈래마다 할 만한 일을 내고, 값이 가장 큰 것을 고른다. 우연은 없다
// 뜻과 차례를 나눈다. 뜻은 여러 번에 걸친 일이고 m.aims 에 여럿이 남아 있을 수 있다: 밥을 먹고 와도 짓던 집의 뜻은 그대로다
// 뜻이 이어지는 동안은 그 갈래에 다음 차례만 묻고, 온 후보는 뜻이 다했거나, 내다본 것과 달라졌거나, 내다본 때가 되었을 때만 따진다
import { darkAt } from '../0-kernel/day.js';
import { SLEEPY } from '../0-kernel/sleep.js';
import { make as tools, live } from './tools.js';
import { odds } from './memory.js';
import { make as nature } from './nature.js';
import { PARTS } from './parts.js';
import { fed, jams, opens } from './jam.js';
import { rank } from './rank.js';
import { muse } from './muse.js';
import { LATE } from './recall.js';
// 까닭 하나마다 길을 찾아 보는 후보의 수. 길 찾기는 비싸다 · 접었다가 얼마 뒤에 다시 생각하나(초). 잠정
const TRIES = 3,
  LATER = 600,
  /* 가서 머물 만한 동안(초). 갈래가 따로 말하지 않으면 이만큼으로 본다. 잠정 · 걷는 빠르기(m/s) */ STAY = 600,
  STROLL = 1.35,
  /* 해 보고 안 된 것을 처음 다시 해 보기까지(초). 거듭되면 두 배씩. 잠정 */ FIRST = 60;
/* 마지막으로 견준 것들 { L 견준 차례대로, out 앞섰는데 할 길이 없어 넘긴 것들, mused { all 떠오를 만하던 것의 수, L 떠올려 따진 것들 [{ key, e 어림, v 따져 본 값 }] } }과 그 뜻을 푸는 데 드는 자 { C, P }. 들여다보는 도구(tools/why.mjs)만 읽는다. 마음도 법칙도 안 읽고 저장하지 않는다 */ export const compared = new WeakMap();
/* 하던 일을 이번에도 따져 보니 여기 이대로보다 나을 것이 없었나. 견줄 것에 안 든 것과 못 따져 본 것은 다르다 */ const spent = (q, d) => !!d && !!q?.L.some((o) => !(o.v > 0) && JSON.stringify({ ...o.key, until: undefined }) === JSON.stringify({ ...d.key, until: undefined }));
const same = (a, b) => a.what === b.what && JSON.stringify(a.key ?? {}) === JSON.stringify(b.key ?? {});
export const make = (C, M, W) => {
  const X = { ...tools(C, M, W), /* 어디가 덮였다고 믿나 */ T: nature(C, M, W) },
    P = Object.entries(PARTS).map(([name, f]) => ({ name, ...f(C, M, W, X) })),
    part = (n) => P.find((q) => q.name === n);
  const tolls = (m, at, sec) => P.reduce((s, p) => s + (p.toll?.(m, at, sec) ?? 0), 0);
  // 갈래들이 함께 받는 것. 비싼 것은 처음 물을 때 한 번 센다
  const context = (m) => {
    const g = m.self.g,
      t = m.t,
      h = (t % 86400) / 3600,
      dark = darkAt(h);
    let S = null,
      now = null;
    const now0 = {},
      ideas = [],
      L = [],
      Q = [];
    return {
      L,
      Q,
      g,
      t,
      h,
      dark,
      /* 캄캄하고, 누우면 곧 잠들 만큼 졸리다. 말을 걸거나 일을 벌일 때가 아니라고 여긴다 */ late: dark > 0.7 && g.sleepy > SLEEPY - 4,
      far: (p) => X.gap(m.self.p, p) * 1.25,
      stock: () => (S ??= X.stock(m)),
      // 떠오를 만한 것 하나. o { e 어림(1분에 덜 견딜 만큼에서 수고를 뺀 것), what 무엇을 하는 것인가(같은 것이 여럿이면 같다), key() 그 일의 이름, t 거기 끼는 것을 마지막으로 다루거나 본 때(제 몸이면 없다), real() 따져 본 값. 할 만하면 견줄 것을 낸다 }. 무엇을 얼마나 따질지는 weigh 가 갈래를 안 가리고 정한다
      ideas,
      idea: (o) => ideas.push(o),
      // what 까닭의 이름(화면과 기록) · v 값(셈이 비싼 것은 { e 어림, v() 값 }) · plan 몸짓의 차례를 내는 함수 · key 무엇에 대한 것인가 · at 가야 할 데 · aim 이어 갈 뜻(글로 적을 수 있는 값) · stay 거기 머무는 초
      add: (what, v, plan, key = {}, at, aim, stay = STAY) => {
        const part = now;
        ideas.push({
          e: v.e ?? v,
          what,
          is: what,
          key: () => key,
          t: m.spot[key.w]?.[1],
          real: () => {
            if ((at && X.sour(m, 'way', at)) || m.fails.some((f) => f.do === 'aim' && live(m, f) && same(f, { what, key }) && (!f.at || !at || X.gap(f.at, at) < 0.3))) return null;
            /* 비 오는 한데로 나서려면 젖는 값을 치른다. 오가고 머무는 만큼만 젖는다 */ const w = v.v?.() ?? v,
              u = at ? w - tolls(m, at, stay + (2 * X.gap(m.self.p, at) * 1.25) / STROLL) : w;
            if (u > 0) L.push({ what, v: u, plan, key, at, aim, part, go: at, /* 옛 값은 지금 못 견디는 만큼이다. 미루는 분마다 그만큼 잃는 것으로 친다 */ D: at ? (X.gap(m.self.p, at) * 1.25) / STROLL / 60 + 2 : 2, loss: (n) => u * n });
            return u;
          },
        });
      },
      // 하면 좋은 일. o { D 걸리는 분, loss(t) t 분 뒤에 끝나면 그때까지 잃는 것, go 맨 먼저 갈 데, end 다 하면 있을 데, win 안 하고 그만큼 있는 것보다 나을 만큼, mark 하고 나면 있을 만큼(둘 다 gauge 의 자) }. 무엇부터 할지는 차례마다 앞날을 그려 견준다(first)
      need: (what, o, plan, key = {}, at) => {
        if ((!at || !X.sour(m, 'way', at)) && !m.fails.some((f) => f.do === 'aim' && live(m, f) && same(f, { what, key }) && (!f.at || !at || X.gap(f.at, at) < 0.3))) L.push({ what, go: at, ...o, v: 0, plan, key, at, part: now });
      },
      // 입으로 할 것. 손발이 하던 일은 그대로다. words 는 말이나 { say, aim, mind }(묻고 기다리는 뜻)
      say: (what, v, words, key = {}) => {
        if (v > 0) Q.push({ what, v, words, key, part: now });
      },
      by: (n) => (now = n),
      // 이 까닭이 지금 얼마나 큰가. 한 일이 내다본 만큼 나아지게 했는지를 이것으로 안다
      gauge: (what, v) => (now0[what] = v),
      now0,
      // 이쯤이면 딴 일이 나아질 줄로 내다본다(분). 하던 일이 있어도 그때 다시 따져 본다
      due: (n) => (m.next = Math.min(m.next ?? Infinity, m.t + Math.max(60, Math.round(n * 60)))),
    };
  };
  // 하려다 못 한 것을 적는다. 길이 안 나온 것이면 어디로 가려다 막혔는지를 적고, 그 길이 트인 것을 볼 때까지 둔다(mend). 해 봤는데 안 된 것이면 잠깐 뒤에 다시 해 보고, 거듭 안 될수록 오래 둔다
  const balk = (m, c) => {
    const f = { do: 'aim', what: c.what, key: c.key ?? {}, ...(c.at ? { at: c.at } : {}), p: m.self.p, t: m.t },
      q = W.lost(m);
    m.fails.push(q ? { ...f, q, map: W.print(m) } : { ...f, sour: FIRST * (1 << Math.min(6, m.fails.filter((o) => o.do === 'aim' && !o.q && same(o, f)).length)) });
  };
  // 갈래마다 떠오를 만한 것을 내게 하고, 떠오르는 것부터 하나씩 따진다(muse). 갈래의 차례도 까닭의 이름도 안 본다: 모두 1분에 덜 견딜 만큼이다
  // 하던 일을 잇는 것은 늘 견준다. 같은 이름으로 여럿이면 가장 나을 것 같은 하나. 본 지 오래된 것은 흐려진 만큼(1 + 지난 시간 ÷ LATE) 떠올리는 데 더 걸린다: 요새 다룬 것과 방금 본 것이 먼저 떠오른다
  // 갈래가 { least 하나를 떠올려 따지는 동안 견디는 것, close() 다 따진 뒤 마저 낼 것 }을 돌려주면 그것을 쓴다. 견디는 것을 셀 줄 모르는 땅에서는 다 따진다
  const weigh = (m, x, Q) => {
    const R = Q.flatMap((p) => (x.by(p.name), p.cand?.(m, x) ?? [])),
      I = x.ideas,
      seen = [],
      name = (key) => JSON.stringify({ ...key, until: undefined }),
      was = m.doing && name(m.doing.key),
      mine = was ? I.flatMap((q, i) => (((k) => (q.is ?? m.doing.what) === m.doing.what && k.pose === m.doing.key.pose && name(k) === was)(q.key()) ? [i] : [])) : [],
      real = (i) => ((v) => (seen.push({ key: I[i].key(), what: I[i].what, e: I[i].e, v }), v))(I[i].real());
    if (C.lore) x.min = muse(Float64Array.from(I, (q) => q.e), real, { like: I.map((q) => q.what), far: I.map((q) => 1 + Math.max(0, m.t - (q.t ?? m.t)) / 3600 / LATE), least: R[0]?.least ?? 0, first: mine.length ? [mine.reduce((a, i) => (I[i].e > I[a].e ? i : a))] : [] }).min;
    else I.forEach((_, i) => real(i));
    for (const r of R) r.close();
    /* 들여다보는 도구가 읽는다 */ x.mused = { all: I.length, L: seen };
  };
  const order = (a, b) => b.v - a.v || (JSON.stringify([a.what, a.key]) < JSON.stringify([b.what, b.key]) ? -1 : 1);
  // 무엇부터 하나(rank). 뒤의 자리일수록 v 가 작다. 한 시간에 많이 잃는 것이 비길 때 앞선다
  const first = (L, m) => {
    const A = L.map((c) => ({ c, l: c.loss(60) + (c.stay ? 0 : c.loss(c.D)) })).sort((a, b) => b.l - a.l || order(a.c, b.c)),
      R = rank(A.map((a) => a.c), (a, b) => (X.gap(a, b) * 1.25) / STROLL / 60, m.self.p);
    R.forEach((c, i) => (c.v = R.length - i));
  };
  // 몸짓의 차례만 낼 수도, 말을 함께 낼 수도 있다
  const plan = (r) => (Array.isArray(r) ? { acts: r } : (r ?? {}));
  // 이만큼 쥐거나 지고는 못 일어서고 발도 안 떨어지더라. 그대로 나서는 차례인가
  const bowed = (m, acts) => {
    if (!m.fails.some((f) => f.do === 'haul' && live(m, f) && m.self.load >= f.load)) return false;
    const i = acts.findIndex(({ act: g }) => g.do === 'go' || (g.do === 'pose' && g.pose === 'stand'));
    return i >= 0 && !acts.slice(0, i).some(({ act: g }) => g.how === 'lay' || g.how === 'drop');
  };
  // 지닌 것을 안 쓰는 일이면 그것을 여기 내려놓고 나선다. 쓰는 일이면 그대로 안 되는 일이다
  const lighten = (m, acts) => {
    if (!bowed(m, acts) || acts.some(({ act: g }) => [g.what, g.with, g.to, g.to?.in].some((o) => o?.hand !== undefined || o?.back !== undefined))) return acts;
    const B = m.self.back ?? [],
      p = B.length ? X.beside(m) : null;
    return B.length && !p ? acts : [...m.self.hands.map(() => ({ act: { do: 'part', how: 'drop', what: { hand: 0 } } })), ...B.map(() => ({ act: { do: 'join', how: 'lay', what: { back: 0 }, to: { p } } })), ...acts];
  };
  // 이 차례 가운데 벌써 거기서 안 됐던 것이 있나. 갈래마다 묻게 두면 빠뜨린다
  const vain = (m, acts) => {
    /* 남에게 들려 있으면 걷지도 앉지도 못한다 */ if (m.self.borne && acts.some(({ act: g }) => g.do === 'go' || g.do === 'pose')) return true;
    /* 이만큼 쥐거나 지고는 발이 안 떨어지더라. 먼저 내려놓는 차례면 된다 */ if (bowed(m, acts)) return true;
    let p = m.self.p;
    for (const { act: g } of acts) {
      if (g.do === 'go' && g.path) p = g.path.at(-1);
      if (g.do === 'pose' && X.sour(m, g.pose === 'stand' ? 'up' : 'pose', g.at ?? p)) return true;
      if (g.how === 'lay' && (g.to.p || g.to.in?.p) && X.sour(m, 'lay', g.to.p ?? g.to.in.p)) return true;
      if ((g.how === 'grip' || g.do === 'gulp') && X.sour(m, g.how ?? g.do, g.what.p ?? p, g.what.like)) return true;
      if (g.how === 'lay' && (g.to?.p ?? g.to?.in?.p) && X.sour(m, 'lay', g.to.p ?? g.to.in.p)) return true;
    }
    return false;
  };
  // 참을 만큼 막힌 쪽으로 다시 나서는 차례인가. 무슨 일을 하러 가든 거기는 막혀 있다. 사람에게 막혀 줄 서는 것이면 갑절을 참는다
  const jammed = (m, acts) => {
    const g = acts.find((o) => o.act.do === 'go' && o.act.path);
    return !!g && fed(m, jams(m, g.act.path) / (acts.some((o) => o.queue) ? 2 : 1));
  };
  // 하던 일에 남은 몸짓이 다루는 것들
  const rest = (m) => m.doing.acts.slice(m.self.act.i).flatMap(({ act: g }) => [g.what, g.on, g.to, g.to?.in, g.with, g.do === 'pose' ? { p: g.at } : null]);
  /* 그 가운데 벌써 손에 쥔 것 */ const grasp = (m, L) => L.flatMap((o) => (typeof o?.hand === 'number' && m.self.hands[o.hand] && (o.like === undefined || o.like === m.self.hands[o.hand].like) ? [o.hand] : []));
  const drop = (m, id) => (m.aims = m.aims.filter((a) => a.id !== id));
  // 이어 갈 뜻을 남는 뜻에 적는다. 때가 되면 떠올릴 것이면 그때도 뜻에 적는다
  const keep = (m, c, r) => {
    const aim = r.aim ?? c.aim;
    if (!aim) return null;
    let a = m.aims.find((q) => (c.id ? q.id === c.id : q.part === c.part && same(q, c)));
    if (!a) {
      a = { id: m.nid++, part: c.part, what: c.what, key: c.key, at: c.at, v: c.v, since: m.t, did: [] };
      m.aims.push(a);
    }
    a.aim = aim;
    a.when = r.mind ?? null;
    a.wait = r.wait ? m.t + r.wait : null;
    return a;
  };
  // 이 뜻은 지금은 안 된다. sec 뒤에 다시 떠올린다
  const later = (a, t, sec) => {
    a.wait = t + sec;
    a.when = null;
  };
  // 고른 것을 하는 일로 적는다
  const take = (m, c, r) => {
    /* 몸짓마다 그것이 내다본 아픔을 싣는다. 몸의 반사는 그만큼까지 눌린다 */ r = { ...r, acts: P.reduce((A, p) => p.bear?.(m, A) ?? A, r.acts) };
    const a = keep(m, c, r);
    m.doing = { what: c.what, key: c.key, v: c.v, acts: r.acts, t: m.t, part: c.part, /* 다 하기까지 걸릴 줄로 내다본 분 */ ...(c.D > 0 ? { D: Math.round(c.D * 100) / 100 } : {}), ...(c.win > 0 ? { win: c.win, mark: c.mark } : {}), ...(c.hunt ? { hunt: c.hunt } : {}), ...(a ? { id: a.id } : {}) };
    return { acts: r.acts, say: r.say, why: c.what };
  };
  // 그 뜻의 다음 차례를 묻는다. 끝낸 칸의 결과는 물을 때 건네고 비운다. 갈래는 다 했으면 {} 를, 할 길이 없으면 null 을 낸다
  // 길이 없어 접은 것도 겪은 일이다. 적어 두지 않으면 까닭이 그대로라 같은 일을 곧바로 다시 벌인다
  const ask = (m, a) => {
    const did = a.did;
    a.did = [];
    W.lost(m);
    const r = part(a.part)?.next?.(m, a.aim, did);
    if (r === null) balk(m, a);
    return plan(r);
  };
  const done = (r) => !r.acts?.length && !r.say && !r.aim && !r.wait;
  // 견준 차례대로 해 본다. wait 나서기 앞에 아직 생각하는 초. 앞의 것이 안 되면 그것을 뺀 남은 것으로 차례를 다시 견준다. stay(c) 가 참인 것이 앞에 오면 하던 일을 잇는다. 할 수 있는 것이 없으면 { say } 만 돌려준다
  const pick = (m, L, seen, say, stay, wait = 0, more = false) => {
    const tried = {},
      Q = [...L];
    while (Q.length) {
      const c = Q.shift(),
        /* 앞의 것이 안 되면, 그것을 뺀 남은 것으로 차례를 다시 견준다. 첫째 뒤에 하려던 일이 지금 하기에 좋은 일은 아니다 */ next = () => (seen.out.push(c), C.lore && Q.length && (first(Q, m), Q.sort(order)));
      if (stay?.(c)) return { keep: 1, acts: m.doing.acts, say, why: m.doing.what };
      if ((tried[c.what] = (tried[c.what] ?? 0) + 1) > TRIES) continue;
      W.lost(m);
      const raw = c.plan(),
        r = plan(raw);
      if (c.old && done(r)) {
        drop(m, c.id);
        next();
        continue;
      }
      if (!r.acts?.length) {
        if (r.say && !say) say = r.say;
        if (r.say || r.aim || r.wait) keep(m, c, { ...r, aim: r.aim ?? c.aim });
        /* 못 하는 일이다. 그 데로 가는 다른 일까지 안 되는 것은 아니다 */ else if (!c.old && (c.aim || c.at) && !W.pinned(m)) {
          balk(m, c);
          if (more) return { more: 1, say };
        }
        next();
        continue;
      }
      /* 물어본 뒤에는 하지 못해도 달라진 뜻을 적는다. 끝낸 칸의 결과를 그 뜻이 벌써 받아 갔기 때문이다 */ const put = () => c.old && later(keep(m, c, { ...r, aim: r.aim ?? c.aim }), m.t, LATER);
      if (r.acts) r.acts = lighten(m, r.acts);
      /* 안 됐던 것을 값으로 벌써 센 것이면 다시 막지 않는다 */ if (!c.weighed && vain(m, r.acts)) {
        put();
        next();
        continue;
      }
      if (jammed(m, r.acts)) {
        put();
        next();
        continue;
      }
      const o = take(m, c, wait > 0 && !c.sudden && r.acts[0].act.do !== 'rest' ? { ...r, acts: [{ act: { do: 'rest' }, for: wait }, ...r.acts] } : r);
      return { ...o, say: say ?? o.say };
    }
    return { say };
  };
  // 생각하는 동안 세계의 때가 간다. 떠올려 따지는 데 든 만큼(x.min)은 고르고도 아직 못 나선다: 하던 몸짓은 그동안 이어지고, 하던 것이 없으면 선 채로 있는다. 눈앞에 닥친 것(sudden)은 떠올린 것이 아니라 기다리지 않는다
  // m.mull 언제 다 생각하나. 그사이 새로 생각할 것이 생겨도 그보다 늦어지지는 않는다. 돌려주는 것: 앞으로 몇 초
  const ponder = (m, x, c, end) => (c?.sudden ? 0 : Math.max(0, Math.min(Math.floor(60 * (x.min ?? 0)), (end ?? Infinity) - m.t)));
  const choose = (m) => {
    const w = m.why,
      /* 여태 생각하던 것이 끝날 때 */ end = m.mull;
    m.why = {};
    if (end <= m.t) m.mull = null;
    /* 하던 일을 두고 걸음만 고치기 */ if (!w.done && m.doing)
      for (const p of P) {
        const acts = p.mend?.(m, w);
        if (acts) {
          m.doing = { ...m.doing, acts, mends: (m.doing.mends ?? 0) + 1 };
          /* 그 초에 들은 말은 다음 초에 따진다 */ if (w.by) m.why = { by: w.by };
          return { acts, why: m.doing.what, ...(w.by ? { mind: m.t + 1 } : {}) };
        }
      }
    const own = m.doing?.id ? m.aims.find((a) => a.id === m.doing.id) : null,
      x = context(m),
      worth = (a) => {
        const p = part(a.part);
        return p?.worth ? p.worth(m, a.aim, x) : a.v;
      };
    let say;
    // 입으로 할 것 하나를 고른다. 손발이 하던 일은 그대로다
    const speak = () => {
      /* 물에 잠긴 입으로는 말을 못 한다 */ if (m.self.says || say || m.self.asleep || m.deep === 2) return;
      for (const p of P) {
        x.by(p.name);
        p.lips?.(m, x);
      }
      const q = x.Q.sort(order)[0];
      if (!q) return;
      const o = q.words(),
        r = o?.say !== undefined ? o : { say: o };
      say = r.say;
      const a = keep(m, q, r);
      if (a) a.lips = 1;
    };
    /* 들은 말에 대꾸할 것만 있고 하던 일을 따질 까닭은 없다 */ if (w.lips && m.doing && m.self.act && !w.done && !w.stuck && !w.soon && !w.by?.length) {
      speak();
      return { keep: 1, say, why: m.doing.what };
    }
    /* 새로 적힌 것이 있을 뿐이다(docs/MIND.md 4-0): 그것이 낀 일과 하던 일만 견준다. 새것이 낀 일이 맨 앞에 설 때만 바꾼다. 하던 일을 그렇게 견줄 수 없으면 온 후보를 센다 */ if (w.fresh && m.doing && m.self.act && !w.done && !w.stuck && !w.soon && !w.by?.length && !w.lips) {
      const next = m.next,
        q = context(m),
        acts = rest(m),
        at = acts.flatMap((o) => (o?.p ? [o.p] : [])),
        held = grasp(m, acts),
        flat = (a, b) => (a[0] - b[0]) * (a[0] - b[0]) + (a[2] - b[2]) * (a[2] - b[2]),
        /* 어디에 어떻게 있는 일이면 그 데와 자세 */ end = m.doing.acts.at(-1).act.do === 'rest' ? m.doing.acts.slice(m.self.act.i).reduce((e, { act: g }) => (g.do === 'go' && g.path ? { ...e, p: g.path.at(-1) } : g.do === 'pose' ? { p: g.at ?? e.p, pose: g.pose } : e), { p: m.self.p, pose: m.self.pose }) : null;
      q.only = { key: JSON.stringify(m.doing.key ?? {}), fresh: (s) => w.fresh.some((f) => (f.i !== undefined ? f.i === s.i : f.id !== undefined && f.id === s.id)), mine: (s) => (s.pose ? !!end && s.pose === end.pose && flat(s.p, end.p) < 0.36 : s.hand !== undefined ? held.includes(s.hand) : at.some((p) => flat(p, s.p) < 0.09)) };
      weigh(m, q, P.filter((p) => p.only));
      if (q.only.had) {
        if (C.lore) first(q.L, m);
        const seen = { t: m.t, L: q.L.sort(order), out: [], C, P, quick: 1, mused: q.mused };
        compared.set(m, seen);
        const n = seen.L[0]?.fresh ? ponder(m, q, seen.L[0], end) : 0;
        if (n > 0) {
          m.mull = m.t + n;
          m.next = next;
          return { keep: 1, why: m.doing.what };
        }
        /* 하던 일이 같은 까닭으로 견준 것에 들어 있을 때만 견줄 수 있다. 없으면 새것이 앞선 것인지 알 수 없으므로 하던 일을 잇는다 */ const o = spent(q.mused, m.doing) || seen.L.some((c) => !c.fresh && c.what === m.doing.what) ? pick(m, seen.L, seen, undefined, (c) => !c.fresh) : {};
        if (!o.acts || o.keep) m.next = next;
        return o.acts && !o.keep ? o : { keep: 1, why: m.doing.what };
      }
      m.next = next;
    }
    /* 뜻이 남아 있고 달라진 것이 없으면 다음 차례만 묻는다. 몸의 느낌이 달라졌거나 다른 갈래가 알린 것이 있으면 온 후보를 따진다. 대꾸를 기다리던 뜻은 말이 들린 초에 이어진다 */ if (own && !w.stuck && (w.done || w.by) && !w.by?.some((n) => n !== own.part)) {
      const v = worth(own);
      if (!(v > 0)) drop(m, own.id);
      else {
        const r = ask(m, own);
        if (done(r)) drop(m, own.id);
        else {
          say = r.say;
          /* 뜻을 이어 가는 동안에도 입은 따로 논다. 찾아간 사람 곁에 서서 말을 거는 것도 이때다 */ speak();
          if (r.acts?.length) r.acts = lighten(m, r.acts);
          if (r.acts?.length && !vain(m, r.acts) && !jammed(m, r.acts)) return take(m, { ...own, v }, { ...r, say, aim: r.aim ?? own.aim });
          keep(m, own, { ...r, aim: r.aim ?? own.aim });
          if (r.acts?.length) later(own, m.t, LATER);
        }
      }
    }
    m.next = null;
    weigh(m, x, P);
    /* 마친 일이 내다본 만큼 나아지게 했나. 못 미친 몫만큼은 안 된 것이다. 적고 나서 다시 따진다 */ if (w.done && !w.short && m.doing?.win && x.now0[m.doing.what] !== undefined) {
      const k = m.doing.what + JSON.stringify(m.doing.key),
        part = Math.round(100 * Math.max(0, Math.min(1, (x.now0[m.doing.what] - m.doing.mark) / m.doing.win))) / 100,
        was = m.tried[k]?.k ?? 0;
      m.tried = Object.fromEntries(Object.entries(m.tried).filter(([q, f]) => q !== k && odds(f, m.t) > 1.1));
      if (part > 0.05) m.tried[k] = { k: Math.round((was + 1) * part * 100) / 100, t: m.t };
      m.doing.win = 0;
      if (part > 0.05) {
        x.L.length = x.ideas.length = 0;
        weigh(m, x, P);
      }
    }
    /* 남아 있는 뜻도 저마다 지금의 값으로 견준다. 값이 다한 뜻은 잊는다 */ const line = () => {
      for (const a of [...m.aims]) {
        const v = worth(a);
        for (let i = x.L.length - 1; i >= 0; i--) if (x.L[i].part === a.part && same(x.L[i], a)) x.L.splice(i, 1);
        if (!(v > 0)) drop(m, a.id);
        /* 입으로만 하는 뜻은 손발의 일과 견주지 않는다 */ else if (!a.lips && (!a.wait || a.wait <= m.t)) x.L.push({ ...a, v, old: a, D: a.at ? (X.gap(m.self.p, a.at) * 1.25) / STROLL / 60 + 2 : 2, go: a.at, loss: (n) => v * n, plan: () => ask(m, a) });
      }
      if (C.lore) first(x.L, m);
      const seen = { t: m.t, L: x.L.sort(order), out: [], C, P, mused: x.mused };
      compared.set(m, seen);
      return seen;
    };
    let seen = line();
    const L = seen.L;
    speak();
    /* 하던 일의 지금 값. 뜻이 지워졌으면 할 까닭도 없다. 쉬는 것은 벌여 놓은 일이 아니므로, 쉴 까닭이 없어졌으면 그만둔다. 까닭이 있어 기다리는 쉼은 뜻(id)이나 줄(queue)로 적혀 있다 */ const now = m.doing?.acts[m.self.act?.i],
      idle = now?.act.do === 'rest' && !now.queue,
      /* 땅에 있던 것을 집었으면 그 일은 이제 손에 든 것으로 하는 일이다. 못 알아보면 앞서 견줄 때의 차례 수를 지금 것과 견주게 된다 */ held = now ? grasp(m, rest(m)) : [],
      mine = m.doing && (L.find((c) => same(c, m.doing)) ?? L.find((c) => c.what === m.doing.what && held.includes(c.key?.hand)) ?? /* 같은 까닭의 일이 이제 딴 것으로 하는 편이 나으면, 하던 일의 차례는 그 까닭의 차례다 */ L.find((c) => c.what === m.doing.what)),
      cur = w.done || !m.doing ? null : m.doing.id && !m.aims.some((a) => a.id === m.doing.id) ? 0 : (mine?.v ?? (idle || spent(x.mused, m.doing) ? 0 : m.doing.v));
    /* 하던 일이 남아 있으면 훨씬 나은 일일 때만 바꾼다 */ if (cur !== null && ((!L.length && (idle || cur > 0)) || (cur > 0 && same(L[0], m.doing)) || (L.length && (C.lore ? L[0].v <= cur : L[0].v < cur * 1.2 + (cur > 0 ? 4 : 0))))) return ((m.mull = null), { keep: 1, say, why: m.doing.what });
    const n = ponder(m, x, L[0], end);
    m.mull = null;
    if (n > 0 && cur !== null) {
      m.mull = m.t + n;
      return { keep: 1, say, why: m.doing.what };
    }
    /* 나서려던 것이 안 되면, 앞서 안 떠올린 것까지 다시 떠올린다 */ let o = pick(m, L, seen, say, undefined, n, x.mused.L.length < x.mused.all);
    for (let k = 1; o.more && k <= TRIES; k++) {
      x.L.length = x.ideas.length = 0;
      weigh(m, x, P);
      seen = line();
      o = pick(m, seen.L, seen, o.say, undefined, n, k < TRIES);
    }
    if (o.acts) return o;
    say = o.say;
    m.doing = { what: '쉼', key: {}, v: 0, acts: [{ act: { do: 'rest' }, for: 300 }], t: m.t };
    return { acts: m.doing.acts, say, why: '쉼' };
  };
  return {
    parts: P,
    // 스스로 떠올릴 때는 뜻마다 있고, 몸에는 가장 이른 것 하나를 넘긴다
    judge: (m) => {
      const r = choose(m);
      /* 말하지 못한 채 남은 입의 뜻은 곧 다시 떠올린다 */ for (const a of m.aims) if (a.lips && !a.when && !a.wait) a.when = m.t + 2;
      const T = [r.mind, ...m.aims.flatMap((a) => [a.when, a.wait]), /* 접어 둔 일을 다시 해 볼 때 */ ...m.fails.map((f) => (f.do === 'aim' || f.do === 'haul') && f.sour && f.t + f.sour), /* 접은 길이 풀릴 때 */ ...opens(m), m.next, m.mull].filter((t) => t && t > m.t);
      return { ...r, ...(m.doing?.id ? { tag: m.doing.id } : {}), mind: T.length ? Math.min(...T) : null };
    },
  };
};
