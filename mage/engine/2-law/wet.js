// 젖고 마른다. 비와 고인 물이 적시고, 볕과 바람이 말린다. 놓인 것도 자라는 것도 입은 것도 몸도 같다. 날것이 품은 물은 껍질이 새는 만큼, 속에서 겉으로 나오는 만큼만 나간다. 불에 마르는 것은 heat 가 센다
import { dries, GLOW, SHEDS, vapor } from '../0-kernel/dry.js';
import { cbrt } from '../0-kernel/shape.js';
import { flow } from '../0-kernel/share.js';
import { seeps } from '../0-kernel/seep.js';
import { free } from '../0-kernel/stuff.js';
export const needs = {
  read: ['things.of', 'things.all', 'things.at', 'things.still', 'things.sips', 'things.own', 'things.lost', 'things.mix', 'things.damp', 'things.form', 'things.in', 'things.open', 'things.cave', 'bodies.of', 'bodies.all', 'time.now', 'sky.air', 'sky.dew', 'sky.rain', 'sky.sun', 'sky.wind', 'sky.veil', 'ground.depth', 'ground.level', 'ground.y', 'ground.cellOf', 'from.rain', 'from.covers', 'from.breeze', 'from.bath', 'from.soak'],
  submit: ['things.turn', 'things.lose', 'ground.pour'],
};
const cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  /* 물건은 이만큼마다 한 번 센다(초) */ TEN = 600,
  /* 이보다 뜨거운 데 떨어진 비는 김이 된다(도) */ HISS = 100,
  /* 성긴 천의 벽은 겉의 이만큼이 트인 것과 같다. 잠정 */ GAPS = 0.1,
  /* 살 겉의 온도(도) */ SKIN = 33;
const sum = (L) => L.sort((a, b) => a - b).reduce((s, v) => s + v, 0),
  /* 쌓인 것은 겉의 것만 드러난다 */ pile = (n) => (n <= 1 ? n : cbrt(n) * cbrt(n));
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, sky, ground, from } = read,
    { kinds } = known;
  const mat = (o) => ((m) => (m.dry === undefined ? { ...m, dry: 0.05 } : m))(truth.mats[kinds[o.kind].mat]);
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
  const dry = (o, t, T) => {
    if (truth.kinds[o.kind]?.alive || o.s.heat >= 100) return;
    const m = things.mix(o),
      pool = things.form(o.k).flows && mat(o).boils !== undefined,
      film = things.sips(o.k) * (o.s.wet ?? 0),
      flesh = bodies.of(o.k)?.alive;
    if (!pool && !(film > 1e-9) && (flesh || !(m.sap > 0) || m.sap > 0.99)) return;
    const { A, wind, glow } = bare(o, t),
      /* 잘리거나 죽은 데로 샌다 */ leak = pool || film > 1e-9 ? 1 : from.soak.leaks(o.k),
      E = leak * dries({ air: sky.air(t), has: has(), wind, glow, free: pool || film > 1e-9 ? 1 : free(m, things.damp(o.k)), /* 겉에 머금은 물이 데워져서 더 마르는 몫은 heat 가 센다 */ hot: flesh ? SKIN : film > 1e-9 ? undefined : o.s.heat }),
      kg = (E * A * T) / 86400;
    if (pool) return void (kg > 1e-7 && submit([['things.lose', o.k, Math.min(o.n, kg), o.at, truth.why.air]], o.k));
    /* 속에서 겉까지 나오는 데 드는 만큼 늦다 */ const w = o.s.wet ?? 0,
      deep = seeps(T, things.form(o.k).half, o.s.heat ?? sky.air(t), film > 1e-9),
      out = w * Math.min(1, 1 / (film / kg + 1 / deep));
    if (film > 1e-9) return void (kg > 0 && out > 1e-6 && submit([['things.turn', o.k, { wet: -out }, truth.why.air]], o.k));
    const s = o.s.sere ?? 0,
      all = things.own(o.k) + things.lost(o.k),
      a = kg / all,
      d = a <= 0 ? Math.max(a, -s) : Math.min(1 - s, 1 / (1 / a + 1 / deep));
    if (Math.abs(d) > 1e-6) submit([['things.turn', o.k, { sere: d }, truth.why.air]], o.k);
  };
  // 무슨 물에 닿아 있나. { sea 담긴 물 } { c 고인 물의 칸 } { rain 그동안 떨어진 비(kg) } { own 제 겉의 물 }, 어디까지 잠겼나 up. 몸에 딸린 것은 그 몸이 있는 데에 있다
  const meets = (o, t, T) => {
    if (o.at.in !== undefined) {
      const B = from.bath(o.k);
      if (B) return { sea: B.sea, up: 1 };
    } else {
      const by = o.at.worn ?? o.at.back ?? o.at.hand?.[0] ?? o.k,
        w = things.at(by, t).p,
        f = things.form(by),
        g = things.form(o.k),
        low = w[1] + f.lo[1],
        y = ground.level(w[0], w[2]);
      /* 밑이 젖으면 잠긴 데보다 위로도 번진다 */ if (y !== null && y > low + 0.004 && (by !== o.k || bodies.of(o.k) || things.still(o.k))) return { c: ground.cellOf(w[0], w[2]), up: Math.min(1, 0.4 + (y - low) / Math.max(0.01, f.hi[1] - f.lo[1])) };
      const n = sky.rain() ? Math.min(3, from.rain.at([w[0], w[1] + f.hi[1], w[2]])) : 0;
      /* 위에서 본 넓이에 떨어진 비. 뜨거운 데 떨어진 것은 김이 된다 */ if (n) return (o.s.heat ?? 0) > HISS ? null : { rain: (sky.rain() / 3600) * T * n * (g.hi[0] - g.lo[0]) * (g.hi[2] - g.lo[2]) * (by === o.k && !g.flows ? o.n : 1), up: 1 };
    }
    return o.s.wet > 0 && things.lost(o.k) > 0 ? { own: 1, up: 1 } : null;
  };
  // 받는다. 닿은 물은 그 물에 닿은 것들이 저마다 받을 수 있는 만큼에 비례해 나눠 받는다. 물이 모자라면 모두 그만큼씩 덜 받는다. 받은 것마다 따로 낸다
  const take = (L, T) => {
    const S = new Map();
    for (const [o, B] of L) {
      if (!B) continue;
      const w = from.soak.takes(o.k, T, B.up),
        film = B.own ? 0 : w.film,
        n = film + w.flesh;
      if (!(n > 1e-7)) continue;
      const key = B.sea !== undefined ? 's' + B.sea : B.c !== undefined ? 'c' + B.c : 'o' + o.k;
      (S.get(key) ?? S.set(key, []).get(key)).push({ o, B, film, flesh: w.flesh, n });
    }
    for (const Q of S.values()) {
      const { B, o } = Q[0],
        sea = B.sea !== undefined ? things.of(B.sea) : null,
        have = sea ? sea.n : B.c !== undefined ? ground.depth(B.c) * known.ground.C * known.ground.C * 1000 : (B.rain ?? things.sips(o.k) * o.s.wet),
        F = flow(have, Q.sort((a, b) => a.n - b.n || a.film - b.film).map((q, i) => ({ by: i, n: q.n, rate: q.n })));
      Q.forEach(({ o, film, flesh, n }, i) => {
        /* 마지막 한 방울은 셈의 끝자리에 걸리지 않게 남긴다 */ const f = (F.get(i) / n) * (1 - 1e-9),
          full = things.sips(o.k),
          d = { ...(film > 0 ? { wet: (film * f) / full } : B.own ? { wet: (-flesh * f) / full } : {}), ...(flesh > 0 ? { sere: ((-flesh * f) / things.lost(o.k)) * o.s.sere } : {}) };
        if (!(n * f > 1e-7)) return;
        if (sea) submit([['things.turn', o.k, d], ['things.lose', sea.k, n * f, sea.at]], o.k);
        else if (B.c !== undefined) submit([['things.turn', o.k, d], ['ground.pour', B.c, -n * f]], o.k);
        else submit([['things.turn', o.k, d, ...(B.own ? [] : [truth.why.rain])]], o.k);
      });
    }
  };
  // 물에 잠겼거나 비를 맞는 동안은 안 마른다
  const pass = (all, t, T) => {
    const L = all.filter((o) => o.at.gut === undefined && o.at.twig === undefined).map((o) => [o, mat(o).boils === undefined ? meets(o, t, T) : null]);
    take(L, T);
    for (const [{ k }, B] of L) {
      const o = B && !B.own ? null : things.of(k);
      if (o) dry(o, t, T);
    }
  };
  return {
    run: (T) => {
      const t = time.now();
      if (t % TEN === 0) pass(things.all().filter((o) => !bodies.of(o.k)?.alive), t, TEN);
      pass(bodies.all().filter((b) => b.alive).map((b) => things.of(b.k)), t, T);
    },
  };
};
