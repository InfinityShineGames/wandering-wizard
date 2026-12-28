// 젖고 마른다. 비와 고인 물이 적시고, 볕과 바람이 말린다. 놓인 것도 자라는 것도 입은 것도 몸도 같다. 날것이 품은 물은 껍질이 새는 만큼, 속에서 겉으로 나오는 만큼만 나간다. 불에 마르는 것은 heat 가 센다
import { dries, GLOW, SHEDS, vapor } from '../0-kernel/dry.js';
import { cbrt } from '../0-kernel/shape.js';
import { free, twice } from '../0-kernel/stuff.js';
export const needs = {
  read: ['things.of', 'things.all', 'things.at', 'things.still', 'things.sips', 'things.grain', 'things.mix', 'things.damp', 'things.form', 'things.in', 'things.open', 'things.cave', 'bodies.of', 'bodies.all', 'time.now', 'sky.air', 'sky.dew', 'sky.rain', 'sky.sun', 'sky.wind', 'sky.veil', 'ground.depth', 'ground.level', 'ground.y', 'ground.cellOf', 'from.rain', 'from.covers', 'from.breeze', 'from.bath'],
  submit: ['things.turn', 'things.lose', 'ground.pour'],
};
const cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  /* 물건은 이만큼마다 한 번 센다(초) */ TEN = 600,
  /* 물이 스미는 빠르기는 마르는 빠르기(재질의 dry, 한 시간의 몫)를 따른다: 잠기면 열 분에 이 곱절, 비를 맞으면 그 열에 하나. 천이 열 분 남짓에, 장작이 한 시간쯤에 젖는다. 잠정 */ SOAK = 5,
  DRIP = 0.5,
  /* 이보다 뜨거운 데 떨어진 비는 김이 된다(도) */ HISS = 100,
  /* 물이 속에서 겉으로 번지는 빠르기(㎡/s): 살과 뿌리의 속 1e-10 ~ 1e-9 의 가운데, 틈에 밴 물은 틈을 타고 열 곱절. 상자 모양의 가장 느린 물결. 20도 오르면 두 배. 잠정 */ SEEP = 5e-10,
  PORE = 10,
  WAVE = 2.47,
  /* 언 물은 이만큼만 번진다 · 성긴 천의 벽은 겉의 이만큼이 트인 것과 같다. 잠정 */ ICE = 0.1,
  GAPS = 0.1,
  /* 살 겉의 온도(도) */ SKIN = 33;
const sum = (L) => L.sort((a, b) => a - b).reduce((s, v) => s + v, 0),
  /* 쌓인 것은 겉의 것만 드러난다 */ pile = (n) => (n <= 1 ? n : cbrt(n) * cbrt(n));
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, sky, ground, from } = read,
    { kinds } = known;
  const mat = (o) => ((m) => (m.dry === undefined ? { ...m, dry: 0.05 } : m))(truth.mats[kinds[o.kind].mat]);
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
  // 공기에 드러난 겉(㎡)과 거기 스치는 바람, 드는 볕. 담긴 것은 그릇의 입만큼을 함께 든 것끼리 나눠 드러난다. 성긴 천의 벽은 조금 샌다
  const bare = (o, t) => {
    const f = things.form(o.k),
      wide = (x) => things.form(x.k).skin * (things.form(x.k).flows ? 1 : pile(x.n)) * (things.form(x.k).flows ? x.n : 1);
    if (o.at.in !== undefined) {
      const h = things.of(o.at.in),
        all = sum(things.in(h.k).map(wide)),
        gap = (things.open(h.k) ? things.cave(h.k)?.mouth ?? 0 : 0) + (mat(h).soft ? GAPS * things.form(h.k).skin : 0);
      return { A: wide(o) * Math.min(1, gap / Math.max(1e-9, all)), wind: 0, glow: 0 };
    }
    const by = o.at.worn ?? o.at.back ?? o.at.hand?.[0] ?? o.k,
      p = things.at(by, t).p,
      top = [p[0], p[1] + things.form(by).hi[1] + 0.02, p[2]],
      /* 바닥에 닿은 쪽은 드러나지 않는다 */ up = by !== o.k || p[1] + f.lo[1] > (ground.y(p[0], p[2]) ?? -1e9) + 0.02;
    /* 입거나 걸친 천은 펴져 있다: 두께로 나눈 넓이의 두 겉 */ const m = mat(o),
      sheet = m.ply && (o.at.worn !== undefined || o.at.hung !== undefined) ? (2 * things.form(o.k).kg * o.n) / (m.dens * m.ply) : 0;
    return { A: Math.max(sheet, wide(o) * (up ? 1 : 0.5)), wind: sky.wind() * from.breeze.open(top), glow: (GLOW * sky.sun(t) - SHEDS * (1 - sky.veil())) * (1 - from.covers(top)) };
  };
  const has = () => vapor(sky.air(time.now()), sky.dew(time.now()));
  // 드러난 물이 T 초 동안 나간다(0보다 작으면 든다). 겉에 머금은 물이 먼저 나가고, 그것이 없으면 품은 물이 껍질과 두께를 지나 나온다. 고인 물도 같다
  const dry = (O, o, t, T) => {
    if (truth.kinds[o.kind]?.alive || o.at.gut !== undefined || o.at.twig !== undefined || o.s.heat >= 100) return;
    const m = things.mix(o),
      pool = things.form(o.k).flows && mat(o).boils !== undefined,
      film = things.sips(o.k) * (o.s.wet ?? 0),
      flesh = bodies.of(o.k)?.alive;
    if (!pool && !(film > 1e-9) && (flesh || !(m.sap > 0) || m.sap > 0.99)) return;
    const K = truth.kinds[o.kind] ?? {},
      f = things.form(o.k),
      { A, wind, glow } = bare(o, t),
      /* 잘리거나 죽은 데로 샌다 */ leak = pool || film > 1e-9 ? 1 : 1 - (1 - (K.leak ?? 1)) * (o.shape && !bodies.of(o.k) ? 0 : 1 - (o.s.dead ?? 0)),
      E = leak * dries({ air: sky.air(t), has: has(), wind, glow, free: pool || film > 1e-9 ? 1 : free(m, things.damp(o.k)), /* 겉에 머금은 물이 데워져서 더 마르는 몫은 heat 가 센다 */ hot: flesh ? SKIN : film > 1e-9 ? undefined : o.s.heat }),
      kg = (E * A * T) / 86400;
    if (pool) return void (kg > 1e-7 && O.push(['things.lose', o.k, Math.min(o.n, kg), o.at, truth.why.air]));
    /* 속에서 겉까지 나오는 데 드는 만큼 늦다 */ const h = f.half,
      temp = o.s.heat ?? sky.air(t),
      deep = T * WAVE * SEEP * (film > 1e-9 ? PORE : 1) * twice((temp - 20) / 20) * (temp < -2 ? ICE : 1) * (1 / (h[0] * h[0]) + 1 / (h[1] * h[1]) + 1 / (h[2] * h[2]));
    if (film > 1e-9) return void (kg > 0 && soak(O, o, -(o.s.wet ?? 0) * Math.min(1, 1 / (film / kg + 1 / deep))));
    const all = f.kg * o.n * (1 - (o.s.burnt ?? 0)) * m.sap,
      s = o.s.sere ?? 0,
      a = kg / all,
      d = a <= 0 ? Math.max(a, -s) : Math.min(1 - s, 1 / (1 / a + 1 / deep));
    if (Math.abs(d) > 1e-6) O.push(['things.turn', o.k, { sere: d }, truth.why.air]);
  };
  // 물에 잠긴 것은 품은 물이 빠졌던 만큼 도로 먹는다
  const refill = (O, o, t, B) => {
    const m = things.mix(o),
      s = o.s.sere ?? 0;
    if (!(s > 0) || !(m.sap > 0)) return;
    const f = things.form(o.k),
      h = f.half,
      leak = 1 - (1 - (truth.kinds[o.kind]?.leak ?? 1)) * (o.shape && !bodies.of(o.k) ? 0 : 1 - (o.s.dead ?? 0)),
      d = Math.min(s, leak * TEN * WAVE * SEEP * twice((sky.air(t) - 20) / 20) * (1 / (h[0] * h[0]) + 1 / (h[1] * h[1]) + 1 / (h[2] * h[2]))),
      kg = d * f.kg * o.n * (1 - (o.s.burnt ?? 0)) * m.sap;
    if (d < 1e-6) return;
    if (B.sea) {
      const left = O.sea.get(B.sea) ?? things.of(B.sea).n;
      if (left - kg > 0.01) O.sea.set(B.sea, left - kg), O.push(['things.turn', o.k, { sere: -d }], ['things.lose', B.sea, kg, things.of(B.sea).at]);
    } else O.push(['things.turn', o.k, { sere: -d }], ['ground.pour', B.c, -kg]);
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
      } else dry(O, o, t, T);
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
    dry(O, o, t, T);
  };
  return {
    run: (T) => {
      const t = time.now(),
        O = Object.assign([], { left: new Map(), sea: new Map() });
      if (t % TEN === 0)
        for (const o of things.all()) {
          if (bodies.of(o.k)?.alive) continue;
          const B = things.mix(o).sap > 0 && o.s.sere ? from.bath(o.k) : null;
          if (B) refill(O, o, t, B);
          if (mat(o).boils !== undefined || !mat(o).sip) dry(O, o, t, TEN);
          else thing(O, o, t, TEN);
        }
      for (const b of bodies.all()) thing(O, things.of(b.k), t, T);
      if (O.length) submit([...O], 0);
    },
  };
};
