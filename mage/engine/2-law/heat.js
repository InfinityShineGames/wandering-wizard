// 열이 옮겨 간다. 온도가 있는 것은 모두 식으면서 그만큼을 닿은 것과 보이는 것과 둘레의 공기에 준다. 불은 그 가운데 제 열을 만들어 내는 하나일 뿐이다
// 품은 물이 있는 것은 속이 100도를 못 넘고, 마른 껍질이 그 열을 막는 만큼 겉만 더 뜨거워진다(skin)
// 놓였든 입었든 쥐었든 졌든 담겼든 삼켰든 같다. 젖은 것은 마르고, 생것은 품은 물이 빠지고, 끓는 것은 졸고, 붙을 만큼 뜨거워지면 불이 옮는다. 숨진 몸도 여느 물건처럼 식는다
// 셋보다 많은 함수를 제출하는 까닭: 한 덩이의 열이 온도와 김과 붙는 것과 몸의 추위로 한꺼번에 나타난다
import { CORE } from '../1-world/2-from/mantle.js';
export const needs = {
  read: ['things.of', 'things.hot', 'things.near', 'things.dry', 'things.own', 'things.sips', 'things.kg', 'things.form', 'things.boxes', 'things.in', 'things.gut', 'things.kept', 'things.at', 'things.still', 'bodies.of', 'bodies.all', 'fire.of', 'time.now', 'sky.air', 'ground.level', 'ground.y', 'ground.cellOf', 'ground.midOf', 'from.burn', 'from.cloak', 'from.bonds', 'from.mantle'],
  submit: ['things.turn', 'things.lose', 'fire.light', 'ground.bake', 'bodies.need'],
};
import { chills as unit, kindles, level, meet, settle, STEAM, steams, sum } from '../0-kernel/heat.js';
// 둘레와 이만큼 안이면 식은 것이고, 줄곧 받아도 이만큼을 못 넘을 열은 세지 않는다(도, 겉 1㎡ 가 1도에 12W 를 내준다) · 이보다 젖으면 불이 안 붙는다 · 이만큼 젖어야 겉이 다 젖은 것이다. 잠정
const SAME = 2,
  SHEDS = 12,
  WET = 0.1,
  SOAKED = 0.2,
  /* 이 열이 닿는 데까지 데운다(W/㎡) · 가장 멀리(m) · 이보다 센 불만 땅을 말린다(W). 옛 엔진의 값 */ REACH = 100,
  FAR = 14,
  BAKE = 2500,
  /* 불이 데우는 겉은 한쪽이다 · 물건 하나가 불의 열 가운데 받는 몫의 끝: 재래식 화덕의 효율 1 ~ 3할 */ SIDE = 0.5,
  TAKES = 0.3,
  /* 이보다 뜨거운 것은 보이는 것까지 데운다(도) · 거기까지의 거리(m) */ GLOWS = 60,
  SEES = 2,
  /* 겉으로 드나드는 열(W/㎡·도) · 마른 껍질이 열을 옮기는 빠르기(W/m·도). 빵 껍질과 마른 나무의 값 사이. 잠정 */ FACE = 35,
  CRUST = 0.1;
export const make = (read, submit, truth, known) => {
  const { things, bodies, fire, time, sky, ground, from } = read,
    { kinds } = known;
  const mat = (o) => truth.mats[kinds[o.kind].mat],
    /* 물기가 많아 끓는 것: 물, 국 */ boils = (o) => kinds[o.kind].flows && (mat(o).boils ?? 0),
    heatOf = (o) => things.dry(o.k) * (mat(o).c ?? 1000) + (things.kg(o.k) - things.dry(o.k)) * 4190;
  // 속에 든 것까지 [물건, …]
  const all = (o) => [
    o,
    ...things
      .in(o.k)
      .sort((a, b) => (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : a.n - b.n || (a.s.heat ?? 0) - (b.s.heat ?? 0) || (a.s.wet ?? 0) - (b.s.wet ?? 0)))
      .flatMap(all),
  ];
  // 물 kg 이 이것에서 마른다. 겉의 물이 먼저고, 품은 물이 그다음이다. 남은 kg 을 돌려준다. part 데워진 몫, 그 몫이 마른 만큼(bare)도 함께 센다
  const dries = (ops, x, kg, part = 1) => {
    const full = things.sips(x.k),
      a = Math.min(kg, (x.s.wet ?? 0) * full),
      sap = things.own(x.k),
      b = Math.min(kg - a, sap);
    if (!(a + b > 1e-9)) return kg;
    const near = ((x.s.wet ?? 0) * full + sap) * part,
      bare = part < 1 ? Math.min(1 - (x.s.bare ?? 0), (a + b) / Math.max(1e-9, near)) : 0;
    ops.push(['things.turn', x.k, { ...(a > 1e-9 ? { wet: -a / full } : {}), ...(b > 1e-9 ? { sere: ((1 - (x.s.sere ?? 0)) * b) / sap } : {}), ...(bare > 1e-6 ? { bare } : {}) }, truth.why.air]);
    return kg - a - b;
  };
  /* 불이 붙을 만큼 말랐나: 통째로 말랐거나, 불 쪽 껍질이 말랐다 */ const sere = (x) => (x.s.bare ?? 0) > 0.98 || (!((x.s.wet ?? 0) > WET) && !(things.own(x.k) > WET * things.dry(x.k)));
  /* 마른 껍질이 막는 만큼: 껍질을 지나는 어려움 ÷ 겉을 지나는 어려움. 불 쪽만 말랐으면 그 껍질이 */ const crust = (x, part) => (FACE * things.form(x.k).half[0] * Math.max(x.s.sere ?? 0, part < 1 ? part * (x.s.bare ?? 0) : 0)) / CRUST;
  // 데워지거나 식을 것들의 번호 → 셈의 한 칸
  const node = (o, t, air) => {
    const h = o.at.worn ?? o.at.back ?? o.k,
      p = things.at(h, t).p,
      R = from.burn.rind(o.k),
      L = all(o),
      x = bodies.of(o.k)?.alive ? null : from.burn.warmth(p, things.form(h).reach, h, things.boxes(h, t)),
      damp = L.some((y) => y.s.wet > 1e-6),
      A = R.A * R.part;
    return {
      o,
      L,
      p,
      R,
      heat: x,
      T: o.s.heat ?? air,
      C: Math.max(1, R.C * R.part + sum(L.slice(1).map(heatOf))),
      A,
      W: x ? Math.min(x.fire * A * SIDE, TAKES * x.all) : 0,
      warms: x && x.q * SIDE > SAME * SHEDS,
      wet: damp ? A * Math.min(1, (o.s.wet ?? 0) / SOAKED) : 0,
    };
  };
  const run = (T) => {
    const t = time.now(),
      air = sky.air(t),
      hot = things.hot(),
      F = [...from.burn.fires(), ...from.burn.hots()],
      O = [],
      need = new Map(),
      S = new Set(),
      /* 몸에 딸린 것도, 타는 그릇에 담긴 것도 저마다 데워진다 */ add = (o) => {
        if (!o || o.at.gut !== undefined || o.at.twig !== undefined) return;
        /* 속의 것은 그릇과 함께 센다. 타는 그릇의 것은 저마다다 */ if (o.at.in !== undefined && !fire.of(o.at.in)) return add(things.of(o.at.in));
        S.add(o.k);
        if (bodies.of(o.k)) for (const x of things.kept(o.k)) x.at.on === undefined && add(x);
        else if (fire.of(o.k)) for (const x of things.in(o.k)) add(x);
      };
    /* 갓 숨진 몸에는 산 동안의 열이 남아 있다 */ for (const b of bodies.all()) if (!b.alive && t - b.diedAt <= T && things.of(b.k).s.heat === undefined) O.push(['things.turn', b.k, { heat: CORE - 0.03 * b.g.cold }]);
    swallowed(O, need, air);
    if (!hot.length && !F.length) return O.length || need.size ? submit([...O, ...chills(need)], 0) : undefined;
    for (const f of F) for (const o of things.near(f.p, Math.min(FAR, Math.max(0.3, Math.sqrt((0.3 * f.W + (f.P ?? 0)) / (12.57 * REACH)))), t)) add(o);
    for (const k of hot) add(things.of(k));
    /* 뜨거운 것에 닿은 것도 */ for (const k of [...S]) if (things.of(k).s.heat !== undefined || fire.of(k)) for (const x of from.bonds.of(k)) add(things.of(x.k));
    const ks = [...S].sort((a, b) => a - b),
      I = new Map(ks.map((k, i) => [k, i])),
      N = ks.map((k) => {
        const o = things.of(k),
          b = bodies.of(k);
        if (b?.alive) return { o, T: CORE, C: 1, A: 0, fix: 1, body: b };
        if (fire.of(k)) return { o, T: o.s.heat ?? air, C: 1, A: 0, fix: 1 };
        /* 산 몸이 입은 것의 온도는 몸에서 바깥으로 가는 길 위에 있다. 그 길은 mantle 하나가 센다 */ return { ...node(o, t, air), ...(bodies.of(o.at.worn)?.alive ? { fix: 1, on: o.at.worn, way: from.mantle(o.at.worn) } : {}) };
      }),
      L = links(ks, I, N);
    const R = settle(N, L, air, T),
      by = N.map(() => []);
    for (const l of L)
      if (l.G !== undefined) {
        by[l.i].push(l.j);
        by[l.j].push(l.i);
      }
    /* 몸이 얻은 것 [J, …]. 나가는 열은 mantle 의 길로 벌써 셌다. 뜨거운 것에 닿은 겉에서는 그 길로 나간다고 센 것을 물리고, 정말 오간 것을 적는다. 뜨거운 것이 덜 뜨거워 더 나가게 되는 일은 없다 */ const got = new Map(),
      gain = (k, J) => (got.get(k) ?? got.set(k, []).get(k)).push(J);
    for (const l of L) {
      const [b, x] = N[l.i].body ? [l.i, l.j] : [l.j, l.i];
      if (N[b].body && l.G !== undefined && N[x].o.s.heat !== undefined) gain(N[b].o.k, Math.max(0, l.G * (R[x].T - CORE) + from.mantle(N[b].o.k).by(N[x].o.k) * l.S) * T);
    }
    N.forEach((n, i) => {
      if (n.way) worn(n, T, air, gain, (r) => after(O, n, r, T, t, air, []));
      else if (!n.fix) after(O, n, R[i], T, t, air, by[i].map((j) => N[j]).sort((a, b) => b.T - a.T || a.A - b.A));
    });
    for (const [k, L] of got) need.set(k, sum([need.get(k) ?? 0, ...L]));
    O.push(...chills(need));
    if (O.length) submit(O, 0);
    dryGround(T);
  };
  // 입은 것: 그 길에서 머물 온도 rest 로 간다. 그보다 뜨겁던 만큼은 식으며 몸과 바깥이 나눠 갖는다
  const worn = (n, T, air, gain, end) => {
    const { A, rest, from: a, to: b } = n.way,
      over = n.o.s.heat === undefined ? 0 : n.T - rest,
      left = over / (1 + ((a + b) * A * T) / n.C);
    gain(n.on, (n.C * (over - left) * a) / (a + b));
    n.rest = rest;
    end({ T: rest + left, wet: n.wet * steams(rest + left, air) * T });
  };
  // 몸이 얻은 열(J)만큼 덜 춥다
  const chills = (need) => [...need].sort((a, b) => a[0] - b[0]).map(([k, J]) => ['bodies.need', k, { cold: -J / unit(things.dry(k), from.cloak.of(things.of(k)).c) }]);
  // 삼킨 것은 몸속에서 몸의 온도가 된다. 뜨거우면 몸이 얻고, 차가우면 몸이 데운다
  const swallowed = (O, need, air) => {
    for (const b of bodies.all()) {
      if (!b.alive) continue;
      const got = [];
      for (const o of things.gut(b.k)) {
        const T = o.s.heat ?? air;
        if (Math.abs(T - CORE) < 0.5) continue;
        O.push(['things.turn', o.k, { heat: CORE - (o.s.heat ?? 0) }]);
        got.push(heatOf(o) * (T - CORE));
      }
      if (got.length) need.set(b.k, sum(got));
    }
  };
  // 맞닿은 길과 마주 보는 길. 맞닿은 넓이만큼은 공기에 드러나지 않는다
  const links = (ks, I, N) => {
    const L = [],
      done = new Set(),
      cover = N.map(() => []);
    ks.forEach((k, i) => {
      if (N[i].body) return;
      for (const x of from.bonds.of(k)) {
        const j = I.get(x.k);
        if (j === undefined || (N[i].fix && N[j].fix)) continue;
        cover[i].push(x.S);
        /* 한 쌍은 한 번만. 넓이는 어느 쪽에서 재도 같다 */ const key = Math.min(k, x.k) + ' ' + Math.max(k, x.k);
        if (done.has(key)) continue;
        done.add(key);
        L.push({ i, j, G: from.bonds.pass(k, x), S: x.S });
      }
    });
    N.forEach((n, i) => (n.A = Math.max(0.1 * n.A, n.A - sum(cover[i]))));
    /* 달궈진 것이 보이는 것에 비춘다: 저쪽이 이쪽을 가리는 만큼 */ N.forEach((n, i) => {
      if (n.fix || n.T < GLOWS) return;
      N.forEach((m, j) => {
        if (i === j || m.fix || (m.T >= GLOWS && j < i)) return;
        const d = Math.max(0.05, Math.sqrt((n.p[0] - m.p[0]) * (n.p[0] - m.p[0]) + (n.p[1] - m.p[1]) * (n.p[1] - m.p[1]) + (n.p[2] - m.p[2]) * (n.p[2] - m.p[2])));
        if (d > SEES) return;
        /* 작은 쪽에서 큰 쪽이 차지하는 하늘. 어느 쪽에서 재도 같다 */ const s = Math.max(n.A, m.A) / 4,
          K = (Math.min(n.A, m.A) * s) / (s + 12.57 * d * d) / 2;
        if (K > 1e-4) L.push({ i, j, K });
      });
    });
    return L;
  };
  // 셈이 끝난 뒤의 한 칸: 넘치는 열은 김이 되고, 붙을 만하면 붙는다
  const after = (O, n, r, T, t, air, beside) => {
    const { o, L, C, R, heat } = n,
      ops = [],
      soup = L.filter((x) => boils(x)),
      film = L.filter((x) => x.s.wet > 1e-6),
      face = new Map();
    let now = r.T,
      left = r.wet;
    if (soup.length) {
      const top = Math.min(...soup.map(boils));
      if (now > top) {
        let kg = (C * (now - top)) / STEAM;
        for (const x of soup) {
          const m = Math.min(x.n, kg);
          if (m > 1e-9) ops.push(['things.lose', x.k, m, x.at, truth.why.air]);
          kg -= m;
        }
        now = top + (kg * STEAM) / C;
      }
    }
    if (film.length) {
      /* 마른 만큼 김이 되고, 겉에 물이 있는 동안 100도를 못 넘는다 */ left += Math.max(0, C * (now - 100));
      now = Math.min(now, 100);
      let kg = left / STEAM;
      for (const x of film) kg = dries(ops, x, kg, x === o ? R.part : 1);
      left = kg * STEAM;
    }
    now += left / C;
    /* 겉이 마른 뒤에는 속의 물이 껍질을 지나온 열만큼만 김이 된다 */ const raw = now > 100 && !film.length ? L.filter((x) => things.own(x.k) > 1e-6) : [];
    if (raw.length) {
      const self = raw[0] === o,
        part = (x) => (x === o ? R.part : 1),
        r = raw.map((x) => crust(x, part(x))),
        S = raw.map((x) => (x === o ? n.A : things.form(x.k).skin * x.n)),
        /* 저 하나면 둘레가 밀어 넣는 만큼 · 그릇에 들었으면 그릇과 속이 맞는 데까지 */ k = self ? (T * FACE * S[0]) / C : (T * FACE * sum(S.map((v, i) => v / (1 + r[i])))) / C,
        over = self ? ((now - 100) * (1 + k)) / Math.max(1e-9, k) : (now - 100) / (1 + k);
      let more = 0;
      raw.forEach((x, i) => {
        const J = (T * FACE * S[i] * over) / (1 + r[i]);
        more += dries(ops, x, J / STEAM, part(x)) * STEAM;
        face.set(x.k, (over * r[i]) / (1 + r[i]));
      });
      now = (self ? 100 : 100 + over) + more / C;
    }
    const gone = new Set(ops.filter((x) => x[0] === 'things.lose' && x[2] >= things.of(x[1]).n - 1e-9).map((x) => x[1]));
    for (const x of L) {
      if (gone.has(x.k)) continue;
      const cool = now - (n.rest ?? air) < SAME && !n.warms,
        /* 속에 물이 있는 것은 물이 끓는 온도다 */ at = face.has(x.k) ? Math.min(now, 100) : now,
        d = (cool ? 0 : at) - (x.s.heat ?? 0),
        hot = (cool ? 0 : (face.get(x.k) ?? 0)) - (x.s.skin ?? 0),
        m = mat(x);
      if (Math.abs(d) > 0.05) ops.push(['things.turn', x.k, { heat: d }]);
      if (Math.abs(hot) > 0.5 || (hot && !face.has(x.k))) ops.push(['things.turn', x.k, { skin: hot }]);
      if (x.s.bare && (cool || !n.warms)) ops.push(['things.turn', x.k, { bare: -Math.min(x.s.bare, cool ? 1 : T / 3600) }]);
      /* 붙을 만큼 뜨거워졌나: 제 온도로든, 쬐는 열로든, 닿은 데의 온도로든 */ if (!m.crit || !sere(x)) continue;
      const w = from.cloak.of(x);
      let by = heat.by && kindles(w, m.crit, now, x === o ? heat.q : 0, T) ? heat.by : 0;
      if (!by && x === o)
        for (const y of beside) {
          if (!by && !y.body && y.T > now && kindles(w, m.crit, meet(from.cloak.of(y.o), y.T, w, now), 0, T)) by = y.o.k;
        }
      const y = ground.level(n.p[0], n.p[2]);
      /* 붙은 겉은 붙는 온도다 */ if (by && (y === null || y <= things.boxes(x.k, t)[0].c[1])) ops.push(['fire.light', { k: x.k, t, from: by }], ['things.turn', x.k, { heat: Math.max(0, level(m.crit, 20) - (cool ? 0 : at)) }]);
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
            kg = (from.burn.gives(f, [x, ground.y(x, z) ?? 0, z], 0, 0) * SIDE * A * T) / STEAM;
          if (kg > 1e-4) ops.push(['ground.bake', c, kg]);
        }
      if (ops.length) submit(ops, f.k);
    }
  };
  return { run };
};
