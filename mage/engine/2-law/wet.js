// 젖고 마른다. 비와 고인 물이 적시고, 볕과 바람이 말린다. 물건도 몸도 같다. 날것이 품은 물은 껍질이 새는 만큼, 속에서 겉으로 나오는 만큼만 나간다
import { free, steamy, twice } from '../0-kernel/stuff.js';
export const needs = {
  read: ['things.of', 'things.all', 'things.at', 'things.still', 'things.pose', 'things.sips', 'things.own', 'things.mix', 'things.damp', 'things.form', 'things.in', 'bodies.of', 'bodies.all', 'time.now', 'sky.air', 'sky.dew', 'sky.rain', 'sky.sun', 'sky.light', 'sky.wind', 'sky.fog', 'ground.water', 'ground.depth', 'ground.level', 'ground.cellOf', 'from.rain', 'from.covers', 'from.breeze', 'from.burn', 'from.bath'],
  submit: ['things.turn', 'things.lose', 'ground.pour'],
};
const cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  /* 물건은 이만큼마다 한 번 센다(초) */ TEN = 600,
  /* 물낯에서 마르는 만큼(kg/㎡·날·kPa)과 바람 1m/s가 보태는 몫(Penman 1948) · 볕이 겉을 데우는 만큼(도, rot 와 같은 값) · 담긴 것은 드러난 것의 이만큼. 잠정 */ PAN = 2.6,
  GUST = 0.54,
  SUN = 12,
  SHUT = 0.1,
  /* 겉으로 드나드는 열(W/㎡·도) · 물 1kg이 김이 되는 열(J). heat 와 같은 값 */ HOT = 35,
  STEAM = 2.3e6,
  /* 물이 속에서 겉으로 번지는 빠르기(㎡/s). 먹을 것의 값 1e-10 ~ 1e-9 의 가운데 · 상자 모양의 가장 느린 물결. 20도 오르면 두 배. 잠정 */ SEEP = 5e-10,
  WAVE = 2.47,
  /* 언 물은 이만큼만 번진다. 잠정 */ ICE = 0.1;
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
    const kg = (to - w) * things.sips(o.k);
    /* 고인 물에 잠긴 것은 그 물을 먹는다. 같은 칸의 것끼리 그 물을 나눈다 */ if (c >= 0 && kg > 0) {
      const have = O.left.get(c) ?? ground.depth(c) * known.ground.C * known.ground.C * 1000,
        f = Math.min(1, (0.5 * have) / kg);
      O.left.set(c, have - kg * f);
      O.push(['things.turn', o.k, { wet: (to - w) * f }], ['ground.pour', c, -kg * f]);
    } else O.push(['things.turn', o.k, { wet: to - w }, d > 0 ? truth.why.rain : truth.why.air]);
  };
  // 품은 물이 이 열 분에 드나드는 몫. 공기가 더 축축하면 도로 먹는다. bath 물에 잠겼다
  const own = (O, o, t, bath) => {
    const m = things.mix(o.kind);
    if (!m.sap || m.sap > 0.99 || bodies.of(o.k)?.alive || truth.kinds[o.kind]?.alive || o.at.gut !== undefined || o.at.twig !== undefined || o.s.heat >= 100) return 0;
    const f = things.form(o.k),
      K = truth.kinds[o.kind] ?? {},
      s = o.s.sere ?? 0,
      h = f.half,
      /* 잘리거나 죽은 데로 샌다 */ whole = o.shape && !bodies.of(o.k) ? 0 : 1 - (o.s.dead ?? 0),
      leak = 1 - (1 - (K.leak ?? 1)) * whole,
      air = sky.air(t),
      p = things.at(o.k, t).p,
      top = [p[0], p[1] + f.hi[1] + 0.02, p[2]],
      shut = o.at.in !== undefined,
      sun = shut ? 0 : sky.sun(t),
      T = o.s.heat ?? air + (sun ? SUN * sun * (1 - from.covers(top)) : 0),
      deep = TEN * WAVE * SEEP * twice((T - 20) / 20) * (T < -2 ? ICE : 1) * (1 / (h[0] * h[0]) + 1 / (h[1] * h[1]) + 1 / (h[2] * h[2]));
    if (bath) return -Math.min(s, leak * deep);
    const has = sky.rain() > 0 ? 0.95 * steamy(air) : sky.fog() > 0 ? steamy(air) : Math.min(steamy(air), steamy(sky.dew())),
      v = shut ? 0 : sky.wind() * from.breeze.open(top),
      /* 데워진 것은 드는 열이 김으로 바꿀 만큼까지만 */ most = PAN * (1 + GUST * v) * (steamy(air) - has) + (HOT * Math.max(0, T - air) * 86400) / STEAM,
      E = Math.min(most, leak * PAN * (1 + GUST * v) * (free(m, things.damp(o.k)) * steamy(T) - has)) * (shut ? SHUT : 1),
      a = (E * f.skin * TEN) / 86400 / (f.kg * (1 - (o.s.burnt ?? 0)) * m.sap);
    return a <= 0 ? Math.max(a, -s) : Math.min(1 - s, 1 / (1 / a + 1 / deep));
  };
  // 물건 하나의 열 분
  const thing = (O, o, t) => {
    const m = mat(o),
      K = truth.kinds[o.kind];
    if (!m.sip || kinds[o.kind].flows || K?.alive || bodies.of(o.k) || o.at.gut !== undefined || o.at.twig !== undefined) return;
    /* 물에 잠긴 것 */ const B = from.bath(o.k);
    if (B?.sea) {
      const sea = things.of(B.sea),
        have = O.sea.get(sea.k) ?? sea.n,
        kg = Math.min(have - 0.01, (1 - (o.s.wet ?? 0)) * things.sips(o.k));
      if (kg > 1e-6) {
        O.sea.set(sea.k, have - kg);
        O.push(['things.turn', o.k, { wet: kg / things.sips(o.k) }], ['things.lose', sea.k, kg, sea.at]);
      }
      return;
    }
    if (B) return soak(O, o, 0.5, B.c);
    if (o.at.in !== undefined) {
      if (o.s.wet) soak(O, o, -(m.dry / 6) * 0.25);
      return;
    }
    const w = things.at(o.k, t).p,
      f = things.form(o.k),
      low = w[1] + f.lo[1];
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
        O = Object.assign([], { left: new Map(), sea: new Map() });
      if (t % TEN === 0)
        for (const o of things.all()) {
          const B = things.mix(o.kind).sap ? from.bath(o.k) : null,
            d = own(O, o, t, !!B);
          if (Math.abs(d) < 1e-6) continue;
          /* 물에 잠긴 것은 그 물을 먹고, 마르는 것은 공기로 간다 */ const kg = d * things.form(o.k).kg * o.n * (1 - (o.s.burnt ?? 0)) * things.mix(o.kind).sap;
          if (B?.sea) {
            const left = O.sea.get(B.sea) ?? things.of(B.sea).n;
            if (left + kg > 0.01) O.sea.set(B.sea, left + kg), O.push(['things.turn', o.k, { sere: d }], ['things.lose', B.sea, -kg, things.of(B.sea).at]);
          } else if (B) O.push(['things.turn', o.k, { sere: d }], ['ground.pour', B.c, kg]);
          else O.push(['things.turn', o.k, { sere: d }, truth.why.air]);
        }
      if (t % TEN === 0) for (const o of things.all()) if (rain() || o.s.wet || o.at.in !== undefined || ground.water(...((p) => [p[0], p[2]])(o.at.p && o.at.on === undefined ? o.at.p : [1e6, 0, 0])) > 0) thing(O, o, t);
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
