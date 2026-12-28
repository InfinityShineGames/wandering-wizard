// 젖고 마른다. 비와 고인 물이 적시고, 볕과 바람이 말린다. 놓인 것도 자라는 것도 입은 것도 몸도 같다. 날것이 품은 물은 껍질이 새는 만큼, 속에서 겉으로 나오는 만큼만 나간다. 불에 마르는 것은 heat 가 센다
import { free, steamy, twice } from '../0-kernel/stuff.js';
export const needs = {
  read: ['things.of', 'things.all', 'things.at', 'things.still', 'things.sips', 'things.grain', 'things.mix', 'things.damp', 'things.form', 'bodies.of', 'bodies.all', 'time.now', 'sky.air', 'sky.dew', 'sky.rain', 'sky.sun', 'sky.light', 'sky.wind', 'sky.fog', 'ground.water', 'ground.depth', 'ground.level', 'ground.cellOf', 'from.rain', 'from.covers', 'from.breeze', 'from.bath'],
  submit: ['things.turn', 'things.lose', 'ground.pour'],
};
const cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  /* 물건은 이만큼마다 한 번 센다(초) */ TEN = 600,
  /* 물이 스미는 빠르기는 마르는 빠르기(재질의 dry, 한 시간의 몫)를 따른다: 잠기면 열 분에 이 곱절, 비를 맞으면 그 열에 하나. 천이 열 분 남짓에, 장작이 한 시간쯤에 젖는다. 잠정 */ SOAK = 5,
  DRIP = 0.5,
  /* 이보다 뜨거운 데 떨어진 비는 김이 된다(도) */ HISS = 100,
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
  const mat = (o) => ((m) => (m.dry === undefined ? { ...m, dry: 0.05 } : m))(truth.mats[kinds[o.kind].mat]);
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
    const m = things.mix(o);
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
  // 하나가 T 초 동안. 몸에 딸린 것은 그 몸이 있는 데에 있다
  const thing = (O, o, t, T) => {
    const m = mat(o),
      part = T / TEN;
    if (!m.sip || m.boils !== undefined || o.at.gut !== undefined || o.at.twig !== undefined) return;
    /* 잘아진 것은 겉이 그만큼 넓어 빨리 먹는다 */ const quick = o.s.fine ? things.grain(o.k, 1) / things.grain(o.k) : 1;
    if (o.at.in !== undefined) {
      /* 물 담긴 그릇에 잠긴 것. 그 물을 함께 든 것끼리 나눈다 */ const sea = things.of(from.bath(o.k)?.sea ?? -1);
      if (sea) {
        const left = O.sea.get(sea.k) ?? sea.n,
          kg = Math.min(left - 0.01, Math.min(1 - (o.s.wet ?? 0), SOAK * m.dry * part * quick) * things.sips(o.k));
        if (kg > 1e-6) {
          O.sea.set(sea.k, left - kg);
          O.push(['things.turn', o.k, { wet: kg / things.sips(o.k) }], ['things.lose', sea.k, kg, sea.at]);
        }
      } else if (o.s.wet) soak(O, o, -(m.dry / 6) * 0.25 * part);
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
        kg = (sky.rain() / 3600) * T * n * (g.hi[0] - g.lo[0]) * (g.hi[2] - g.lo[2]) * (by === o.k && !g.flows ? o.n : 1);
      return soak(O, o, Math.min(kg / things.sips(o.k), DRIP * m.dry * part * n));
    }
    if (!o.s.wet) return;
    /* 널어 둔 것은 사방으로 바람이 든다 */ const lid = from.covers(top),
      day = 0.25 + 0.75 * sky.light(t);
    soak(O, o, -(m.dry / 6) * part * (lid < 1 ? dryness() * day * (1 - 0.6 * lid) * (low > (y ?? 0) + 0.25 || by !== o.k ? 4 : 1) * (0.25 + 0.75 * from.breeze.open(w)) : 0.25));
  };
  return {
    run: (T) => {
      const t = time.now(),
        O = Object.assign([], { left: new Map(), sea: new Map() });
      if (t % TEN === 0)
        for (const o of things.all()) {
          const B = things.mix(o).sap ? from.bath(o.k) : null,
            d = own(O, o, t, !!B);
          if (Math.abs(d) < 1e-6) continue;
          /* 물에 잠긴 것은 그 물을 먹고, 마르는 것은 공기로 간다 */ const kg = d * things.form(o.k).kg * o.n * (1 - (o.s.burnt ?? 0)) * things.mix(o).sap;
          if (B?.sea) {
            const left = O.sea.get(B.sea) ?? things.of(B.sea).n;
            if (left + kg > 0.01) O.sea.set(B.sea, left + kg), O.push(['things.turn', o.k, { sere: d }], ['things.lose', B.sea, -kg, things.of(B.sea).at]);
          } else if (B) O.push(['things.turn', o.k, { sere: d }], ['ground.pour', B.c, kg]);
          else O.push(['things.turn', o.k, { sere: d }, truth.why.air]);
        }
      if (t % TEN === 0) for (const o of things.all()) if (!bodies.of(o.k) && (sky.rain() || o.s.wet || o.at.in !== undefined || (o.at.p ? ground.water(...((p) => [p[0], p[2]])(o.at.on === undefined ? o.at.p : [1e6, 0, 0])) > 0 : o.at.worn !== undefined || o.at.back !== undefined || o.at.hand))) thing(O, o, t, TEN);
      for (const b of bodies.all()) thing(O, things.of(b.k), t, T);
      if (O.length) submit([...O], 0);
    },
  };
};
