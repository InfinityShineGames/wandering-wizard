// 드러난 겉과 바깥 사이. 스치는 바람, 볕, 맑은 밤의 하늘, 멀리서 비치는 불이 겉의 조각마다 얼마나 데려가고 얼마나 주나. 몸이든 덮은 것이든 깐 것이든 같다
import { breezy, heavens, loses, nearest, sum } from '../../0-kernel/heat.js';
import { tint } from '../../0-kernel/stuff.js';
const /* 몇 시간 누워 데운 땅이 막는 만큼(㎡·도/W) · 물속에서 살이 내주는 열(W/㎡·도) · 젖은 살은 바람에 이만큼 더 내준다(김의 열, Lewis) */ EARTH = 0.15,
  WATER = 150,
  DAMP = 2.1,
  /* 볕의 반은 보이는 빛, 반은 안 보이는 붉은 볕이다. 앞의 것은 빛깔만큼 되비추고, 뒤의 것은 무엇이든 거의 다 먹는다. 빛깔이 안 적힌 것은 가운데다. 잠정 */ GREY = 0.5,
  DEEP = 0.9,
  /* 이보다 여리게 비추는 불(W/㎡)은 겉의 데마다 길을 따로 안 보고 가운데로 온 것을 겉에 나눈다. 잠정 */ FAINT = 20,
  /* 곧은 볕이 지나온 길을 보는 데의 수. 해를 마주 보는 겉에서 고르게 고른다. 잠정 */ SPOTS = 5,
  /* 가까이서 가린 것은 겉이 벌써 보았다. 이보다 위의 것을 덮은 것으로 센다(m) */ SEEN = 1;
export const make = ({ things, bodies, time, sky, ground, covers, breeze, burn, cloak, room, bonds, sunk, light, truth, known }) => {
  // k 가 있는 데의 공기 { air 그 온도(도), hc 겉을 스치며 데려가는 열(W/㎡·도) }. 입고 지고 쥔 것은 그 몸이 있는 데의 것이다
  const around = (k) => {
    const o = things.of(k),
      h = o.at.worn ?? o.at.back ?? k;
    return { air: room.at(things.at(h, time.now()).p, time.now()), hc: breezy(breeze.on(h).v) };
  };
  // 그 빛깔이 볕을 먹는 몫
  const drinks = (hue, s) => 0.5 * (1 - (hue ? tint(hue, s).reduce((a, v) => a + v, 0) / 3 : GREY)) + 0.5 * DEEP,
    soil = drinks(truth.mats[truth.ground.mat]?.hue, {});
  // 그 겉이 볕을 먹는 몫. 입은 것이 있으면 겉옷의 빛깔이다
  const eats = (k) => ((o) => drinks(truth.kinds?.[o.kind]?.hue ?? truth.mats[known.kinds[o.kind].mat]?.hue, o.s))(bodies.of(k) ? (cloak.layers(k).at(-1) ?? things.of(k)) : things.of(k));
  // 맑은 밤하늘로 내주는 열(W/㎡). 멀리서 덮은 것(지붕, 나무)은 그만큼 가리고, 비구름과 안개는 땅의 빛을 도로 내려보낸다
  const night = (air) => (loses(air, heavens(air)) - 8 * (air - heavens(air))) * (1 - sky.veil());
  // 그 점의 누운 겉 1㎡(맨땅, 물낯)가 볕에서 받고 하늘로 내주는 열(W). 점을 안 주면 가린 것 없는 한데다
  const glow = (p, air = room.at(p, time.now())) => {
    const { to, sun, sky: S } = light.now();
    return soil * (p ? light.on(p, [0, 1, 0]) : sun * Math.max(0, to[1]) + S) - night(air) * (p ? 1 - covers(p) : 1);
  };
  // 해를 마주 보는 겉 D [[데, 거기까지 더한 넓이]] 에 곧은 볕이 지나오는 몫. 제 겉에서 해 쪽으로 본다
  const clear = (k, D, all) => {
    let s = 0,
      i = 0;
    for (let j = 0, was = -1, v = 0; j < SPOTS; j++, s += v) {
      while (D[i][1] < (all * (j + 0.5)) / SPOTS) i++;
      if (i !== was) (v = light.shade(D[i][0], [k])), (was = i);
    }
    return s / SPOTS;
  };
  // 놓여 있는 k 의 드러난 겉 { A 겉넓이, open 공기를 만나는 넓이, air · hc 위와 같다, W 볕이 주고 하늘이 앗는 열(W), Q 멀리서 비치는 불이 주는 열(W, 몸에만 — 물건의 것은 heat 가 센다), soil { S, R } 땅에 닿은 데, earth 땅의 온도, sea 물에 잠긴 넓이, self 저를 보는 넓이 }
  const skin = (k) => {
    const t = time.now(),
      p = things.at(k, t).p,
      f = things.form(k),
      V = bonds.view(k),
      { air, hc } = around(k),
      y = ground.level(p[0], p[2]);
    const { to, sun, sky: dome } = light.now(),
      top = [p[0], p[1] + f.lo[1] + SEEN, p[2]];
    let open = 0,
      up = 0,
      /* 해를 마주 보는 넓이 */ face = 0,
      sea = 0;
    const D = [];
    for (const x of V.open) {
      /* 물낯에 걸친 칸은 잠긴 만큼만 물을 만난다 */ const dry = y === null ? 1 : 1 - Math.max(0, Math.min(1, (y - x.a[1] + x.e) / (2 * x.e + 1e-6)));
      sea += x.S * (1 - dry);
      open += x.S * dry;
      up += x.up * dry;
      const w = sun && x.S * dry * (x.n[0] * to[0] + x.n[1] * to[1] + x.n[2] * to[2]);
      if (w > 0) (face += w), D.push([x.a, face]);
    }
    return { A: V.A, open: open + bonds.drafts(k), air, hc, /* 볕도 밤의 식음도 하늘을 보는 만큼이다. 멀리서 덮은 것(지붕, 나무)은 그만큼 가린다 */ W: (sun && face > 0 ? sun * face * clear(k, D, face) * eats(k) : 0) + up * (1 - covers(top)) * (dome * eats(k) - night(air)), ...(bodies.of(k) ? ((q) => ({ Q: q.W, lit: q.lit }))(lit(k)) : { Q: 0 }), soil: V.soil, earth: earth(), sea, self: V.self };
  };
  // k 의 드러난 겉이 불과 달궈진 것에서 받는 열 { W 다 더한 것, lit 그 열을 받는 넓이, q 가장 많이 받는 데가 받는 열(W/㎡), by 거기에 가장 많이 준 것 }. 겉의 데마다 저쪽을 마주 보는 만큼(비스듬하면 덜) 받는다. 산 몸이든 숨진 몸이든 돌이든, 놓였든 쥐었든 같다
  // 같은 때에 여럿이 물으므로 불과 달궈진 것의 목록이 그대로인 동안 붙들어 둔다. 때가 가거나 무엇이 옮겨지면 목록이 새것이다. 저장하지 않는다
  let LIT = { F: null, H: null, M: new Map() };
  const lit = (k) => {
    const fires = burn.fires(),
      hots = burn.hots();
    if (LIT.F !== fires || LIT.H !== hots) LIT = { F: fires, H: hots, M: new Map() };
    return LIT.M.get(k) ?? LIT.M.set(k, glare(k, [...fires, ...hots])).get(k);
  };
  const glare = (k, all) => {
    const p = things.at(k, time.now()).p,
      f = things.form(k),
      mid = [p[0], p[1] + (f.lo[1] + f.hi[1]) / 2, p[2]],
      half = f.reach + (f.hi[1] - f.lo[1]) / 2,
      /* 저 불로 가는 쪽과 거리, 그 거리에 고르게 퍼진 열. 불길은 제 키만큼 선 기둥이다: 바깥 쪽이 n 인 겉은 그 기둥 가운데 제 앞에 있는 토막의 가운데를 본다. 위를 보는 겉은 위의 불길을, 밑을 보는 겉은 밑의 불을 본다 */ sees = (f, a, n) => {
        const d = [0, 1, 2].map((i) => f.p[i] - a[i]),
          r = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
        if (n && f.site && Math.abs(n[1]) > 1e-6) {
          const y = -(n[0] * d[0] + n[2] * d[2]) / n[1] - d[1],
            [lo, hi] = n[1] > 0 ? [Math.max(0, y), f.site.reach] : [0, Math.min(f.site.reach, y)];
          d[1] += hi > lo ? (lo + hi) / 2 : 0;
        } else if (n && f.site) d[1] += f.site.reach / 2;
        const m = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
        return { r, to: m > 1e-6 ? d.map((v) => v / m) : null };
      },
      full = (f, r) => ((f.W ?? 0) + (f.P ?? 0)) / (12.57 * r * r),
      F = [],
      G = [];
    for (const f of all) {
      if (f.k === k) continue;
      const { r, to } = sees(f, mid),
        q = full(f, Math.max(0.01, r - half));
      if (q > FAINT) F.push(f);
      else if (q > 1) G.push({ f, to, q: burn.gives(f, mid, 0, k) });
    }
    let W = 0,
      Q = 0,
      top = 0,
      by = 0;
    if (F.length || G.length)
      for (const { a, n, S } of bonds.view(k).open) {
        let q = 0,
          peak = -273,
          most = 0,
          from = 0;
        const got = (v, f) => {
          if (!(v > 0)) return;
          q += v;
          peak = Math.max(peak, burn.hottest(f));
          if (v > most) (most = v), (from = f.k);
        };
        for (const f of F) {
          const { r, to } = sees(f, a, n),
            face = to ? to[0] * n[0] + to[1] * n[1] + to[2] * n[2] : 1;
          if (face > 0 && full(f, r) > 1) got(face * burn.gives(f, a, 0, k), f);
        }
        for (const g of G) got((g.to[0] * n[0] + g.to[1] * n[1] + g.to[2] * n[2]) * g.q, g.f);
        /* 여럿에 둘러싸여도 가장 뜨거운 것의 겉이 내는 것보다 더는 못 받는다 */ if (q > 0) q = Math.min(q, loses(peak, sky.air(time.now())));
        W += S * q;
        Q += S * q * q;
        if (q > top) (top = q), (by = from);
      }
    /* 가장 많이 받는 데는 겉의 조각 사이에 있어도 놓치지 않는다. 빛은 그 열에 가장 가까운 데가, 넓어지며 오르는 불길은 그 위로 불길이 줄곧 닿는 높이(키의 셋에 하나, McCaffrey)까지가 가장 많이 받는다 */ for (const f of F) {
      const [c, b] = things.boxes(k, time.now()).map((b) => [nearest(b, f.p), b]).reduce((a, b) => (dist(a[0], f.p) <= dist(b[0], f.p) ? a : b)),
        up = f.site ? Math.max(c[1], Math.min(b.c[1] + b.e[1], f.p[1] + f.site.reach / 3)) : c[1],
        v = Math.min(Math.max(burn.gives(f, c, 0, k), up > c[1] ? burn.gives(f, [c[0], up, c[2]], 0, k) : 0), loses(burn.hottest(f), sky.air(time.now())));
      if (v > top) (top = v), (by = f.k);
    }
    return { W, lit: Q > 0 ? (W * W) / Q : 0, q: top, by };
  };
  const dist = (a, b) => (a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2]);
  // 몸에 딸린 것(쥐고 지고 입은 것)의 드러난 겉. 그 몸이 있는 데의 공기를 만나고, 물에 잠긴 만큼은 물을 만난다. skin 과 같은 꼴이다
  const held = (k) => {
    const f = things.form(k),
      wet = Math.min(1, sum(sunk(k).map((x) => x.A)) / Math.max(1e-9, f.skin * (f.flows ? 1 : things.of(k).n))),
      open = bonds.bare(k);
    return { ...around(k), open: open * (1 - wet), W: 0, soil: { S: 0, R: 0 }, sea: open * wet, self: 0, earth: earth() };
  };
  const earth = () => (sky.air(0) + sky.air(43200)) / 2;
  // 한 데만 데워진 것의 [그 데의 온도, 나머지의 온도]. T 통째의 온도(담긴 것이 있으면 합친 것). 적힌 heat 는 통째의 가운데 온도이고 spot 은 그 데(part 만큼)가 거기서 벗어난 만큼이다. 나머지는 그보다 더 벗어나지 않는다
  const split = (k, part, T = things.of(k).s.heat) => {
    if (part >= 1) return [T, T];
    const d = (things.of(k).s.spot ?? 0) * Math.min(1, (1 - part) / part);
    return [T + d, T - (d * part) / (1 - part)];
  };
  // 산 몸에 닿은 것. 열이 옆으로 잘 안 퍼지는 것은 닿은 둘레만 데워지고 식는다 { S 몸에 닿은 넓이, part 그 둘레의 몫, lat 넓이로 친 몫, T 그 둘레의 온도, rest 나머지의 온도 }
  const spot = (k, mean) => {
    const S = sum(bonds.of(k).flatMap((x) => (bodies.of(x.k) ? [x.S] : []))),
      [lat, deep] = S ? bonds.share(k, S) : [1, 1],
      [T, rest] = split(k, lat * deep, mean);
    return { S, part: lat * deep, lat, T, rest };
  };
  // 산 몸의 살에서 나가는 길들 [{ k 닿은 것(0이면 바깥), S 넓이, R 살 밖이 막는 만큼, T 그 바깥의 온도 }]. 닿은 것이 따로 온도를 지녔으면 그 온도다. 입은 것이 있으면 물에 잠긴 데 말고는 모두 그 안쪽 것에 먼저 닿는다
  const ways = (b, s = skin(b)) => {
    const L = [],
      SKIN = things.of(b).s.heat,
      on = cloak.layers(b),
      temp = (x) => spot(x.k).T,
      /* 떨어져 마주 보는 것이 비추는 열(W): 둘레보다 따뜻한 만큼 */ glow = sum(
        bonds.sees(b).flatMap((k) => {
          const T = !things.of(k) ? s.air : things.of(k).s.heat;
          return Math.abs(T - s.air) > 0.5 ? [bonds.faces(b, k) * bonds.SHINE * (T - s.air)] : [];
        }),
      ),
      T = bonds.of(b).filter((x) => things.of(x.k).at.worn !== b && !bodies.of(x.k)?.alive),
      /* 손은 맨손이다 */ palm = T.filter((x) => things.of(x.k).at.hand?.includes(b)),
      held = sum(palm.map((x) => x.S));
    if (s.sea) L.push({ k: 0, S: s.sea, R: 1 / WATER, T: s.earth });
    for (const x of palm) L.push({ k: x.k, S: x.S, R: x.R + bonds.half(x.k), T: temp(x) });
    if (on.length) return [...L, { k: on[0].k, S: Math.max(0, s.A - s.sea - held), R: cloak.LAYER * (1 - (on[0].s.wet ?? 0)) + bonds.half(on[0].k), T: on[0].s.heat }];
    if (s.soil.S) L.push({ k: 0, S: s.soil.S, R: s.soil.R + EARTH, T: s.earth });
    const open = Math.max(0, s.open - held);
    if (open) {
      /* 살보다 더운 공기에서는 빛으로도 들어온다. 살과 거의 같은 데서는 1도 벗어난 것으로 센다 */ const g = SKIN - s.air,
        d = g > -1 && g < 1 ? (g < 0 ? -1 : 1) : g,
        h = s.hc * (1 + DAMP * (things.of(b).s.wet ?? 0)) + (loses(SKIN, SKIN - d) - 8 * d) / d;
      L.push({ k: 0, S: open, R: 1 / h, T: s.air + (s.W + s.Q + glow) / (open * h) });
    }
    for (const x of T) if (!palm.includes(x)) L.push({ k: x.k, S: x.S, R: x.R + bonds.half(x.k), T: temp(x) });
    return L;
  };
  return { around, glow, skin, held, lit, split, spot, ways, EARTH, WATER };
};
