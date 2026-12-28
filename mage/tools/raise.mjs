// 겪어 재기: 이 땅에 있는 것들을 빈 땅에 놓아 보고, 곁에서 지켜본 사람의 눈과 몸으로 달라지는 것을 적는다 (docs/MIND.md 4-2)
//   node tools/raise.mjs <땅> [몫/모두] [이름,이름 …] [body]   → run/raise/<땅>-<몫>.json. body 는 몸에 대는 줄만
//   node tools/raise.mjs <땅> again [갈래] [body]   지금 engine/test/lived.json 이 겪은 것들을 지금 법칙으로 다시 겪어 거기에 넣는다. 잰 때의 법칙 지문도 함께 적는다(engine/test/stamp.js)
// 무엇을 무엇에 댈지 사람이 고르지 않는다. 같은 재질과 비슷한 크기로 묶고, 묶음마다 처음 모습마다 모두 댄다
// 재질의 숫자는 묶을 때만 쓰고, 적는 것은 모두 지각이 준 값이다
import { world, man, rest } from '../engine/test/kit.js';
import { wild, ground } from '../engine/test/kit4.js';
import { load } from '../engine/0-land/load.js';
import { boxOf, bounds } from '../engine/0-kernel/shape.js';
import { stamp } from '../engine/test/stamp.js';
const HOUR = 3600,
  FAR = 6;
// 하루의 어느 때, 어떤 하늘
const SKIES = { 낮: [null, 11], 비: ['비', 11], 밤: [null, 22] };
export const make = (land, only) => {
  const { known: K, truth: B } = load(land),
    size = (n) => {
      const k = K.kinds[n];
      if (k.flows || !k.parts) return { r: 0.05, h: 0.05 };
      const b = bounds(k.parts.map(boxOf));
      return { r: Math.max(b.hi[0] - b.lo[0], b.hi[2] - b.lo[2]) / 2, x: (b.hi[0] - b.lo[0]) / 2, z: (b.hi[2] - b.lo[2]) / 2, h: b.hi[1], lo: b.lo[1] };
    };
  // 같은 재질과 비슷한 크기(두 배마다)와 속이 비었나로 묶고, 묶음마다 하나로 겪는다
  const groups = () => {
    const G = new Map();
    for (const n of only ?? Object.keys(K.kinds)) {
      const k = K.kinds[n],
        key = [k.mat, k.flows ? 'f' : Math.round(Math.log2(Math.max(0.02, size(n).r))), k.holds ? 'o' : '', ...(k.see ?? [])].join(' ');
      (G.get(key) ?? G.set(key, []).get(key)).push(n);
    }
    return [...G].map(([key, L]) => ({ key, like: L[0], all: L }));
  };
  // 한 판. A 바탕, B 곁(없으면 홀로). put 어떻게 놓나 { gap | over | in }, 처음 모습 { wet, burnt, lit }
  // 돌려주는 것: 바탕의 모습이 달라진 때 [[초, { … }], …], 몸이면 느낌
  const trial = ({ a, b, put = {}, sky = '낮', sec = 2 * HOUR, away, step = 60, pose, does }) => {
    const [air, hour] = SKIES[sky],
      F = [],
      S = [],
      at = (o, p) => {
        F.push({ kind: o.like, ...(o.n ? { n: o.n } : {}), at: { p } });
        S.push({ s: { ...(o.wet ? { wet: o.wet } : {}), ...(o.burnt ? { burnt: o.burnt } : {}) } });
      },
      me = a.like === 'me',
      ra = me ? { r: 0.2, h: 1.7 } : size(a.like);
    /* 그 위에 누울 때는 긴 쪽으로 눕는다. 사람은 제가 보는 쪽으로 눕는다 */ const L = me && put.under ? size(b.like) : null,
      dir = me ? (L && L.z > L.x ? [0, 1] : [1, 0]) : [0, -1];
    if (!me) at(a, [0, 0, 0]);
    const spot = () => {
      const rb = size(b.like);
      if (put.over) return [0, ra.h + 0.01, 0];
      /* 몸이 그 위에 앉거나 눕는다. 몸이 먼저 거기 있으므로 물건은 밑에 놓인다 */ if (put.under) return [0, 0, 0];
      return [(ra.x ?? ra.r) + (rb.x ?? rb.r) + put.gap, 0, 0];
    };
    if (b) at(b, spot());
    const eye = me ? [0, 0, 0] : [0, 0, 2.4],
      w = world([man(1, eye, { dir, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, ...a.body, sore: undefined } })], F, { 1: [[...(does ?? []), ...(pose ? [{ act: { do: 'pose', pose, ...(put.under ? { at: [0, size(b.like).h, 0] } : {}) } }] : []), rest(1e7)]] }, { look: 1, ground: ground(), think: () => 0, more: wild(air, { kinds: K.kinds, truth: B.kinds, top: { first: S, start: hour * HOUR, turns: B.turns, why: { ...B.why } } }) }),
      { own, sub } = w.bench,
      T = own.things.read,
      I = T.all().filter((o) => o.kind !== '사람').map((o) => o.k),
      t0 = own.time.read.now();
    /* 배긴 몸에서 시작해야 무엇에서 풀리는지 겪는다 */ if (me && a.body?.sore) sub.submit([['bodies.need', w.k(1), { sore: a.body.sore }]], 0);
    [me ? null : a, b].filter(Boolean).forEach((o, i) => {
      if (o.lit) own.fire.do.light({ k: I[me && !i ? 0 : i], t: t0 });
    });
    const out = [];
    let was = '',
      busy = 0;
    const note = () => {
      const s = w.bench.sense.round(w.k(1)),
        n = w.bench.sense.near(w.k(1)),
        /* 달라져 딴것이 되었으면 그 자리에 있는 것이 그것이다 */ o = me ? null : (s.things.find((x) => (x.i !== undefined ? x.i === 0 && x.like === undefined : x.like === a.like && Math.abs(x.p[0]) < 0.5)) ?? s.things.find((x) => x.i === undefined && !(b && x.like === b.like) && Math.abs(x.p[0]) < 0.3 && Math.abs(x.p[2]) < 0.3)),
        /* 가려서 안 보이는 것은 없어진 것이 아니다. 앞에 본 대로 둔다 */ hid = !me && !o && T.of(I[0]),
        l = me ? { ...n.self.g, wet: n.self.wet, sick: n.self.sick, sleeps: n.self.asleep, hurt: Object.values(n.self.wounds).reduce((u, v) => u + v, 0) } : o ? { ...(o.look ?? {}), ...(o.like !== undefined && o.like !== a.like ? { as: o.like } : {}) } : hid ? (out.at(-1)?.[1] ?? {}) : { gone: 1 },
        k = JSON.stringify(l);
      if (k !== was) out.push([own.time.read.now() - t0, l]);
      was = k;
      return !!l.gone;
    };
    note();
    for (let t = 0; t < sec; t += step) {
      if (away === t && b && T.of(I.at(-1))) {
        const o = T.of(I.at(-1));
        sub.submit([['things.move', o.k, o.n, o.at, { p: [FAR, 0, 0], q: [0, 0, 0, 1] }]], 0);
      }
      w.run(step);
      const u = me && w.did(1).find((d) => d.do === 'gulp');
      /* 못 삼켰으면 삼킨 것이 아니다 */ if (u && !u.no && u.n > 0) busy = u.sec;
      if (note()) break;
    }
    if (busy) out.sec = busy;
    return out;
  };
  // 두 판을 견준다. alone 홀로, near 곁에 두었을 때. 홀로일 때와 다른 만큼만 적는다
  // 갑자기 바뀌는 값(lit steam gone)은 달라지기까지의 초로, 이어진 값은 한 시간에 얼마씩인지로
  const JUMP = ['lit', 'steam', 'gone'];
  const series = (r, n) => r.map(([t, l]) => [t, l[n] ?? 0]);
  const valueAt = (S, t) => {
    let v = S[0][1];
    for (const [q, x] of S) {
      if (q > t) break;
      v = x;
    }
    return v;
  };
  const tell = (alone, near, sec, from = 0) => {
    const L = [],
      names = new Set([...(alone ?? []), ...near].flatMap(([, l]) => Object.keys(l)).filter((n) => n !== 'as' && n !== 'in'));
    for (const n of [...names].sort()) {
      const A = alone && series(alone, n),
        N = series(near, n);
      if (JUMP.includes(n)) {
        /* 처음으로 홀로와 달라진 때와 그 값, 그대로 간 동안 */ const T = [...new Set([...N, ...(A ?? [])].map(([t]) => t))].filter((t) => t >= from).sort((a, b) => a - b),
          v0 = valueAt(N, from),
          t1 = T.find((t) => (A ? valueAt(N, t) !== valueAt(A, t) : valueAt(N, t) !== v0));
        if (t1 === undefined) continue;
        const to = valueAt(N, t1),
          t2 = T.find((t) => t > t1 && valueAt(N, t) !== to);
        L.push({ what: n, to, ...(A ? { else: valueAt(A, t1) } : {}), after: t1 - from, stays: (t2 ?? sec) - t1, ...(t2 === undefined ? { open: 1 } : {}) });
      } else {
        const end = Math.min(N.at(-1)[0] > from ? sec : sec, near.find(([t, l]) => t > from && l.gone)?.[0] ?? sec),
          H = (end - from) / HOUR,
          d = (S) => (valueAt(S, end) - valueAt(S, from)) / H,
          r = d(N) - (A ? d(A) : 0);
        if (Math.abs(r) > 1e-9) L.push({ what: n, rate: Math.round(r * 1000) / 1000, for: end - from });
      }
    }
    return L;
  };
  // 손으로 되나: 쥐어 보고, 흐르는 것이면 속 빈 것에 떠 본다. { got 손에 든 것, kept 그릇에 남은 몫, later 반 시간 뒤 }
  /* 쥐는 데는 한 점이 아니다. 가운데가 비었으면 바닥이나 테두리를 쥔다 */ const hand = (a, b) => (b ? palm(a, b) : ([0.5, 0.1, 0.95].map((v) => palm(a, null, v)).find((r) => r.got) ?? { got: 0 }));
  const palm = (a, b, at = 0.5) => {
    const IN = (x, z) => x > 0.5 && x < 1.5 && Math.abs(z) < 1,
      g = ground((x, z) => (b && IN(x, z) ? -40 : 0), (x, z) => (b && IN(x, z) ? 35 : 0)),
      like = a.like;
    /* 뜨는 것은 고인 데서 뜬다 */ if (b) {
      g.wet = g.water.map((v) => (v > 0 ? like : null));
      g.soil = g.water.map((v) => (v > 0 ? '뻘' : '흙'));
      g.rain = like;
    }
    const F = b ? [{ kind: b.like, at: { p: [-0.5, 0, 0] } }] : [{ kind: like, ...(a.n ? { n: a.n } : {}), at: { p: [0.5, 0, 0] } }],
      w = world([man(1, [0, 0, 0], { dir: [1, 0], body: { gut: 0 } })], F, { 1: [b ? [{ act: { do: 'join', how: 'lay', what: { p: [0.75, -0.05, 0.25], like }, to: { in: { p: [-0.5, 0, 0], like: b.like } } }, for: 60 }, rest(1e7)] : [{ act: { do: 'join', how: 'grip', what: { p: [0.5, size(like).h * at, 0], like }, n: 1 }, for: 30 }, rest(1e7)]] }, { ground: g, more: wild(null, { kinds: K.kinds, truth: B.kinds, top: { start: 11 * HOUR, turns: B.turns, why: { ...B.why } }, ground: { soils: { 흙: { in: 7, hold: 24, film: 0.6 }, 뻘: { in: 0, hold: 5, film: 0.6 } } } }) }),
      T = w.bench.own.things.read,
      inn = () => (b ? T.in(T.all().find((o) => o.kind === b.like).k).reduce((s, o) => s + (o.kind === like ? o.n : 0), 0) : 0);
    w.run(60);
    const h = w.bench.sense.near(w.k(1)).self,
      now = inn();
    if (b) w.run(1800);
    return b ? { kept: Math.round(now * 10) / 10, later: now ? Math.round((inn() / now) * 100) / 100 : 0 } : { got: h.hands.length ? 1 : 0 };
  };
  return { K, B, size, groups, trial, tell, hand };
};
// 겪을 모습들: 비를 맞혀 보고, 불가에 두어 보아 정말 그렇게 되는 것만 그 모습으로도 겪는다
export const states = (R) => {
  const G = R.groups(),
    L = G.map((g) => ({ g: g.key, like: g.like, ...(R.K.kinds[g.like].flows ? { n: 2 } : {}) })),
    ember = R.K.kinds[Object.keys(R.K.kinds)[0]] && R.B.embers.map((e) => R.K.first[e.of].kind)[0],
    coal = { like: ember, burnt: 0.8, lit: 1 },
    out = [];
  for (const o of L) {
    out.push({ ...o, as: 'dry' });
    if (o.n) out.push({ ...o, n: 0.4, as: 'few' }, { ...o, n: 8, as: 'much' });
    const rained = R.trial({ a: o, sky: '비', sec: HOUR }).at(-1)[1];
    if ((rained.wet ?? 0) > 0.1) out.push({ ...o, wet: 1, as: 'wet' });
    const hot = R.trial({ a: o, b: coal, put: { gap: 0 }, sec: HOUR });
    if (hot.some(([, l]) => l.lit > 1)) {
      out.push({ ...o, lit: 1, as: 'flame' });
      const own = R.trial({ a: { ...o, lit: 1 }, sec: 4 * HOUR }).find(([, l]) => l.lit === 1);
      if (own) out.push({ ...o, lit: 1, burnt: own[1].burnt ?? 0.8, as: 'coal' });
    }
  }
  return out;
};
const /* 덮어 두고 걷어 보기까지(초) */ LONG = 6 * HOUR,
  /* 몸에 댈 때: 곁에 앉기 · 그 위에 눕기 · 덮고 눕기 */ BODY = { hunger: 50, thirst: 50, tired: 50, sleepy: 60, cold: 40, sore: 40 };
// 다시 겪어 넣기. 몸의 줄만 다시 쟀으면 물건끼리의 줄은 앞의 것과 앞의 지문을 그대로 둔다
const again = async (land, ways, bodyOnly) => {
  const fs = await import('node:fs'),
    { spawn } = await import('node:child_process'),
    F = new URL('../engine/test/lived.json', import.meta.url),
    old = JSON.parse(fs.readFileSync(F, 'utf8')),
    likes = [...new Set(old.look.map((l) => l.like))],
    law = stamp(land, likes),
    N = Array.from({ length: ways }, (_, i) => i),
    ends = await Promise.all(N.map((i) => new Promise((go) => spawn(process.execPath, [new URL(import.meta.url).pathname, land, `${i}/${ways}`, likes.join(), ...(bodyOnly ? ['body'] : [])], { stdio: ['ignore', 'inherit', 'inherit'] }).on('close', go))));
  if (ends.some((c) => c !== 0)) throw new Error('겪다가 멈춘 갈래가 있다. 아무것도 넣지 않았다');
  const L = N.map((i) => JSON.parse(fs.readFileSync(new URL(`../run/raise/${land}-toy-${i}.json`, import.meta.url), 'utf8'))),
    /* 갈래로 나눠 겪어도 하나로 겪은 것과 차례가 같게 */ all = (k, by) => L.flatMap((o) => o[k]).sort((a, b) => (a[by] ?? 1e9) - (b[by] ?? 1e9)),
    same = JSON.stringify(L[0].look) === JSON.stringify(old.look);
  if (bodyOnly && !same) throw new Error('겪은 것들의 처음 모습이 달라졌다. body 를 빼고 모두 다시 재야 한다');
  const out = { look: L[0].look, things: bodyOnly ? old.things : all('things', 'a'), body: all('body', 'b'), hands: bodyOnly ? old.hands : all('hands', 'a'), law: { things: bodyOnly ? old.law?.things : law, body: law } };
  fs.writeFileSync(F, JSON.stringify(out));
  for (const k of ['look', 'things', 'body', 'hands']) {
    const A = new Set(old[k].map((r) => JSON.stringify(r))),
      B = new Set(out[k].map((r) => JSON.stringify(r)));
    console.log(k, old[k].length, '→', out[k].length, '줄 · 달라졌거나 새로 생긴 줄', [...B].filter((r) => !A.has(r)).length, '· 없어진 줄', [...A].filter((r) => !B.has(r)).length);
  }
};
if (process.argv[1]?.endsWith('raise.mjs') && process.argv[3] === 'again') await again(process.argv[2], +(process.argv.slice(4).find((x) => +x > 0) ?? 2), process.argv.includes('body'));
else if (process.argv[1]?.endsWith('raise.mjs')) {
  const land = process.argv[2] ?? 'brook',
    [part, all] = (process.argv[3] ?? '0/1').split('/').map(Number),
    only = process.argv[4]?.split(','),
    /* 몸에 대는 줄만 다시 잰다 */ bodyOnly = process.argv[5] === 'body',
    R = make(land, only),
    S = states(R),
    things = [],
    body = [],
    hands = [],
    t0 = Date.now(),
    mine = (i) => i % all === part;
  console.error(S.length, '모습');
  const alone = new Map(),
    base = (o, sec) => {
      const k = JSON.stringify([o, sec]);
      return alone.get(k) ?? alone.set(k, R.trial({ ...o, sec })).get(k);
    };
  // 처음 모습. 마음은 이것에 가장 닮은 것을 찾는다
  const look = S.map((a) => ({ ...base({ a, sky: '낮' }, HOUR)[0][1], g: a.g, like: a.like })),
    kindOf = new Map(R.groups().flatMap((g) => g.all.map((n) => [n, g.key]))),
    /* 지금 모습이 겪은 것들 가운데 무엇에 가장 가까운가 */ nearest = (l, a) => {
      if (l.gone) return -1;
      const g = kindOf.get(l.as ?? a.like),
        far = (q) => Math.abs((q.wet ?? 0) - (l.wet ?? 0)) + 2 * Math.abs((q.lit ?? 0) - (l.lit ?? 0)) + Math.abs((q.burnt ?? 0) - (l.burnt ?? 0)) + 0.1 * Math.abs((q.n ?? 1) - (l.n ?? 1)),
        L = look.map((q, i) => [q.g === g ? far(q) : Infinity, i]).sort((x, y) => x[0] - y[0]);
      return L[0][0] < Infinity ? L[0][1] : -1;
    },
    /* 거쳐 간 모습들 [[초, 무엇], …]. 처음 것은 뺀다. 거기서 저절로 이어지는 것은 그 모습의 줄이 말한다 */ then = (T, a, i) => {
      const L = [];
      for (const [t, l] of T) {
        const j = nearest(l, a);
        if (j >= 0 && j !== (L.at(-1)?.[1] ?? i)) L.push([t, j]);
      }
      return L.length ? { then: L } : {};
    };
  S.forEach((a, i) => {
    if (!mine(i)) return;
    if (!bodyOnly) for (const sky of ['낮', '비']) {
      const l = R.tell(sky === '낮' ? null : base({ a, sky: '낮' }, 2 * HOUR), base({ a, sky }, 2 * HOUR), 2 * HOUR);
      if (l.length) things.push({ a: i, sky, l, ...then(base({ a, sky }, 2 * HOUR), a, i) });
    }
    if (!bodyOnly) S.forEach((b, j) => {
      const one = (put) => {
        const T = R.trial({ a, b, put, sec: HOUR }),
          l = R.tell(base({ a, sky: '낮' }, HOUR), T, HOUR);
        if (!l.length) return 0;
        /* 빛이 사라졌으면 한참 뒤에 걷어 본다. 묻힌 것인지 꺼진 것인지는 걷어 봐야 안다 */ const hid = a.lit && !b.lit && l.some((x) => x.what === 'lit' && x.to === 0) ? R.trial({ a, b, put, sec: LONG + 600, away: LONG, step: 300 }).at(-1)[1] : null;
        things.push({ a: i, b: j, put, l, ...then(T, a, i), ...(hid?.lit ? { back: { lit: hid.lit, at: LONG } } : {}) });
        return 1;
      };
      /* 맞닿아도 아무 일이 없으면 떨어뜨려 볼 것도 없다. 있으면 아무 일이 없는 데까지 두 배씩 떨어뜨린다 */ if (one({ gap: 0 })) for (let gap = 0.15; gap < 5 && one({ gap: Math.round(gap * 100) / 100 }); gap *= 2);
      if (!R.K.kinds[a.like].flows) one({ over: 1 });
      if (R.K.kinds[a.like].flows && !R.K.kinds[b.like].flows) {
        const h = R.hand(a, b);
        if (h.kept > 0) hands.push({ a: i, in: j, ...h });
      }
    });
    if (!bodyOnly) hands.push({ a: i, ...R.hand(a) });
    // 내 몸에 대 본다. 삼키기 · 곁에 앉기 · 그 위에 눕기 · 덮고 눕기
    const me = { like: 'me', body: BODY },
      put = (o, x, sec) => {
        const T = R.trial({ a: me, b: a, ...o, sec });
        if (o.does && !T.sec) return 0;
        const
          l = R.tell(base({ a: me, pose: o.pose, sky: o.sky }, sec), T, sec);
        if (l.length) body.push({ b: i, ...x, ...(T.sec ? { sec: T.sec } : {}), l });
        return l.length;
      },
      hot = 0.02,
      flows = R.K.kinds[a.like].flows,
      p = [R.size(a.like).r + 0.3, hot, 0];
    put({ pose: 'stand', sky: '낮', put: { gap: 0.1 }, does: flows ? [{ act: { do: 'gulp', what: { p, like: a.like }, n: 0.5 } }] : [{ act: { do: 'join', how: 'grip', what: { p, like: a.like }, n: 1 } }, { act: { do: 'gulp', what: { hand: 0, like: a.like }, n: 1 } }] }, { do: 'gulp', n: flows ? 0.5 : 1 }, 4 * HOUR);
    for (let gap = 0.4; gap < 7 && put({ pose: 'sit', sky: '밤', put: { gap } }, { gap }, HOUR); gap *= 2);
    if (!flows) {
      put({ pose: 'lie', sky: '밤', put: { under: 1 } }, { under: 1 }, 4 * HOUR);
      put({ pose: 'lie', sky: '밤', put: { over: 1 } }, { over: 1 }, 4 * HOUR);
    }
    console.error(i, a.g, a.as, things.length, body.length, Math.round((Date.now() - t0) / 1000) + '초');
  });
  /* 아무것도 없을 때의 몸 */ if (part === 0)
    for (const pose of ['stand', 'sit', 'lie'])
      for (const sky of ['낮', '밤', '비']) {
        const o = { a: { like: 'me', body: BODY }, pose, sky },
          /* 누우면 얼마 뒤에 잠들어 얼마나 자나 */ Z = pose === 'lie' ? R.trial({ ...o, sec: 14 * HOUR }).map(([t, l]) => [t, l.sleeps]) : [],
          a = Z.find(([, s]) => s)?.[0],
          e = Z.find(([t, s]) => t > a && !s)?.[0];
        body.push({ pose, sky, l: R.tell(null, R.trial({ ...o, sec: 2 * HOUR }), 2 * HOUR), ...(a === undefined ? {} : { sleep: [a, (e ?? 14 * HOUR) - a] }) });
      }
  /* 뱃속의 것을 내놓는다 */ if (part === 0) {
    /* 하루를 두어 뱃속에 쌓이게 한 뒤에 */ const o = { a: { like: 'me', body: { ...BODY, thirst: 5, hunger: 5 } }, step: 300 },
      wait = { act: { do: 'rest' }, for: 12 * HOUR },
      l = R.tell(R.trial({ ...o, sec: 13 * HOUR, does: [wait] }), R.trial({ ...o, sec: 13 * HOUR, does: [wait, { act: { do: 'part', how: 'drop', what: { gut: 1 } } }] }), 13 * HOUR, 12 * HOUR - 300);
    body.push({ do: 'part', l });
  }
  const fs = await import('node:fs');
  fs.mkdirSync(new URL('../run/raise/', import.meta.url), { recursive: true });
  fs.writeFileSync(new URL(`../run/raise/${land}${only ? '-toy' : ''}-${part}.json`, import.meta.url), JSON.stringify({ look, things, body, hands }));
  console.log(things.length, body.length, hands.length, '줄', Math.round((Date.now() - t0) / 1000) + '초');
}
