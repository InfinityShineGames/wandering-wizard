// 둘러막힌 데의 공기. 그 안에서 난 열이 데우고, 둘레의 벽 · 지붕 · 바닥을 지나, 또 트인 데로 샌다. 둘이 같아지는 온도가 거기의 기온이다
// 방이라는 것이 따로 있지 않다: 위가 덮이고 옆이 막힌 데가 공기 칸이다(2-from/cells). 같은 칸이면 어디서 묻든 한 공기다. 땅의 칸보다 작은 상자 속은 불이 난 데에서 열여섯 쪽으로 나가 잰다
import { between } from '../../0-kernel/sight.js';
import { canopy, chord, depth, sum } from '../../0-kernel/heat.js';
import { vapor } from '../../0-kernel/dry.js';
import { AIR as PRESS, dewy } from '../../0-kernel/steam.js';
import { O2 } from '../../0-kernel/body.js';
import { LUNG } from '../../0-kernel/toil.js';
import { RAYS } from './burn.js';
const /* 공기 1㎥ 를 1도 데우는 열(J) · 찬 공기가 잔 빈틈으로 번지는 빠르기(㎡/s) */ AIR = 1200,
  SEEP = 2.2e-5;
const Q = [[1, 0], [0.9239, 0.3827], [0.7071, 0.7071], [0.3827, 0.9239]],
  /* 옆으로 보는 열여섯 쪽 */ RAY = [...Q, ...Q.map(([a, b]) => [-b, a]), ...Q.map(([a, b]) => [-a, -b]), ...Q.map(([a, b]) => [b, -a])],
  /* 둘레를 찾는 거리(m) · 천장을 보는 높이 · 지붕이 끝나는 데를 찾는 걸음(m) */ FAR = 15,
  UP = 1.1,
  STEP = 0.75,
  /* 이보다 가까이서 막은 것은 그 앞에 놓인 것이다(그쪽의 가장 먼 것에 대한 몫) */ FRONT = 0.7,
  /* 불이 타는 데의 공기는 바깥보다 이만큼 덥다(도). 드나드는 빠르기를 셀 때만 쓴다. 잠정 */ HOT = 100,
  /* 안쪽 겉과 바깥 겉의 공기가 막는 만큼(㎡·도/W). ISO 6946 의 0.13 과 0.04 */ IN = 0.13,
  OUT = 0.04,
  /* 하루의 출렁임이 스미는 깊이 ÷ depth(30분): √(하루 ÷ π ÷ 30분) */ DAY = 3.91,
  /* 한쪽만 트인 데로 바람이 갈아 넣는 공기(m/s, 바람의 몫) · 더운 공기가 위로 나가고 찬 공기가 밑으로 드는 몫(BS 5925 의 0.025, 0.61 ÷ 3) */ GUST = 0.025,
  STACK = 0.2,
  /* 벽의 바깥이라고 볼 만큼(m) · 온도가 같은 두 칸도 이만큼 다른 듯이 섞인다(도). 잠정 */ OUTER = 1,
  STILL = 0.5,
  /* 김 1kg/㎥ 이 1K 마다 누르는 만큼(kPa). 물의 기체 상수 */ STEAM = 0.4615;
export const make = ({ things, bodies, sky, ground, cells, airs, blocks, rev, breeze, burn, stir, cloak, soil, known }) => {
  // 타는 것 f 의 자리에서 잰 둘레. 작은 상자 속도 방과 같다. 저는 저를 안 가린다. 바로 곁의 것은 작은 것까지 본다
  const NEAR = new WeakMap();
  const about = (f) => {
    const had = NEAR.get(f.site);
    if (had && had.rev === rev()) return had.v;
    const p = things.at(f.k, 0).p,
      m = things.form(f.k),
      v = measure(p[0], p[1] + m.lo[1], p[2], m.hi[1] - m.lo[1] + 0.02, f.k, f.site.near);
    NEAR.set(f.site, { rev: rev(), v });
    return v;
  };
  const measure = (x, y, z, up, self, near = []) => {
    const G = blocks(),
      N = RAY.length,
      ray = (a, u) => {
        const b = between(G, a, a.map((v, i) => v + u[i] * FAR), self && ((b) => b.k === self)),
          c = b && chord(b, a, u, FAR);
        let r = b ? { k: b.k, h: b.h, i: b.i, d: c ? c[0] : FAR } : null;
        for (const x of near) {
          const c = chord(x.b, a, u, FAR);
          if (c && c[1] - c[0] > 1e-4 && (!r || c[0] < r.d - 1e-9)) r = { k: x.k, h: x.b.h, fill: x.fill, d: c[0] };
        }
        return r;
      },
      top = ray([x, y + up, z], [0, 1, 0]);
    if (!top) return null;
    const H = top.d + up,
      /* 지붕이 끝나는 데까지가 안이다. 거기까지 막은 것이 없으면 트인 데다 */ roof = RAY.map(([a, b]) => {
        const roofed = (d) => !!ray([x + a * d, y + up, z + b * d], [0, 1, 0]);
        let d = 0,
          to = STEP;
        while (to < FAR && roofed(to)) {
          d = to;
          to += STEP;
        }
        for (let i = 0; i < 3; i++) {
          const m = (d + to) / 2;
          if (roofed(m)) d = m;
          else to = m;
        }
        return to;
      }),
      /* 높이를 셋으로 갈라 본다 */ W = RAY.map(([a, b], j) =>
        [1, 3, 5].map((i) => {
          const h = ray([x, y + (H * i) / 6, z], [a, 0, b]);
          return h && h.d <= roof[j] ? h : { d: roof[j] };
        }),
      ),
      ends = W.map((R) => R.reduce((m, h) => (h.d > m.d ? h : m)));
    if (!W.flat().some((h) => h.k)) return null;
    const P = ends.map((h, i) => RAY[i].map((v) => v * Math.max(0.1, h.d))),
      next = (i) => P[(i + 1) % N],
      side = P.map((q, i) => Math.sqrt((q[0] - next(i)[0]) * (q[0] - next(i)[0]) + (q[1] - next(i)[1]) * (q[1] - next(i)[1]))),
      floor = P.reduce((s, q, i) => s + Math.abs(q[0] * next(i)[1] - q[1] * next(i)[0]) / 2, 0),
      over = [top, ...P.filter((_, i) => i % 2 === 0).map((q) => ray([x + q[0] / 2, y + up, z + q[1] / 2], [0, 1, 0]))],
      L = [];
    let gap = 0;
    const add = (r, A) => {
      if (!r?.k) gap += A;
      else {
        const o = things.of(r.k);
        const th = 2 * Math.min(...r.h),
          fill = r.fill ?? things.form(o.k).parts[r.i]?.fill ?? known.kinds[o.kind].fill ?? 1,
          same = L.find((x) => x.k === o.k && x.th === th && x.fill === fill);
        if (same) same.A += A;
        else L.push({ k: o.k, th, fill, A });
      }
    };
    W.forEach((R, i) => R.forEach((r) => add(r.d < FRONT * ends[i].d ? ends[i] : r, (((side[i] + side[(i + N - 1) % N]) / 2) * H) / 3)));
    for (const r of over) add(r, floor / over.length);
    return { P, L, gap, floor, V: floor * H, H, x, y, z, p: [x, y, z], R: Math.max(...ends.map((h) => h.d)) };
  };
  // 그 점이 작은 상자의 둘레 안에 있나
  const inside = (v, p) => {
    const x = p[0] - v.x,
      z = p[2] - v.z;
    if (p[1] < v.y - 1 || p[1] > v.y + v.H) return false;
    return v.P.some((a, i) => {
      const b = v.P[(i + 1) % v.P.length],
        n = a[0] * b[1] - a[1] * b[0],
        s = (x * b[1] - z * b[0]) / n,
        t = (a[0] * z - a[1] * x) / n;
      return n !== 0 && s >= -1e-9 && t >= -1e-9 && s + t <= 1;
    });
  };
  // 드나드는 공기(㎥/s). 안팎이 d 도 다를 때. more 그 밖에 트인 넓이(㎡)
  const vents = (v, more = 0) => {
    const E = [[v.gap + more, 0]] /* [넓이, 번져 가는 길이] */;
    for (const { k, th, fill, A } of v.L) {
      const [pass, path] = cloak.airs(things.of(k), fill, th);
      if (path) E.push([A * pass, path]);
      else E[0][0] += A * pass;
    }
    /* 바람을 안는 쪽 벽 바로 앞, 지붕 높이의 바람(BS 5925 의 U_r). 그 앞을 막은 것이 있으면 여리다 */ const w = sky.blows(),
      far = v.R + OUTER,
      { v: wind } = breeze.wind([v.p[0] - w[0] * far, v.p[1] + v.H, v.p[2] - w[1] * far]);
    /* 더울수록 빨리 나간다 */ const rise = STACK * Math.sqrt((9.8 * v.H) / 2 / 290);
    return (d) => {
      const u = GUST * wind + rise * Math.sqrt(Math.abs(d));
      let s = 0;
      if (u > 0) for (const [A, path] of E) s += A / (1 / u + path / SEEP);
      return s;
    };
  };
  // 그 불이 든 작은 상자 { V 속의 공기(㎥), Q 한 초에 바뀌는 공기(㎥), has(점) 그 안인가 }. 그 둘레가 칸 하나와 같거나 한데면 null: 칸의 공기는 칸이 쥔다
  const air = (f) => {
    const v = about(f),
      c = v && cells.of(f.p);
    return v && !(v.V > c?.V / 2) ? { V: v.V, Q: vents(v)(HOT), has: (p) => inside(v, p) } : null;
  };
  // 같은 초 같은 칸의 기온은 하나다
  const AT = { t: -1, was: '', M: new Map(), D: new Map() /* 칸 → 드나드는 공기 */ };
  const heat = (v, t) => {
    /* 데우는 것과 막는 것이 하나라도 달라졌으면 다시 센다 */ const was = `${stir()} ${cells.rev()}`;
    if (AT.t !== t || AT.was !== was) Object.assign(AT, { t, was, M: new Map(), D: new Map() });
    /* 벽의 온도도 데우는 것이다 */ const on = [...v.L, ...v.F].reduce((n, x) => n + (x.up ? 0 : x.A * things.of(x.k).s.heat), 0),
      q = AT.M.get(v.k);
    if (q?.on === on) return q.T;
    AT.D.delete(v.k);
    const T = reckon(v, t);
    AT.M.set(v.k, { on, T });
    return T;
  };
  // 그 점을 채운 공기 { v 어느 칸의 것인가(바깥 공기면 null), w 그 칸의 공기인 몫(지붕의 구멍 밑이면 1보다 작다), u 문을 지나는 빠르기(m/s, 나가면 0보다 크다), dir 문이 난 쪽 }
  // 안이 바깥보다 더우면 문의 위로 더운 것이 나가고 밑으로 찬 것이 든다. 안이 차면 거꾸로다
  const flows = (p, t) => {
    const s = cells.seat(p),
      m = s ? null : cells.mouth(p);
    if (!m) return { v: s?.v ?? null, w: s?.w ?? 0, u: 0, dir: null };
    const d = heat(m.v, t) - sky.air(t),
      up = p[1] - ground.y(p[0], p[2]) - m.lo;
    if (!d || up > m.H || up < 0) return { v: null, w: 0, u: 0, dir: null };
    /* 문의 반으로 나가고 반으로 든다 */ const u = 2 * STACK * Math.sqrt(((9.8 * m.H) / 2 / 290) * Math.abs(d)),
      off = up > m.H / 2 === d > 0;
    return { v: off ? m.v : null, w: off ? 1 : 0, u: off ? u : -u, dir: m.dir };
  };
  // 벽이 없는 만큼은 지붕 밑에 뜬 켜만 덥다(0-kernel/heat 의 canopy). 그 밑은 바깥 공기가 드나든다
  const layer = (v, t) => canopy({ W: sum(given(v, t).map((x) => x.W)), H: v.H, rim: v.side / v.H });
  // still 이면 그 켜를 뺀 공기다
  const at = (p, t, still) =>
    (({ v, w }) => {
      const sun = sky.air(t);
      if (!v) return sun;
      const { d, h } = v.open > 0 && !still ? layer(v, t) : { d: 0, h: 0 };
      return sun + w * ((1 - (v.open ?? 0)) * (heat(v, t) - sun) + (v.open ?? 0) * (p[1] - v.p[1] > v.H - h ? d : 0));
    })(flows(p, t));
  // 거기서 난 더운 것이 고이는 칸과 고이는 몫 { v, w }. 한데면 null. 지붕이 좁고 벽이 없으면 옆으로 빠져 오른다
  const keeps = (p) => ((s) => s && { v: s.v, w: s.w * s.v.holds })(cells.seat(p));
  // 공기를 데우고 산소를 쓰는 것들 [{ p, W 공기를 데우는 힘, burns 산소를 쓰는 힘 }]
  const warms = (t) => [
    /* 빛으로 나가는 몫은 벽과 몸이 바로 받는다. 나머지가 공기를 데운다 */ ...burn.fires().map((f) => ({ p: f.p, W: (1 - RAYS) * f.W, burns: f.W })),
    ...burn.hots().map((f) => ({ p: f.p, W: (1 - RAYS) * 2 * f.P, burns: 0, T: things.of(f.k).s.heat })),
    ...bodies.all().filter((b) => b.alive).map((b) => ({ p: things.mid(b.k, t), W: b.warm * (1 - LUNG), burns: b.warm })),
  ];
  // 칸 v 로 드나드는 공기(㎥/s) { out 바깥과, D 이웃한 칸과 [[이름, 빠르기]] }
  const drafts = (v, t) => {
    const T = heat(v, t);
    return { out: vents(v)(T - sky.air(t)), D: v.D.map(([k, A]) => [k, A * STACK * Math.sqrt(((9.8 * v.H) / 2 / 290) * Math.max(STILL, Math.abs(T - heat(cells.named(k), t))))]) };
  };
  // k 가 그 칸이거나 그 속에 든 칸인가: 속에서 난 열은 끝내 품은 칸으로 나온다
  const within = (u, v) => !!u && (u === v || within(u.up === null ? null : cells.named(u.up), v));
  // 그 칸에서 난 것이 공기를 데우는 힘들 [{ W 바깥 공기에 내줄 힘, T 제 온도. 타거나 산 것은 없다 }]
  const given = (v, t) => warms(t).flatMap((x) => ((q) => (q && within(q.v, v) && x.W * q.w ? [{ W: x.W * q.w, T: x.T }] : []))(keeps(x.p)));
  const reckon = (v, t) => {
    const sun = sky.air(t),
      over = v.up === null ? null : heat(cells.named(v.up), t),
      door = v.up === null ? 0 : (v.D.find((x) => x[0] === v.up)?.[1] ?? 0),
      /* 드나드는 공기의 온도: 바깥으로 트인 만큼은 바깥의 것, 품은 칸으로 트인 만큼은 거기의 것 */ out = over === null ? sun : door + v.gap > 0 ? (door * over + v.gap * sun) / (door + v.gap) : over;
    const mean = (sky.air(43200) + sky.air(0)) / 2,
      earth = depth(soil.lead, soil.dens, soil.c) * DAY,
      S = [] /* [1도에 새는 열(W), 그 밖의 온도] */;
    /* 맨땅의 바닥은 하루의 가운데 기온이다 */ S.push([v.earth / (IN + earth / soil.lead), mean]);
    for (const { k, th, A, up } of [...v.L, ...v.F]) {
      const o = things.of(k),
        m = cloak.of(o),
        /* 적힌 온도는 반 시간에 열이 스미는 켜의 것이다. 안팎의 켜 사이에 남은 두께만 출렁임을 삼킨다 */ x = Math.max(0, th / depth(m.lead, m.dens, m.c) - 2) / DAY;
      /* 벽은 제 지금 온도로 속의 공기를 데우거나 식힌다. 두꺼운 벽은 겉의 출렁임을 삼키고, 안에서 난 열도 그 깊이까지만 스민다 */ S.push(up ? [A / (IN + (th / m.lead + OUT) / (1 + x)), over] : [A / (IN + th / m.lead / 2 / (1 + x)), mean + (o.s.heat - mean) / (1 + x + (x * x) / 2 + (x * x * x) / 6)]);
    }
    /* 달궈진 것은 공기가 저보다 덜 더운 만큼만 준다: 공기가 저만큼 더우면 안 준다 */ const F = given(v, t);
    for (const { W, T } of F) if (T > sun) S.push([W / (T - sun), T]);
    const W = F.filter((x) => x.T === undefined).map((x) => x.W),
      num = sum([...W, ...S.map(([g, T]) => g * (T - out))]),
      all = sum(S.map((x) => x[0])),
      blow = vents(v, door);
    let d = num / all;
    for (let i = 0; i < 20; i++) d = (d + num / (all + AIR * blow(d))) / 2;
    return out + d;
  };
  // 거기 공기에 실린 것 { used 산소를 쓴 몫 0 ~ 1, damp 바깥보다 더 든 김(kg/㎥), smells { 냄새: 진하기 } }. 바깥과 같으면 null
  const holds = (p, t) =>
    (({ v, w }) => {
      const a = v && airs.of(v.C[0]);
      return !a || w === 1 ? a : { ...a, used: w * a.used, damp: w * a.damp, smells: Object.fromEntries(Object.entries(a.smells).map(([n, x]) => [n, w * x])) };
    })(flows(p, t));
  // 거기 공기에 든 산소의 몫
  const o2 = (p, t) => O2 * (1 - (holds(p, t)?.used ?? 0));
  // 거기 공기에 든 물의 누름(kPa)
  const has = (p, t) => {
    const { v, w } = flows(p, t),
      /* 지난 셈 뒤로 마른 물도 벌써 그 공기에 있다 */ d = (holds(p, t)?.damp ?? 0) + (v ? (w * airs.rising(v.C[0])) / v.V : 0);
    return vapor(sky.air(t), sky.dew(t)) + (d ? d * STEAM * (at(p, t) + 273) : 0);
  };
  // 물을 머금거나 고인 것의 겉(㎡). 한 칸의 것들은 그 공기를 이만큼씩 함께 채운다
  const damps = (o) => (things.sips(o.k) > 0 || things.visc(o.k) !== undefined ? things.form(o.k).skin * o.n : 0);
  const WET = { t: -1, M: new Map() };
  const shared = (v, t) => {
    if (WET.t !== t) {
      Object.assign(WET, { t, M: new Map() });
      const S = new Map();
      for (const o of things.all()) {
        const A = o.at.gut === undefined ? damps(o) : 0,
          c = A > 0 && flows(things.mid(o.k, t), t).v;
        if (c) (S.get(c.k) ?? S.set(c.k, []).get(c.k)).push(A);
      }
      for (const [k, L] of S) WET.M.set(k, sum(L));
    }
    return WET.M.get(v.k) ?? 0;
  };
  // k 가 거기서 sec 초 동안 1초에 1kg씩 마르면 그 공기에 차오르는 누름(kPa). 곁의 젖은 것들도 제 겉만큼 함께 채운다. 드나드는 공기가 실어 가는 만큼은 안 찬다. 한데면 0
  const fills = (k, sec, t) => {
    const p = things.mid(k, t);
    const { v, w } = flows(p, t);
    if (!v) return 0;
    const T = heat(v, t);
    if (!AT.D.has(v.k)) AT.D.set(v.k, ((q) => q.out + sum(q.D.map((x) => x[1])))(drafts(v, t)));
    return ((STEAM * (T + 273) * w * sec) / (v.V + sec * AT.D.get(v.k))) * Math.max(1, shared(v, t) / Math.max(1e-9, damps(things.of(k))));
  };
  // 칸 v 의 바람이 지날 만큼 트인 넓이(㎡). 번져서만 새는 결은 안 친다
  const holes = (v) => v.gap + sum(v.D.map((x) => x[1])) + sum(v.L.map(({ k, th, fill, A }) => (([pass, path]) => (path ? 0 : A * pass))(cloak.airs(things.of(k), fill, th))));
  // 거기서 물 kg 이 sec 초에 다 김이 되면 끓는 온도(도). 트인 데로 김이 밀려 나가는 데 드는 누름만큼 높고, 트인 데가 없으면 그 김이 다 고인 누름만큼 높다
  const boils = (p, kg, sec, t) => {
    const { v, w } = flows(p, t);
    if (!v || w < 1 || !(kg > 0)) return 100;
    const all = vapor(sky.air(t), sky.dew(t)) + (((holds(p, t)?.damp ?? 0) + kg / v.V) * STEAM * (heat(v, t) + 273)),
      G = holes(v),
      u = G > 0 ? (kg * STEAM * 373) / PRESS / sec / (0.6 * G) : Infinity;
    return Math.max(100, dewy(PRESS + Math.min(all, (0.3 * u * u) / 1000)));
  };
  // 칸 v 의 김이 둘레의 공기보다 세게 누르면 그만큼 트인 데로 밀려 나간다 { most 둘레와 비기는 김(kg/㎥, 바깥보다 더 든 만큼), Q 그때 나가는 공기(㎥/s) }. damp 지금 든 만큼
  const pushes = (v, damp, t) => {
    const T = heat(v, t) + 273,
      out = vapor(sky.air(t), sky.dew(t)),
      over = out + damp * STEAM * T - PRESS;
    return { most: (PRESS - out) / STEAM / T, Q: over > 0 ? 0.6 * holes(v) * Math.sqrt((2000 * over * STEAM * T) / PRESS) : 0 };
  };
  return { at, air, o2, has, fills, boils, pushes, warms, keeps, drafts, flows, holds, /* 겉이 만나는 공기. 덮이지 않은 데는 칸의 이름이 같아도 바깥이다. 불에서 오르는 더운 김이 겉에 주는 열은 불이 겉에 주는 열(burn.gives)에 벌써 들었으므로 그 켜는 뺀다: 같은 김의 열을 두 번 받지 않는다 */ facing: (p, t) => (flows(p, t).w < 1 || cells.roofed(p) ? at(p, t, 1) : sky.air(t)), rims: cells.rims, /* 그 점이 든 막힌 데. 한데면 null */ cell: cells.of };
};
