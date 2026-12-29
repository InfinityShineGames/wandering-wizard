// 지금 뜨거운 것들이 어디서 얼마나 열을 내고, 이 자리가 얼마나 뜨거운가. 타는 것도 달궈진 돌도 여기서는 「어디에 있는, 이만큼 센 열」일 뿐이다
import { between } from '../../0-kernel/sight.js';
import { behind, breezy, chord, depth, loses, nearest, plume, seeps, sum, tall, strays, touching } from '../../0-kernel/heat.js';
import { DIM } from '../../0-kernel/light.js';
import { boil } from '../../0-kernel/steam.js';
import { fronts } from '../../0-kernel/stuff.js';
const sqrt = Math.sqrt,
  PI4 = 12.566,
  /* 이보다 약한 열은 세지 않는다(W/㎡) · 탄 열 가운데 빛으로 사방에 가는 몫. 옛 엔진의 값 */ LEAST = 20,
  RAYS = 0.3,
  /* 손에 든 것과 몸 사이(m) · 이보다 가까이 덮은 것 뒤는 안 보인다(m) */ ARM = 0.6,
  SHUT = 0.02,
  /* 큰 것은 불 하나가 이만한 넓이만 데운다(㎡) · 이보다 뜨거워야 멀리까지 데운다(도). 잠정 */ HEATED = 0.25,
  WARM = 60,
  /* 숯의 열(J/kg) · 트인 숯의 겉 1㎡ 에서 1초에 타는 숯(kg). 장작 하나의 숯이 드러난 채 두 시간 가는 데와, 숯에서 10cm 곁이 10kW/㎡(손을 네댓 초 댈 수 있는 세기)인 데 맞췄다 */ COAL = 29e6,
  RED = 4.5e-4,
  /* 불꽃은 트인 때의 이만큼은 공기가 들어야 난다. 겉에서 뿜는 김이 4g/㎡·s 밑이면 꺼진다(Emberley 등). 트인 데서 타는 나무는 11 ~ 13g 이다 · 속으로 타는 불도 공기가 0.08g/㎡·s 는 들어야 탄다(Qin 등). 트인 겉에는 2.7g 이 든다 */ FLAME = 0.33,
  STARVE = 0.03,
  /* 성분의 열 가운데 불에서 정말 나는 몫. 나머지는 타다 만 연기로 간다. 트인 장작불의 값 · 불꽃의 열은 드러난 겉에만 닿는다. 속까지 가는 짚단도 트인 겉 1㎡ 에서 1초에 12g 까지만 김이 난다(Emberley 등) */ DONE = 0.85,
  GIVES = 0.012,
  /* 불을 세는 동안(초) · 스스로 버티는 가장 작은 불꽃의 힘(W) */ MINUTE = 60,
  SPARK = 1;
// 불꽃과 숯불의 온도(도) · 이보다 식으면 꺼진다. 숯이 저 혼자 타기 시작하는 온도(Qin · Huang) · 뜨거운 겉이 1㎡ 1도에 내주는 열(W) · 둘레의 돌이 데워 줘도 이만큼까지만 더 뜨겁다. 잠정
const TOP = [800, 600],
  ALIVE = 300,
  HOT = 35,
  MOST = 1.25,
  /* 땅 가까이 부는 여느 바람(1.5m/s)이 앗고 대는 만큼은 위의 값에 들어 있다. 겉에 스치는 공기(W/㎡·도)가 이보다 셀 때만 는다. 불꽃은 제가 끌어올리는 바람이 있어 더 센 바람이라야 는다 */ USUAL = 10.6,
  STIR = 15,
  /* 공기를 이만큼 쓰면 불꽃이 죽는다: 산소가 21%에서 15%로 */ THIN = 0.3,
  /* 공기 1㎥ 로 낼 수 있는 열(J): 산소 1kg 에 13.1MJ(Huggett) */ BREATH = 3.6e6;
export { ALIVE, BREATH, COAL, HOT, MOST, RAYS, SPARK, TOP };
export const make = ({ things, bodies, fire, time, blocks, rev, sky, breeze, ground, known, truth, inner, cloak, stir, used }) => {
  const { kinds } = known,
    mat = (o) => truth.mats[kinds[o.kind].mat];
  // 겉 껍질: { A 겉넓이(㎡), under 그 가운데 밑을 보는 넓이, kg 함께 뜨거워지는 마른 무게, C 1도 데우는 열(J), part 그 가운데 불 하나가 한꺼번에 데우는 몫 }. 얇은 것은 통째로 껍질이다
  const rind = (k) => {
    const o = things.of(k),
      f = things.form(k),
      m = cloak.of(o),
      dry = things.dry(k);
    let A = 0,
      under = 0,
      V = 0;
    things.boxes(k, time.now()).forEach((b, i) => {
      const r = f.parts[i]?.rod ? 0.785 : 1,
        S = [
          [b.u, 4 * b.h[1] * b.h[2]],
          [b.v, 4 * b.h[0] * b.h[2]],
          [b.w, 4 * b.h[0] * b.h[1]],
        ];
      for (const [ax, s] of S) {
        A += 2 * s * r;
        if (Math.abs(ax[1]) > 0.7) under += s * r;
      }
      V += 8 * b.h[0] * b.h[1] * b.h[2] * r;
    });
    const n = f.flows ? 1 : o.n;
    A *= n;
    under *= n;
    const rho = dry / Math.max(1e-9, V * n),
      R = depth(m.lead, Math.max(1, rho), m.c),
      /* 속까지 가는 길이 그보다 짧으면 통째로다 */ kg = cloak.halves(k)[0] <= R ? dry : Math.min(dry, A * R * rho);
    return { A, under, kg, C: kg * m.c, /* 한 분에 데워지는 겉의 켜를 1도 데우는 열. 깊이는 때의 제곱근이고 R 은 반 시간의 것이다 */ film: Math.min(kg, (A * R * rho) / 5.48) * m.c, part: Math.min(1, HEATED / A), deep: (dry - kg) * m.c };
  };
  // 타는 것의 둘레. 옮겨지지 않는 동안 한 번만 센다. 저장하지 않는다. { p 가운데, reach 불길의 높이, bare 밑을 뺀 겉넓이, side 옆이 트인 몫, open 덮이지 않아 밖에서 보이는 겉(㎡), 그리고 cloak 이 센 것 }
  const SITES = new Map();
  let seen = -1;
  const site = (f, t) => {
    stale(t);
    const m = SITES.get(f.k),
      ember = f.ember ? 1 : 0;
    if (m && m.at === things.of(f.k).at && m.ember === ember && m.still === things.still(f.k) && (m.still || m.t === t)) return m;
    const o = things.of(f.k),
      { A, under } = rind(f.k),
      bare = A - under,
      /* 처음의 무게로 센다: 타는 동안 달라지면 둘레를 언제 셌는지가 답에 남는다 */ reach = tall(ember ? COAL * RED * bare : open(o)),
      C = cloak.around(f.k, t, reach, Math.max(reach, 0.9));
    let side = 0,
      sides = 0,
      bright = 0,
      all = 0;
    for (const { n, S, H } of C.L) {
      if (Math.abs(n[1]) < 0.5) {
        sides += S;
        side += S * (H.length ? Math.min(1, H[0].gap / reach) : 1);
      }
      if (n[1] > -0.5) {
        all += S;
        if (!(H[0]?.gap < SHUT)) bright += S;
      }
    }
    const v = { ...C, at: o.at, ember, still: things.still(f.k), t, p: [...things.boxes(f.k, t)[0].c], reach, bare, /* 그 겉을 가진 반쪽 공의 반지름(m) */ round: sqrt((2 * bare) / PI4), under, n: things.form(f.k).flows ? 1 : o.n, side: Math.max(0.15, sides ? side / sides : 1), /* 둘레는 한 개에서 살폈고 겉은 다 더한 것이다 */ open: all ? (bare * bright) / all : 0 };
    SITES.set(f.k, v);
    return v;
  };
  // 그사이 옮겨진 것이 둘레에 들거나 나갔으면 다시 센다
  const stale = (t) => {
    if (seen === things.last()) return;
    const m = seen < 0 ? null : things.moved(seen);
    if (!m) SITES.clear();
    else
      for (const k of new Set(m.ks)) {
        const p = things.of(k) && things.still(k) ? things.at(k, t).p : null,
          r = p ? things.form(k).reach + things.form(k).wide : 0;
        for (const [f, v] of SITES) if (f === k || v.ks.has(k) || (p && (p[0] - v.mid[0]) * (p[0] - v.mid[0]) + (p[2] - v.mid[2]) * (p[2] - v.mid[2]) < (v.R + r) * (v.R + r))) SITES.delete(f);
      }
    seen = things.last();
  };
  // 트인 땅 위에서 불꽃으로 타는 세기(W): 1초에 나는 김 × 그 열. 두께로 드는 만큼과 드러난 겉이 내는 만큼 가운데 모자란 쪽이다. 타 들어갈수록 남은 겉이 준다. q 땔감으로 본 것
  const open = (o, q = fuel({ ...o, s: {} })) => {
    if (!(q.heat > 0) || q.char >= 1) return 0;
    const left = Math.max(0, 1 - q.was / (1 - q.char)),
      gas = Math.min(q.kg * fronts(things.form(o.k).half, mat(o).dens) * sqrt(left), GIVES * rind(o.k).A);
    return gas * q.heat * (1 - q.coal) * (1 - things.mix(o).wicks);
  };
  // 땔감으로 본 것: { kg 처음의 무게, was 탄 몫, char 김이 다 빠진 뒤 남는 몫(숯과 재), ash 다 타고 남는 몫, coal 열 가운데 숯에 남는 몫, sap 1kg 이 품은 물, heat 1kg 의 열 }
  const fuel = (o) => {
    const M = things.mix(o),
      was = o.s.burnt ?? 0,
      char = Math.min(1, M.char + M.ash),
      own = M.sap,
      left = own * (1 - (o.s.sere ?? 0)),
      sap = left / Math.max(1e-6, 1 - own + left),
      heat = DONE * M.heat * (1 - sap);
    return { kg: things.weighs({ ...o, s: { ...o.s, wet: 0 } }) / Math.max(1e-6, 1 - was), was, char, ash: M.ash, sap, heat, coal: heat > 0 ? Math.min(1, (M.char * COAL) / heat) : 0 };
  };
  // 트인 데서 스스로 낼 수 있는 힘(W). 김이 남았으면 불꽃으로, 숯만 남았으면 숯불로. 낼 것이 없으면 0이고, 그런 것에는 불이 안 붙는다
  const power = (o, q = fuel(o), A = rind(o.k).A) => (q.was < 1 - q.char - 1e-9 ? open(o, q) : q.was < 1 - q.ash - 1e-6 ? (COAL * RED * A * (q.char - q.ash)) / q.char : 0);
  // 공기가 드는 몫 s(그 가운데 앞의 빈 데서 드는 몫 void)와 열을 잃는 몫 l. 트인 땅 위에 놓인 것이 저마다 1이다. 땅에 묻히거나 물에 잠긴 겉에는 공기가 안 든다. 공기가 안 드는 겉은 타지 않으므로 제 두께를 지나온 열만 잃는다
  const draws = (f) => {
    const v = site(f, time.now()),
      air = sky.air(time.now()),
      y = ground.level(v.mid[0], v.mid[2]),
      me = cloak.of(things.of(f.k)),
      skin = depth(me.lead, me.dens, me.c);
    let s = 0,
      dense = 0,
      l = 0,
      v0 = 0,
      bed = 0;
    for (const { a, n, e, S: all, H, d: mine } of v.L) {
      /* 물낯에 걸친 겉은 드러난 만큼만 공기를 만난다 */ const wet = y === null ? 0 : Math.max(0, Math.min(1, (y - a[1] + e) / (2 * e + 1e-6))),
        S = all * (1 - wet);
      l += all * wet;
      const own = Math.min(mine, skin) / me.lead;
      if (n[1] < -0.7) bed += all * touching(cloak.soil + own);
      const g = ground.y(a[0], a[2]) ?? -1e9;
      if (wet === 1) continue;
      let far = H.length ? H[0].gap : Infinity,
        d = 0,
        R = 0,
        hot = 0,
        pass = 1;
      for (const { k, thick, fill } of H) {
        const o = things.of(k),
          m = cloak.of(o),
          /* 덮은 켜를 지나는 공기도 열도 밖으로 갈수록 넓게 퍼진다(공 껍질을 지나는 흐름). 아무리 두꺼워도 싸인 것의 반지름만큼까지만 막는다. 숨과 열이 같은 두께를 지난다 */ th = (thick * v.round) / (v.round + thick),
          [p, far] = cloak.airs(o, fill, th);
        pass *= p;
        d += far;
        R += th / m.lead;
        if (H[0].k === k) hot = Math.max(0, Math.min(0.9, (o.s.heat - air) / 600));
      }
      /* 땅은 어디에나 있는 두꺼운 것이다 */ const deep = a[1] <= g + 0.005 ? 0 : n[1] < -0.3 ? (a[1] - g) / -n[1] : Infinity;
      if (deep < far && deep < v.reach) {
        far = deep;
        pass = 0;
        R = 0;
      }
      const near = Math.min(1, far / v.reach),
        thru = far === Infinity ? 1 : pass * seeps(d),
        airs = 1 - (1 - near) * (1 - thru);
      s += S * airs;
      dense += S * airs * airs;
      v0 += S * near;
      l += S * (1 - (1 - near) * (1 - touching((deep === far ? cloak.soil : R) + own * (1 - airs)) * (1 - hot)));
    }
    /* 둘레는 한 개의 겉에서 살폈다. 여럿이 포개진 것도 저마다 그만큼 트였다 */ const one = v.bare / v.n;
    return { s: s / one, /* 공기가 드는 겉에서 1㎡ 에 드는 몫. 다 막히고 한쪽만 트인 것도 그쪽은 트인 겉이다 */ dense: s > 0 ? dense / s : 0, void: v0 / one, l: l / (one + bed), reach: v.reach, p: v.p };
  };
  // 붙은 데 { on 겉의 몫, T 그 겉의 온도 }. 그사이 물이 통째에서 앗은 열은 붙은 데에서 앗은 것이다
  const flare = (f, heat = things.of(f.k).s.heat) => (f.hot === undefined ? { on: 1, T: heat } : { on: f.on, T: f.hot + Math.min(0, heat - f.at) / f.on });
  // 불의 세기와 갈래. ember 0 불꽃 · 1 불꽃 없이 타 들어간다 · 2 숯만 남았다
  // { s 공기가 드는 몫, l 열을 잃는 몫, W0 트인 데서 다 붙었을 때의 세기, W 지금 세기, on 겉 가운데 붙은 몫, T 붙은 데의 온도 }. 바람은 공기를 더 대고 열을 더 앗는다. 붙은 데만큼 나고, 거기가 제 둘레에서 머물 온도보다 식은 만큼 덜 탄다: 땔감이 김을 뿜는 것도 숯이 타는 것도 뜨거워서다
  const strength = (f) => {
    const o = things.of(f.k),
      d = draws(f),
      q = fuel(o),
      p = d.p,
      { on, T } = flare(f),
      blow = breezy(breeze.on(f.k).v),
      /* 막힌 데서 쓴 만큼 묽어진 공기. 덮은 것 사이로 바로 번져 드는 몫은 벌써 그만큼 적다 */ stale = Math.max(f.stale ?? 0, used(p)),
      ember = q.was >= 1 - q.char - 1e-9 ? 2 : d.dense * (1 - (d.void / Math.max(1e-9, d.s)) * Math.min(1, stale / THIN)) < FLAME ? 1 : 0,
      /* 숯불은 겉에 드러난 것 가운데 숯인 만큼 */ W0 = ember ? (COAL * RED * SITES.get(f.k).bare * (q.char - q.ash)) / Math.max(1e-6, q.char) : open(o, q),
      /* 겉이 데워지는 몫: 못 타는 것이 섞인 만큼 덜 데워지고, 낼 힘이 없으면 안 데워진다 */ own = ((1 - q.ash) * W0) / (W0 + SPARK),
      s = (d.s - d.void * stale) * Math.max(1, blow / (ember ? USUAL : STIR)),
      l = d.l * (1 + Math.max(0, blow - USUAL) / HOT),
      air = sky.air(time.now()),
      rest = air + ((ember ? TOP[1] : TOP[0]) - air) * Math.min(MOST, (s * own) / l);
    /* 한 분에 낼 수 있는 것은 남은 것까지다 */ const most = (q.kg * (ember === 2 ? COAL * (1 - q.ash - q.was) : ((1 - q.char - q.was) * q.heat * (ember ? 1 : 1 - q.coal)) / (ember ? 1 : 1 - q.char))) / MINUTE;
    return { ...d, own, s: s < STARVE ? 0 : s, l, ember, W0, on, T, W: s < STARVE ? 0 : Math.min(Math.max(0, most), W0 * s * on * Math.max(0, Math.min(1, (T - ALIVE) / Math.max(1, rest - ALIVE)))) };
  };
  // 제 빛이 눈에 띌 만큼 뜨거운가
  const red = (k) => things.of(k)?.s.heat > DIM;
  const S = { rev: -1, t: -1, L: [] };
  // 타는 것마다 { k, W, p, ember, site 둘레 }. 물건이 없어졌으면 불도 없다. 들고 다니는 불이 있어 초마다는 다시 센다
  const now = () => {
    const t = time.now();
    if (S.rev !== fire.rev() || S.t !== t || S.moved !== things.last()) {
      S.L = fire.all().flatMap((f) => (things.of(f.k) ? [((v) => ({ ...f, p: v.p, site: v }))(site(f, t))] : []));
      for (const k of SITES.keys()) if (!fire.of(k) && !red(k)) SITES.delete(k);
      S.rev = fire.rev();
      S.t = t;
      S.moved = things.last();
    }
    return S.L;
  };
  // 달궈졌으나 타지는 않는 것들 [{ k, p 무게의 가운데, T, P 낼 열(W) }]
  const H = { was: '', t: -1, L: [], K: [] };
  const hots = () => {
    const t = time.now(),
      was = stir();
    if (H.was !== was || H.t !== t) {
      const air = sky.air(t);
      H.t = t;
      H.was = was;
      H.K = things.hot(WARM);
      H.L = H.K.flatMap((k) => {
        const o = things.of(k);
        if (fire.of(k) || o.at.in !== undefined || o.at.gut !== undefined || o.at.twig !== undefined || bodies.of(k)?.alive) return [];
        const A = Math.min(HEATED, rind(k).A) / 2,
          q = loses(o.s.heat, air);
        return q * A < 10 ? [] : [{ k, A, q, W: 0, P: q * A, p: inner.spot(k, inner.of(k).c) }];
      });
    }
    return H.L;
  };
  // 빛나는 겉들 [{ k, p 가운데, T 그 겉의 온도, A 덮이지 않은 넓이(㎡), flame 거기서 오르는 불꽃(W) }]. 타는지 달궈졌는지는 안 가른다. 같은 때 거듭 물으면 같은 목록이다
  const G = { F: null, H: null, L: [] };
  const glowing = () => {
    const F = now(),
      Q = hots();
    if (G.F === F && G.H === Q) return G.L;
    const t = time.now(),
      B = new Map(F.map((f) => [f.k, f]));
    G.F = F;
    G.H = Q;
    return (G.L = [...B.keys(), ...H.K.filter((k) => !B.has(k) && red(k))].flatMap((k) => {
      const f = B.get(k),
        v = f?.site ?? site({ k, ember: 1 }, t),
        { on, T } = f ? flare(f) : { on: 1, T: things.of(k).s.heat };
      return v.open > 0 ? [{ k, p: v.p, T, A: v.open * on, flame: f && !f.ember ? (f.W * v.open) / v.bare : 0 }] : [];
    }));
  };
  // a 에서 b 로 가는 길을 막은 것 { len 길이, H [[무엇, 두께]], in 그 두께의 합, out 마지막 것에서 나온 데 }. 속에서는 퍼지지 않고 건너간다. N 둘레의 상자들
  const shield = (a, b, len, N, skip) => {
    const u = [0, 1, 2].map((i) => (b[i] - a[i]) / Math.max(1e-6, len));
    const H = [];
    let deep = 0,
      out = 0;
    for (const x of N) {
      if (skip.includes(x.k) || !things.of(x.k)) continue;
      const c = chord(x.b, a, u, len);
      if (!c || c[1] - c[0] < 1e-4) continue;
      out = Math.max(out, c[1]);
      deep += c[1] - c[0];
      H.push([x.k, c[1] - c[0]]);
    }
    if (len > 0.9) {
      const w = between(blocks(), a, b, (x) => skip.includes(x.k) || N.some((y) => y.k === x.k), 0.98);
      if (w) {
        const c = chord(w, a, u, len) ?? [0, 0];
        deep += c[1] - c[0];
        H.push([w.k, c[1] - c[0]]);
      }
    }
    return { len, H, in: Math.min(deep, len), out };
  };
  // 막은 것들을 지나는 몫. 젖으면 잘 지난다. 막은 것에 바로 닿아 있으면 그 겉이 되비추지 않는다
  const passes = ({ len, H, out }) => {
    if (!H.length) return 1;
    let R = 0;
    for (const [k, d] of H) if (things.of(k)) R += d / cloak.of(things.of(k)).lead;
    return len - out < SHUT ? touching(R) : behind(R);
  };
  const path = (f, to, k) => {
    const x = to[0] - f.p[0],
      y = to[1] - f.p[1],
      z = to[2] - f.p[2],
      len = sqrt(x * x + y * y + z * z);
    return f.W ? shield(f.p, to, len, f.site.near, [f.k, k]) : shield(f.p, to, len, things.boxes(f.k, time.now()).map((b) => ({ k: f.k, b })), [k]);
  };
  // 받는 것의 상자들에서 저 열에 가장 가까운 겉과 그 위로 솟은 데 at [{ to 그 점, way 거기까지의 길, off 옆으로 벗어난 만큼 }]. 둘 다 옮겨지지 않는 동안 한 번만 센다. 저장하지 않는다
  const CAST = new WeakMap();
  const cast = (f, B, k) => {
    const src = f.W ? f.site : things.boxes(f.k, time.now()),
      m = CAST.get(B) ?? CAST.set(B, new Map()).get(B),
      was = m.get(f.k);
    if (was && was.src === src && was.p[0] === f.p[0] && was.p[1] === f.p[1] && was.p[2] === f.p[2] && (was.at[0].way.len <= 0.9 || was.rev === rev())) return was;
    let to = null,
      top = 0,
      d = 1e9;
    for (const b of B) {
      const c = nearest(b, f.p),
        n = (c[0] - f.p[0]) * (c[0] - f.p[0]) + (c[1] - f.p[1]) * (c[1] - f.p[1]) + (c[2] - f.p[2]) * (c[2] - f.p[2]);
      if (n < d) {
        d = n;
        to = c;
        top = b.c[1] + b.e[1];
      }
    }
    const one = (to) => ({ to, way: path(f, to, k), off: f.W ? aside(f, to) : 0 }),
      v = { src, p: f.p, rev: rev(), at: [one(to), ...(f.W && top > to[1] && d < 1 ? [one([to[0], Math.max(to[1], Math.min(top, f.p[1] + f.site.reach / 3)), to[2]])] : [])] };
    m.set(f.k, v);
    return v;
  };
  // 위에서 볼 때 그 점이 타는 것에서 옆으로 벗어난 만큼(m)
  const aside = (f, to) => {
    let d = 1e9;
    for (const b of things.boxes(f.k, time.now())) {
      const c = nearest(b, [to[0], b.c[1], to[2]]);
      d = Math.min(d, (c[0] - to[0]) * (c[0] - to[0]) + (c[2] - to[2]) * (c[2] - to[2]));
    }
    return sqrt(d);
  };
  // 열 하나가 저 점의 겉에 건네는 열(W/㎡). 옆으로는 퍼져 나가고 위로는 불길이 데운다. r 받는 것의 반 굵기. 불어 가는 쪽으로는 가까워진다
  const gives = (f, to, r, k, { way, off } = { way: path(f, to, k), off: f.W ? aside(f, to) : 0 }) => {
    const y = to[1] - f.p[1],
      x = to[0] - f.p[0],
      z = to[2] - f.p[2],
      { len, in: deep } = way,
      pass = passes(way);
    if (!f.W) {
      /* 달궈진 겉. 제 두께도 지나 나온다 */ const d = Math.max(0, len - deep - r);
      return (f.q * f.A * pass) / (f.A + PI4 * d * d);
    }
    const part = len > 1e-6 ? 1 - deep / len : 1,
      dy = y * part;
    const far = sqrt(x * x + z * z);
    let h = far * part;
    /* 불길은 스치는 바람만큼 그 쪽으로 눕는다 */ if (h > 1e-6) {
      const high = f.site.reach,
        { v, dir } = breeze.wind([f.p[0], f.p[1] + high / 2, f.p[2]], { k: f.k });
      h = Math.max(0, h - (Math.max(0, x * dir[0] + z * dir[2]) / far) * v * high * 0.12);
    }
    h = Math.max(0, h - r);
    /* 아무리 가까워도 타는 겉이 내는 빛보다 더 받지는 않는다 */ const near = (RAYS * f.W) / Math.max(f.site.bare + f.site.under, PI4 * (h * h + dy * dy * (dy > 0 ? 1 : 1.5)));
    /* 옆이 막힌 불은 찬 공기가 덜 섞여 불길이 그만큼 센 불처럼 뜨겁고 높다(벽과 구석의 불, Zukoski). 그래도 제 밑넓이로 올라오는 열보다 셀 수는 없다 */ return Math.min(60000, near + (dy > -0.01 ? Math.min(f.W / f.site.under, plume(f.W / f.site.side, dy)) * strays(off - r, dy) : 0)) * pass;
  };
  // 데우는 것의 가장 뜨거운 데(도): 불꽃이나 숯불이거나 제 겉
  const hottest = (f) => Math.max(things.of(f.k).s.heat, f.W ? TOP[f.ember ? 1 : 0] : 0);
  // 이 자리가 받는 열 { q W/㎡, fire 그 가운데 불에서 온 것, all 그 불들이 내는 열(W), by 가장 많이 준 것, dir 그것이 있는 쪽 }. 사람이 불가를 찾을 때도, 말릴 때도, 델 때도 같은 값이다. k 는 받는 것, B 를 주면 그 상자들에서 저마다 가장 가까운 겉이 받는다
  const warmth = (p, r = 0.15, k = 0, B = null) => {
    const Q = [],
      F = [],
      air = sky.air(time.now());
    let most = 0,
      all = 0,
      /* 데우는 것 가운데 가장 뜨거운 것의 온도 */ peak = air,
      by = null;
    for (const L of [now(), hots()])
      for (const f of L) {
        if (f.k === k || (!f.W && !f.P)) continue;
        const o = things.of(f.k),
          x = p[0] - f.p[0],
          z = p[2] - f.p[2],
          l = Math.max(0, sqrt(x * x + z * z) - (B ? r : 0));
        /* 멀어서 닿을 열이 없다 */ if ((RAYS * f.W + (f.P ?? 0)) / (PI4 * Math.max(0.01, l * l)) < LEAST && l > 0.3) continue;
        /* 제가 입은 것이 타는 것은 살이 따로 센다. 쥔 것은 몸에서 떼어 든다 */ if (k && (o.at.worn === k || o.at.back === k)) continue;
        let v;
        if (o.at.hand?.includes(k)) v = (RAYS * f.W + (f.P ?? 0)) / (PI4 * ARM * ARM);
        else if (B) {
          /* 겉에서 가장 많이 받는 데가 받는 열이다. 빛은 가장 가까운 데가, 넓어지며 오르는 김은 그보다 위가 더 받는다. 불길은 제 키의 셋에 하나까지 고르게 뜨겁다(McCaffrey) */ v = Math.max(...cast(f, B, k).at.map((c) => gives(f, c.to, 0, k, c)));
        } else v = gives(f, p, r, k);
        Q.push(v);
        if (v > 0) peak = Math.max(peak, hottest(f));
        if (f.W) {
          F.push(v);
          all += f.W;
        }
        /* 똑같이 주면 자리로 가른다 */ if (v > most || (v === most && by && (f.p[0] - by.p[0] || f.p[2] - by.p[2] || f.p[1] - by.p[1]) < 0)) {
          most = v;
          by = f;
        }
      }
    /* 불이 몇이든 겉은 그것들로 둘러싸일 뿐이다: 가장 뜨거운 것의 겉이 내는 것보다 더 받지는 못한다. 그래서 저를 데우는 것보다 뜨거워지지 않는다 */ const end = loses(peak, air),
      q = Math.min(end, sum(Q));
    return { q, fire: F.length === Q.length ? q : Math.min(end, sum(F)), all, by: by?.k ?? 0, dir: by ? [by.p[0] - p[0], by.p[1] - p[1], by.p[2] - p[2]] : null };
  };
  return {
    rind,
    fuel,
    power,
    strength,
    flare,
    fires: now,
    hots,
    warmth,
    hottest,
    gives,
    // 물 kg 이 이 겉에 닿으면 [김이 되는 kg, 식는 만큼(도)]. 100도까지 식히는 데 드는 만큼만 김이 된다
    quench: (k, kg) => {
      const f = fire.of(k),
        { on, T } = f ? flare(f) : { on: 1, T: things.of(k).s.heat };
      if (T <= 100) return [0, 0];
      const { C, film } = rind(k),
        one = boil(sky.air(time.now())),
        n = Math.min(kg, ((f?.hot === undefined ? C : film) * on * (T - 100)) / one);
      return [n, (n * one) / C];
    },
    /* 겉에서 불빛이 보이나 */ shows: (k) => now().some((f) => f.k === k && f.site.open > 0.1 * f.site.bare),
    glowing,
  };
};
