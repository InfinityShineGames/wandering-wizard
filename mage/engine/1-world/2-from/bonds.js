// 겉의 데마다 바깥으로 나가 처음 만나는 것을 본다. 남이든 저 자신이든 땅이든 하늘이든 같다. 바짝 붙었으면 열을 건네고, 떨어졌으면 서로 비추고, 하늘이 보이면 볕을 받고 밤에 식는다
// 닿은 넓이도 드러난 넓이도 여기서만 잰다: 입은 것도 덮은 것도 깐 것도 기댄 것도 밟은 것도 쥔 것도 돌 위의 돌도 같다. 옮겨지지 않고 땅이 그대로인 동안 한 번만 센다. 저장하지 않는다
import { AIR } from '../../0-kernel/air.js';
import { chord, depth } from '../../0-kernel/heat.js';
import { cbrt, spanAt } from '../../0-kernel/shape.js';
const /* 이만큼까지 본다(m). 그 너머는 트인 데로 친다 */ SIGHT = 1,
  /* 겉에 붙은 잔잔한 켜의 두께(m): 가만한 공기의 빠르기 ÷ 잔잔한 데서 겉이 내주는 열 3.1. 두 겉의 켜가 맞닿는 만큼 틈은 바람에 닫혀 있다 */ FILM = 0.0084,
  /* 틈의 두 겉이 빛으로 주고받는 열(W/㎡·도) · 가만한 공기가 열을 옮기는 빠르기(W/m·도) · 마른 겉끼리 맞닿아도 남는 틈(m): 합쳐 0.01㎡·도/W, 공학 표의 값 */ SHINE = 5,
  STILL = 0.026,
  ROUGH = 0.00027,
  /* 이만큼 안이면 맞닿은 것이다(m). 옷과 살이 눌리는 만큼 */ PRESS = 0.003,
  /* 몸의 겉 가운데 한 손바닥의 몫 · 등에 진 것이 닿는 몫(아홉의 법칙: 등은 18%, 지는 데는 그 반) */ PALM = 0.008,
  BACK = 0.09,
  /* 옆으로 열이 번지는 만큼을 셀 때의 겉의 열(W/㎡·도) */ AROUND = 8,
  /* 겉의 한 데에서 나가 보는 쪽 [옆, 옆, 바깥]. 비스듬할수록 덜 주고받으므로 그 몫대로 고르게 나눈 아홉과 셋. 큰 겉은 아홉 칸으로 갈라 칸마다 하나씩 */ NINE = [[0.2357, 0, 0.9718], [-0.301, 0.2758, 0.9129], [0.0461, -0.525, 0.8498], [0.3794, 0.4949, 0.7817], [-0.6963, -0.1232, 0.7071], [0.6596, -0.4196, 0.6236], [-0.2206, 0.8207, 0.527], [-0.4207, -0.8101, 0.4082], [0.9129, 0.3334, 0.2357]],
  THREE = [[0.4082, 0, 0.9129], [-0.5214, 0.4776, 0.7071], [0.0798, -0.9094, 0.4082]],
  CELL9 = [[0, 0], [-1, 1], [0, -1], [1, 1], [-1, 0], [1, -1], [0, 1], [-1, -1], [1, 0]],
  CELL3 = [[0, 0], [-1, 0], [1, 0]],
  /* 공기의 끈끈함(Pa·s) · 알갱이 사이로 흐르는 만큼(Kozeny · Carman) */ THICK = 1.8e-5,
  PORES = 180;
export const make = ({ things, bodies, time, ground, dug, cloak, wind }) => {
  const M = new Map();
  let seen = -1;
  let floor = -1;
  const stale = (t) => {
    /* 밑의 땅이 달라졌으면 닿은 데도, 이음이 달라졌으면 끈이 두른 것도 달라졌다 */ if (floor !== dug()) {
      M.clear();
      floor = dug();
    }
    if (seen === things.last()) return;
    const m = seen < 0 ? null : things.moved(seen);
    if (!m) M.clear();
    else
      for (const k of new Set(m.ks)) {
        const p = things.of(k) && things.still(k) ? things.at(k, t).p : null,
          r = p ? things.form(k).reach + things.form(k).wide : 0;
        for (const [i, v] of M) if (i === k || v.ks.has(k) || (p && (p[0] - v.mid[0]) * (p[0] - v.mid[0]) + (p[2] - v.mid[2]) * (p[2] - v.mid[2]) < (v.R + r) * (v.R + r))) M.delete(i);
      }
    seen = things.last();
  };
  // 쌓인 것은 겉의 것만 드러난다
  const stack = (o) => (things.form(o.k).flows || o.n <= 1 ? 1 : cbrt(o.n) * cbrt(o.n));
  // 틈 g m 가 막는 만큼(㎡·도/W)
  const gap = (g) => 1 / (SHINE + STILL / (Math.max(0, g) + ROUGH));
  // 바람 v(m/s) 앞에 놓인 성긴 것(두께 L m, 찬 몫 f)을 지나는 바람의 몫. 잔 틈은 끈끈해서 바람이 셀수록 더 지나고, 아무리 세도 트인 넓이를 넘지 못한다
  const through = (k, f, L, v) => {
    if (f >= 1 || !(L > 0)) return 0;
    const e = 1 - f,
      d = cloak.mesh(k),
      pass = (d * d * e * e * e) / (PORES * f * f);
    return Math.min(e * e, (pass * AIR * v) / (2 * THICK * L)) * (1 - (things.of(k).s.wet ?? 0));
  };
  // 그것의 겉 { A 넓이, touch 번호 → { S 틈이 닫힌 넓이, R 그 틈이 막는 만큼, C 그 가운데 맞닿은 넓이, L 그 가운데 건너편이 트인 넓이, th 두께, f 찬 몫 }, seen 번호 → 멀찍이 마주 보는 넓이, soil { S, R } 땅에 닿은 데, self 저를 보는 넓이, open 바람을 만나는 조각들 [{ a, n, S, up 그 가운데 하늘을 보는 넓이 }] }
  const view = (k) => {
    const t = time.now(),
      o = things.of(k);
    stale(t);
    const was = M.get(k);
    if (was && was.at === o.at && was.form === things.form(k) && was.n === o.n) return was;
    const f = things.form(k),
      n = stack(o),
      B = things.boxes(k, t),
      touch = new Map(),
      seen = new Map(),
      open = [],
      soil = { S: 0, R: 0 };
    let top = 0,
      A = 0,
      self = 0;
    const F = B.flatMap((b, i) => {
      const X = [
          [b.u, b.h[0]],
          [b.v, b.h[1]],
          [b.w, b.h[2]],
        ],
        r = f.parts[i]?.rod ? 0.785 : 1;
      return X.flatMap(([u, h], j) => {
        const [p, q] = [X[(j + 1) % 3], X[(j + 2) % 3]].sort((x, y) => y[1] - x[1]);
        return [1, -1].map((s) => ({ b, h, n: u.map((x) => x * s), p, q, S: 4 * p[1] * q[1] * r }));
      });
    });
    for (const x of F) if (x.n[1] > -0.5) top += x.S;
    const G = cloak.gather(k, t, SIGHT, 1, top);
    for (const { b, h, n: u, p, q, S: S0 } of F) {
      const [RAYS, CELLS] = S0 > 0.02 ? [NINE, CELL9] : S0 > 0.002 ? [THREE, CELL3] : [[[0, 0, 1]], [[0, 0]]],
        S = (S0 * n) / RAYS.length,
        step = [p[1], RAYS.length === 9 ? q[1] : 0].map((x) => (2 * x) / 3),
        /* 그 칸이 위아래로 걸친 만큼의 반 */ e = Math.abs(p[0][1]) * p[1] / (RAYS.length === 1 ? 1 : 3) + Math.abs(q[0][1]) * q[1] / (RAYS.length === 9 ? 3 : 1);
      A += S0 * n;
      RAYS.forEach((r, i) => {
        const a = [0, 1, 2].map((m) => b.c[m] + u[m] * (h + 1e-5) + p[0][m] * step[0] * CELLS[i][0] + q[0][m] * step[1] * CELLS[i][1]),
          d = [0, 1, 2].map((m) => p[0][m] * r[0] + q[0][m] * r[1] + u[m] * r[2]);
        let far = SIGHT,
          hit = null;
        const y = ground.y(a[0], a[2]);
        if (d[1] < -1e-6 && y !== null) {
          const g = Math.max(0, (a[1] - y) / -d[1]);
          if (g < far) (far = g), (hit = 'soil');
        }
        for (const x of B) {
          if (x === b) continue;
          const c = chord(x, a, d, far);
          if (c && c[1] - c[0] > 1e-5 && c[0] < far) (far = c[0]), (hit = 'self');
        }
        for (const x of G.near) {
          const c = chord(x.b, a, d, far);
          /* 건너편이 땅에 막혔으면 그 사이로 바람이 지나지 못한다 */ if (c && c[1] - c[0] > 1e-5 && (c[0] < far - 1e-9 || hit === null)) (far = c[0]), (hit = { k: x.k, f: x.fill, th: (c[1] - c[0]) * r[2], thru: d[1] >= 0 || y === null || a[1] + d[1] * c[1] > y + 0.05 });
        }
        if (u[1] > -0.5 && G.over.length) (far = 0), (hit = { k: G.over[0].k, f: G.over[0].fill, th: G.over[0].thick, thru: 1 });
        /* 얹힌 부드러운 것은 옆으로 늘어져 덮는다 */ if (Math.abs(u[1]) < 0.5 && !(hit?.k && far < 0.02))
          for (const x of G.drape) {
            const m = Math.max(x.hang, Math.max(0, x.b.c[1] - x.b.e[1] - a[1]) + cloak.HANG);
            if (spanAt(x.b, a[0] + u[0] * m, a[2] + u[2] * m)) (far = 0), (hit = { k: x.k, f: x.fill, th: 2 * Math.min(...x.b.h), thru: 1 });
          }
        const g = far * r[2],
          shut = hit ? Math.min(1, (2 * FILM) / Math.max(1e-9, g)) : 0,
          put = (q, s) => {
            q.R = (q.R * q.S + gap(Math.min(g, 2 * FILM)) * s) / Math.max(1e-12, q.S + s);
            q.S += s;
          };
        if (hit === 'self') self += S;
        else if (hit === 'soil') put(soil, S * shut);
        else if (hit) {
          const x = touch.get(hit.k) ?? touch.set(hit.k, { S: 0, R: 0, L: 0, C: 0, th: hit.th, f: hit.f }).get(hit.k);
          put(x, S * shut);
          if (hit.thru) x.L += S * shut;
          if (g < PRESS) x.C += S;
          seen.set(hit.k, (seen.get(hit.k) ?? 0) + S * (1 - shut));
        }
        if (shut < 1) open.push({ a, e, n: u, S: S * (1 - shut), up: !hit && d[1] > 0 ? S : 0 });
      });
    }
    const v = { at: o.at, form: f, n: o.n, A, touch, seen, soil, self, open, ks: G.ks, close: new Set([...G.close, ...touch.keys()]), pairs: new Map(), mid: G.mid, R: G.R };
    if (things.still(k)) M.set(k, v);
    return v;
  };
  const skin = (k) => things.form(k).skin * (things.form(k).flows ? things.of(k).n : stack(things.of(k)));
  // 둘이 맞닿은 { S, R } 나 null. 작은 쪽에서 잰다. 어느 쪽에서 물어도 같다
  const pair = (k, j) => {
    const [a, b] = [things.of(k), things.of(j)],
      held = (o, h) => (o.at.worn === h || o.at.back === h || o.at.hand?.includes(h) ? h : 0);
    for (const [o, h] of [[a, j], [b, k]])
      if (held(o, h)) {
        const B = view(h).A;
        const S = o.at.worn === h ? B : Math.min(skin(o.k) / 2, (o.at.back === h ? BACK : PALM) * B);
        return { S, R: gap(0), C: S };
      }
    if (!things.still(k) || !things.still(j)) return null;
    const [u, v] = [view(k), view(j)],
      /* 바람은 성긴 것 사이로만 지난다(through) */ [e, g] = (u.touch.get(j)?.f ?? 1) < 1 || (v.touch.get(k)?.f ?? 1) < 1 ? [wind(k), wind(j)] : [0, 0],
      /* 바람이 지나는 틈은 젖은 만큼 막히고 올의 굵기를 따른다(through) */ [w, x] = [a, b].map((o) => [o.s.wet, o.s.fine]),
      had = u.pairs.get(j);
    /* 답이 읽는 것이 모두 그대로면 앞의 답이다: 두 겉 · 바람 · 젖은 만큼 · 굵기 */ if (had && had.v === v && [e, g, ...w, ...x].every((q, i) => q === had.by[i])) return had.x;
    const x0 = match(k, j, u, v, e, g);
    u.pairs.set(j, { v, by: [e, g, ...w, ...x], x: x0 });
    return x0;
  };
  const match = (k, j, u, v, e, g) => {
    const x = u.touch.get(j),
      y = v.touch.get(k);
    if (!x && !y) return null;
    const mine = !!(Math.abs(u.A - v.A) < 1e-9 ? x && (!y || x.S >= y.S) : u.A < v.A ? x : !y),
      q = mine ? x : y,
      /* 성긴 것 사이로 바람이 드는 만큼은 닿은 것이 아니라 드러난 것이다 */ [w, o] = mine ? [e, j] : [g, k];
    return { S: (mine === (u.A <= v.A) ? q.S : Math.min(q.S, Math.min(u.A, v.A) / 2)) - q.L * through(o, q.f, q.th, w), R: q.R, C: q.C };
  };
  // 그것에 닿은 것들 [{ k, S 넓이, R 틈이 막는 만큼, C 맞닿은 넓이 }]
  const of = (k) => {
    const o = things.of(k),
      h = o.at.worn ?? o.at.back ?? o.at.hand?.[0],
      ks = h !== undefined ? (o.at.hand ?? [h]) : [...(things.still(k) ? view(k).close : []), ...(bodies.of(k) ? things.kept(k).filter((x) => x.at.worn !== undefined || x.at.back !== undefined || x.at.hand).map((x) => x.k) : [])];
    return [...new Set(ks)]
      .sort((a, b) => a - b)
      .flatMap((j) => {
        const x = j !== k && things.of(j) ? pair(k, j) : null;
        return x && x.S > 1e-6 ? [{ k: j, ...x }] : [];
      });
  };
  // 한 그릇에 담긴 것끼리와 그 그릇의 안쪽이 맞닿은 것들 [{ k, C }]. 담긴 것은 바닥에서부터 쌓여 있다고 본다: 무더기는 바닥과 제 높이까지의 벽에, 온전한 것은 제 밑과 무더기에 묻힌 만큼에 닿고, 온전한 것끼리는 그릇이 찬 만큼 닿는다. 잠정
  const potted = (h, only) => {
    const q = things.cave(h),
      A = q ? q.L / 1000 / (q.top - q.low) : skin(h) / 2,
      L = things.in(h).map((o) => ((f) => ({ k: o.k, flows: f.flows, V: things.bulk(o.k, o.n) / 1000, S: skin(o.k), foot: Math.min(A, f.flows ? A : (f.hi[0] - f.lo[0]) * (f.hi[2] - f.lo[2]) * stack(o)), tall: f.hi[1] - f.lo[1] }))(things.form(o.k))),
      full = Math.min(1, L.reduce((s, x) => s + x.V, 0) / Math.max(1e-9, q ? q.L / 1000 : 0)),
      wall = (x) => (x.flows ? A + (q ? 2 * Math.sqrt(3.1416 * A) * Math.min(q.top - q.low, x.V / A) : 0) : x.foot),
      meet = (x, y) => (x.flows === y.flows ? Math.min(x.foot, y.foot) * full : ((p, o) => Math.max(o.foot * Math.min(1, p.V / A / o.tall), o.S * Math.min(1, (p.V + o.V) / A / o.tall) * Math.min(1, p.V / o.V)))(...(x.flows ? [x, y] : [y, x])));
    if (only === undefined) return L.map((x) => ({ k: x.k, C: wall(x) }));
    const me = L.find((x) => x.k === only);
    return [{ k: h, C: wall(me) }, ...L.filter((x) => x !== me).map((x) => ({ k: x.k, C: meet(me, x) }))];
  };
  // 겉과 겉이 정말 맞닿은 것들 [{ k, C }]. 담긴 것도 그 그릇도 같다. 무더기는 한쪽 겉으로만 닿는다. 옷을 입은 몸에 밖의 것이 닿으면 겉옷에 닿은 것이다. 손은 맨손이다
  const dress = (k) => (bodies.of(k) ? cloak.layers(k) : []),
    hand = (k, j) => !!things.of(k).at.hand?.includes(j) || !!things.of(j).at.hand?.includes(k),
    heaped = (k, C) => (things.form(k).flows ? Math.min(C, skin(k) / 2) : C),
    mates = (k) => {
      const { worn: w, in: pot } = things.of(k).at,
        b = w ?? k,
        L = dress(b),
        A = L.length && view(b).A,
        i = w === undefined ? -1 : L.findIndex((o) => o.k === k),
        out = of(b).filter((x) => things.of(x.k).at.worn !== b && x.C > 1e-6);
      return [
        ...(pot === undefined ? [] : potted(pot, k)),
        ...(things.in(k).length ? potted(k) : []),
        ...(i >= 0 ? [{ k: i ? L[i - 1].k : b, C: A }] : []),
        ...(i + 1 < L.length ? [{ k: L[i + 1].k, C: A }] : []),
        ...out.filter((x) => (hand(b, x.k) ? i < 0 : i === L.length - 1)).map((x) => ({ k: hand(b, x.k) ? x.k : (dress(x.k).at(-1)?.k ?? x.k), C: heaped(k, heaped(x.k, x.C)) })),
      ];
    },
    /* 그 겉이 땅에 닿은 넓이 */ earth = (k) => ((b, L) => (things.still(b) && (L.length ? L.at(-1).k : b) === k ? view(b).soil.S : 0))(things.of(k).at.worn ?? k, dress(things.of(k).at.worn ?? k));
  // 떨어져서 마주 보는 것들의 번호 · 그 하나와 마주 보는 넓이. 작은 쪽에서 잰다
  const sees = (k) => [...view(k).seen.keys()],
    faces = (k, j) => {
      if (!things.of(j) || !things.still(j)) return 0;
      const [u, v] = [view(k), view(j)],
        [S, Q] = [u.seen.get(j) ?? 0, v.seen.get(k) ?? 0];
      /* 어느 쪽에서 물어도 같다. 크기가 같으면 둘의 가운데 */ return Math.abs(u.A - v.A) < 1e-9 ? (S + Q) / 2 : u.A < v.A ? S : Q;
    };
  // 덮은 것 사이로 드는 바람을 만나는 넓이
  const drafts = (k) => {
    const v = view(k);
    if (!v.touch.size) return 0;
    const w = wind(k);
    let s = 0;
    for (const [j, x] of v.touch) if (x.f < 1 && things.of(j) && !bodies.of(j)) s += x.L * through(j, x.f, x.th, w);
    return s;
  };
  // 가장 큰 덩이의 얇은 쪽 반(m)
  const slim = (k) => Math.min(...things.form(k).boxes.reduce((a, b) => (b.h[0] * b.h[1] * b.h[2] > a.h[0] * a.h[1] * a.h[2] ? b : a)).h);
  // 겉에서, 함께 뜨거워지는 껍질의 가운데까지가 막는 만큼(㎡·도/W). 성긴 것은 데울 것이 적어 깊이 든다
  const half = (k) => {
    const o = things.of(k),
      m = cloak.of(o);
    if (o.at.worn !== undefined) return things.dry(k) / (m.dens * Math.max(0.1, view(o.at.worn).A)) / m.lead / 2;
    const f = things.form(k),
      dens = f.flows ? m.dens : Math.min(m.dens, (1000 * f.kg) / Math.max(1e-6, f.bulk));
    return Math.min(slim(k), depth(m.lead, dens, m.c)) / m.lead / 2;
  };
  // 한쪽 겉이 데워진 것의 그 껍질에서 건너편 겉까지가 막는 만큼. 이쪽 것과 더하면 두께 전부다
  const far = (k) => (2 * slim(k)) / cloak.of(things.of(k)).lead - half(k);
  // 넓이 S 로 닿은 데를 데우면 [넓이로 얼마, 두께로 얼마] 가 함께 데워지나. 열은 √(빠르기 × 두께 ÷ 겉의 열) 만큼 옆으로 번지고, 누운 두어 시간에 스민 깊이까지만 든다
  const share = (k, S) => {
    const o = things.of(k),
      f = things.form(k),
      m = cloak.of(o),
      h = slim(k),
      w = Math.sqrt(S) + 2 * Math.sqrt((m.lead * 2 * h) / AROUND),
      d = depth(m.lead, f.flows ? m.dens : Math.min(m.dens, (1000 * f.kg) / Math.max(1e-6, f.bulk)), m.c);
    return [Math.min(1, (w * w) / Math.max(1e-6, skin(k) / 2)), /* 알갱이나 올로 된 것은 켜를 따로 적지 않으므로 여기서 가른다 */ f.half[0] <= d ? Math.min(1, d / h) : 1];
  };
  // 공기에 드러난 넓이. 몸에 딸린 것은 닿은 데를 뺀 나머지다
  const bare = (k) => (things.still(k) ? view(k).open.reduce((s, x) => s + x.S, drafts(k)) : Math.max(0, skin(k) - of(k).reduce((s, x) => s + x.S, 0)));
  return { of, mates, earth, skin, sees, faces, drafts, view, bare, half, far, share, gap, through, SHINE };
};
