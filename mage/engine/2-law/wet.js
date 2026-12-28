// 젖고 마른다. 비와 고인 물이 적시고, 볕과 바람이 말린다. 놓인 것도 자라는 것도 입은 것도 몸도 같다. 불에 마르는 것은 heat 가 센다
export const needs = {
  read: ['things.of', 'things.all', 'things.at', 'things.still', 'things.dry', 'things.form', 'things.in', 'bodies.of', 'bodies.all', 'time.now', 'sky.rain', 'sky.sun', 'sky.light', 'sky.wind', 'sky.fog', 'ground.water', 'ground.depth', 'ground.level', 'ground.cellOf', 'from.rain', 'from.covers', 'from.breeze'],
  submit: ['things.turn', 'things.lose', 'ground.pour'],
};
const cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  /* 물건은 이만큼마다 한 번 센다(초) */ TEN = 600,
  /* 물이 스미는 빠르기는 마르는 빠르기(재질의 dry, 한 시간의 몫)를 따른다: 잠기면 열 분에 이 곱절, 비를 맞으면 그 열에 하나. 천이 열 분 남짓에, 장작이 한 시간쯤에 젖는다. 잠정 */ SOAK = 5,
  DRIP = 0.5,
  /* 이보다 뜨거운 데 떨어진 비는 김이 된다(도) */ HISS = 100;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, sky, ground, from } = read,
    { kinds } = known;
  const mat = (o) => ((m) => (m.dry === undefined ? { ...m, dry: 0.05 } : m))(truth.mats[kinds[o.kind].mat]);
  // 공기가 물기를 가져가는 빠르기. 여느 바람(4.5m/s)이 1. 옛 엔진의 값에 맞췄다
  const dryness = () => (sky.rain() > 0 ? 0 : 0.15 * sky.fog() + (1 - sky.fog()) * Math.min(1.5, 0.4 + 0.133 * sky.wind()));
  // 젖은 만큼을 d 바꾼다. 물이 어디서 왔고 어디로 가는지를 함께 댄다. 한 분의 것을 모아 한 번에 낸다
  const soak = (O, o, d, c) => {
    const w = o.s.wet ?? 0,
      to = cl(w + d, 0, 1);
    if (Math.abs(to - w) < 1e-6) return;
    const kg = (to - w) * things.dry(o.k) * (mat(o).sip ?? 0);
    /* 고인 물에 잠긴 것은 그 물을 먹는다. 같은 칸의 것끼리 그 물을 나눈다 */ if (c >= 0 && kg > 0) {
      const have = O.left.get(c) ?? ground.depth(c) * known.ground.C * known.ground.C * 1000,
        f = Math.min(1, (0.5 * have) / kg);
      O.left.set(c, have - kg * f);
      O.push(['things.turn', o.k, { wet: (to - w) * f }], ['ground.pour', c, -kg * f]);
    } else O.push(['things.turn', o.k, { wet: to - w }, d > 0 ? truth.why.rain : truth.why.air]);
  };
  // 하나가 T 초 동안. 몸에 딸린 것은 그 몸이 있는 데에 있다
  const thing = (O, o, t, T) => {
    const m = mat(o),
      part = T / TEN;
    if (!m.sip || kinds[o.kind].flows || o.at.gut !== undefined || o.at.twig !== undefined) return;
    const h = o.at.in !== undefined ? things.of(o.at.in) : null;
    if (h) {
      /* 물 담긴 그릇에 잠긴 것 */ const sea = things.in(h.k).find((x) => mat(x).boils && x.n > 0.05);
      if (sea) {
        const kg = Math.min(sea.n - 0.01, (1 - (o.s.wet ?? 0)) * things.dry(o.k) * m.sip);
        if (kg > 1e-6 && !O.sea.has(sea.k)) {
          O.sea.add(sea.k);
          O.push(['things.turn', o.k, { wet: kg / (things.dry(o.k) * m.sip) }], ['things.lose', sea.k, kg, sea.at]);
        }
        return;
      }
      if (o.s.wet) soak(O, o, -(m.dry / 6) * 0.25 * part);
      return;
    }
    const by = o.at.worn ?? o.at.back ?? o.at.hand?.[0] ?? o.k,
      w = things.at(by, t).p,
      f = things.form(by),
      low = w[1] + f.lo[1],
      y = ground.level(w[0], w[2]),
      deep = y === null ? 0 : (y - low) / Math.max(0.01, f.hi[1] - f.lo[1]);
    if (y !== null && y > low + 0.004 && (by !== o.k || bodies.of(o.k) || things.still(o.k))) {
      /* 잠긴 만큼까지 젖는다. 밑이 젖으면 위로도 번진다 */ const to = Math.min(1, 0.4 + deep);
      return soak(O, o, Math.min(SOAK * m.dry * part, Math.max(0, to - (o.s.wet ?? 0))), ground.cellOf(w[0], w[2]));
    }
    const top = [w[0], w[1] + f.hi[1], w[2]],
      n = sky.rain() ? Math.min(3, from.rain.at(top)) : 0;
    if (n) {
      if ((o.s.heat ?? 0) > HISS) return;
      /* 위에서 본 넓이에 떨어진 비와, 그동안 스밀 수 있는 만큼 가운데 적은 쪽 */ const g = things.form(o.k),
        kg = (sky.rain() / 3600) * T * n * (g.hi[0] - g.lo[0]) * (g.hi[2] - g.lo[2]) * (by === o.k ? o.n : 1);
      return soak(O, o, Math.min(kg / (things.dry(o.k) * m.sip), DRIP * m.dry * part * n));
    }
    if (!o.s.wet) return;
    /* 널어 둔 것은 사방으로 바람이 든다 */ const lid = from.covers(top),
      day = 0.25 + 0.75 * sky.light(t);
    soak(O, o, -(m.dry / 6) * part * (lid < 1 ? dryness() * day * (1 - 0.6 * lid) * (low > (y ?? 0) + 0.25 || by !== o.k ? 4 : 1) * (0.25 + 0.75 * from.breeze.open(w)) : 0.25));
  };
  return {
    run: (T) => {
      const t = time.now(),
        O = Object.assign([], { left: new Map(), sea: new Set() });
      if (t % TEN === 0) for (const o of things.all()) if (!bodies.of(o.k) && (sky.rain() || o.s.wet || (o.at.p ? ground.water(...((p) => [p[0], p[2]])(o.at.on === undefined ? o.at.p : [1e6, 0, 0])) > 0 : o.at.worn !== undefined || o.at.back !== undefined || o.at.hand))) thing(O, o, t, TEN);
      for (const b of bodies.all()) thing(O, things.of(b.k), t, T);
      if (O.length) submit([...O], 0);
    },
  };
};
