// 드러난 물낯. 그 물이 옷에 머금었든 속에 품었든 그릇에 고였든 땅에 고였든, 제 자리에 스치는 바람과 거기 드는 볕을 만난다. 마르는 것(2-law/wet.js)도 김으로 식는 것(2-law/heat.js)도 땅의 물도 여기 하나를 읽는다
import { dries, leaves, vapor } from '../../0-kernel/dry.js';
import { breezy, sum } from '../../0-kernel/heat.js';
import { pores, seeps } from '../../0-kernel/seep.js';
import { free } from '../../0-kernel/stuff.js';
const /* 틈이 이어진 벽은 틈인 넓이의 이만큼이 트인 것과 같다. 천(틈 0.8)이 0.1이던 것. 잠정 */ GAPS = 0.125;
export const make = ({ things, bodies, growth, time, sky, breeze, bonds, mantle, soak, sunk, room, truth, known }) => {
  const mat = (o) => truth.mats[known.kinds[o.kind].mat],
    /* 거기 공기에 든 물의 누름(kPa) */ has = (p, t = time.now()) => (p ? room.has(p, t) : vapor(sky.air(t), sky.dew(t))),
    at = (k) => things.mid(k, time.now());
  // k 의 겉 { A 공기에 드러난 넓이(㎡), hc 스치는 공기가 데려가는 열(W/㎡·도), W 겉 1㎡ 가 볕에서 받고 하늘로 내준 열(W), air 둘레의 공기(도) }. seen 벌써 센 제 겉(mantle.skin)
  const face = (k, seen) => {
    const o = things.of(k);
    if (o.at.in !== undefined) {
      /* 담긴 것은 그릇의 입을 함께 든 것끼리 나눠 드러난다. 고인 물은 퍼져 입을 채운다. 나머지는 제 겉에서 나와 입을 또 지나야 하므로 두 길이 이어진 만큼이다. 물낯이 깊을수록 하늘이 덜 보이고, 바람은 들고 나며 두 번 준다(잠정) */ const h = things.of(o.at.in),
        q = things.open(h.k) ? things.cave(h.k) : null,
        /* 함께 든 물에 잠긴 데는 공기에 안 드러난다 */ wide = (x) => bonds.skin(x.k) * (1 - (sunk.bath(x.k)?.part ?? 0)),
        all = sum(things.in(h.k).map(wide)),
        gap = (q?.mouth ?? 0) + GAPS * pores(mat(h)) * things.form(h.k).skin,
        r2 = (q?.mouth ?? 0) / 3.1416,
        d = q ? (q.top - q.low) * Math.max(0, Math.min(1, things.room(h.k) / Math.max(1e-9, q.L))) : 0,
        view = r2 > 0 ? r2 / (r2 + d * d) : 0,
        by = root(h.k),
        { air } = mantle.around(by),
        p = things.at(h.k, time.now()).p;
      return { A: wide(o) * (things.form(k).flows ? gap / Math.max(1e-9, all) : gap > 0 ? gap / (gap + all) : 0), hc: breezy(breeze.on(h.k).v * view * view), W: mantle.glow([p[0], p[1] + (q?.top ?? 0), p[2]]) * view, air };
    }
    const by = o.at.worn ?? o.at.back ?? o.at.smear ?? o.at.hand?.[0] ?? k,
      own = things.still(k),
      /* 볕은 가만있든 걷든 받는다 */ w = seen ?? mantle.skin(own ? k : by),
      /* 입거나 걸친 천은 펴져 있다: 두께로 나눈 넓이의 두 겉 */ m = mat(o),
      sheet = m.ply && (o.at.worn !== undefined || o.at.hung !== undefined) ? (2 * things.form(k).kg * o.n) / (m.dens * m.ply) : 0;
    return { A: Math.max(sheet, own ? w.open : bonds.bare(k)), hc: w.hc, W: w.open > 1e-6 ? w.W / w.open : 0, air: w.air };
  };
  const root = (k) => {
    for (let o = things.of(k); ; o = things.of(k)) {
      const by = o.at.worn ?? o.at.back ?? o.at.smear ?? o.at.hand?.[0] ?? o.at.in;
      if (by === undefined) return k;
      k = by;
    }
  };
  // 드러난 땅의 한 점 { hc, W }. 점을 안 주면 가린 것 없는 한데다. 물낯과 젖은 흙이 만나는 것이다. 바람은 사람 키 높이의 것이다(Penman)
  const land = (p) => ({ hc: breezy(p ? breeze.wind([p[0], p[1] + 0.05, p[2]]).v2 : sky.wind()), W: p ? mantle.glow([p[0], p[1] + 0.05, p[2]]) : mantle.glow(null, sky.air(time.now())) });
  // 그 물건의 물이 지금 나갈 데 { what 고인 물 pool · 겉에 머금은 물 film · 속에 품은 물 sap, kg 거기 있는 물, free, bind 붙드는 힘(kg), leak, slow 속에서 겉까지 나오는 끝(kg/s) }. 나갈 물이 없으면 null
  const water = (k) => {
    const o = things.of(k),
      m = things.mix(o);
    if (m.sap > 0.99 && things.visc(k) !== undefined) return { what: 'pool', kg: o.n, free: 1, leak: 1, slow: Infinity };
    const film = things.sips(k) * (o.s.wet ?? 0),
      T = o.s.heat,
      out = (pore) => seeps(1, things.form(k).half, T, pore);
    if (film > 1e-9) return { what: 'film', kg: film, free: 1, leak: 1, /* 속으로 안 배는 것에는 겉에만 묻어 있다 */ slow: mat(o).tight ? Infinity : film * out(1) };
    /* 산 것은 제 속의 물을 붙들고, 산 줄기에 달린 것에는 줄기가 물을 댄다 */ if (bodies.of(k)?.alive || truth.kinds[o.kind]?.alive || growth.of(o.at.twig)?.live > 0) return null;
    /* 마른 겉에도 공기가 물에 차면 이슬이 맺힌다 */ if (!(m.sap > 0) || m.sap > 0.99) return things.sips(k) > 0 ? { what: 'film', kg: 0, free: 1, leak: 1, slow: 0 } : null;
    /* 품은 물은 껍질이 새는 만큼만 */ return { what: 'sap', kg: things.own(k), free: free(m, things.damp(k)), bind: m.bind * things.form(k).kg * o.n, ...(things.visc(k) === undefined ? { leak: soak.leaks(k), slow: (things.own(k) + things.lost(k)) * out(0) } : /* 흐르는 것은 뒤섞여 늘 젖은 겉을 낸다 */ { leak: 1, slow: Infinity }) };
  };
  return {
    face,
    land,
    water,
    // 온도를 넣으면 나가는 만큼을 주는 함수. 열의 셈이 온도와 함께 푼다. part 겉의 이만큼에서, f 만나는 겉
    leaves: (k, sec, part = 1, f = face(k), w = water(k)) => w && leaves({ A: f.A * w.leak * part, hc: f.hc, air: f.lifts === false ? undefined : f.air, has: has(at(k)), gives: room.gives(at(k), time.now(), sec), free: w.free, rate: w.slow * part, most: (w.kg * part) / sec, bind: w.bind === undefined ? undefined : w.bind * part, kg: w.kg * part, sec }),
    // 그 점의 땅 1㎡ 에서 1초에 마르는 물(kg)
    dries: (p) => ((q) => dries({ air: p ? room.at(p, time.now()) : sky.air(time.now()), has: has(p), hc: q.hc, glow: q.W }))(land(p)),
  };
};
