// 열이 옮겨 간다. 불에서 그 곁의 것으로, 그릇에서 속의 것으로. 젖은 것은 마르고, 끓는 것은 졸고, 붙을 만큼 뜨거워지면 불이 옮고, 불을 떠나면 식는다
export const needs = {
  read: ['things.of', 'things.all', 'things.at', 'things.near', 'things.dry', 'things.own', 'things.sips', 'things.kg', 'things.form', 'things.boxes', 'things.in', 'things.still', 'bodies.of', 'fire.of', 'fire.all', 'time.now', 'sky.air', 'ground.level', 'ground.cellOf', 'ground.midOf', 'from.burn'],
  submit: ['things.turn', 'things.lose', 'fire.light', 'ground.bake'],
};
// 겉으로 열이 드나드는 빠르기(W/㎡·도): 여느 공기 속의 복사와 바람 · 물 1kg이 김이 되는 데 드는 열 · 불길 속의 가장 뜨거운 온도. 공학 표의 값
const H = 35,
  STEAM = 2.3e6,
  TOP = 900,
  /* 마른 껍질이 열을 옮기는 빠르기(W/m·도). 빵 껍질과 마른 나무의 값 사이. 잠정 */ CRUST = 0.1,
  /* 겉에서 이만큼 깊이까지가 먼저 뜨거워진다(m) · 둘레와 이만큼 안이면 식은 것이다(도) · 젖은 것은 이보다 뜨거워지지 않는다 · 이보다 젖으면 불이 안 붙는다. 잠정 */ SKIN = 0.02,
  SAME = 2,
  DAMP = 70,
  WET = 0.1,
  /* 화덕의 불이 낸 열 가운데 그 위의 솥이 받는 몫. 재래식 화덕의 효율 1 ~ 3할의 위쪽. 잠정 */ TAKES = 0.3,
  /* 이보다 센 불만 땅을 말린다(W). 옛 엔진의 값 */ BAKE = 2500;
export const make = (read, submit, truth, known) => {
  const { things, bodies, fire, time, sky, ground, from } = read,
    { kinds } = known;
  const mat = (o) => truth.mats[kinds[o.kind].mat],
    /* 통째로 물이어서 끓는 것 */ boils = (o) => kinds[o.kind].flows && mat(o).boils;
  // 속에 든 것까지 [물건, …]
  const all = (o) => [o, ...things.in(o.k).flatMap(all)];
  const one = (O, o, T, air) => {
    const t = time.now(),
      f = things.form(o.k),
      size = [0, 1, 2].map((i) => Math.max(0.01, f.hi[i] - f.lo[i])),
      A = 2 * (size[0] * size[1] + size[1] * size[2] + size[0] * size[2]) * (f.flows ? 0.5 : 1),
      b = things.boxes(o.k, t)[0].c,
      w = things.at(o.k, t).p,
      p = [w[0], (w[1] + f.lo[1] + b[1]) / 2, w[2]],
      r = Math.min(0.4, Math.max(size[0], size[2]) / 2),
      seat = things.still(o.k) ? (from.burn.over(o.k) ?? from.burn.hearth(b)) : null,
      W = seat ? from.burn.fires().filter((q) => q.home?.k === seat.k && q.k !== o.k && !q.buried).reduce((s, q) => s + q.W, 0) : 0,
      m = mat(o),
      /* 불꽃에 닿은 타는 것은 불길만큼, 화덕에 얹힌 다른 것은 그 화덕이 데우는 만큼 뜨거워진다 */ { q, by } = from.burn.warmth(p, r, o.k),
      env = Math.min(TOP, W && !m.crit ? air + (seat.hot - air) * Math.min(1, W / seat.W) : air + q / H),
      L = all(o),
      was = o.s.heat ?? air;
    /* 둘레만큼 식었고 데울 것도 없다 */ if (env - air < SAME && Math.abs(was - air) < SAME) return void O.push(...L.filter((x) => x.s.heat !== undefined).map((x) => ['things.turn', x.k, { heat: -x.s.heat, ...(x.s.skin ? { skin: -x.s.skin } : {}) }]));
    /* 데우는 데 드는 열. 두꺼운 것은 겉부터 뜨거워진다 */ const C = L.reduce((s, x, i) => {
        const d = things.dry(x.k),
          n = i || f.flows ? d : Math.min(d, A * SKIN * m.dens);
        return s + n * (mat(x).c ?? 1000) + (things.kg(x.k) - d) * 4190;
      }, 0),
      k = (T * H * A) / Math.max(1, C),
      ops = [];
    let now = (was + k * env) / (1 + k);
    const soup = L.filter((x) => boils(x)),
      wet = L.filter((x) => x.s.wet > 1e-6 && mat(x).sip),
      own = L.filter((x) => !boils(x) && things.own(x.k) > 1e-6);
    /* 물기가 남은 동안 넘치는 열은 김이 된다 */ if (soup.length) {
      const top = Math.min(...soup.map(boils));
      if (now > top) {
        let kg = Math.max(0, Math.min(T * H * A * (env - top), seat ? T * TAKES * W : Infinity) - C * Math.max(0, top - was)) / STEAM;
        now = top;
        for (const x of soup) {
          const n = Math.min(x.n, kg);
          if (n > 1e-9) ops.push(['things.lose', x.k, n, x.at, truth.why.air]);
          kg -= n;
        }
      }
    } else if (wet.length && q > 0) {
      let kg = (q * A * 0.5 * T) / STEAM;
      for (const x of wet) {
        const full = things.sips(x.k),
          d = Math.min(x.s.wet, kg / full);
        ops.push(['things.turn', x.k, { wet: -d }, truth.why.air]);
        kg -= d * full;
      }
      if (o.s.wet > WET) now = Math.min(now, Math.max(was, DAMP));
    }
    /* 품은 물이 남은 동안 속은 100도를 못 넘는다. 마른 껍질이 두꺼울수록 열이 덜 들고 겉은 더 뜨겁다 */ const boil = new Map(),
      crust = (x) => (H * (x.s.sere ?? 0) * things.form(x.k).half[0]) / CRUST;
    if (own.length && !soup.length && now > 100) {
      const self = own.includes(o),
        /* 그릇은 드는 열과 속의 것이 가져가는 열이 맞는 데까지만 뜨거워진다 */ B = own.reduce((s, x) => s + (things.form(x.k).skin * x.n) / (1 + crust(x)), 0),
        out = self ? env : (now = Math.min(now, (A * env + B * 100) / (A + B)));
      if (self) now = 100;
      for (const x of self ? [o] : own) {
        const r = crust(x),
          left = things.own(x.k),
          /* 곁의 불은 한쪽만 데운다 */ n = Math.min(left, (T * H * (self ? A * (seat ? 1 : 0.5) : things.form(x.k).skin * x.n) * Math.max(0, out - 100)) / (1 + r) / STEAM);
        if (n > 1e-9) ops.push(['things.turn', x.k, { sere: (1 - (x.s.sere ?? 0)) * (n / left) }, truth.why.air]);
        boil.set(x.k, (Math.max(0, out - 100) * r) / (1 + r));
      }
    }
    for (const x of L) if (Math.abs((boil.get(x.k) ?? 0) - (x.s.skin ?? 0)) > 0.5) ops.push(['things.turn', x.k, { skin: (boil.get(x.k) ?? 0) - (x.s.skin ?? 0) }]);
    const gone = new Set(ops.filter((x) => x[0] === 'things.lose' && x[2] >= things.of(x[1]).n - 1e-9).map((x) => x[1]));
    for (const x of L) if (!gone.has(x.k)) {
      const v = boil.has(x.k) ? 100 : now,
        d = (v - air < SAME ? 0 : v) - (x.s.heat ?? 0);
      if (Math.abs(d) > 0.05) ops.push(['things.turn', x.k, { heat: d }]);
    }
    /* 붙을 만큼 뜨거워졌나. 붙는 온도는 그 재질이 버티는 열에서 나온다 */ if (m.crit && by && !((o.s.wet ?? 0) > WET) && now >= Math.min(TOP - 100, 15 + m.crit / H)) {
      const y = ground.level(b[0], b[2]);
      if (!(y !== null && y > b[1])) ops.push(['fire.light', { k: o.k, t, from: by }]);
    }
    O.push(...ops);
  };
  return {
    run: (T) => {
      const F = from.burn.fires(),
        t = time.now(),
        air = sky.air(t),
        O = [],
        S = new Set();
      for (const o of things.all()) if (o.s.heat !== undefined) S.add(o.k);
      for (const f of F) {
        /* 100W/㎡ 가 닿는 데까지. 묻힌 불씨는 거기 닿은 것만 */ const R = f.buried ? 0.3 : Math.max(0.8, Math.sqrt((0.3 * f.W * (f.home?.guard ?? 1)) / 1257));
        for (const o of things.near(f.p, Math.min(14, R), t)) if (!f.buried || things.form(o.k).wide < 1) S.add(o.k);
      }
      for (const k of [...S].sort((a, b) => a - b)) {
        let o = things.of(k);
        /* 속의 것은 그릇과 함께 센다 */ while (o && o.at.in !== undefined) o = things.of(o.at.in);
        if (!o || (o.k !== k && S.has(o.k)) || o.at.gut !== undefined || o.at.twig !== undefined || bodies.of(o.k) || fire.of(o.k) || truth.kinds[o.kind]?.alive) continue;
        /* 불을 담는 것은 제 불이 데운다 */ one(O, o, T, air);
      }
      if (O.length) submit(O, 0);
      // 센 불은 그 둘레의 땅과 고인 물을 말린다
      for (const f of F) {
        if (f.W < BAKE || f.p[1] > 1.5) continue;
        const c0 = ground.cellOf(f.p[0], f.p[2]);
        if (c0 < 0) continue;
        const N = known.ground.N,
          A = known.ground.C * known.ground.C,
          ops = [];
        for (let i = -2; i <= 2; i++)
          for (let j = -2; j <= 2; j++) {
            const c = c0 + i + j * N;
            if (c < 0 || c >= N * N) continue;
            const [x, z] = ground.midOf(c),
              d = (x - f.p[0]) * (x - f.p[0]) + (z - f.p[2]) * (z - f.p[2]) + 0.1,
              kg = (((0.25 * f.W * (f.home?.guard ?? 1)) / (12.57 * Math.max(0.15, d))) * A * T) / STEAM;
            if (kg > 1e-4) ops.push(['ground.bake', c, kg]);
          }
        if (ops.length) submit(ops, f.k);
      }
    },
  };
};
