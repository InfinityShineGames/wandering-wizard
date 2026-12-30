// 기억. 믿는 것은 늘 마지막으로 본 대로다. 보였어야 하는데 안 보인 것은 「없더라」로 고쳐 적고 지우지 않는다
// 마음 m 은 글로 적을 수 있는 값뿐이다
import { JAM, jam } from './jam.js';
import { NEED, catches, gaze, points, index, hides, left, looks, upto, veils } from '../0-kernel/sight.js';
import { eyeOf } from '../0-kernel/arm.js';
import { holds, PLAIN, same } from '../0-kernel/gist.js';
import { hazy } from '../0-kernel/light.js';
import { bulk, STUFFED } from '../0-kernel/body.js';
import { line, midOf, ahead } from '../0-kernel/path.js';
import { SNIFF, wafts } from '../0-kernel/nose.js';
import { make as foods } from './food.js';
// 같은 것으로 보는 거리(m) · 어긋난 일을 기억하는 동안(초). 잠정
const SAME = 0.3,
  SOUR = 7200;
// 안 됐던 데가 거기인가. 적을 때도 찾을 때도 이 자 하나로 본다
export const there = (a, b) => (a[0] - b[0]) * (a[0] - b[0]) + (a[2] - b[2]) * (a[2] - b[2]) < SAME * SAME;
const gap = (a, b) => Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2]));
// 다시 보지 않아도 그 자세로 거기 그대로 있다고 믿는 동안(초). 선 사람은 곧 움직이고, 앉은 사람은 한참, 누운 사람은 한잠을 거기 있다 · 사람이 걷는 빠르기(m/s). 잠정
const TRUST = { stand: 60, sit: 1800, kneel: 600, crawl: 30, lie: 28800 },
  STROLL = 1.35,
  /* 이만큼 머물렀으면(초) · 다니는 데에서 이만큼 떨어졌으면(m) 새로 다니는 데다. 잠정 */ STAY = 300,
  APART = 3;
// 그 사람의 숨을 눈이나 귀나 살로 안 때마다. breath 1 쉰다, 0 안 쉰다, 없으면 모른다. moves 몸짓을 한다
// m.mute { 얼굴: 숨이 없는 줄 안 때 } · m.revived 숨이 없다가 도로 쉬거나 움직인 것을 겪은 가장 긴 동안(초)
const breathes = (m, f, breath, moves, t) => {
  const since = m.mute?.[f];
  if (breath || moves) {
    if (since === undefined) return;
    m.revived = Math.max(m.revived ?? 0, t - since);
    delete m.mute[f];
  } else if (breath === 0 && since === undefined) m.mute = { ...m.mute, [f]: t };
};
const stays = (q, t) => t - q.t < (TRUST[q.pose] ?? 60);
// 안 됐던 것을 다시 하려면 몇 번쯤 해야 될 것 같나. 같은 데서 같은 것을 하면 같은 일이 난다. 그사이 무엇이 달라져 이제는 될 수도 있는 만큼은 지난 때를 따라 는다(반이 되는 데 SOUR). 안 된 수(k)만큼 곱한다
export const odds = (f, t) => {
  const b = 1 + SOUR / Math.max(1, t - f.t);
  let r = 1,
    k = Math.max(0, f.k);
  for (; k >= 1 && r < 1e9; k--) r *= b;
  return r * (1 + (b - 1) * Math.min(1, k));
};
// 본 것을 알던 것 위에 적는다. 새로 본 어림이 알던 값을 품으면 알던 값을 둔다: 멀리서 흘끗 본 것이 가까이서 본 것이나 세어 본 것을 지우지 않는다
// 이번에 못 본 속은 알던 대로 두고, 코앞에서 맡지 않았으면(d) 냄새도 알던 대로 둔다: 바람을 등진 데서는 안 난다. 코앞에서 맡았는데 안 나면 없어진 것이다
const keep = (old, now, g) => {
    const o = { ...now };
    for (const n of ['n', 'wet', 'burnt', 'thin']) if (old?.[n] !== undefined && now[n] !== undefined && holds(old[n], now[n], g)) o[n] = old[n];
    return o;
  };
// knew: 앞서 본 적이 있다. 그때 속까지 보았으면(deep 이 없다) 이번에 속을 못 보았어도 알던 속 그대로다. 빈 줄 알던 그릇도 같다
const over = (old, now, d, knew = !!old) => {
  const g = now.r ?? PLAIN /* 결이 안 적힌 것은 가까이서 본 것이다 */,
    o = keep(old, now, g);
  if (now.deep && (old?.in || (knew && !old.deep))) {
    delete o.deep;
    if (old.in) o.in = old.in;
  } else if (now.in && old?.in) {
    const L = [...old.in];
    o.in = now.in.map((x) => {
      const i = L.findIndex((y) => y.like === x.like && JSON.stringify(y.marks ?? 0) === JSON.stringify(x.marks ?? 0));
      return i < 0 ? x : keep(L.splice(i, 1)[0], x, g);
    });
  }
  const far = Object.entries(old?.smell ?? {}).filter(([n, v]) => now.smell?.[n] === undefined && d >= Math.min(SNIFF, wafts(v)));
  if (far.length) o.smell = { ...Object.fromEntries(far), ...now.smell };
  return o;
};
// 해 봤는데 안 됐다. 몇 번이나 그랬는지와 마지막 때를 적는다. 언제 다시 할지는 정하지 않는다: 될 가망이 준 만큼 드는 것이 늘 뿐이다(odds) 
const fail = (m, f) => {
  const was = m.fails.find((o) => o.do === f.do && o.like === f.like && o.by === f.by && /* 자리 없이 적은 것은 어디서 했든 같은 일이다 */ (o.p && f.p ? there(o.p, f.p) : o.p === f.p));
  m.fails = [...m.fails.filter((o) => o !== was), { ...f, t: m.t, k: 1 + (was?.k ?? 0) }];
};
export const make = (C) => {
  const F = foods(C);
  // 믿는 벽들로 눈길이 막히나
  const blocks = (m) => {
    /* 달려서 흔들리는 것은 눈도 손도 막지 않는다. 처음 표의 것도 그렇게 친다 */ const add = m.more.filter((o) => o.n > 0 && !o.hung && C.form(o).wide > C.HIDES).flatMap((o) => C.placed(o, o.p, o.q).map((b) => Object.assign(b, { of: o.id })));
    /* 눈길에는 작은 것도 달린 것도 걸린다 */ const all = m.more.filter((o) => o.n > 0).flatMap((o) => C.placed(o, o.p, o.q).map((b) => Object.assign(b, { of: o.id })));
    return { skip: (b) => b.i !== undefined && m.on[b.i] !== 1, more: add.length ? index(add) : null, all: all.length ? index(all) : null };
  };
  // 믿는 것들 사이로 그 점의 그것이 얼마만 한 크기로 보이나(m). 눈의 법칙과 같은 식이고, 막는 것이 무엇이든 다 막는 줄로 안다
  const glimpse = (m, B, eye, p, L, size, o) => {
    /* 땅에 다 묻힌 것은 안 보인다. 포기에 달린 것은 눈의 법칙이 아직 보여 준다 */ if (L && !o?.hung && L.every((b) => b.c[1] + b.e[1] < (C.y(b.c[0], b.c[2]) ?? -Infinity))) return 0;
    const d = Math.max(0.2, gap(eye, p)),
      big = L?.reduce((a, b) => (b.h[0] * b.h[1] * b.h[2] > a.h[0] * a.h[1] * a.h[2] ? b : a)),
      sky = big ? looks(big, [(p[0] - eye[0]) / d, (p[1] - eye[1]) / d, (p[2] - eye[2]) / d]) / (d * d) : (size * size) / (d * d),
      w = { sky, till: L ? upto(L, eye, p) : 0.999, thru: () => 0 },
      a = veils(C.veil, eye, p, { ...w, skip: (b) => B.skip(b) || !!L?.some((x) => x.i !== undefined && x.i === b.i) }),
      b = a && B.all ? veils(B.all, eye, p, { ...w, skip: (b) => !!L?.some((x) => x.of !== undefined && x.of === b.of) }) : [];
    return a && b ? size * Math.sqrt(left([...a, ...b]) * hazy(m.fog ?? 0, d)) : 0;
  };
  // 믿는 것들 사이로 그 점이 보이나. L 은 보려는 그것의 상자들
  const clear = (m, B, eye, p, L) => glimpse(m, B, eye, p, L, 2 * Math.max(...L.flatMap((b) => b.h)), { hung: 1 }) > NEED * gap(eye, p);
  return {
    blocks,
    clear,
    bodies,
    // 닿은 것: 제 몸, 끝난 몸짓의 결과
    near: (m, v) => {
      m.t = v.t;
      m.light = v.light;
      /* 자면 모르고, 앞서 안 대로다 */ m.fog = v.weather?.fog ?? m.fog ?? 0;
      const had = m.self?.hands ?? [];
      m.self = v.self;
      m.movers = v.movers;
      /* 업은 몸의 가슴은 등으로 안다 */ for (const d of v.did) if (d.act.to?.back && !d.no && !d.cut && d.act.what?.face !== undefined) m.bears = d.act.what.face;
      const on = v.self.touch?.back.find((o) => o.breath !== undefined);
      if (on && m.bears !== undefined) breathes(m, m.bears, on.breath, 0, v.t);
      else if (!on) delete m.bears;
      /* 들린 숨은 그쪽에 있는 줄 아는 사람의 것이다. 둘이 붙어 있으면 가까운 쪽 */ for (const h of v.heard)
        if (h.noise === 'breath') {
          const p = [m.self.p[0] + h.from[0], 0, m.self.p[2] + h.from[1]],
            d = (f) => gap([m.folk[f].p[0], 0, m.folk[f].p[2]], p),
            f = Object.keys(m.mute ?? {}).filter((i) => m.folk[i] && d(i) < 1).sort((a, b) => d(a) - d(b))[0];
          if (f !== undefined && !Object.keys(m.folk).some((i) => d(i) < d(f))) breathes(m, f, 1, 0, v.t);
        }
      /* 눈앞에서 뜨고 잠기고 나온 몸, 남이 들어 낸 몸. 다시 둘러보기 앞에 안다 */ for (const h of v.happened) {
        const f = h.whom?.face ?? (h.swims || h.sunk || h.ashore ? h.who?.face : undefined),
          { swims, flails, sunk, ...q } = m.folk[f] ?? {};
        if (q.p) m.folk[f] = { ...q, ...(h.whom ? {} : { p: h.p, t: v.t, ...(h.swims ? { swims: 1 } : {}), ...(h.flails ? { flails: 1 } : {}), ...(h.sunk ? { sunk: 1 } : {}) }) };
      }
      m.fails = m.fails.filter((f) => (f.k !== undefined ? odds(f, v.t) > 1.1 : v.t - f.t < Math.max(SOUR, f.sour ?? 0)));
      const balk = (f) => fail(m, f),
        /* 그 몸짓을 하려던 때 그 손에 있던 것. 놓기도 앞에 손에서 빠졌으면 놓으려던 자리의 탓이 아니라 그것을 놓친 것이다 */ held = (d, i) => v.did.slice(0, v.did.indexOf(d)).flatMap((q) => q.got ?? []).at(-1)?.like ?? had[i]?.like ?? (m.doing?.acts ?? []).slice(0, d.i ?? 0).findLast((o) => o.act.how === 'grip')?.act.what.like;
      /* 나서려는데 쥐거나 진 것이 무거워 발이 안 떨어졌다. 그만큼 들고는 한동안 안 나선다 */ if (v.felt.some((f) => f.what === 'heavy') && (v.self.act?.do === 'go' || v.did.some((d) => d.do === 'go' && !d.moved))) m.fails = [...m.fails.filter((f) => f.do !== 'haul'), { do: 'haul', load: v.self.load, p: v.self.p, t: v.t, sour: JAM }];
      /* 쥐거나 진 채 일어서려다 눌렸다. 그 자리가 안 되는 것이 아니라 그만큼 지고는 못 일어서는 것이다 */ const sunk = v.felt.some((f) => f.what === 'press') && (v.self.hands.length || (v.self.back ?? []).length) && v.did.some((d) => d.do === 'pose' && d.act.pose === 'stand' && d.no);
      if (sunk) m.fails = [...m.fails.filter((f) => f.do !== 'haul'), { do: 'haul', load: v.self.load, p: v.self.p, t: v.t, sour: JAM }];
      /* 한 발도 못 뗀 것이 제 몸 탓인가: 앉거나 누운 채였거나, 든 것에 눌렸다. 길 탓이 아니다 */ const own = (d) => !d.moved && ((v.self.pose !== 'stand' && v.self.pose !== 'crawl') || m.fails.some((f) => f.do === 'haul' && f.t >= v.t - d.sec - 1));
      for (const d of v.did) {
        const g = d.act;
        /* 길의 끝에 못 닿았다: 선 데 앞이 막힌 것이다(사람에게 막히면 끊긴 것으로 온다) */ if (g.do === 'go' && g.path && !d.cut && !own(d)) {
          const e = g.path.at(-1),
            /* 방금 멎은 데는 제 몸이 아는 그대로다. 적어 둔 자리는 어림이라 칸의 금 위에 서면 딴 칸이 된다 */ at = d === v.did.at(-1) ? v.self.p : d.at,
            x = e[0] - at[0],
            z = e[2] - at[2],
            n = Math.sqrt(x * x + z * z);
          if (n > 0.3) {
            /* 한 발도 못 뗐으면 그쪽은 막힌 것이다. 거듭 그러면 그 길을 접는다 */ if (!d.moved) jam(m, g.path);
            const q = ahead(g.path, at).find((p) => (p[0] - at[0]) * (p[0] - at[0]) + (p[2] - at[2]) * (p[2] - at[2]) > 1e-4) ?? e,
              w = [];
            /* 그 쪽으로 처음 들어가려던 칸 */ line(C.grid.map, at, q, (c) => (w.push(c), false));
            if (w[0] >= 0) {
              const [a, b] = midOf(C.grid.map, w[0]);
              /* 같은 칸에 또 막혔으면 그때만 새로 적는다 */ m.fails = [...m.fails.filter((f) => f.do !== 'go' || f.p[0] !== a || f.p[2] !== b), { do: 'go', p: [a, at[1], b], t: v.t }];
            }
          }
        }
        /* 손을 뻗었는데 빈손이다: 거기 그것이 없더라 */ if (g.how === 'grip' && !d.got.length && !d.cut) {
          balk({ do: 'grip', p: g.what.p, like: g.what.like });
          /* 닿았는데 못 든 것이면 거기 있는 것이다 */ if (!v.felt.some((f) => f.what === 'heavy')) less(m, g.what, Infinity, v.t);
        }
        if (g.how === 'grip') for (const x of d.got) less(m, { ...g.what, like: x.like }, x.n, v.t);
        /* 하나도 못 삼켰다 */ if (g.do === 'gulp' && !d.cut && !(d.n > 0)) {
          balk({ do: 'gulp', p: g.what.p ?? v.self.p, like: g.what.like });
          /* 혼자 쥔 손에 그대로 있고 배도 안 찼는데 안 넘어갔으면, 이대로는 못 먹는 것이다 */ if (v.self.belly < STUFFED && v.self.hands.some((h) => h.like === g.what.like && !h.with)) F.tried(m, g.what.like, v.t);
        } else if (g.do === 'gulp' && d.n > 0) {
          F.tried(m, g.what.like);
          if (m.ate) F.felt(m, g.what.like, m.ate, v.self.g, d.n);
        }
        /* 손을 얹으려다 안 닿았으면 거기 있는 그 사람에게는 안 닿는 것이다 */ if (g.how === 'lay' && d.no && !d.cut && g.what.self) balk({ do: 'touch', p: g.to.hand?.p ?? v.self.p, like: g.to.hand?.face });
        /* 업으려는데 안 업혔다 */ else if (g.to?.back && d.no && !d.cut) balk({ do: 'lift', like: g.what.face });
        /* 떠 담으려는데 안 떠졌으면 거기 그것이 없는 것이고, 놓으려는데 안 놓였으면 그 자리가 안 되는 것이다 */ else if (g.how === 'lay' && d.no && !d.cut) balk(g.what.p ? { do: 'grip', p: g.what.p, like: g.what.like } : ((x) => (x && !v.self.hands.some((h) => h.like === x) ? { do: 'slip', like: x } : { do: 'lay', p: g.to.p ?? g.to.in?.p ?? v.self.p }))(held(d, g.what.hand)));
        /* 힘을 써도 꿈쩍 않는다. 그 연장으로는 안 되는 것이다 */ if (g.do === 'force' && g.on?.p && d.no && !d.cut) balk({ do: 'force', p: g.on.p, like: g.on.like, by: g.with?.like ?? '-' });
        /* 등에서 그쪽으로는 못 내려선다 */ if (g.how === 'drop' && g.what?.self && g.dir && d.no) m.fails.push({ do: 'down', p: [v.self.p[0] + g.dir[0] * 0.55, v.self.p[1], v.self.p[2] + g.dir[1] * 0.55], t: v.t, sour: 60 });
        if (g.do === 'pose' && g.pose !== v.self.pose && !d.cut && !(sunk && g.pose === 'stand')) {
          balk({ do: g.pose === 'stand' ? 'up' : 'pose', p: g.at ?? v.self.p });
          /* 못 일어선 것은 설 데만의 탓이 아니다. 누운 이 데서 못 일어선 것이다(위에 넘어진 침대) */ if (g.pose === 'stand' && g.at && !there(g.at, v.self.p)) balk({ do: 'up', p: v.self.p });
        }
      }
      /* 먹고 마시고 쉰 데는 다니는 데가 된다. 처음 온 사람도 이렇게 제 데가 생긴다 */ for (const d of v.did) if ((d.do === 'gulp' && d.n > 0) || (d.do === 'rest' && d.sec > STAY)) if (!m.places.some((o) => gap(o.p, d.at) < APART + (o.r ?? 0))) m.places = [...m.places, { p: d.at, r: 1.5, fresh: 1 }];
      /* 삼키기 앞의 몸. 먹고 나서 달라진 만큼을 여기에 견준다 */ if (v.self.act?.do !== 'gulp') m.ate = { hunger: v.self.g.hunger, thirst: v.self.g.thirst };
    },
    // 둘러본 것. 새로 적은 것들을 돌려준다 [{ i 처음 표의 몇째 } · { id 놓인 것 } · { face 사람 }]: 새로 보였거나, 있던 것이 없거나, 알던 구간을 벗어났다. 어느 쪽인지는 안 적는다
    // 얼마나 곱게 보았는지(r)와 언제 보았는지(t)만 달라진 것은 새것이 아니다
    round: (m, v) => {
      const fresh = [],
        /* 칸의 차례가 달라도 같은 글이 되게 */ says = (l) =>
          Object.entries({ n: 1, ...l, r: 0, t: 0, in: l.in?.map(says).sort() })
            .map((e) => JSON.stringify(e))
            .sort()
            .join();
      C.land.round(m, v);
      const eye = eyeOf(m.self.p, m.self.pose, m.tall),
        seen = new Set(),
        lit = new Map(v.floor.map(([c, b]) => [c, b])),
        t = v.t,
        /* 무엇에서 무슨 냄새가 나더라 */ sniff = (like, l) => {
          for (const q of [{ like, smell: l?.smell }, ...(l?.in ?? [])]) if (q.smell && Object.keys(q.smell).some((n) => !m.smelt[q.like]?.[n])) m.smelt = { ...m.smelt, [q.like]: { ...m.smelt[q.like], ...q.smell } };
        };
      /* 나란히 놓인 같은 것들을 섞지 않는다: 그 자리에 그대로 있는 것부터 짝을 짓고, 남은 것을 가장 가까운 것에 잇는다 */ const like = (x, o) => x.like === o.like && !x.hung === !o.hung && JSON.stringify(x.marks ?? 0) === JSON.stringify(o.marks ?? 0) && !seen.has('m' + x.id),
        stay = new Map();
      for (const o of v.things) {
        if (o.i !== undefined) continue;
        const k = m.more.find((x) => x.n > 0 && gap(x.p, o.p) < 0.03 && like(x, o));
        if (!k) continue;
        stay.set(o, k);
        seen.add('m' + k.id);
      }
      for (const o of v.things) {
        if (o.i !== undefined) {
          seen.add(o.i);
          const old = m.look[o.i] ?? { n: C.first[o.i].n, ...(C.within(m, o.i) ? { in: C.within(m, o.i) } : {}) },
            look = over(old, o.look ?? {}, gap(eye, C.first[o.i].p), !!m.look[o.i]);
          if (m.on[o.i] !== 1 || says(look) !== says(old)) fresh.push({ i: o.i });
          m.on[o.i] = 1;
          delete m.gone[o.i];
          if (o.look || m.look[o.i] || old.in || C.first[o.i].n !== 1) m.look[o.i] = { ...look, t };
          sniff(C.first[o.i].kind, o.look);
          continue;
        }
        /* 달린 것과 떨어진 것은 다른 것이다 */ let k = stay.get(o) ?? m.more.filter((x) => gap(x.p, o.p) < SAME && like(x, o)).reduce((a, x) => (!a || /* 거기 있다고 믿는 것이 먼저다. 제 손이 놓고 아직 눈으로 못 본 것이 그것이다 */ (x.n > 0) > (a.n > 0) || ((x.n > 0) === (a.n > 0) && gap(x.p, o.p) < gap(a.p, o.p)) ? x : a), null);
        /* 없어졌던 것 가운데 똑같은 것이 있으면 그것이 옮겨진 것으로 안다 */ k ??= m.more.find((x) => x.n === 0 && x.like === o.like && !x.hung === !o.hung && JSON.stringify(x.marks ?? 0) === JSON.stringify(o.marks ?? 0) && !seen.has('m' + x.id));
        if (!k) {
          k = { id: m.nid++ };
          m.more.push(k);
        }
        const at = k.p && same(k.p, o.p, gap(eye, o.p)) ? k.p : o.p,
          old = k.n > 0 && at === k.p && says({ ...k.look, n: k.n, q: k.q, shape: k.shape });
        /* 언제부터 거기 있나 */ if (!k.p || gap(k.p, o.p) >= SAME || k.n === 0) {
          k.from = t;
          delete k.laid;
        }
        /* 모양과 자국도 볼 때마다 지금 것으로 */ delete k.shape;
        delete k.marks;
        const look = over(k.look && { ...k.look, n: k.n }, { ...o.look, n: o.look.n ?? 1 }, gap(eye, o.p)),
          n = look.n;
        /* 하나뿐인 것에는 수를 안 적는다 */ if (n === 1) delete look.n;
        Object.assign(k, { like: o.like, /* 알던 자리와 어긋나지 않으면 알던 자리다 */ p: at, q: o.q, look, n, t }, o.shape ? { shape: o.shape } : {}, o.marks ? { marks: o.marks } : {}, o.hung ? { hung: 1 } : {});
        if (says({ ...k.look, n: k.n, q: k.q, shape: k.shape }) !== old) fresh.push({ id: k.id });
        /* 거기 지금 있는 것을 보았으면, 같은 자리에 「없더라」로 남은 같은 것의 줄은 지운다. 한 자리에 한 줄이다 */ m.more = m.more.filter((x) => x === k || x.n !== 0 || x.like !== k.like || !same(x.p, k.p, gap(eye, k.p)));
        seen.add('m' + k.id);
        sniff(o.like, o.look);
      }
      m.folk = m.folk ?? {};
      for (const q of v.people) {
        if (q.face === undefined) continue;
        const old = m.folk[q.face];
        if (!old || old.gone || !same(old.p, q.p, gap(eye, q.p)) || /* 돌아선 것은 새것이 아니다 */ says({ ...old, p: 0, dir: 0 }) !== says({ ...q, p: 0, dir: 0 })) fresh.push({ face: q.face });
        m.folk[q.face] = { ...q, t };
        breathes(m, q.face, q.sunk ? 0 : q.breath, q.act !== 'rest' || q.flails, t);
      }
      /* 믿던 것 가운데 보였어야 하는데 안 보인 것 */ const B = blocks(m),
        /* 앞에 선 사람과 그가 든 것도 가린다 */ crowd = v.people.map((q) => ({ p: q.p, pose: q.pose, tall: q.tall, r: Math.max(0, ...q.hands.map((h) => C.form(h).wide)) })),
        /* 고개를 안 돌리고 본 것이면 몸이 향한 쪽에서 눈에 드는 데만 본 것이다. 끝에 걸친 것은 못 본 셈으로 친다 */ to = v.ahead ? gaze(eye, m.self.q, m.self.pose, 0.85) : () => true,
        gleam = (c) => {
          for (; c >= 0; c -= C.NN) if (lit.has(c)) return lit.get(c);
        };
      const should = (o, self) => {
          const f = self.i !== undefined ? C.first[self.i] : o,
            L = self.i !== undefined ? f.boxes : C.placed(o, o.p, o.q).map((b) => Object.assign(b, { of: o.id })),
            p = points(L)[0],
            /* 그 칸이나 그 곁의 바닥이 보일 때만 밝기를 안다. 바닥이 없는 높은 데는 그 밑만큼 밝은 줄로 안다. 그 밖은 믿던 대로 둔다 */ b = gleam(C.spot(p));
          return b !== undefined && to(p) && catches(gap(eye, p) * 1.1, C.form(f).wide, b) && !hides(crowd, eye, p) && catches(gap(eye, p) * 1.1, glimpse(m, B, eye, p, L, C.form(f).wide, { hung: o ? o.hung : f.loose }), b);
        },
        round = [];
      for (const [c, , hid] of v.floor) {
        /* 바닥을 본 칸만 본 데다 */ if (hid !== 0 && c < C.NN) m.when[c] = t;
        round.push(c);
      }
      /* 다 따져 본 뒤에 한꺼번에 고쳐 적는다. 하나를 지우고 그 뒤의 것을 따지면, 가려서 안 보인 것까지 없다고 여긴다 */ const lost = [...round, ...C.high.filter((c) => !lit.has(c) && gleam(c) !== undefined)].flatMap((c) => (C.cells.get(c) ?? []).filter((i) => m.on[i] === 1 && !seen.has(i) && should(null, { i }))),
        lone = m.more.filter((o) => o.n > 0 && !seen.has('m' + o.id) && should(o, { id: o.id }));
      /* 사람도 같다: 거기 있었으면 보였어야 하는데 안 보이면 거기 없더라. 누군지 모를 몸이 거기 보이면 그 사람일 수도 있으므로 고쳐 적지 않는다 */ const dim = v.people.filter((q) => q.face === undefined),
        empty = (q) => {
          const [, top] = bulk(q.pose, q.tall),
            p = [q.p[0], q.p[1] + top * 0.6, q.p[2]],
            b = lit.get(C.spot(p));
          return b !== undefined && to(p) && catches(gap(eye, p) * 1.1, top, b) && !hides(crowd, eye, p) && catches(gap(eye, p) * 1.1, glimpse(m, B, eye, p, null, top), b);
        };
      for (const q of Object.values(m.folk)) if (q.t !== t && !q.gone && !dim.some((o) => gap(o.p, q.p) < SAME * 2) && empty(q)) {
        q.gone = t;
        fresh.push({ face: q.face });
      }
      /* 누군지 몰라도 몸이 있으면 자리는 찼다. 다시 보일 때까지 거기 있다고 믿는다 */ const was = m.dim.filter((q) => !v.people.some((o) => gap(o.p, q.p) < SAME * 2) && !empty(q)).sort((a, b) => a.t - b.t);
      /* 몸은 하나라 한 번에 한 자리에만 있다. 새로 보인 누군지 모를 몸은, 그동안 걸어올 수 있던 데에 있던 몸이 옮겨 온 것이다. 걷는 몸은 자리로 적지 않는다 */ for (const o of v.people) {
        if (m.dim.some((q) => gap(o.p, q.p) < SAME * 2)) continue;
        const i = was.findLastIndex((q) => gap(o.p, q.p) < STROLL * (t - q.t) + SAME);
        if (i >= 0) was.splice(i, 1);
      }
      m.dim = [...dim.filter((q) => q.still).map((q) => ({ ...q, t })), ...was.filter((q) => stays(q, t))];
      fresh.push(...lost.map((i) => ({ i })), ...lone.map((o) => ({ id: o.id })));
      for (const i of lost) {
        m.on[i] = 0;
        m.gone[i] = t;
        delete m.look[i];
      }
      for (const o of lone) {
        o.n = 0;
        o.t = t;
      }
      /* 제가 놓은 것이 놓으려던 데에 없으면(차 있어 밀려났다) 그 자리는 안 되는 데다 */ for (const o of m.more) if (o.put) {
        if (o.n === 0 || gap(o.p, o.put) >= 0.03) fail(m, { do: 'lay', p: o.put });
        delete o.put;
      }
      return fresh;
    },
  };
  // 거기 있다고 믿는 몸들. 누군지 아는 사람과 모르는 몸
  function bodies(m) {
    return [...Object.values(m.folk), ...m.dim].filter((q) => !q.gone && stays(q, m.t));
  }
  // 거기 있던 그것이 n 만큼 줄었다고 고쳐 적는다
  function less(m, w, n, t) {
    if (!w.p || w.like === undefined) return;
    /* 손이 간 것은 그 점에서 가장 가까운 같은 것이다. 나란히 놓인 옆의 것을 지우지 않는다 */ const L = [];
    for (const o of m.more) {
      const d = gap(o.p, w.p);
      if (o.n <= 0 || d >= SAME) continue;
      if (o.like === w.like)
        L.push([d, () => {
          o.n = Math.max(0, o.n - n);
          o.t = t;
        }]);
      const c = o.look?.in?.find((x) => x.like === w.like);
      if (c) L.push([d, () => (c.n = Math.max(0, c.n - n))]);
    }
    for (const o of C.first) {
      if (!o.p || m.on[o.i] !== 1) continue;
      const d = gap(o.p, w.p);
      if (d >= SAME) continue;
      if (o.kind === w.like)
        L.push([d, () => {
          const have = (m.look[o.i]?.n ?? (m.look[o.i] ? 1 : o.n)) - n;
          if (have > 0) m.look[o.i] = { ...(m.look[o.i] ?? {}), n: have, t };
          else {
            m.on[o.i] = 0;
            m.gone[o.i] = t;
          }
        }]);
      const K = C.within(m, o.i),
        c = K?.find((x) => x.like === w.like);
      if (c) L.push([d, () => (m.look[o.i] = { ...(m.look[o.i] ?? {}), in: K.map((x) => (x === c ? { ...x, n: Math.max(0, x.n - n) } : x)), t })]);
    }
    L.sort((x, y) => x[0] - y[0])[0]?.[1]();
  }
};
export { gap };
