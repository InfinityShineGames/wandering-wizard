// 겪어 재기: 이 땅에 있는 것들을 빈 땅에 놓아 보고, 곁에서 지켜본 사람의 눈과 몸으로 달라지는 것을 적는다 (docs/MIND.md 4-2)
//   node tools/raise.mjs <땅> again [갈래] [N번] [N초]   engine/test/lived.json 이 겪던 것들을 지금 법칙으로 다시 겪어 거기에 넣는다. 갈래를 안 대면 이 기계의 코어만큼 나눠 돈다
//   node tools/raise.mjs <땅> all [갈래] [N번] [N초]     그 땅의 모두를 겪어 engine/0-land/<땅>/lived.json 에 넣는다. 오래 걸린다
//   모두를 한 번씩 겪으면 곧바로 써 넣고(바로 쓸 수 있다), 하늘과 몸과 우연을 바꿔 N번까지 겪으며 고쳐 넣는다. 안 대면 세 번. 고르게 난 것은 더 안 겪는다
//   끊겨도 겪은 몫은 run/raise 에 남고, 다시 부르면 이어서 한다. N초만 하고 멈출 수도 있다. 법칙이나 재는 길이 바뀌면 남은 것을 안 쓰고 처음부터 한다
//   node tools/raise.mjs <땅> again 것=마,돌   그 몇 가지만 겪어 run/raise/<땅>-few.json 에 쓴다. 도구가 도는지 볼 때
//   node tools/raise.mjs rooms again 것=판돌,물 [몸=아이]   장면 방(rooms/things.js)의 것을 겪는다. 몸을 대면 그 몸(rooms/people.js)으로 겪는다. 엮어 넣는 것은 rooms/gather.mjs
//   겪은 때의 법칙 지문도 함께 적는다(engine/test/stamp.js)
// 무엇을 무엇에 댈지, 어떤 모습이 있는지, 어떤 하늘이 있는지를 사람이 고르지 않는다. 땅의 하늘을 여러 날 살고, 그 하늘 아래 젖고 타고 썩어 본 것을 묶음마다 서로 댄다
// 한 번에 한 가지로 나지 않는 일은 하늘과 몸과 우연을 바꿔 여러 번 겪어, 고르게 난 만큼과 몇 번 겪었는지(runs)를 적는다. 겪은 대로 적으므로 틀리게 알 수도 있다
// 재질의 숫자는 묶을 때만 쓰고, 적는 것은 모두 지각이 준 값이다
import { world, man, rest } from '../engine/test/kit.js';
import { wild, ground } from '../engine/test/kit4.js';
import { load as open } from '../engine/0-land/load.js';
import { roomland } from '../rooms/things.js';
import { BODY as FOLK } from '../rooms/people.js';
import { boxOf, bounds } from '../engine/0-kernel/shape.js';
import { changed, likesOf, stamp } from '../engine/test/stamp.js';
import { pains } from '../engine/0-kernel/harm.js';
import { clock, felt as drowse } from '../engine/0-kernel/sleep.js';
import { apart, many, NOTCH, rough, skiesOf, weigh } from '../engine/2-mind/lore.js';
/* 땅의 이름이 rooms 이면 장면 방의 물건까지 있는 땅이다 */ const load = (land) => (land === 'rooms' ? roomland() : open(land));
const HOUR = 3600,
  DAY = 24 * HOUR,
  NIGHT = 14 * HOUR,
  FAR = 6,
  /* 불 곁에 두어 볼 때 겉에서 겉까지(m). 이만큼이면 숯 하나로 속까지 익고, 이 다섯 배면 날것 그대로다 */ BY = 0.04,
  /* 한 가지에서 겪어 볼 모습의 수: 가장 다른 것부터, 두 눈금 남짓은 달라야. 그 가운데 서로 대어 보는 것은 한 칸이 통째로 다른 것까지. 넓힐수록 잘 알고 오래 걸린다. 잠정 */ LOOKS = [10, 2.5 * NOTCH],
  MEETS = [5, 4 * NOTCH],
  /* 덮어 두고 걷어 보기까지 · 삼킨 뒤, 떠난 뒤 지켜보는 동안(초) */ LONG = 6 * HOUR,
  /* 이만큼은 달라져야 느낀다 */ FEEL = 1,
  /* 몸에 댈 때 쓰는 몸: 모두 어중간하게 아쉽다 */ BODY = { hunger: 50, thirst: 50, tired: 50, sleepy: 60, cold: 40, sore: 40 },
  /* 하루를 깨어 있던 저녁의 몸. 열여섯 시간 깨어 있으면 졸음이 이만큼 쌓인다(0-kernel/sleep.js 의 빠르기로) */ EVE = { hunger: 25, thirst: 25, tired: 60, sleepy: 70, cold: 30, sore: 30 },
  /* 입어 보는 시간의 수: 적어도, 한 판에 많아야 */ WORN = [24, 120],
  /* 하늘을 사는 판의 수와 날 */ LIVES = 4,
  DAYS = 6,
  /* 하늘을 이미 살아 본 땅이면 반나절씩 이만큼만 산다: 겪을 때의 하늘을 고르고 그 몸의 느낌을 재는 데만 쓴다 */ HALVES = 8,
  /* 겪은 하늘을 이만큼 안쪽으로 줄인다 */ FEW = 8,
  POSES = ['stand', 'sit', 'lie', 'go'],
  /* 잠겨 보는 깊이(m). 두 배씩, 키를 넘을 때까지 */ DEPTHS = [0.1, 0.2, 0.4, 0.8, 1.6],
  /* 맞아 보는 빠르기(m/s). 걷는 것부터 두 배씩 · 이만큼 앞에서 온다(m) */ SPEEDS = [1, 2, 4, 8, 16],
  RUNUP = 0.5;
/* 두 시간 내내 오간다 */ const WALK = Array.from({ length: 900 }, (_, i) => ({ act: { do: 'go', path: [[i % 2 ? -6 : 6, 0, 0]] } }));
export { BODY, EVE, POSES };
const r3 = (v) => Math.round(v * 1000) / 1000;
// 몸이 느끼는 것 모두. 한 번의 느낌은 여덟 칸으로 어림하지만, 물려받는 것은 수없이 겪어 고르게 난 값이라 칸보다 곱다. 그 고른 값을 칸에 넣기 앞의 느낌에서 바로 읽는다
const feel = (w, k) => {
  const b = w.bench.own.bodies.read.of(k),
    t = w.bench.own.time.read.now();
  return { ...w.bench.from.feels.of(k), sleepy: drowse(b.g.sleepy, clock(b.key, (t % DAY) / HOUR, b.sun)), wet: w.bench.own.things.read.of(k).s.wet ?? 0, sick: b.sick, sleeps: b.asleep, hurt: pains(b) };
};
// 누우면 얼마 뒤에 잠들어 얼마나 자나 [초, 초]
const nap = (T) => {
  const a = T.find(([, l]) => l.sleeps)?.[0],
    e = T.find(([t, l]) => t > a && !l.sleeps)?.[0];
  return a === undefined ? {} : { sleep: [a, (e ?? NIGHT) - a] };
};
export const make = (land, only, /* 겪는 몸. 안 대면 다 자란 여느 몸 */ folk = {}) => {
  const { known: K, truth: B } = load(land),
    size = (n) => {
      const k = K.kinds[n];
      if (k.flows || !k.parts) return { r: 0.05, h: 0.05 };
      const b = bounds(k.parts.map(boxOf));
      return { r: Math.max(b.hi[0] - b.lo[0], b.hi[2] - b.lo[2]) / 2, x: (b.hi[0] - b.lo[0]) / 2, z: (b.hi[2] - b.lo[2]) / 2, h: b.hi[1], lo: b.lo[1] };
    };
  /* 겪는 몸은 그 땅 사람들이 입고 사는 것을 입는다. 맨몸으로 산 사람은 없다 */ const WEAR = (B.people?.[0]?.clad ?? []).map(({ kind, n, s }) => ({ kind, ...(n ? { n } : {}), ...(s ? { s } : {}) }));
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
  // 고인 데. 곁의 웅덩이(d 없음)이거나, 몸이 그 깊이만큼 들어가 있는 넓은 물(d)
  const PIT = (x, z) => x > 0.5 && x < 1.5 && Math.abs(z) < 1,
    POOL = (x, z) => Math.abs(x) < 3 && Math.abs(z) < 3,
    IN = [0.75, -0.05, 0.25],
    pond = (like, d) => {
      const at = d ? POOL : PIT,
        g = ground((x, z) => (like && at(x, z) ? -(d ? Math.round(d * 100) + 5 : 40) : 0), (x, z) => (like && at(x, z) ? (d ? Math.round(d * 100) : 35) : 0));
      if (!like) return g;
      g.wet = g.water.map((v) => (v > 0 ? like : null));
      g.soil = g.water.map((v) => (v > 0 ? '뻘' : '흙'));
      return { ...g, rain: like };
    },
    SOILS = { 흙: { in: 7, hold: 24, film: 0.6 }, 뻘: { in: 0, hold: 5, film: 0.6 } },
    /* 아직 하늘을 모를 때의 하늘: 바람 없는 맑은 한낮 */ STILL = { t: 11 * HOUR, seed: 1 };
  const wilds = (air, first, pool) => wild(null, { kinds: K.kinds, truth: B.kinds, ...(pool ? { ground: { soils: SOILS } } : {}), top: { first, start: air.t, turns: B.turns, why: { ...B.why }, ...(air.S ? { sky: B.sky } : {}) } });
  // 한 판. A 바탕(몸이면 { like: 'me', body, hurt }), B 곁(없으면 홀로) { like, n, s 속, fire 붙은 불 }. put 어떻게 놓나 { gap | over | under | hand 쥘 데 }
  // pool 고인 것 · deep 몸이 그만큼 들어가 있다 · air 그때의 하늘 { t, S, seed } · leave 이만큼 뒤에 떨어뜨린다
  // 돌려주는 것: 바탕의 모습이 달라진 때 [[초, { 모습 }, { s 그때의 속, fire 그때의 불 }], …], 몸이면 느낌. sec 삼키는 데 든 초, away 곁의 것이 옮겨지기 앞까지의 초, no 하려던 몸짓이 안 됨, end 끝의 속, dim 어두워 안 보임
  const trial = ({ a, b, put = {}, pool, deep, air = STILL, sec = 2 * HOUR, leave, step = 60, fine, pose, does }) => {
    const F = [],
      S = [],
      at = (o, p) => {
        F.push({ kind: o.like, ...(o.n ? { n: o.n } : {}), at: { p } });
        S.push({ s: { ...o.s } });
      },
      me = a.like === 'me',
      ra = me ? { r: 0.2, h: 1.7 } : size(a.like);
    /* 덮을 때는 쥐고 누워서 제 위에 놓는다. 못 쥐면 못 덮는다 */ if (me && put.over) does = [{ act: { do: 'join', how: 'grip', what: { p: put.hand, like: b.like }, n: 1 } }];
    /* 그 위에 누울 때는 긴 쪽으로 눕는다. 사람은 제가 보는 쪽으로 눕는다 */ const L = me && put.under ? size(b.like) : null,
      dir = me ? (L && L.z > L.x ? [0, 1] : [1, 0]) : [0, -1];
    if (!me) at(a, [0, 0, 0]);
    const spot = () => {
        const rb = size(b.like);
        if (put.over && !me) return [0, ra.h + 0.01, 0];
        /* 몸이 그 위에 앉거나 눕는다. 몸이 먼저 거기 있으므로 물건은 밑에 놓인다 */ if (put.under) return [0, 0, 0];
        return [(ra.x ?? ra.r) + (rb.x ?? rb.r) + (put.gap ?? (put.hit ? RUNUP : 0.1)), 0, 0];
      },
      /* 입을 것은 입어 본다. 견줄 것은 맨몸이다 */ on = b && put.on,
      side = b && !on ? spot()[0] : 0;
    if (b && !on) at(b, spot());
    /* 손이 닿을 만한 데 앉아서 지켜본다. 냄새는 가까이에서만 난다 */ const eye = me ? [0, deep ? -deep - 0.05 : 0, 0] : [0, 0, Math.max(ra.z ?? ra.r, b ? (size(b.like).z ?? size(b.like).r) : 0) + 0.5],
      w = world([man(1, eye, { ...folk, dir, ...(me ? { clad: on ? [{ kind: b.like, s: { ...b.s } }] : (a.clad ?? WEAR) } : { at: { pose: 'sit' } }), body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, ...a.body } })], F, { 1: [[...(does ?? []), ...(pose ? [{ act: { do: 'pose', pose, ...(put.under ? { at: [0, size(b.like).h, 0] } : {}) } }] : []), ...(me && put.over ? [{ act: { do: 'join', how: 'lay', what: { hand: 0 }, to: { p: [0, 0.3, 0] } } }] : []), rest(1e7)]] }, { look: 1, seed: air.seed, ground: pond(pool, deep), think: () => 0, more: wilds(air, S, pool) }),
      { own, sub } = w.bench,
      T = own.things.read,
      I = T.all().filter((o) => o.kind !== '사람' && o.at.worn === undefined).map((o) => o.k),
      t0 = own.time.read.now();
    if (air.S) own.sky.do.turn(air.S);
    [me ? null : a, b].filter(Boolean).forEach((o, i) => {
      if (o.fire) own.fire.do.light({ ...o.fire, k: on ? T.worn(w.k(1))[0].k : I[me && !i ? 0 : i], t: t0, from: 0 });
    });
    /* 다 젖은 몸 */ if (a.wet) own.things.do.turn(w.k(1), { wet: a.wet });
    if (a.hurt) own.bodies.do.hurt(w.k(1), 'arm', a.hurt);
    /* 그 빠르기로 몸에 와 부딪힌다 */ if (put.hit) ((o) => sub.submit([['things.move', o.k, o.n, o.at, { way: [o.at.p, o.at.p], from: t0, v: 0, end: t0 + 1, q: [0, 0, 0, 1], falls: 1, go: { v: [-put.hit, 0, 0], w: [0, 0, 0] } }]]))(T.of(I[0]));
    if (a.gasp) own.bodies.do.gasp(w.k(1), a.gasp, t0, 0);
    const out = [];
    let was = '';
    const note = () => {
      const n = me && w.bench.sense.near(w.k(1)),
        s = me ? null : w.bench.sense.round(w.k(1)),
        /* 달라져 딴것이 되었으면 그 자리에 있는 것이 그것이다 */ o = me ? null : (s.things.find((x) => (x.i !== undefined ? x.i === 0 && x.like === undefined : x.like === a.like && Math.abs(x.p[0]) < 0.5)) ?? s.things.find((x) => x.i === undefined && !(b && x.like === b.like && Math.abs(x.p[0] - side) <= Math.abs(x.p[0])) && Math.abs(x.p[0]) < 0.3 && Math.abs(x.p[2]) < 0.3)),
        /* 가려서 안 보이는 것은 없어진 것이 아니다. 앞에 본 대로 둔다 */ hid = !me && !o && !!T.of(I[0]),
        l = me ? { ...feel(w, w.k(1)), ...(own.bodies.read.of(w.k(1)).alive ? {} : { dead: 1 }) } : o ? { ...(o.look ?? {}), ...(o.like !== undefined && o.like !== a.like ? { as: o.like } : {}) } : hid ? (out.at(-1)?.[1] ?? {}) : { gone: 1 },
        k = JSON.stringify(l),
        f = !me && own.fire.read.of(I[0]);
      out.dim = hid ? 1 : 0;
      if (k !== was) out.push([own.time.read.now() - t0, l, me ? {} : { s: T.of(I[0])?.s, ...(f ? { fire: { W: f.W, ember: f.ember } } : {}) }]);
      was = k;
      return !!(l.gone || l.dead);
    };
    note();
    /* fine 이면 처음에는 1초씩 보고, 지난 때의 열에 하나씩 걸음을 늘린다. 닿자마자 오는 것은 몇 초에 온다 */ for (let t = 0, d = 0; t < sec; t += d) {
      d = Math.min(fine ? Math.max(1, Math.min(step, Math.floor(t / 10))) : step, sec - t, leave > t ? leave - t : Infinity);
      if (leave === t && b) {
        /* 떨어뜨린다. 깔고 있던 것에서는 몸이 옮겨 앉는다 */ const o = on ? T.worn(w.k(1))[0] : T.of(put.under ? w.k(1) : /* 곁의 것. 맨 뒤에 있는 것은 지켜보는 이의 뱃속 것일 수 있다 */ I[me ? 0 : 1]);
        if (o) sub.submit([['things.move', o.k, o.n, o.at, put.under ? { p: [0, 0, 3], q: T.at(o.k, own.time.read.now()).q } : { p: [FAR, 0, 0], q: [0, 0, 0, 1] }]], 0);
      }
      /* 다 타서 없어진 것은 옮겨진 것이 아니다 */ const spot1 = () => (T.of(I[0]) ? T.at(I[0], own.time.read.now()).p : null),
        p0 = put.gap && !(leave <= t) && spot1();
      w.run(d);
      /* 곁에 두고 재는 동안 그것이 바람이나 물에 옮겨지면 거기까지만 그만큼 떨어져 있은 것이다 */ if (p0 && ((p) => p && Math.hypot(p[0] - p0[0], p[2] - p0[2]) > 0.1)(spot1())) {
        out.away = t;
        break;
      }
      const u = me && w.did(1).find((d) => d.do === 'gulp');
      /* 못 삼켰으면 삼킨 것이 아니다 */ if (u && !u.no && u.n > 0) Object.assign(out, { sec: u.sec, n: Math.round(u.n * 100) / 100 });
      if (note()) break;
    }
    /* 하려던 것이 하나라도 안 되었다 */ if (me && w.did(1).some((d) => d.no)) out.no = 1;
    out.end = T.of(I[0])?.s;
    return out;
  };
  // 두 판을 견준다. alone 홀로, near 곁에 두었을 때. 홀로일 때와 다른 만큼만 적는다
  // 한 번에 바뀌는 것(꺼지다 · 김이 나다 · 없어지다)은 달라지기까지의 초로, 이어진 값은 한 시간에 얼마씩인지로. 수가 아닌 칸은 안 잰다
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
  // still 이면 다 달라지고 멎은 때(남은 것이 스물에 하나)까지만 잰다. 1분에 다 씻기고 그대로인 것을 한 시간으로 나누면 한참 서 있어야 씻기는 줄 안다
  const tell = (alone, near, sec, from = 0, still = false) => {
    const L = [],
      names = new Set([...(alone ?? []), ...near].flatMap(([, l]) => Object.keys(l).filter((n) => typeof l[n] === 'number' && n !== 'dead' && n !== 'deep')));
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
        /* 없어졌거나 숨졌으면 거기까지만 잰다. 느낌이 끝(0 · 100)에 닿으면 그 뒤로는 얼마나 더인지 모르므로 거기까지만 잰다 */ const v0 = valueAt(N, from),
          full = near[0][1].hunger !== undefined && n !== 'wet' && n !== 'sleeps' ? N.find(([t, v]) => t > from && ((v >= 99.5 && v0 < 99) || (v <= 0.5 && v0 > 1)))?.[0] : undefined,
          last = Math.min(...[alone ?? [], near].map((r) => r.find(([t, l]) => t > from && (l.gone || l.dead))?.[0] ?? sec), full ?? sec, sec),
          far = (t) => valueAt(N, t) - v0 - (A ? valueAt(A, t) - valueAt(A, from) : 0),
          moving = still ? N.map(([t]) => t).filter((t) => t >= from && t < last && Math.abs(far(t) - far(last)) > Math.abs(far(last)) / 20).at(-1) : undefined,
          end = moving === undefined ? last : (N.find(([t]) => t > moving)?.[0] ?? last),
          H = (end - from) / HOUR,
          d = (S) => (valueAt(S, end) - valueAt(S, from)) / H,
          r = H > 0 ? d(N) - (A ? d(A) : 0) : 0;
        if (Math.abs(r) > 1e-9) L.push({ what: n, rate: r3(r), for: end - from });
      }
    }
    return L;
  };
  // 한 번에 하는 일: 바로 온 것(l)은 홀로와 가장 달라진 때까지, 마저 오거나 도로 풀리는 것(late)은 그때부터 끝까지. 사는 동안에도 달라지던 것이 멎거나 도로 가면 돌아보고, 한 시간이면 돌아본다(2-mind/trust.js)
  const crest = (alone, near, sec) => {
    const l = [],
      late = [],
      end = near.find(([, o]) => o.dead)?.[0] ?? sec,
      T = [...new Set([...alone, ...near].map(([t]) => t))].filter((t) => t > 0 && t <= end).sort((a, b) => a - b);
    for (const n of Object.keys(near[0][1]).sort()) {
      if (n === 'sleeps' || typeof near[0][1][n] !== 'number') continue;
      const A = series(alone, n),
        N = series(near, n),
        far = (t) => valueAt(N, t) - N[0][1] - valueAt(A, t) + A[0][1],
        at = T.filter((t) => t <= HOUR).reduce((a, t) => (Math.abs(far(t)) > Math.abs(far(a)) + 1e-9 ? t : a), T[0]);
      if (at === undefined) continue;
      if (Math.abs(far(at)) > 1e-9) l.push({ what: n, rate: r3((far(at) * HOUR) / at), for: at });
      if (end > at && Math.abs(far(end) - far(at)) > 1e-9) late.push({ what: n, rate: r3(((far(end) - far(at)) * HOUR) / (end - at)), for: end - at });
    }
    return { l, late };
  };
  // 오래 있으면 그제야 오는 것: 처음 동안(from)에는 홀로와 다르지 않다가 나중에 달라지는 느낌 [{ what, at 몇 초 뒤부터, rate 그때부터 한 시간에 }]
  const turn = (alone, near, sec, from) => {
    const end = near.find(([, l]) => l.dead)?.[0] ?? sec,
      T = [...new Set([...alone, ...near].map(([t]) => t))].filter((t) => t <= end).sort((a, b) => a - b),
      L = [];
    for (const n of Object.keys(near[0][1])) {
      if (n === 'sleeps' || typeof near[0][1][n] !== 'number') continue;
      const A = series(alone, n),
        N = series(near, n),
        far = (t) => valueAt(N, t) - valueAt(A, t);
      if (Math.abs(far(Math.min(from, end))) >= FEEL || Math.abs(far(end)) < FEEL) continue;
      const at = T.find((t) => t >= from && Math.abs(far(t)) >= FEEL);
      if (at !== undefined) L.push({ what: n, at, rate: r3((far(end) * HOUR) / Math.max(HOUR, end - at)) });
    }
    return L;
  };
  // 손으로 되나: 쥐어 보고, 흐르는 것이면 속 빈 것에 떠 본다. { got 손에 든 것, kept 그릇에 남은 몫, later 반 시간 뒤 }
  /* 쥐는 데는 한 점이 아니다. 가운데가 비었으면 바닥이나 테두리를 쥔다 */ const hand = (a, b) => (b ? palm(a, b) : ([0.5, 0.1, 0.95].map((v) => palm(a, null, v)).find((r) => r.got) ?? { got: 0 }));
  const palm = (a, b, at = 0.5) => {
    const like = a.like,
      F = b ? [{ kind: b.like, at: { p: [-0.5, 0, 0] } }] : [{ kind: like, ...(a.n ? { n: a.n } : {}), at: { p: [0.5, 0, 0] } }],
      w = world([man(1, [0, 0, 0], { ...folk, dir: [1, 0], /* 느낌을 비워 두면 지친 만큼을 몰라 아무것도 못 쥔다 */ body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 } })], F, { 1: [b ? [{ act: { do: 'join', how: 'lay', what: { p: IN, like }, to: { in: { p: [-0.5, 0, 0], like: b.like } } }, for: 60 }, rest(1e7)] : [{ act: { do: 'join', how: 'grip', what: { p: [0.5, size(like).h * at, 0], like }, n: 1 }, for: 30 }, rest(1e7)]] }, { ground: pond(b && like), more: wilds(STILL, [{ s: { ...(b ?? a).s } }], 1) }),
      T = w.bench.own.things.read,
      inn = () => (b ? T.in(T.all().find((o) => o.kind === b.like).k).reduce((s, o) => s + (o.kind === like ? o.n : 0), 0) : 0);
    w.run(60);
    const h = w.bench.sense.near(w.k(1)).self,
      now = inn();
    if (b) w.run(1800);
    return b ? { kept: Math.round(now * 10) / 10, later: now ? Math.round((inn() / now) * 100) / 100 : 0 } : { got: h.hands.length ? 1 : 0 };
  };
  // 땅에 놓으면 스며 버리나
  const SOAK = new Map(),
    soaks = (like) => SOAK.get(like) ?? SOAK.set(like, !!K.kinds[like].flows && !!trial({ a: { like, n: 2 }, sec: 60 }).at(-1)[1].gone).get(like);
  // 땅의 하늘을 여러 날 그대로 산다. 저마다의 자세로 있는 네 몸이 한 시간마다 같은 몸으로 다시 시작해, 그동안의 하늘과 느낌이 달라진 만큼을 남긴다 [{ t 때, S 그때의 공기, seed, h 시각, sky 지각이 준 하늘, l 자세마다 }]
  // 누운 몸은 잠들면 자게 둔다: 졸림만은 되돌리지 않고 여러 날을 이어 간다
  // nights: 모두 저녁의 몸으로 누워서 열네 시간을 자 보는 판. 시작하는 때가 돌아가며 달라진다
  const heavens = (days, seed, nights, /* 몇 시부터 */ from = 0, /* 하늘만 볼 때는 적게 세운다 */ poses = POSES) => {
    const walk = new Proxy([], { get: () => Array.from({ length: 100 }, (_, j) => ({ act: { do: 'go', path: [[j % 2 ? -6 : 6, 0, 6]] } })) }),
      /* 자 보는 판은 덜 졸린 몸과 더 졸린 몸 둘 */ own0 = (i) => (nights ? { ...EVE, sleepy: EVE.sleepy + (i ? 8 : -4) } : BODY),
      who = poses.slice(0, nights ? 2 : 4).map((pose, i) => man(i + 1, [0, 0, -6 + 4 * i], { ...folk, dir: [1, 0], clad: WEAR, ...(nights ? { at: { pose: 'lie' } } : pose === 'go' ? {} : { at: { pose } }), body: { ...own0(i), gut: 0 } })),
      w = world(who, [], { 1: [rest(1e9)], 2: [rest(1e9)], 3: [rest(1e9)], 4: nights ? [rest(1e9)] : walk }, { look: 1, seed, ground: ground(), think: () => 0, more: wilds({ t: from * HOUR, S: 1 }, []) }),
      { own } = w.bench,
      ks = who.map((_, i) => w.k(i + 1)),
      /* 같은 몸으로 */ anew = (k, i) => {
        const b = own.bodies.read.of(k),
          wet = own.things.read.of(k).s.wet;
        const naps = !nights && POSES[i] === 'lie';
        own.bodies.do.need(k, Object.fromEntries(Object.entries(b.g).map(([g, v]) => [g, naps && g === 'sleepy' ? 0 : ({ ...own0(i), full: 0 }[g] ?? 0) - v])));
        if (b.sick) own.bodies.do.ail(k, -b.sick);
        if (b.asleep && !naps) own.bodies.do.wake(k, own.time.read.now());
        if (wet) own.things.do.turn(k, { wet: -wet });
      },
      eye = () => {
        const n = w.bench.sense.near(ks[0]);
        return { light: n.light, ...n.weather };
      },
      out = [];
    /* 첫 한 시간은 하늘이 자리 잡게 둔다 */ w.run(HOUR);
    for (let t = 1; t + (nights ? 14 : 1) <= days * 24; t += nights ? 14 : 1) {
      ks.forEach(anew);
      const a = eye(),
        now = { t: (from + t) * HOUR, seed, S: structuredClone(own.sky.read.plan()), h: (from + t) % 24 };
      if (nights) {
        const T = ks.map(() => []);
        for (let m = 0; m <= NIGHT; m += 300) {
          ks.forEach((k, i) => T[i].push([m, { sleeps: own.bodies.read.of(k).asleep ? 1 : 0 }]));
          if (m < NIGHT) w.run(300);
        }
        for (const o of T) out.push({ h: now.h, sky: a, ...nap(o) });
        continue;
      }
      const G = ks.map((k) => feel(w, k));
      w.run(HOUR);
      const z = eye();
      out.push({ ...now, sky: Object.fromEntries(Object.keys(a).map((n) => [n, r3((a[n] + z[n]) / 2)])), l: ks.map((k, i) => ((n) => Object.fromEntries(Object.keys(n).map((g) => [g, r3(n[g] - G[i][g])])))(feel(w, k))) });
    }
    return out;
  };
  // 다 젖은 맨몸으로 그 자세로 한 시간 있으면 마른 맨몸과 무엇이 얼마나 다른가
  const damp = (pose, air, a) => {
    const o = { air, sec: HOUR, ...(pose === 'go' ? { does: Array.from({ length: 900 }, (_, i) => ({ act: { do: 'go', path: [[i % 2 ? -6 : 6, 0, 0]] } })) } : { pose }) };
    return tell(trial({ ...o, a: { ...a, clad: [] } }), trial({ ...o, a: { ...a, clad: [], wet: 1 } }), HOUR, 0, true);
  };
  return { K, B, IN, WEAR, folk, heavens, damp, size, groups, trial, tell, crest, turn, hand, soaks };
};
// 여러 날을 산 것을 겪은 하늘 몇으로 줄인다. 하늘의 칸마다의 무게는 그 칸이 다를 때 몸에 얼마나 다르더라에서 센다(weigh)
// 가장 다른 것끼리 골라 놓고 저마다 가까운 데에 모은다. { skies [{ sky, runs 몇 시간 }], weigh, days 살아 본 날들의 시간마다 몇째 하늘, body 맨몸의 줄, near 하늘마다 가장 그 하늘다운 때 }
const mean = (L) => Object.fromEntries([...new Set(L.flatMap(Object.keys))].map((n) => [n, r3(L.reduce((s, o) => s + (o[n] ?? 0), 0) / L.length)]));
/* 살아 본 시간들 가운데 고르게 흩은 이만큼으로 무게를 센다 */ const heavy = (L) => ((step) => weigh(L.filter((_, i) => i % step === 0).map((o) => ({ x: o.sky, y: Object.fromEntries(o.l.flatMap((l, j) => Object.entries(l).filter(([g]) => g !== 'sleeps').map(([g, v]) => [POSES[j] + ' ' + g, v]))) }))))(Math.max(1, Math.floor(L.length / 120)));
export const gather = (L, nights) => {
  const W = heavy(L),
    { far } = skiesOf(L.map((o) => o.sky), W),
    all = mean(L.map((o) => o.sky)),
    C = [L.reduce((a, o) => (far(o.sky, all) < far(a.sky, all) ? o : a)).sky];
  while (C.length < FEW) {
    const [d, sky] = L.map((o) => [Math.min(...C.map((c) => far(o.sky, c))), o.sky]).reduce((a, o) => (o[0] > a[0] + 1e-9 ? o : a));
    if (!(d > 2 * NOTCH)) break;
    C.push(sky);
  }
  const at = (sky, S) => S.map((c, i) => [far(sky, c), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][1],
    G = C.map((_, i) => L.filter((o) => at(o.sky, C) === i)),
    S = G.map((g) => mean(g.map((o) => o.sky))),
    days = Object.values(Object.groupBy(L, (o) => o.seed)).map((D) => {
      const out = Array.from({ length: Math.max(...D.map((o) => o.t / HOUR)) + 1 }, () => null);
      for (const o of D) out[o.t / HOUR] = at(o.sky, S);
      return out;
    }),
    body = S.flatMap((sky, i) =>
      POSES.map((pose, j) => {
        const N = pose === 'lie' ? nights.filter((o) => at(o.sky, S) === i) : [],
          Z = N.filter((o) => o.sleep);
        return { pose, sky: i, runs: G[i].length, l: Object.entries(mean(G[i].map((o) => o.l[j]))).filter(([, v]) => Math.abs(v) > 1e-9).map(([what, rate]) => ({ what, rate, for: HOUR })), ...(2 * Z.length > N.length ? { sleep: [0, 1].map((q) => Math.round(Z.reduce((s, o) => s + o.sleep[q], 0) / Z.length)) } : {}) };
      }),
    );
  return { skies: S.map((sky, i) => ({ sky, runs: G[i].length })), weigh: W, days, body, near: S.map((sky, i) => (({ t, S, seed }) => ({ t, S, seed }))(G[i].reduce((a, o) => (far(o.sky, sky) < far(a.sky, sky) ? o : a)))) };
};
// 겪을 때의 하늘을 고른다. 살아 본 시간들 가운데서 i 번째 판의 것. 밝은 때 · 밤이 드는 때 · 비 오는 때
export const airs = (L) => {
  const all = mean(L.filter((o) => o.sky.light > 0.5 && !o.sky.rain).map((o) => o.sky)),
    { far } = skiesOf(L.map((o) => o.sky), heavy(L)),
    day = L.filter((o) => o.sky.light > 0.5 && !o.sky.rain).sort((a, b) => far(a.sky, all) - far(b.sky, all) || a.t - b.t || a.seed - b.seed),
    night = L.filter((o, i) => o.sky.light < 0.1 && L[i - 2]?.sky.light >= 0.1 && L[i - 2].seed === o.seed),
    wet = L.filter((o) => o.sky.light > 0.5 && o.sky.rain).sort((a, b) => b.sky.rain - a.sky.rain || a.t - b.t || a.seed - b.seed),
    /* 첫 판은 가장 여느 것, 다음부터는 흩어서 */ pick = (P) => (i) => (({ t, S, seed }) => ({ t, S, seed: seed + 100 * i }))(P[i === 0 ? 0 : Math.floor(((i * 0.618034) % 1) * P.length)]);
  return { day: pick(day), night: pick(night), wet: pick(wet.length ? wet : day), /* 밤낮과 날씨를 안 가리고 산 시간 모두에서 */ hour: pick(L) };
};
// 겪을 모습들. 무엇이 어떻게 되는지는 적지 않는다: 비를 맞혀 보고, 불과 숯 곁에 두어 보고, 며칠 놓아 보아, 겉모습이 정말 달라졌으면 그때의 속 그대로를 처음 모습으로 삼아 다시 겪는다
// g 한 묶음의 모습들. 묶음끼리 상관없으므로 나눠 할 수 있다
export const states = (R, g, A) => {
  const K = R.K.kinds[g.like],
    o = { g: g.key, like: g.like, ...(K.flows ? { n: 2 } : {}), s: {} },
    far = (a, b) => apart(rough(a.look, K), rough(b.look, K)),
    SEEN = new Map(),
    /* 거쳐 간 모습들을 모은다 */ meet = (T, as) => {
      const L = [];
      for (const [, l, q] of T) {
        /* 없어졌거나 딴것이 되었으면 이것의 모습이 아니다 */ if (l.gone || (l.as && l.as !== o.like) || !q.s) continue;
        const k = JSON.stringify(rough(l, K)),
          v = { ...o, s: q.s, ...(q.fire ? { fire: q.fire } : {}), as, look: l };
        if (SEEN.has(k)) continue;
        SEEN.set(k, v);
        L.push(v);
      }
      return L;
    },
    /* 가장 다른 것부터 고른다. most 개까지, near 보다 가까운 것은 빼고 */ pick = (P, from, [most, near]) => {
      const out = [...from];
      while (out.length < most) {
        const [d, v] = P.map((q) => [Math.min(...out.map((x) => far(x, q))), q]).reduce((a, q) => (q[0] > a[0] + 1e-9 ? q : a), [0, null]);
        if (!v || d < near - 1e-9) break;
        out.push(v);
      }
      return out;
    },
    /* 며칠. 지켜보는 사람이 이틀마다 바뀐다 */ days = (q) => {
      let s = q.s;
      const L = [];
      for (let i = 0; i < 4 && s; i++) {
        const T = R.trial({ a: { ...o, s }, air: A.day(i), sec: 2 * DAY, step: HOUR });
        L.push(...T);
        s = T.end;
      }
      return L;
    },
    soak = R.soaks(g.like),
    /* 많고 적은 것은 저마다 겪는다 */ out = (o.n ? [2, 0.4, 8] : [undefined]).map((n) => ({ ...o, ...(n ? { n } : {}), as: '처음', look: soak ? { n } : R.trial({ a: { ...o, n }, air: A.day(0), sec: 0 })[0][1] }));
  if (soak) return out.map((v) => ({ ...v, pair: 1 }));
  /* 땅에 있던 불씨와 같은 것에 불을 붙여, 불꽃일 때와 숯일 때를 곁에 댄다. 타는 것은 뜨겁다 */ const wood = R.B.embers.map((e) => R.K.first[e.of].kind)[0],
    torch = { like: wood, s: { heat: 500 }, fire: { W: 0, ember: 0 } },
    burning = R.trial({ a: torch, air: A.day(0), sec: 4 * HOUR }),
    coal = burning.find(([, l]) => l.lit === 1);
  if (g.like === wood) meet(burning, '불붙음');
  const wet = meet(R.trial({ a: o, air: A.wet(0), sec: 12 * HOUR, step: 600 }), '비'),
    hot = [torch, ...(coal ? [{ ...torch, ...coal[2] }] : [])].flatMap((b) => meet(R.trial({ a: o, b, air: A.day(0), put: { gap: BY }, sec: 6 * HOUR }), '불 곁'));
  /* 젖은 것과 익고 그을린 것도 며칠 두어 본다. 가장 다른 몇으로 */ for (const q of [out[0], ...pick([...wet, ...hot].filter((q) => !q.fire), [out[0]], [5, 4 * NOTCH]).slice(1)]) meet(days(q), '며칠');
  const P = [...SEEN.values()],
    all = [...out, ...pick(P, [out[0]], LOOKS).slice(1)],
    few = new Set([...out, ...pick(P, [out[0]], MEETS)]);
  return all.map((v) => ({ ...v, ...(few.has(v) ? { pair: 1 } : {}) }));
};
// 냄새는 바람이 실어 온다. 같은 것도 어느 하늘에서는 나고 어느 하늘에서는 안 난다: 겪은 하늘마다 곁에서 맡아 본다 [{ 냄새: 세기 }, …] 서로 다른 것만
export const sniffs = (R, a, L) => [...new Map(L.map((air) => R.trial({ a, air, sec: 1 })[0][1].smell ?? {}).map((o) => [JSON.stringify(o), o])).values()];
/* 그 가운데 가장 짙게 맡은 것들. 그것이 내는 냄새다 */ export const reek = (L) => L.flatMap((o) => Object.entries(o)).reduce((o, [n, v]) => ({ ...o, [n]: Math.max(o[n] ?? 0, v) }), {});
// 모습의 칸마다의 무게: 그 칸이 다를 때 삼키고 곁에 있고 대어 본 일이 얼마나 다르더라. smells[i] 그것에서 맡아 본 냄새들: 났든 안 났든 일은 같았다
export const heft = (out, S, smells) => weigh(out.look.flatMap((l, i) => {
  const y = Object.fromEntries([
    ...out.body.filter((r) => r.b === i && !r.no && r.deep === undefined).flatMap((r) => [...r.l, ...(r.late ?? []).map((x) => ({ ...x, what: 'late ' + x.what }))].map((x) => [`${r.do ?? r.gap ?? (r.hit ? 'b' + r.hit : r.under ? 'u' : r.worn ? 'c' : 'o')} ${x.what}`, Math.max(-100, Math.min(100, total(x))) / 100])),
    ...out.body.filter((r) => r.b === i && r.no).map((r) => [`${r.do ?? (r.under ? 'u' : 'o')} 안 됨`, 1]),
    ...(S[i].pair ? out.things.filter((r) => r.b !== undefined && r.a === i && r.then).map((r) => [`${r.b} ${JSON.stringify(r.put)}`, 0.2]) : []),
  ]);
  return (smells[i]?.length ? smells[i] : [l.smell]).map(({ ...smell } = {}) => ({ x: rough({ ...l, smell }), g: l.g, y }));
}));
// 여러 판을 모은다. 판마다 갈리는 만큼을 보고 더 할지 정한다: 고르게 난 값이 느낄 만큼도 안 흔들리면 그만한다
const total = (x) => (x.rate * x.for) / HOUR,
  /* 더 겪을 것 없나: 되기만 했거나 안 되기만 했고, 고르게 난 값이 느낄 만큼도 안 흔들린다 */ settled = (R, least = 2) => {
    const ok = R.filter((r) => !r.no);
    if (R.length < least || (ok.length && ok.length < R.length && R.length < 2 * least)) return false;
    return !['l', 'late'].some((k) => [...new Set(ok.flatMap((r) => (r[k] ?? []).map((x) => x.what)))].some((n) => {
      const V = ok.map((r) => ((x) => (x ? total(x) : 0))((r[k] ?? []).find((x) => x.what === n))),
        m = V.reduce((s, v) => s + v, 0) / V.length;
      return Math.sqrt(V.reduce((s, v) => s + (v - m) * (v - m), 0) / Math.max(1, V.length - 1) / V.length) > FEEL;
    }));
  },
  /* 고르게 난 줄 */ level = (R, k) => {
    const ok = R.filter((r) => !r.no),
      L = [...new Set(ok.flatMap((r) => (r[k] ?? []).map((x) => x.what)))].sort().map((what) => {
        const X = ok.map((r) => (r[k] ?? []).find((x) => x.what === what)),
          t = X.filter(Boolean).reduce((s, x) => s + x.for, 0) / X.filter(Boolean).length;
        return { what, rate: r3(((X.reduce((s, x) => s + (x ? total(x) : 0), 0) / ok.length) * HOUR) / t), for: Math.round(t) };
      });
    return L.filter((x) => x.rate);
  },
  /* 나중에야 오는 것: 온 판의 몫(often)과 온 판들의 고른 값 */ turns = (R) => {
    const ok = R.filter((r) => !r.no);
    return [...new Set(ok.flatMap((r) => (r.turn ?? []).map((x) => x.what)))].sort().map((what) => {
      const X = ok.map((r) => (r.turn ?? []).find((x) => x.what === what)).filter(Boolean);
      return { what, at: Math.round(X.reduce((s, x) => s + x.at, 0) / X.length), rate: r3(X.reduce((s, x) => s + x.rate, 0) / X.length), often: r3(X.length / ok.length) };
    });
  },
  avg = (R, k) => ((X) => (X.length ? Math.round((100 * X.reduce((s, v) => s + v, 0)) / X.length) / 100 : undefined))(R.filter((r) => !r.no).map((r) => r[k]).filter((v) => v !== undefined));
// 여러 판을 줄 하나로. ok 된 판의 수(다 됐으면 안 적는다)
export const row = (R, x) => {
  const ok = R.filter((r) => !r.no),
    late = level(R, 'late'),
    turn = turns(R),
    dead = R.filter((r) => r.dead).length,
    naps = ok.filter((r) => r.sleep);
  if (!ok.length) return { ...x, no: 1, runs: R.length, l: [] };
  return { ...x, runs: R.length, ...(ok.length < R.length ? { ok: ok.length } : {}), ...(ok[0].stay ? { stay: ok[0].stay } : {}), ...(ok[0].sec ? { n: avg(R, 'n'), sec: avg(R, 'sec') } : {}), l: level(R, 'l'), ...(late.length ? { late } : {}), ...(turn.length ? { turn } : {}), ...(dead ? { dead: r3(dead / R.length) } : {}), ...(2 * naps.length > ok.length ? { sleep: [0, 1].map((q) => Math.round(naps.reduce((s, r) => s + r.sleep[q], 0) / naps.length)) } : {}) };
};
/* 대는 쪽을 묶음마다, 불붙은 것과 아닌 것으로 나눈 몫 */ const chunks = (S) => [...new Map(S.filter((o) => o.pair).map((o) => [o.g + !!o.fire, { g: o.g, fire: !!o.fire }])).values()];
// 겪는 일을 모습마다의 몫으로 나눈다. 판(n)마다 하늘과 우연과 몸이 다르다. was 는 앞 판들이 남긴 것: 고르게 난 것은 더 안 겪는다
// 판 하나가 남기는 것 [{ x 무엇을 어떻게, … }]. 줄로 엮는 것은 tie 가 한다
const same = (x) => JSON.stringify(x);
export const work = (Q, S, A, near) => {
  const R = {
    ...Q,
    /* 겪다가 세계가 멈추면 무엇을 겪던 것인지 댄다 */ trial: (o) => {
      try {
        return Q.trial(o);
      } catch (e) {
        throw new Error(`${JSON.stringify([o.a.like === 'me' ? '몸' : o.a, o.b, o.put, o.air?.t, o.air?.seed, o.pose].filter(Boolean))} 를 겪다가 세계가 멈춤: ${e.message.slice(0, 300)} ${/(\w+\.js:\d+)/.exec(e.stack)?.[1] ?? ''}`);
      }
    },
  };
  const alone = new Map(),
    /* 홀로인 판. 같은 하늘과 같은 몸으로 견준다 */ base = (o) => {
      const { S: _, ...air } = o.air,
        k = JSON.stringify([{ ...o, air }]);
      if (!alone.has(k)) {
        if (alone.size > 400) alone.clear();
        alone.set(k, R.trial(o));
      }
      return alone.get(k);
    };
  // 처음 모습. 마음은 이것에 가장 닮은 것을 찾는다. 본디의 모습(빛깔)도 함께 적는다
  const kind = (l, a) => R.K.kinds[l.as ?? a.like],
    look = S.map((a) => ({ ...(R.K.kinds[a.like].hue ? { hue: R.K.kinds[a.like].hue } : {}), ...a.look, g: a.g, like: a.like })),
    kindOf = new Map(R.groups().flatMap((g) => g.all.map((n) => [n, g.key]))),
    /* 지금 모습이 겪은 것들 가운데 무엇에 가장 가까운가 */ nearest = (l, a) => {
      if (l.gone) return -1;
      const g = kindOf.get(l.as ?? a.like),
        K = kind(l, a),
        me = rough(l, K);
      let b = -1,
        v = Infinity;
      look.forEach((q, i) => {
        if (q.g !== g) return;
        const d = apart(rough(q, K), me) + (K.flows ? many(l.n, q.n) : 0);
        if (d < v - 1e-9) {
          v = d;
          b = i;
        }
      });
      return b;
    },
    /* 거쳐 간 모습들 [[초, 무엇], …]. 처음 것은 뺀다. 거기서 저절로 이어지는 것은 그 모습의 줄이 말한다 */ path = (T, a, i) => {
      const L = [];
      for (const [t, l] of T) {
        const j = nearest(l, a);
        if (j >= 0 && j !== (L.at(-1)?.[1] ?? i)) L.push([t, j]);
      }
      return L;
    };
  /* 홀로: 겪은 하늘마다. 어두워 안 보인 것은 못 본 것이다 */ const still = (i) => {
    const a = S[i];
    if (R.soaks(a.like)) return [];
    return near.flatMap((air, sky) => {
      const T = base({ a, air, sec: 2 * HOUR }),
        l = T.dim ? [] : R.tell(null, T, 2 * HOUR),
        then = T.dim ? [] : path(T, a, i);
      return l.length || then.length ? [{ a: i, sky, runs: 1, l, ...(then.length ? { then } : {}) }] : [];
    });
  };
  // 서로 대어 보기. 한 칸이 통째로 다른 모습끼리만(pair). c 대는 쪽의 묶음: 몫을 잘게 나눠 끊겨도 덜 잃는다
  const G = chunks(S);
  const things = (i, c, n, was) => {
    const a = S[i],
      air = A.day(n),
      out = [];
    if (!a.pair || R.soaks(a.like)) return out;
    const lone = path(base({ a, air, sec: HOUR }), a, i),
      one = (j, put) => {
        const T = R.trial({ a, b: S[j], put, air, sec: HOUR }),
          /* 그냥 두어도 그 무렵 그렇게 되던 것은 댄 것이 한 일이 아니다 */ then = path(T, a, i).filter(([t, k]) => !lone.some(([u, q]) => q === k && Math.abs(u - t) <= Math.max(120, u / 4))),
          /* 안 보이게 됐으면 한참 뒤에 걷어 본다. 묻힌 것인지 꺼진 것인지는 걷어 봐야 안다 */ hid = a.fire && !S[j].fire && T.dim ? R.trial({ a, b: S[j], put, air, sec: LONG + 600, leave: LONG, step: 300 }).at(-1)[1].lit : null;
        if (!then.length && !hid) return 0;
        out.push({ x: { a: i, b: j, put }, then, ...(hid ? { back: { lit: hid, at: LONG } } : {}) });
        return 1;
      };
    if (n) {
      /* 앞에서 무슨 일이 있던 것만. 두 판이 같은 차례로 갔으면 그만한다 */ for (const { x, R: L } of was) if (L.length < 2 || !L.every((r) => same(r.then.map((q) => q[1])) === same(L[0].then.map((q) => q[1])))) if (!one(x.b, x.put)) out.push({ x, then: [] });
      return out;
    }
    const seen = new Set();
    S.forEach((b, j) => {
      if (!b.pair || b.g !== G[c].g || !!b.fire !== G[c].fire) return;
      /* 많고 적음만 다른 것은 하나에서 무슨 일이 있어야 마저 댄다 */ const kin = S.findIndex((q) => q.like === b.like && same(q.look && { ...q.look, n: 0 }) === same({ ...b.look, n: 0 }));
      if (kin < j && !seen.has(kin)) return;
      const before = out.length;
      /* 맞닿아도 아무 일이 없으면 떨어뜨려 볼 것도 없다. 있으면 아무 일이 없는 데까지 두 배씩 떨어뜨린다 */ if (one(j, { gap: 0 }) && one(j, { gap: BY })) for (let gap = 0.15; gap < 5 && one(j, { gap: Math.round(gap * 100) / 100 }); gap *= 2);
      if (!R.K.kinds[a.like].flows) one(j, { over: 1 });
      if (out.length > before) seen.add(j);
    });
    return out;
  };
  const hands = (i) => {
    const a = S[i],
      out = [];
    if (R.K.kinds[a.like].flows) S.forEach((b, j) => {
      if (R.K.kinds[b.like].flows || b.fire || !b.pair) return;
      const h = R.hand(a, b);
      if (h.kept > 0) out.push({ a: i, in: j, ...h });
    });
    return [...out, { a: i, ...R.hand(a) }];
  };
  // i 번째 판의 몸. 아쉬운 만큼을 조금씩 흩는다
  const flesh = (i, body = BODY) => Object.fromEntries(Object.entries(body).map(([g, v], j) => [g, i ? v + (((i * 7 + j * 3) % 5) - 2) * 5 : v])),
    me = (i, x) => ({ like: 'me', body: { ...flesh(i), ...x } });
  // 내 몸에 대 본다. 삼키기 · 곁에 앉기 · 그 위에 눕기 · 덮고 눕기 · 그 속에 들어가 있기
  const body = (i, n, was, just) => {
    const b = S[i],
      out = [],
      flows = R.K.kinds[b.like].flows,
      soak = R.soaks(b.like),
      p = soak ? R.IN : [R.size(b.like).r + 0.3, 0.02, 0],
      do1 = (x, f) => {
        const L = was.find((o) => same(o.x) === same(x))?.R;
        /* 앞 판에 없던 것은 겪을 까닭이 없던 것이다 */ if (n && (!L || settled(L))) return null;
        const r = f();
        out.push({ x, ...r });
        return r;
      };
    /* 입고 사는 것은 밤에도 낮에도 입는다. 산 시간들에서 고르게 겪는다. 앓는 것은 어쩌다 오므로 한 번 겪은 것으로는 모른다: 하루의 시간만큼은 겪고, 고르게 난 값이 안 흔들릴 때까지 겪는다 */ const wears = () => {
      const x = { b: i, worn: 1 },
        old = was.find((o) => same(o.x) === same(x))?.R ?? [],
        L = [...old];
      for (let k = old.length; k < old.length + WORN[Object.keys(R.folk).length ? 0 : 1] && !settled(L, WORN[0]); k++) {
        const o = { a: { ...me(k), clad: [] }, air: A.hour(k), pose: 'sit', step: 300, fine: 1, sec: HOUR + LONG },
          T = R.trial({ ...o, b, put: { on: 1 }, leave: HOUR }),
          alone = base(o);
        L.push(T.no ? { no: 1 } : { stay: HOUR, l: R.tell(alone, T, HOUR), late: R.tell(alone, T, HOUR + LONG, HOUR), dead: T.at(-1)[1].dead });
        out.push({ x, ...L.at(-1) });
      }
    };
    if (just === 'worn') return (wears(), out);
    if (!just || just === 'gulp') do1({ b: i, do: 'gulp' }, () => {
      const o = { a: me(n), air: A.day(n), pose: 'stand', sec: HOUR + LONG, step: 60, ...(soak ? { pool: b.like } : {}) },
        T = R.trial({ ...o, ...(soak ? {} : { b, put: { gap: 0.1 } }), does: flows ? [{ act: { do: 'gulp', what: { p, like: b.like }, n: 0.5 } }] : [{ act: { do: 'join', how: 'grip', what: { p, like: b.like }, n: 1 } }, { act: { do: 'gulp', what: { hand: 0, like: b.like }, n: 1 } }] });
      /* 삼킨 것은 한 시간이 지난 뒤에도 마저 온다 */ return T.no || !T.sec ? { no: 1 } : { n: T.n, sec: T.sec, ...R.crest(base(o), T, HOUR + LONG), dead: T.at(-1)[1].dead };
    });
    if (just === 'gulp') return out;
    /* 그것에 맞아 본다. 빠르기마다. 아프지 않아도 겪은 것이다 */ if (!flows && just !== 'stay') for (const hit of SPEEDS)
      do1({ b: i, hit }, () => {
        const o = { a: me(n), air: A.day(n), pose: 'stand', sec: 60, step: 5, fine: 1 },
          T = R.trial({ ...o, b, put: { hit } });
        return { ...R.crest(base(o), T, 60), dead: T.at(-1)[1].dead };
      });
    if (just === 'hit') return out;
    if (soak) {
      /* 깊이마다 자세마다 그 속에 있어 본다 */ for (const deep of DEPTHS)
        for (const pose of ['stand', 'sit', 'lie'])
          do1({ b: i, pose, deep }, () => {
            const o = { a: me(n), air: A.day(n), pose, sec: HOUR },
              T = R.trial({ ...o, pool: b.like, deep });
            return T.no ? { no: 1 } : { l: R.tell(base(o), T, HOUR, 0, true), dead: T.at(-1)[1].dead };
          });
      return out;
    }
    /* 처음 동안(from)의 것, 밤새 있으면 그제야 오는 것(turn), 있다가 떠난 뒤에 오는 것(late) */ const stay = (x, pose, put, from) =>
      do1({ b: i, ...x }, () => {
        /* 누우면 저녁의 몸으로 하룻밤을 난다 */ const q = { a: { ...(pose === 'lie' ? { like: 'me', body: flesh(n, EVE) } : me(n)) }, air: A.night(n), pose, sec: NIGHT, step: 300, fine: 1 },
          T = R.trial({ ...q, b, put });
        if (T.no) return { no: 1 };
        const alone = base(q),
          /* 그만큼 떨어져 있은 동안 */ on = Math.min(from, T.away ?? from),
          G = R.trial({ ...q, b, put, sec: from + LONG, leave: from });
        return { stay: from, l: R.tell(alone, T, on), turn: T.away > from || T.away === undefined ? R.turn(alone, T, T.away ?? NIGHT, from) : [], late: G.away === undefined ? R.tell(alone, G, from + LONG, from) : [], dead: T.at(-1)[1].dead, ...(pose === 'lie' ? nap(T) : {}) };
      });
    /* 몸에 닿은 채로도 있어 본다. 아무 일이 없어도 겪은 것이다. 입고 사는 것이면 입은 것과 맨몸도 견준다 */ stay({ gap: 0 }, 'sit', { gap: 0 }, HOUR);
    /* 딴 몸은 성한 것을 하루의 시간만큼만 입어 본다 */ if (R.WEAR.some((q) => q.kind === b.like) && (!Object.keys(R.folk).length || b.as === '처음')) wears();
    for (let gap = 0.4; gap < 7; gap *= 2) {
      const r = stay({ gap }, 'sit', { gap }, HOUR);
      /* 아무것도 안 느껴지는 데까지 */ if (r && !r.turn.length && !r.l.some((x) => Math.abs(total(x)) >= FEEL)) break;
    }
    if (!flows) for (const how of ['under', 'over']) stay({ [how]: 1 }, 'lie', { [how]: 1, hand: p }, 4 * HOUR);
    return out;
  };
  // 곁에 아무것도 없을 때의 몸: 뱃속의 것을 내놓기, 앓고 다친 채 있기, 느낌마다 끝까지 간 채로 있기. 하늘 아래 맨몸은 gather 가 잰다
  const bare = (n) => {
    const out = [];
    {
      /* 하루를 두어 뱃속에 쌓이게 한 뒤에 */ const o = { a: me(n, { thirst: 5, hunger: 5 }), air: A.day(n), step: 300, sec: 13 * HOUR },
        wait = { act: { do: 'rest' }, for: 12 * HOUR };
      out.push({ x: { do: 'part' }, l: R.tell(R.trial({ ...o, does: [wait] }), R.trial({ ...o, does: [wait, { act: { do: 'part', how: 'drop', what: { gut: 1 } } }] }), 13 * HOUR, 12 * HOUR - 300) });
    }
    /* 아쉬운 데 없이 앓는 채로, 다친 채로 있으면 저절로 낫는 만큼. 하늘마다 자세마다 */ near.forEach((air, sky) => {
      for (const pose of POSES)
        /* 숨은 트이면 몇 초에 풀린다 */ for (const [g, x, sec, step] of [['sick', { body: { sick: 50 } }, 2 * HOUR, 600], ['hurt', { hurt: 50 }, 2 * HOUR, 600], ...(pose === 'go' ? [] : [['breath', { gasp: 50 }, 60, 5]])])
          out.push({ x: { heal: g, pose, sky }, l: R.tell(null, R.trial({ a: { like: 'me', ...x }, air: { ...air, seed: air.seed + n }, ...(pose === 'go' ? { does: WALK } : { pose }), sec, step }), sec).filter((r) => r.what === g) });
    });
    /* 다 젖은 맨몸으로. 견줄 것은 마른 맨몸이다 */ for (const pose of POSES) out.push({ x: { pose, damp: 1 }, l: R.damp(pose, A.day(n), me(n)) });
    /* 끝까지 간 느낌이 무엇을 하는지는 우연이 크다. 한 번에 여덟 판씩 */ for (const g in BODY)
      for (let k = 8 * n; k < 8 * n + 8; k++) {
        const o = { air: A.night(k), pose: 'sit', sec: 2 * HOUR },
          T = R.trial({ ...o, a: me(k, { [g]: 100 }) });
        out.push({ x: { brink: g }, l: R.tell(base({ ...o, a: me(k) }), T, 2 * HOUR), dead: T.at(-1)[1].dead });
      }
    return out;
  };
  return { look, still, things, hands, body, bare };
};
// 판들이 남긴 것을 무엇을 어떻게마다 모은다 [{ x, R [판, …] }]
const heap = (L) => {
  const M = new Map();
  for (const { x, ...r } of L.flat()) (M.get(same(x)) ?? M.set(same(x), { x, R: [] }).get(same(x))).R.push(r);
  return [...M.values()];
};
/* 서로 댄 것의 줄: 반 넘게 그렇게 된 것만, 그때까지의 고른 시간과 온 판의 몫 */ const met = ({ x, R }) => {
  const K = [...new Set(R.flatMap((r) => r.then.map((q) => q[1])))],
    then = K.map((k) => ((X) => [Math.round(X.reduce((s, q) => s + q[0], 0) / X.length), k, r3(X.length / R.length)])(R.map((r) => r.then.find((q) => q[1] === k)).filter(Boolean))).filter((q) => q[2] >= 0.5).sort((a, b) => a[0] - b[0]),
    back = R.filter((r) => r.back);
  return then.length || 2 * back.length > R.length ? [{ ...x, runs: R.length, ...(then.length ? { then } : {}), ...(2 * back.length > R.length ? { back: back[0].back } : {}) }] : [];
};
// 한 땅을 겪어 넣는다. 몫 하나를 마칠 때마다 run/raise 에 적어 두므로 끊겨도 이어진다. 법칙이 바뀌면 적어 둔 것을 안 쓴다
const main = async ([land, how, ...rest]) => {
  const fs = await import('node:fs'),
    os = await import('node:os'),
    { spawn } = await import('node:child_process'),
    { createHash } = await import('node:crypto'),
    hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 12),
    /* 도구가 도는지만 볼 때: 것=마,나뭇가지 몇 가지만 겪어 run/raise 에 써 둔다 */ FEW_LIKES = rest.find((x) => x.startsWith('것='))?.slice(2).split(','),
    /* 제 몸으로 겪는다. 물건끼리의 일은 누가 보든 같으므로 다른 몸은 몸에 대는 것만 한다 */ WHO = rest.find((x) => x.startsWith('몸='))?.slice(2),
    /* 이것들은 벌써 겪었다: 몸에 대는 것과 저희끼리 대는 것을 다시 하지 않는다 */ HAD = rest.find((x) => x.startsWith('겪은것='))?.slice(4).split(','),
    TAG = FEW_LIKES ? `${land}-few${WHO ? '-' + WHO : ''}` : null,
    F = new URL(FEW_LIKES ? `../run/raise/${TAG}.json` : how === 'all' ? `../engine/0-land/${land}/lived.json` : '../engine/test/lived.json', import.meta.url),
    D = new URL(`../run/raise/${TAG ?? `${land}-${how}`}/`, import.meta.url),
    read = (u) => (fs.existsSync(u) ? JSON.parse(fs.readFileSync(u, 'utf8')) : null),
    old = read(F),
    { known: K, truth: B } = load(land),
    /* 겪던 것들 가운데 지금도 있는 것과, 겪게 하는 데 쓰는 것(불씨가 되는 것과 타고 남는 것) */ only = how === 'all' && !FEW_LIKES ? undefined : [...new Set([...(FEW_LIKES ?? likesOf(old, land)), ...B.embers.map((e) => K.first[e.of].kind), K.cinder])].filter((n) => K.kinds[n]),
    print = () => stamp(land, only ?? likesOf({ law: { all: 1 } }, land), load(land)),
    law = print(),
    /* 재는 길과 모습의 자가 바뀌어도 다시 한다 */ id = hash(JSON.stringify([law, only]) + fs.readFileSync(new URL(import.meta.url), 'utf8') + [apart, many, rough, skiesOf, weigh].join('')),
    [part, ways] = (rest.find((x) => /^\d+\/\d+$/.test(x)) ?? '/').split('/').map(Number),
    /* 이만큼(초)만 하고 멈춘다. 다시 부르면 이어서 한다 */ LIMIT = 1000 * parseInt(rest.find((x) => /^\d+초$/.test(x)) ?? '1000000초'),
    t0 = Date.now(),
    /* 물건의 모습은 누가 겪든 같다. 다 자란 몸이 얻어 둔 것을 쓴다 */ got = (n) => ((o) => (o?.id === id ? o.v : null))(read(new URL(n + '.json', WHO && n[0] === 's' ? new URL(`../run/raise/${land}-few/`, import.meta.url) : D))),
    put = (n, v, err) => {
      fs.writeFileSync(new URL(n + '.tmp', D), JSON.stringify({ id, v, ...(err ? { err } : {}) }));
      fs.renameSync(new URL(n + '.tmp', D), new URL(n + '.json', D));
    };
  fs.mkdirSync(D, { recursive: true });
  if (WHO && !FOLK[WHO]) throw new Error('없는 몸: ' + WHO);
  const R0 = make(land, only, FOLK[WHO]),
    /* 오래 걸린 판은 저마다 남겨 둔다. 한 번에 몇 분밖에 못 도는 기계에서도 몫의 도중부터 이어 간다 */ R = {
      ...R0,
      trial: (o) => {
        const U = new URL(`m-${hash(id + JSON.stringify(o))}.trial`, D),
          had = read(U);
        if (had) return Object.assign(had.T, had.x);
        const t1 = Date.now(),
          T = R0.trial(o);
        if (Date.now() - t1 > 2000) {
          const tmp = new URL(`${U.href}.${process.pid}`);
          fs.writeFileSync(tmp, JSON.stringify({ T: [...T], x: Object.fromEntries(Object.entries(T).filter(([k]) => !/^\d+$/.test(k))) }));
          fs.renameSync(tmp, U);
        }
        return T;
      },
    },
    G = R.groups(),
    OLD1 = new Set(HAD ? G.filter((g) => g.all.some((n) => HAD.includes(n))).map((g) => g.key) : []),
    old1 = (g) => OLD1.has(g),
    span = (n, f) => Array.from({ length: n }, (_, i) => f(i)),
    /* 벌써 산 하늘이 있나 */ again = !!(HAD || WHO),
    lives = () => span(again ? HALVES : LIVES, (i) => got(`h${i}`)).flat(),
    sky = () => gather(lives(), span(2, (i) => got(`n${i}`)).flat()),
    all = () => G.flatMap((_, i) => got(`s${i}`));
  let W;
  // 차례: 하늘을 산다 → 겪을 모습을 얻는다 → 서로 대고 몸에 댄다(판마다 한 차례). 한 차례의 몫들은 서로 기대지 않는다
  const TIMES = +(rest.find((x) => /^\d+번$/.test(x)) ?? '3번').slice(0, -1),
    past = (c, n) => heap(span(n, (k) => got(`${c}.${k}`) ?? [])),
    STAGE = [
      { name: '하늘', jobs: () => [...span(again ? HALVES : LIVES, (i) => `h${i}`), ...span(2, (i) => `n${i}`)], run: (n) => again ? (n[0] === 'h' ? R.heavens(0.5, 1 + +n.slice(1), 0, 12 * (n.slice(1) % 2)) : R.heavens(3, 1 + +n.slice(1), 1)) : R.heavens(DAYS + (n[0] === 'n' ? 1 : 0), 1 + +n.slice(1), n[0] === 'n') },
      { name: '모습', jobs: () => G.map((_, i) => `s${i}`), run: (n) => states(R, G[+n.slice(1)], airs(lives())) },
      ...span(TIMES, (n) => {
        const run = (name) => {
            W ??= work(R, all(), airs(lives()), sky().near);
            const c = name.split('.')[0],
              [i, j] = c.slice(1).split('_').map(Number);
            return c === 'bare' ? W.bare(n) : c[0] === 'a' ? W.still(i) : c[0] === 'p' ? W.hands(i) : c[0] === 't' ? W.things(i, j, n, past(c, n)) : W.body(i, n, past(c, n));
          },
          pairs = (f) => () => {
            const S = all(),
              C = chunks(S);
            if (WHO) return [];
            return S.flatMap((o, i) => (o.pair && !R.soaks(o.like) ? C.flatMap((q, c) => (f(!!o.fire, q.fire) && !(old1(o.g) && old1(q.g)) ? [[q.fire ? 0 : 1, `t${i}_${c}.${n}`]] : [])) : [])).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
          };
        /* 쓸모가 큰 것부터: 몸에 닿는 것, 무엇에 불이나 물을 대면 되는 것과 불을 덮는 것, 불끼리 */ return [
          { name: `${n + 1}판 몸`, n, jobs: () => [`bare.${n}`, ...all().flatMap((o, i) => (old1(o.g) ? [] : [`b${i}.${n}`, ...(n ? [] : [`a${i}.0`, `p${i}.0`])]))], run },
          { name: `${n + 1}판 대어 보기`, n, jobs: pairs((a, b) => !(a && b)), run },
          { name: `${n + 1}판 불끼리`, n, jobs: pairs((a, b) => a && b), run },
        ];
      }).flat(),
    ];
  const mine = async (st) => {
    for (const n of st.jobs()) {
      if (Date.now() - t0 > LIMIT) return;
      /* 먼저 잡은 쪽이 한다. 잡아 놓고 죽었으면 다음에 부를 때 다시 한다 */ if (got(n)) continue;
      try {
        fs.closeSync(fs.openSync(new URL(`${n}.${id}.${process.ppid}`, D), 'wx'));
      } catch {
        continue;
      }
      try {
        put(n, st.run(n));
      } catch (e) {
        /* 세계의 고장이다. 그 몫은 못 겪은 것으로 두고 나머지를 이어 간다. 법칙이 바뀌면 다시 겪는다 */ put(n, [], e.message);
      }
    }
  };
  if (ways) return mine(STAGE[part]);
  // 여태 겪은 것으로 엮어 넣는다
  const tie = (n) => {
    if (changed(law, print()).length) throw new Error('겪는 동안 법칙이 바뀌었다. 다시 한다');
    const S = all(),
      { skies, weigh: ws, days, body } = sky(),
      P = (c) => S.flatMap((_, i) => got(`${c}${i}.0`) ?? []),
      A = airs(lives()),
      smells = S.map((a) => sniffs(R, a, span(3, (i) => [A.day(i), A.night(i)]).flat())),
      look = work(R, S, A, []).look.map((l, i) => ((smell) => ({ ...l, ...(Object.keys(smell).length ? { smell } : {}) }))(reek(smells[i]))),
      via = (i) => {
        const L = S.map((q, j) => [q.pair && q.g === S[i].g ? apart(rough(look[j]), rough(look[i])) + (S[i].n ? many(S[i].n, q.n) : 0) : Infinity, j]).sort((a, b) => a[0] - b[0]);
        return L[0][1];
      },
      now = read(F),
      out = {
        /* via 서로 대어 본 것 가운데 가장 가까운 것 */ look: look.map((l, i) => ({ ...l, ...(S[i].pair ? {} : { via: via(i) }) })),
        skies,
        days,
        things: [...P('a'), ...S.flatMap((q, i) => (q.pair ? chunks(S).flatMap((_, c) => past(`t${i}_${c}`, n).flatMap(met)) : []))],
        body: [...body, ...past('bare', n).map((o) => row(o.R, o.x)), ...S.flatMap((_, i) => past('b' + i, n).map((o) => row(o.R, o.x)))].filter((r) => r.no || (r.pose && !r.heal) || r.do || r.gap === 0 || r.hit || r.worn || r.l.length || r.late || r.turn || r.sleep),
        hands: P('p'),
        /* 겪던 몸이 늘 입고 있던 것 */ wear: [...new Set(R.WEAR.map((q) => q.kind))],
        law: { ...(how === 'all' ? { all: 1 } : {}), things: law, body: law },
      };
    /* 모습의 칸마다의 무게: 그 칸이 다를 때 삼키고 곁에 있고 대어 본 일이 얼마나 다르더라 */ out.weigh = {
      look: heft(out, S, smells),
      sky: ws,
    };
    fs.writeFileSync(F, JSON.stringify(out));
    const say = ['look', 'things', 'body', 'hands'].map((k) => {
      const A = new Set((now?.[k] ?? []).map((r) => JSON.stringify(r))),
        B = new Set(out[k].map((r) => JSON.stringify(r)));
      return `${k} ${B.size}줄(새것 ${[...B].filter((r) => !A.has(r)).length})`;
    });
    console.log(`써 넣음: ${say.join(' · ')} · 겪은 하늘 ${skies.length} · 무게 ${JSON.stringify(out.weigh)}`);
  };
  const n = +(rest.find((x) => /^\d+$/.test(x)) ?? os.availableParallelism());
  for (const [k, st] of STAGE.entries()) {
    const todo = () => st.jobs().filter((x) => !got(x)),
      before = todo().length,
      t1 = Date.now();
    if (before) await Promise.all(span(n, () => new Promise((go) => spawn(process.execPath, [new URL(import.meta.url).pathname, land, how, `${k}/${n}`, `${TIMES}번`, ...rest.filter((x) => /^(것|몸|겪은것)=/.test(x)), `${Math.max(1, Math.round((LIMIT - (Date.now() - t0)) / 1000))}초`], { stdio: 'inherit' }).on('close', go))));
    const left = todo();
    console.log(`${land} ${st.name}: 몫 ${st.jobs().length} · 이번에 ${before - left.length} · 남음 ${left.length} · ${Math.round((Date.now() - t1) / 1000)}초`);
    for (const f of fs.readdirSync(D)) if (f.endsWith('.' + process.pid)) fs.unlinkSync(new URL(f, D));
    /* 몸의 줄이 다 있으면 나머지는 겪은 데까지로 엮는다. 바로 쓸 수 있다 */ const n0 = st.n;
    if (n0 !== undefined && (before || k === STAGE.length - 1) && !(left.length && st === STAGE[2])) tie(n0 + 1);
    if (left.length) return (process.exitCode = 3);
  }
  const bad = fs.readdirSync(D).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), read(new URL(f, D))]).filter(([, o]) => o?.id === id && o.err);
  for (const [f, o] of bad) console.log('못 겪음', f, o.err);
  console.log(`모두 ${Math.round((Date.now() - t0) / 1000)}초 · 세계가 멈춰 못 겪은 몫 ${bad.length}`);
};
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) await main(process.argv.slice(2));
