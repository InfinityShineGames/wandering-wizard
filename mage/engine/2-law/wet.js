// 젖고 마른다. 비와 고인 물이 적시고, 볕과 바람이 말린다. 물건도 몸도 같다
export const needs = {
  read: ['things.of', 'things.all', 'things.at', 'things.still', 'things.pose', 'things.dry', 'things.form', 'things.in', 'bodies.of', 'bodies.all', 'time.now', 'sky.rain', 'sky.sun', 'sky.light', 'sky.wind', 'sky.fog', 'ground.water', 'ground.depth', 'ground.level', 'ground.cellOf', 'from.rain', 'from.covers', 'from.breeze', 'from.burn'],
  submit: ['things.turn', 'things.lose', 'ground.pour'],
};
const cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  /* 물건은 이만큼마다 한 번 센다(초) */ TEN = 600;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, sky, ground, from } = read,
    { kinds } = known;
  const mat = (o) => truth.mats[kinds[o.kind].mat];
  // 비의 세기. 시간당 6mm가 1
  const rain = () => sky.rain() / 6;
  // 공기가 물기를 가져가는 빠르기. 여느 바람(4.5m/s)이 1. 옛 엔진의 값에 맞췄다
  const dryness = () => (sky.rain() > 0 ? 0 : sky.fog() > 0 ? 0.15 : Math.min(1.5, 0.4 + 0.133 * sky.wind()));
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
  // 물건 하나의 열 분
  const thing = (O, o, t) => {
    const m = mat(o),
      K = truth.kinds[o.kind];
    if (!m.sip || kinds[o.kind].flows || K?.alive || bodies.of(o.k) || o.at.gut !== undefined || o.at.twig !== undefined) return;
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
      if (o.s.wet) soak(O, o, -(m.dry / 6) * 0.25);
      return;
    }
    const w = things.at(o.k, t).p,
      f = things.form(o.k),
      low = w[1] + f.lo[1],
      y = ground.level(w[0], w[2]);
    if (y !== null && y > low + 0.004 && things.still(o.k)) {
      const c = ground.cellOf(w[0], w[2]);
      return soak(O, o, 0.5, c);
    }
    const top = [w[0], w[1] + f.hi[1], w[2]],
      n = rain() ? Math.min(3, from.rain.at(top)) : 0;
    if (n) return soak(O, o, rain() * n * (m.soft ? 0.05 : m.earth ? 0.006 : 0.025));
    if (!o.s.wet) return;
    /* 널어 둔 것은 사방으로 바람이 든다 */ const lid = from.covers(top),
      day = 0.25 + 0.75 * sky.light(t);
    soak(O, o, -(m.dry / 6) * (lid < 1 ? dryness() * day * (1 - 0.6 * lid) * (low > (ground.level(w[0], w[2]) ?? 0) + 0.25 ? 4 : 1) : 0.25));
  };
  return {
    run: (T) => {
      const t = time.now(),
        m = T / 60,
        O = Object.assign([], { left: new Map(), sea: new Set() });
      if (t % TEN === 0) for (const o of things.all()) if (rain() || o.s.wet || ground.water(...((p) => [p[0], p[2]])(o.at.p && o.at.on === undefined ? o.at.p : [1e6, 0, 0])) > 0) thing(O, o, t);
      for (const b of bodies.all()) {
        const o = things.of(b.k),
          p = things.at(b.k, t).p,
          y = ground.level(p[0], p[2]),
          deep = y === null ? 0 : Math.max(0, y - p[1] - (things.pose(b.k) === 'lie' ? 0.05 : 0)),
          head = [p[0], p[1] + things.form(b.k).hi[1], p[2]];
        if (deep > 0.03) {
          /* 물에 든 만큼 젖는다. 옛 엔진의 식 */ soak(O, o, (0.06 + 0.4 * Math.min(1, deep)) * m, ground.cellOf(p[0], p[2]));
          continue;
        }
        const n = rain() ? Math.min(3, from.rain.at(head)) : 0;
        if (n) {
          soak(O, o, 0.01 * Math.min(3, rain()) * n * m);
          continue;
        }
        if (!o.s.wet) continue;
        const lid = from.covers([p[0], p[1] + 1.2, p[2]]),
          air = Math.max(from.breeze.open(p), 0.35 * (1 - lid)),
          { q } = from.burn.warmth([p[0], p[1] + 0.8, p[2]], 0.2, b.k);
        soak(O, o, -(lid > 0.99 ? 0.0022 - 0.001 * air : sky.rain() ? 0 : 0.0012 + 0.003 * sky.sun(t) * (1 - lid)) * m - q * 0.000026 * m);
      }
      if (O.length) submit([...O], 0);
    },
  };
};
