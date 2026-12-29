// 열이 옮겨 간다. 온도가 있는 것은 모두 식으면서 그만큼을 닿은 것과 보이는 것과 둘레의 공기에 준다. 불은 그 가운데 제 열을 만들어 내는 하나일 뿐이다
// 품은 물이 있는 것은 속이 100도를 못 넘고, 마른 껍질이 그 열을 막는 만큼 겉만 더 뜨거워진다(skin)
// 놓였든 입었든 쥐었든 졌든 담겼든 삼켰든 같다. 젖은 것은 마르고, 생것은 품은 물이 빠지고, 끓는 것은 졸고, 붙을 만큼 뜨거워지면 불이 옮는다. 숨진 몸도 여느 물건처럼 식는다
// 셋보다 많은 함수를 제출하는 까닭: 한 덩이의 열이 온도와 김과 붙는 것과 몸의 추위로 한꺼번에 나타난다
export const needs = {
  read: ['things.of', 'things.all', 'things.near', 'things.mix', 'things.visc', 'things.thaws', 'things.dry', 'things.warmth', 'things.own', 'things.lost', 'things.sips', 'things.form', 'things.boxes', 'things.in', 'things.gut', 'things.at', 'things.still', 'bodies.of', 'bodies.all', 'fire.of', 'time.now', 'sky.air', 'ground.level', 'ground.y', 'ground.cellOf', 'ground.midOf', 'from.burn', 'from.cloak', 'from.bonds', 'from.mantle', 'from.face', 'from.blood', 'from.flesh'],
  submit: ['things.turn', 'things.lose', 'things.gain', 'fire.light', 'ground.bake'],
};
import { kindles, meet, settle, sum } from '../0-kernel/heat.js';
import { boil, latent } from '../0-kernel/steam.js';
import { carries, sweats } from '../0-kernel/blood.js';
import { LUNG } from '../0-kernel/toil.js';
import { SPARK } from '../1-world/2-from/burn.js';
// 이만큼도 안 벗어난 것은 고르게 데워진 것이다(도) · 이보다 젖으면 불이 안 붙는다. 잠정
const LEAST = 1e-3,
  /* 땀 1kg에 섞인 기름(kg). 잠정 */ OIL = 0.005,
  /* 천천히 바뀌는 것은 이만큼마다 한 번, 그동안의 것을 한꺼번에 푼다(초). 빠르기만을 위한 것이다: 가는 데는 같다 · 둘레와 이만큼 넘게 다른 것과 산 몸과 타는 것, 거기 닿은 것이 빨리 바뀐다(도). 잠정 */ TEN = 600,
  FAST = 20,
  /* 닿은 것과 공기 말고 하늘과 볕이 이만큼은 더 식히거나 데운다(도). 이보다 먼 것은 이 분에 녹거나 얼 수 없다 */ NEAR = 10,
  /* 겉과 속 사이로 번지는 가장 느린 물결: π²/4 */ WAVE = 2.47,
  WET = 0.1,
  /* 이보다 센 불만 땅을 말린다(W). 옛 엔진의 값 */ BAKE = 2500,
  /* 불이 데우는 겉은 한쪽이다 · 물건 하나가 불의 열 가운데 받는 몫의 끝: 재래식 화덕의 효율 1 ~ 3할 */ SIDE = 0.5,
  TAKES = 0.3,
  /* 이보다 뜨거운 것은 보이는 것까지 데운다(도) · 거기까지의 거리(m) */ GLOWS = 60,
  SEES = 2,
  /* 겉으로 드나드는 열(W/㎡·도) · 마른 껍질이 열을 옮기는 빠르기(W/m·도). 빵 껍질과 마른 나무의 값 사이. 잠정 */ FACE = 35,
  CRUST = 0.1;
export const make = (read, submit, truth, known) => {
  const { things, bodies, fire, time, sky, ground, from } = read,
    { kinds } = known,
    DIRT = Object.keys(kinds).find((n) => kinds[n].flows && kinds[n].mat === truth.ground.mat);
  const mat = (o) => truth.mats[kinds[o.kind].mat],
    /* 물뿐인 것 · 물에 뜬 것(국, 묽은 반죽). 둘 다 물이 있는 동안 끓는 온도에 머문다. 물뿐인 것은 준 만큼 없어지고, 국은 건더기가 남는다 */ pure = (o) => things.mix(o).sap > 0.99 && kinds[o.kind].flows,
    soupy = (o) => !pure(o) && things.visc(o.k) !== undefined;
  // 속에 든 것까지 [물건, …]. 타는 것은 그릇에 들었어도 제 온도가 따로다: 그 온도는 태우는 법칙이 정하고, 그릇은 그 불을 쬔다
  const all = (o) => [
    o,
    ...things
      .in(o.k)
      .filter((x) => !fire.of(x.k))
      .sort((a, b) => (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : a.n - b.n || a.s.heat - b.s.heat || (a.s.wet ?? 0) - (b.s.wet ?? 0)))
      .flatMap(all),
  ];
  /* 이 분에 벌써 마른 품은 물 · 겉의 물 */ const used = new Map(),
    shed = new Map();
  // 물 kg 이 이것에서 마른다. 겉의 물이 먼저고, 품은 물이 그다음이다. 남은 kg 을 돌려준다. part 데워진 몫, 그 몫이 마른 만큼(bare)도 함께 센다. deep 이면 속의 물만
  const dries = (ops, x, kg, part = 1, deep) => {
    const full = things.sips(x.k),
      a = deep ? 0 : Math.min(kg, Math.max(0, (x.s.wet ?? 0) * full - (shed.get(x.k) ?? 0))),
      sap = things.own(x.k),
      b = Math.min(kg - a, Math.max(0, sap - (used.get(x.k) ?? 0)));
    if (!(a + b > 1e-9)) return kg;
    /* 겉에서 마른 만큼은 속에서 또 마르지 않는다 */ used.set(x.k, (used.get(x.k) ?? 0) + b);
    shed.set(x.k, (shed.get(x.k) ?? 0) + a);
    const near = ((x.s.wet ?? 0) * full + sap) * part,
      bare = part < 1 ? Math.min(1 - (x.s.bare ?? 0), (a + b) / Math.max(1e-9, near)) : 0;
    ops.push(['things.turn', x.k, { ...(a > 1e-9 ? { wet: -a / full } : {}), ...(b > 1e-9 ? { sere: ((1 - (x.s.sere ?? 0)) * b) / sap } : {}), ...(bare > 1e-6 ? { bare } : {}) }, truth.why.air]);
    return kg - a - b;
  };
  /* 불이 붙을 만큼 말랐나: 통째로 말랐거나, 불 쪽 껍질이 말랐다 */ const sere = (x) => (x.s.bare ?? 0) > 0.98 || (!((x.s.wet ?? 0) > WET) && !(things.own(x.k) > WET * things.dry(x.k)));
  /* 마른 껍질이 막는 만큼: 껍질을 지나는 어려움 ÷ 겉을 지나는 어려움. 불 쪽만 말랐으면 그 껍질이 */ const crust = (x, part) => (FACE * things.form(x.k).half[0] * Math.max(x.s.sere ?? 0, part < 1 ? part * (x.s.bare ?? 0) : 0)) / CRUST;
  // 셈의 한 칸. 껍질(열이 반 시간에 스미는 깊이까지)과 담긴 것이 함께 뜨거워진다
  const node = (o, t) => {
    const h = o.at.worn ?? o.at.back ?? o.k,
      p = things.at(h, t).p,
      R = from.burn.rind(o.k),
      L = all(o),
      x = from.burn.warmth(p, things.form(h).reach, h, things.boxes(h, t)),
      /* 큰 것은 겉의 데마다 받는 만큼을 더한다. 작은 것은 가장 가까운 겉이 받는 만큼이 통째의 것이다 */ G = R.part < 1 && x.fire > 0 && things.still(o.k) && !bodies.of(o.k) ? from.mantle.lit(o.k) : null,
      Ri = from.bonds.half(o.k),
      /* 놓여 있으면 제 겉이 만나는 바람과 하늘과 땅과 물을, 딸려 있으면 그 몸이 있는 데의 공기를 만난다 */ w = things.still(o.k) || o.at.way ? from.mantle.skin(o.k) : from.mantle.held(o.k);
    /* 담긴 것과 그릇은 저마다 지닌 열을 합쳐 한 온도가 된다 */ const c = [R.C, ...L.slice(1).map((y) => things.warmth(y.k) - deep(y))],
      C = Math.max(1, sum([...c]));
    return {
      o,
      L,
      p,
      R,
      heat: x,
      T: L.length > 1 ? sum(L.map((y, i) => c[i] * y.s.heat)) / C : o.s.heat,
      C,
      w,
      A: w.open,
      Ri,
      hc: w.hc,
      air: w.air,
      sky: w.W,
      self: w.self,
      sea: w.sea > 1e-9 ? [[w.sea / (Ri + 1 / from.mantle.WATER), w.earth]] : [],
      E: [...(w.soil.S > 1e-9 ? [[w.soil.S / (Ri + w.soil.R + from.mantle.EARTH), w.earth]] : []), ...(w.sea > 1e-9 ? [[w.sea / (Ri + 1 / from.mantle.WATER), w.earth]] : [])],
      W: bodies.of(o.k) ? (w.Q ?? 0) : G ? G.W : Math.min(x.fire * /* 불길은 드러난 데에만 닿는다 */ Math.min(R.A * R.part, w.open) * SIDE, TAKES * x.all),
      /* 불 쪽인 겉의 몫 */ lit: bodies.of(o.k) ? (w.Q > 0 && w.lit ? w.lit / R.A : 1) : G ? Math.max(1e-3, Math.min(1, G.lit / R.A)) : R.part,
      /* 불을 쬐는 동안은 불 쪽이 도로 안 젖는다(W/㎡). 잠정 */ warms: x.q * SIDE > 24,
    };
  };
  // 한 데만 데워진 것을 그 데(part)와 나머지(rest)로 가른다. 겉이 만나는 것도 넓이대로 나눈다. A 그 데의 드러난 넓이, k 땅까지 더 두꺼운 만큼
  const split = (n, part, lat, T, rest, A, k) => {
    const x = A / Math.max(1e-9, n.A),
      E = (f, k) => n.E.map(([g, T0]) => [g * f * k, T0]);
    n.rest = { T: rest, C: n.C * (1 - part), A: Math.max(0, n.A - A), air: n.air, hc: n.hc, Ri: n.Ri, sky: n.sky * Math.max(0, 1 - x), self: n.self * (1 - lat), E: E(1 - lat, 1) };
    Object.assign(n, { part, lat, T, A, C: n.C * part, sky: n.sky * Math.min(1, x), self: n.self * lat, E: E(lat, k) });
  };
  /* 이번 풀이에 있는 가장 찬 온도와 뜨거운 온도 */ let edge = [-Infinity, Infinity];
  // 이 칸이 이번에 만나는 가장 찬 것과 뜨거운 것(도)
  const spans = (n, air) => {
    /* 이 풀이에서 가장 찬 것도 뜨거운 것도 바뀌는 데에 못 미치면 저마다 볼 것이 없다 */ if (!n.L?.some((y) => y.s.thaw || things.mix(y).melts.some((q) => (q[3] ? edge[0] <= q[0] + NEAR : edge[1] >= q[0] - NEAR || n.W > 0)))) return edge;
    const L = from.bonds.of(n.o.k).map((x) => things.of(x.k).s.heat);
    return [Math.min(n.T, n.air ?? air, ...L), n.W > 0 ? Infinity : Math.max(n.T, n.air ?? air, ...L)];
  };
  // y 의 녹고 어는 줄 가운데 이 분에 건널 만한 것. part 이 칸에 든 몫. 하늘과 볕이 식히고 데우는 만큼(NEAR) 넉넉히 본다. 1도를 데우는 열보다 적게 드는 것은 머무는 것이 안 보이므로 세지 않는다
  const melting = (y, part, [low, high]) =>
    !y.s.thaw && things.mix(y).melts.every((q) => (q[3] ? low > q[0] + NEAR : high < q[0] - NEAR))
      ? []
      : things
          .thaws(y.k)
          .filter((q) => q.J > things.warmth(y.k) && (q.in <= 0 ? high > q.at - NEAR : q.in < q.J || low < q.at + NEAR))
          .map((q) => ({ at: q.at, J: q.J * part, in: q.in * part, y }));
  /* 껍질 안쪽의 열(1도에 J) */ const deep = (o) => from.burn.rind(o.k).deep;
  const run = (T) => {
    const t = time.now(),
      air = sky.air(t),
      live = bodies.all().filter((b) => b.alive);
    /* 더운 몸은 살갗에 땀이 밴다. 식히는 것은 그 물이 마르는 만큼이다 */ for (const b of live) {
      const o = things.of(b.k),
        kg = sweats(from.blood.now(b.k).heat) * from.burn.rind(b.k).A * T,
        full = things.sips(b.k);
      if (kg > 1e-6) ((w) => submit([['things.turn', b.k, { wet: w / full, of: { [from.flesh.lives().sap]: -w, [from.flesh.lives().store]: DIRT ? -OIL * kg : 0 } }], /* 땀에 섞여 나온 기름은 물이 마른 뒤에도 살에 남는다 */ ...(DIRT ? [['things.gain', { kind: DIRT, n: OIL * kg, s: { heat: o.s.heat }, of: { [from.flesh.lives().store]: 1 } }, { smear: b.k }]] : []), /* 다 못 묻는 땀은 흘러내린다 */ ...(kg - w > 1e-9 ? [['things.turn', b.k, { of: { [from.flesh.lives().sap]: w - kg } }, truth.why.body]] : [])], b.k))(Math.min((1 - (o.s.wet ?? 0)) * full, kg));
    }
    /* 놓인 것 모두다. 담긴 것은 그릇과 함께, 삼킨 것은 몸의 속과 함께 센다. 타는 것과 타는 그릇의 것은 저마다다 */ const root = (o) => (o.at.gut !== undefined ? null : o.at.in === undefined || fire.of(o.k) || fire.of(o.at.in) ? o.k : root(things.of(o.at.in))),
      fast = new Set(live.map((b) => b.k)),
      add = (k) => k !== null && fast.add(k);
    for (const o of things.all()) if (Math.abs(o.s.heat - air) > FAST || Math.abs((o.s.core ?? air) - air) > FAST) add(root(o));
    /* 섞이고 옮겨져 언 채 따뜻하거나 녹은 채 찬 것은 곧 제 온도를 찾는다 */ for (const o of things.all()) if (o.s.thaw && things.thaws(o.k).some((q) => Math.abs(o.s.heat - q.at) * (o.s.heat > q.at ? q.J - q.in : q.in) > things.warmth(o.k))) add(root(o));
    /* 불이 그만큼 데울 것(겉 1㎡ 가 1도에 12W 를 내준다) */ for (const f of from.burn.fires()) for (const o of things.near(f.p, SEES, t)) if (from.burn.warmth(things.at(o.k, t).p, things.form(o.k).reach, o.k, things.boxes(o.k, t)).q > (12 / SIDE) * FAST) add(root(o));
    for (const k of [...fast]) for (const x of from.bonds.of(k)) add(root(things.of(x.k)));
    /* 입은 것은 그 몸과 한 길로 이어져 있다 */ for (const b of bodies.all()) if (fast.has(b.k)) for (const o of from.cloak.layers(b.k)) fast.add(o.k);
    const all = things.all().filter((o) => root(o) === o.k).map((o) => o.k).sort((a, b) => a - b);
    solve(all.filter((k) => fast.has(k)), [], T, t);
    if (t % TEN === 0) solve(all.filter((k) => !fast.has(k)), all.filter((k) => fast.has(k)), TEN, t);
    dryGround(T);
  };
  // ks 를 T 초만큼 함께 푼다. still 은 따로 푸는 것: 제 온도 그대로 닿아 있고, 오간 열만 받는다
  const solve = (only, still, T, t) => {
    if (!only.length) return;
    used.clear();
    shed.clear();
    const O = [],
      air = sky.air(t),
      hs = things.all().flatMap((o) => (o.s.core === undefined ? [o.s.heat] : [o.s.heat, o.s.core])),
      ks = [...only, ...still],
      /* 몸에 닿은 것은 그 둘레만 데워지고 식는다 */ by = new Set(bodies.all().flatMap((b) => (things.of(b.k) ? from.bonds.of(b.k).flatMap((x) => (bodies.of(x.k) ? [] : [x.k])) : [])));
    edge = hs.reduce(([a, b], h) => [Math.min(a, h), Math.max(b, h)], [air, air]);
    const I = new Map(ks.map((k, i) => [k, i])),
      N = ks.map((k) => {
        const o = things.of(k),
          b = bodies.of(k);
        if (fire.of(k) || I.get(k) >= only.length) return { o, T: o.s.heat, C: 1, A: 0, fix: 1 };
        const n = node(o, t),
          dressed = b && from.cloak.layers(k).length;
        n.body = !!b;
        /* 입은 것이 있으면 드러난 데는 그 겉이다(clothe). 물은 옷 속까지 든다 */ if (dressed) Object.assign(n, { A: 0, sky: 0, W: 0, self: 0, E: n.sea });
        const all = n.A;
        if (by.has(k) && o.at.worn === undefined) {
          /* 몸에 닿은 것은 닿은 둘레가 따로 데워진다. 몸에 덮인 데로는 나가지 않고, 건너편 겉까지는 두께를 다 지난다 */ const { S, part, lat, T, rest } = from.mantle.spot(k, n.T),
            far = from.bonds.far(k),
            A = Math.max(0, lat * (n.A + S) - S);
          /* 담긴 것이 있으면 그것이 열을 돌려 한 온도다 */ if (n.L.length === 1) split(n, part, lat, T, rest, A, (n.Ri + from.mantle.EARTH) / (far + from.mantle.EARTH));
          n.Ri = far;
        }
        /* 큰 것은 불 쪽 겉이 따로 데워진다. 속에 든 것이 있으면 그것이 열을 돌린다 */ else if (!b?.alive && o.at.worn === undefined && n.W > 0 && n.L.length === 1 && n.lit < 1) {
          const part = n.lit,
            [T, rest] = from.mantle.split(k, part, n.T);
          split(n, part, part, T, rest, n.A * part, 1);
        }
        /* 물은 온도에 따라 나가며 열을 가져간다 */ n.src = [];
        for (const y of n.L) {
          const w = !dressed && from.face.water(y.k);
          if (!w) continue;
          const f = from.face.face(y.k, y === o && things.still(k) ? n.w : undefined),
            /* 데워진 데는 제 넓이만큼 */ q = y === o && n.rest ? n.A / Math.max(1e-9, all) : 1;
          n.src.push([y, w.what]);
          (n.by ??= []).push(from.face.leaves(y.k, T, q, f, w));
          if (q < 1) (n.rest.src ??= []).push([y, w.what]), (n.rest.by ??= []).push(from.face.leaves(y.k, T, 1 - q, f, w));
        }
        /* 물이 있는 동안은 끓는 온도에서 머물고, 넘치는 열은 그 물을 김으로 만든다 */ const kg = sum(n.L.map((y) => (pure(y) ? y.n : things.sips(y.k) * (y.s.wet ?? 0) + (n.L.length === 1 || soupy(y) ? things.own(y.k) : 0))));
        /* 녹고 어는 동안에도 그 온도에 머문다. 껍질이 지닌 만큼만 여기서 바뀌고, 나머지는 속의 칸에서 */ const melts = n.L.flatMap((y) => melting(y, 1 - deep(y) / Math.max(1, things.warmth(y.k)), (n.span = spans(n, air)))),
          stay = (f) => [...melts.map((q) => ({ ...q, J: q.J * f, in: q.in * f })), ...(kg > 1e-6 ? [{ at: 100, J: kg * f * latent(100), in: 0, boils: 1 }] : [])].sort((a, b) => a.at - b.at);
        if (kg > 1e-6 || melts.length) n.stay = stay(n.part ?? 1);
        if (n.stay && n.rest) n.rest.stay = stay(1 - n.part);
        return n;
      }),
      L = [];
    /* 데워진 데와 나머지는 저마다의 칸이다 */ N.slice().forEach((n) => {
      if (n.rest === undefined) return;
      if (n.part >= 1) return void delete n.rest;
      N.push({ o: n.o, inner: 1, ...n.rest });
      n.rest = N.length - 1;
    });
    clothe(bodies.all(), I, N, L, T);
    links(ks, I, N, L);
    /* 속은 두께의 제곱만큼 늦게 따라온다. 겉의 껍질 안쪽에 남는 것이 있으면 그만큼 열을 주고받는 칸이고, 한 덩이로 센 것은 가운데가 따라오는 온도만 적는다. 한 분 안에 다 따라오는 얇은 것은 적지 않는다 */ const C = [],
      ate = [];
    N.slice().forEach((n, i) => {
      if (n.fix || n.inner) return;
      for (const x of n.L) {
        const c = deep(x),
          m = from.cloak.of(x),
          r = (T * WAVE * m.lead * sum(from.cloak.halves(x.k).map((h) => 1 / (h * h)))) / (m.dens * m.c);
        if (c < 1) {
          if (r < 10) C.push([x, i, r]);
          continue;
        }
        C.push([x, N.length]);
        /* 산 몸은 피가 속의 열을 나르고, 태운 것이 속에서 난다. 삼킨 것은 속과 섞인다 */ const b = n.body && bodies.of(x.k),
          T0 = x.s.core ?? x.s.heat,
          In = b ? things.gut(x.k).map((y) => [y, things.warmth(y.k), y.s.heat]) : [],
          all = c + sum(In.map((y) => y[1])),
          G = b?.alive ? carries(n.T, T0) * n.R.A : (c * r) / T;
        L.push({ i, j: N.length, G: G * (n.lat ?? 1) });
        if (n.rest) L.push({ i: n.rest, j: N.length, G: G * (1 - n.lat) });
        for (const [y] of In) ate.push([y, N.length]);
        N.push({ o: x, inner: 1, stay: [...melting(x, c / things.warmth(x.k), n.span ?? spans(n, air)), ...In.flatMap(([y, , T1]) => melting(y, 1, [Math.min(T1, T0), Math.max(T1, T0)]))].sort((p, q) => p.at - q.at), T: (c * T0 + sum(In.map(([, w, T]) => w * T))) / all, C: all, A: 0, W: b?.alive ? b.warm * (1 - LUNG) : 0 });
      }
    });
    /* 적어 둔 것은 옷마다 가운데 온도 하나다. 데마다 다른 온도의 모양은 지금 놓인 데에서 오래 머물 때의 것이고, 가운데는 적어 둔 그대로다 */ if (N.some((n) => n.parts)) {
      const long = settle(N.map((n) => (n.piece ? n : { ...n, fix: 1 })), L, air, 1e6);
      for (const n of N)
        if (n.parts) {
          const m = sum(n.parts.map(([q, f]) => long[q].T * f));
          for (const [q] of n.parts) N[q].T = long[q].T + n.T - m;
        }
    }
    const R = settle(N, L, air, T),
      beside = N.map(() => []);
    /* 틈을 두고 마주 보는 것은 닿은 것이 아니다 */ for (const l of L)
      if (l.touch) {
        /* 옷은 데마다의 조각이 하나의 것이다 */ beside[I.get(N[l.i].o.k)].push([l.j, l.S]);
        beside[I.get(N[l.j].o.k)].push([l.i, l.S]);
      }
    /* 녹고 언 만큼. 껍질과 속과 데워진 데의 것을 합친다 */ const phase = new Map();
    N.forEach((n, i) => !n.fix && (n.stay ?? []).forEach((q, m) => q.y && phase.set(q.y, [...(phase.get(q.y) ?? []), R[i].in[m] - q.in])));
    for (const [y, L] of phase) {
      const d = sum(L) / (y.n * things.form(y.k).kg * (1 - (y.s.burnt ?? 0)));
      if (Math.abs(d) > 1e-6) O.push(['things.turn', y.k, { thaw: d }]);
    }
    N.forEach((n, i) => {
      if ((n.fix && !n.parts) || n.inner) return;
      /* 나간 물 [무엇에서, kg]. 데워진 데와 나머지와 옷의 조각마다의 것을 합친다 */ const at = n.parts ? n.parts.map(([q]) => q) : n.rest ? [i, n.rest] : [i],
        out = at.flatMap((q) => (N[q].src ?? []).map(([y, what], m) => [y, R[q].by[m][2] * T, what])),
        /* 끓는 온도를 넘어 든 열은 그 온도 위로 친다. 김이 될 만큼을 뒤에서 고른다 */ over = (q) => R[q].T + sum(R[q].in.filter((_, m) => N[q].stay[m].boils)) / N[q].C,
        r = n.parts ? { T: sum(n.parts.map(([q, f]) => over(q) * f)), out } : { T: over(i), out, rest: n.rest ? over(n.rest) : 0 };
      after(O, n, r, T, t, beside[i].map(([j, S]) => ({ ...N[j], S })).sort((a, b) => b.T - a.T || a.A - b.A));
    });
    /* 속은 겉이 적혀 있는 동안 적는다 */ const face = new Map(O.flatMap((q) => (q[0] === 'things.turn' && q[2].heat !== undefined ? [[q[1], q[2].heat]] : [])));
    /* 다 말라 없어진 것에는 온도가 없다 */ const gone = new Set(O.flatMap((q) => (q[0] === 'things.lose' && q[2] >= things.of(q[1]).n - 1e-9 ? [q[1]] : [])));
    for (const [x, i, r] of C) {
      if (gone.has(x.k)) continue;
      const was = x.s.core ?? 0,
        T = x.s.heat + (face.get(x.k) ?? 0);
      let now = r === undefined ? R[i].T : ((x.s.core ?? x.s.heat) + r * T) / (1 + r);
      /* 품은 물이 있는 속도 김이 되는 온도를 못 넘는다. 넘친 열은 그 물을 김으로 만든다 */ if (r === undefined && now > 100 && things.own(x.k) > 1e-6) {
        const c = N[i].C,
          J = c * (now - 100);
        now = 100 + (dries(O, x, J / latent(100), 1, 1) * latent(100)) / c;
      }
      const d = now - was;
      if (Math.abs(d) > LEAST) O.push(['things.turn', x.k, { core: d }]);
    }
    for (const [y, i] of ate) O.push(['things.turn', y.k, { heat: R[i].T - y.s.heat }]);
    for (let i = only.length; i < ks.length; i++) if (R[i].got && !fire.of(ks[i])) O.push(['things.turn', ks[i], { heat: R[i].got / from.burn.rind(ks[i]).C }]);
    if (O.length) submit(O, 0);
  };
  // 산 몸이 입은 것들. 살에서 바깥으로 차례로 이어진 길 위에 저마다 제 자리의 온도로 있다. 드러난 데, 땅에 닿은 데, 무엇에 닿은 데마다 길이 따로다: 천은 열을 옆으로 거의 안 옮긴다
  const clothe = (all, I, N, L, sec) => {
    for (const b of all) {
      const i = I.get(b.k);
      if (i === undefined || N[i].fix) continue;
      /* 타는 옷도 제 온도로 살에 닿아 있다. 그 온도만 태우는 법칙이 정한다 */ const on = from.cloak.layers(b.k).map((o) => N[I.get(o.k)]);
      if (!on.length) continue;
      const s = from.mantle.skin(b.k),
        T = from.bonds.of(b.k).filter((x) => things.of(x.k).at.worn !== b.k),
        /* 손은 맨손이다 */ palm = sum(T.filter((x) => things.of(x.k).at.hand?.includes(b.k)).map((x) => x.S)),
        still = (m) => sum(on.slice(m).map((x) => from.cloak.LAYER + 2 * from.bonds.half(x.o.k))),
        ways = [['open', Math.max(0, s.open - palm)], ['soil', s.soil.S], ...T.flatMap((x) => (things.of(x.k).at.hand?.includes(b.k) ? [] : [[x.k, x.S]]))].filter((x) => x[1] > 1e-6),
        all = sum(ways.map((x) => x[1])),
        /* 안쪽 것의 김은 바깥 것들을 지나 나간다. 바깥 것이 젖었으면 그 틈의 공기는 벌써 김으로 차 있어 안쪽은 마르지 않는다: 같은 물이 두 겉에서 따로 나가지 않는다 */ dries = (k, S, out, m) => {
          const w = on.slice(m).some((n) => n.o.s.wet > 0) ? null : from.face.water(k);
          return w ? { src: [[things.of(k), w.what]], by: [from.face.leaves(k, sec, 1, { A: S, hc: 1 / (1 / s.hc + out), air: s.air, lifts: out > 0 ? false : undefined }, w)], ...(w.kg > 1e-6 ? { stay: [{ at: 100, J: w.kg * latent(100), in: 0, boils: 1 }] } : {}) } : {};
        };
      N[i].out = new Map();
      for (const n of on) if (!n.fix) Object.assign(n, { fix: 1, C0: n.C, parts: [] });
      for (const [to, S] of ways) {
        let at = i,
          R = N[i].Ri;
        /* 겉옷 밖으로 드러난 데로만 마른다. 살갗의 땀도 */ if (to === 'open') Object.assign(N[i], dries(b.k, S, still(0), 0));
        on.forEach((n, m) => {
          const h = from.bonds.half(n.o.k);
          L.push({ i: at, j: N.length, G: S / (R + from.cloak.LAYER * (1 - (n.o.s.wet ?? 0)) + h), S, touch: 1 });
          at = N.length;
          R = h;
          n.parts?.push([at, S / all]);
          N.push({ o: n.o, inner: 1, piece: 1, ...(n.parts ? {} : { fix: 1 }), T: n.T, C: Math.max(1, (n.C * S) / all), A: 0, Ri: h, air: s.air, hc: s.hc });
          if (to === 'open') Object.assign(N[at], dries(n.o.k, S, still(m + 1), m + 1));
        });
        N[i].out.set(to, at);
        if (to === 'open') Object.assign(N[at], { A: S, sky: s.W + s.Q, self: s.self });
        if (to === 'soil') N[at].E = [[S / (R + s.soil.R + from.mantle.EARTH), s.earth]];
      }
    }
  };
  // 맞닿은 길과 마주 보는 길
  const links = (ks, I, N, L) => {
    const done = new Set();
    ks.forEach((k, i) => {
      for (const x of from.bonds.of(k)) {
        const j = I.get(x.k),
          o = things.of(k);
        /* 입은 것과 몸 사이는 벌써 이었다 */ if (o.at.worn === x.k || things.of(x.k).at.worn === k) continue;
        if (j === undefined) continue;
        if (N[i].parts || N[j].parts) continue;
        /* 한 쌍은 한 번만. 넓이는 어느 쪽에서 재도 같다 */ const key = Math.min(k, x.k) + ' ' + Math.max(k, x.k);
        if (done.has(key)) continue;
        done.add(key);
        /* 손은 맨손이다 */ const bare = o.at.hand || things.of(x.k).at.hand,
          a = bare ? i : (N[i].out?.get(x.k) ?? i),
          b = bare ? j : (N[j].out?.get(k) ?? j),
          side = (q) => from.bonds.half(N[q].o.k);
        if (N[a].fix && N[b].fix) continue;
        /* 데워진 데는 데워진 데와, 나머지는 나머지와 맞닿는다. 한 불을 함께 쬐는 둘이 맞닿은 데는 둘 다 불 쪽이다 */ const hot = (n) => n.R.A * (n.lat ?? 1),
          part = N[i].body || N[j].body ? 1 : N[i].W > 0 && N[j].W > 0 ? Math.min(1, hot(N[i]) / x.S, hot(N[j]) / x.S) : Math.min(N[i].lat ?? 1, N[j].lat ?? 1),
          G = x.S / (x.R + side(a) + side(b));
        L.push({ i: a, j: b, G: G * part, S: x.S * part, touch: x.C > 1e-6 });
        if (part < 1) L.push({ i: N[a].rest || a, j: N[b].rest || b, G: G * (1 - part), S: x.S * (1 - part) });
      }
    });
    /* 떨어져 마주 보는 것과는 빛으로 주고받는다 */ const near = new Set();
    ks.forEach((k, i) => {
      if (!things.still(k)) return;
      for (const x of from.bonds.sees(k)) {
        const j = I.get(x),
          key = Math.min(k, x) + ' ' + Math.max(k, x);
        if (j === undefined || near.has(key)) continue;
        near.add(key);
        const a = N[i].out?.get('open') ?? i,
          b = N[j].out?.get('open') ?? j;
        const S = N[a].fix && N[b].fix ? 0 : from.bonds.faces(k, x);
        if (S > 1e-4) L.push({ i: a, j: b, K: S });
      }
    });
    /* 그보다 멀리 있는 달궈진 것이 비춘다: 저쪽이 이쪽을 가리는 만큼 */ N.forEach((n, i) => {
      if (n.fix || n.inner || n.T < GLOWS) return;
      N.forEach((m, j) => {
        if (i === j || m.fix || m.inner || (m.T >= GLOWS && j < i)) return;
        const d = Math.max(0.05, Math.sqrt((n.p[0] - m.p[0]) * (n.p[0] - m.p[0]) + (n.p[1] - m.p[1]) * (n.p[1] - m.p[1]) + (n.p[2] - m.p[2]) * (n.p[2] - m.p[2])));
        if (d > SEES || near.has(Math.min(ks[i], ks[j]) + ' ' + Math.max(ks[i], ks[j]))) return;
        /* 작은 쪽에서 큰 쪽이 차지하는 하늘. 어느 쪽에서 재도 같다 */ const s = Math.max(n.A, m.A) / 4,
          K = (Math.min(n.A, m.A) * s) / (s + 12.57 * d * d) / 2;
        if (K > 1e-4) L.push({ i, j, K });
      });
    });
  };
  // 셈이 끝난 뒤의 한 칸: 넘치는 열은 김이 되고, 붙을 만하면 붙는다
  const after = (O, n, r, T, t, beside) => {
    const { o, L, R, heat, part = 1 } = n,
      /* 닿은 데나 불 쪽만 데워진 것은 그만큼의 셈이고, 적는 것은 통째의 가운데 온도다 */ mean = (T) => (part < 1 ? T * part + r.rest * (1 - part) : T),
      /* 불을 쬐는 동안에만 불 쪽 껍질이 속보다 먼저 마른다 */ side = n.warms ? n.lit : 1,
      C = n.parts ? n.C0 : n.C,
      ops = [],
      soup = L.filter(pure),
      film = L.filter((x) => x.s.wet > 1e-6 || soupy(x)),
      face = new Map();
    let now = r.T,
      left = 0;
    /* 마르며 나간 물. 그 열은 온도를 풀 때 벌써 세었다 */ const went = new Map();
    const sap = new Set();
    for (const [x, kg, what] of r.out) went.set(x, (went.get(x) ?? 0) + kg), what === 'sap' && sap.add(x);
    if (soup.length) {
      const top = 100;
      let kg = Math.max(0, C * (now - top)) / latent(100);
      for (const x of soup) {
        const dry = Math.min(x.n, went.get(x) ?? 0),
          m = Math.min(x.n - dry, kg);
        went.delete(x);
        if (dry + m > 1e-9) ops.push(['things.lose', x.k, dry + m, x.at, truth.why.air]);
        kg -= m;
      }
      if (now > top) now = top + (kg * latent(100)) / C;
    }
    for (const [x, kg] of went) {
      if (kg > 1e-9) dries(ops, x, kg, x === o ? side : 1);
      /* 공기에서 도로 든 것. 속이 붙든 것은 속에 */ else if (kg < -1e-9 && sap.has(x)) ops.push(['things.turn', x.k, { sere: -Math.min(x.s.sere ?? 0, -kg / Math.max(1e-9, things.own(x.k) + things.lost(x.k))) }, truth.why.air]);
      else if (kg < -1e-9 && things.sips(x.k) > 0) ops.push(['things.turn', x.k, { wet: Math.min(1 - (x.s.wet ?? 0), -kg / things.sips(x.k)) }, truth.why.air]);
    }
    if (film.length) {
      /* 마른 만큼 김이 되고, 겉에 물이 있는 동안 100도를 못 넘는다 */ left += Math.max(0, C * (now - 100));
      now = Math.min(now, 100);
      let kg = left / latent(100);
      for (const x of film) kg = dries(ops, x, kg, x === o ? side : 1);
      left = kg * latent(100);
    }
    now += left / C;
    /* 겉이 마른 뒤에는 속의 물이 껍질을 지나온 열만큼만 김이 된다 */ /* 방금 다 끓어 없어진 것에는 속이 없다 */ const raw = now > 100 && !film.length ? L.filter((x) => things.own(x.k) > 1e-6 && !ops.some((q) => q[1] === x.k && q[2] >= x.n - 1e-9)) : [];
    if (raw.length) {
      const self = raw[0] === o,
        part = (x) => (x === o ? side : 1),
        r = raw.map((x) => crust(x, part(x))),
        S = raw.map((x) => (x === o ? n.A : things.form(x.k).skin * x.n)),
        /* 저 하나면 둘레가 밀어 넣는 만큼 · 그릇에 들었으면 그릇과 속이 맞는 데까지 */ k = self ? (T * FACE * S[0]) / C : (T * FACE * sum(S.map((v, i) => v / (1 + r[i])))) / C,
        over = self ? (now - 100) / Math.max(1e-9, k) : (now - 100) / (1 + k);
      let more = 0;
      raw.forEach((x, i) => {
        const J = (T * FACE * S[i] * over) / (1 + r[i]);
        more += dries(ops, x, J / latent(100), part(x)) * latent(100);
        /* 이번에 다 말랐으면 이제 여느 것처럼 뜨거워진다 */ if (things.own(x.k) - (used.get(x.k) ?? 0) > 1e-6) face.set(x.k, (over * r[i]) / (1 + r[i]));
      });
      now = (self ? 100 : 100 + over) + more / C;
    }
    const gone = new Set(ops.filter((x) => x[0] === 'things.lose' && x[2] >= things.of(x[1]).n - 1e-9).map((x) => x[1]));
    for (const x of L) {
      if (gone.has(x.k)) continue;
      /* 속에 물이 있는 것은 물이 끓는 온도다 */ const at = mean(face.has(x.k) ? Math.min(now, 100) : now),
        d = at - x.s.heat,
        hot = (face.get(x.k) ?? 0) - (x.s.skin ?? 0),
        /* 데워진 데가 통째의 온도에서 벗어난 만큼 */ off = (x !== o || part >= 1 ? 0 : now - at) - (x.s.spot ?? 0),
        m = mat(x);
      ops.push(['things.turn', x.k, { heat: d, ...(Math.abs(off) > LEAST ? { spot: off } : {}), ...(Math.abs(hot) > 0.5 || (hot && !face.has(x.k)) ? { skin: hot } : {}), ...(x.s.bare && !n.warms ? { bare: -Math.min(x.s.bare, T / 3600) } : {}) }]);
      /* 붙을 만큼 뜨거워졌나: 제 온도로든, 쬐는 열로든, 닿은 데의 온도로든 */ const lights = things.mix(x).lights;
      if (!lights || !sere(x) || !(from.burn.power(x) > SPARK)) continue;
      const w = from.cloak.of(x);
      const next = x === o ? beside.find((y) => !y.body && y.T > now) : undefined,
        by = kindles(w, lights, now, x === o ? heat.q : 0, T) ? heat.by || (next?.o.k ?? x.k) : next && kindles(w, lights, meet(from.cloak.of(next.o), next.T, w, now), 0, T) ? next.o.k : 0;
      const y = ground.level(n.p[0], n.p[2]);
      /* 겉의 켜만 붙는 온도가 됐다. 뜨거운 것에 닿은 데거나, 여태 든 열이 그 켜를 채우는 만큼의 겉이다. 통째는 그대로다. 없던 열은 안 난다 */ const { A: skin, C: all, film } = from.burn.rind(x.k),
        cold = x === o && part < 1 ? r.rest : sky.air(t),
        on = Math.max(1e-3, Math.min(1, Math.max(next ? next.S / skin : 0, (all * (at - cold)) / (film * Math.max(1, lights - cold)))));
      if (by && (y === null || y <= things.boxes(x.k, t)[0].c[1])) ops.push(['fire.light', { k: x.k, t, from: by, ...(at < lights ? { on, hot: lights, at } : {}) }]);
    }
    O.push(...ops);
  };
  // 센 불은 그 둘레의 땅과 고인 물을 말린다
  const dryGround = (T) => {
    for (const f of from.burn.fires()) {
      if (f.W < BAKE) continue;
      const c0 = ground.cellOf(f.p[0], f.p[2]);
      if (c0 < 0 || f.p[1] - (ground.y(f.p[0], f.p[2]) ?? -1e9) > 1.5) continue;
      const N = known.ground.N,
        A = known.ground.C * known.ground.C,
        ops = [];
      for (let i = -2; i <= 2; i++)
        for (let j = -2; j <= 2; j++) {
          const c = c0 + i + j * N;
          if (c < 0 || c >= N * N) continue;
          const [x, z] = ground.midOf(c),
            kg = (from.burn.gives(f, [x, ground.y(x, z) ?? 0, z], 0, 0) * SIDE * A * T) / boil(sky.air(time.now()));
          if (kg > 1e-4) ops.push(['ground.bake', c, kg]);
        }
      if (ops.length) submit(ops, f.k);
    }
  };
  return { run };
};
