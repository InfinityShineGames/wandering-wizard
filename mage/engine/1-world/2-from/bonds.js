// 무엇이 무엇에 얼마나 넓게 닿아 있나. 닿은 넓이는 여기서만 잰다: 입은 것도 덮은 것도 깐 것도 기댄 것도 밟은 것도 쥔 것도 돌 위의 돌도 같다
// 겉의 조각마다 곧게 나가 가장 먼저 만나는 것을 본다. 떨어진 만큼 덜 마주 보고, 그 사이는 틈의 공기가 막는다. 옮겨지지 않는 동안 한 번만 센다. 저장하지 않는다
import { chord, depth } from '../../0-kernel/heat.js';
const /* 이 안의 것을 본다(m) · 산 몸은 따뜻해서 더 멀리까지 본다. 그만큼 벌어지면 마주 보는 몫이 거의 없다 */ WRAP = 0.3,
  BESIDE = 1.2,
  /* 땅에 이만큼 붙은 것은 닿은 것이다(m) */ TOUCH = 0.03,
  /* 틈의 두 겉이 빛으로 주고받는 열(W/㎡·도) · 가만한 공기가 열을 옮기는 빠르기(W/m·도) · 마른 겉끼리 맞닿아도 남는 틈(m): 합쳐 0.01㎡·도/W, 공학 표의 값 */ SHINE = 5,
  STILL = 0.026,
  ROUGH = 0.00027,
  /* 몸의 겉 가운데 한 손바닥의 몫 · 등에 진 것이 닿는 몫(아홉의 법칙: 등은 18%, 지는 데는 그 반) */ PALM = 0.008,
  BACK = 0.09,
  /* 옆으로 열이 번지는 만큼을 셀 때의 겉의 열(W/㎡·도) */ AROUND = 8;
export const make = ({ things, bodies, time, ground, cloak }) => {
  const M = new Map();
  let seen = -1;
  const stale = (t) => {
    if (seen === things.last()) return;
    const m = seen < 0 ? null : things.moved(seen);
    if (!m) M.clear();
    else
      for (const k of new Set(m.ks)) {
        const p = things.of(k) && things.still(k) ? things.at(k, t).p : null,
          r = p ? things.form(k).reach + things.form(k).wide : 0;
        for (const [i, v] of M) if (i === k || v.ks.has(k) || (p && (p[0] - v.mid[0]) * (p[0] - v.mid[0]) + (p[2] - v.mid[2]) * (p[2] - v.mid[2]) < (v.R + BESIDE + r) * (v.R + BESIDE + r))) M.delete(i);
      }
    seen = things.last();
  };
  // 틈 g m 가 막는 만큼(㎡·도/W)
  const gap = (g) => 1 / (SHINE + STILL / (Math.max(0, g) + ROUGH));
  // 너비 w 인 것이 g 만큼 떨어져 마주 보는 몫: 나란한 두 띠가 서로를 보는 만큼. 보는 끝(to)에서 0이 된다
  const facing = (g, w, to) => {
    const x = Math.max(0, g) / w,
      y = Math.max(0, g) / to;
    return (Math.sqrt(1 + x * x) - x) * Math.max(0, 1 - y * y);
  };
  // 쪽 u 에서 본 상자의 넓이. 큰 겉에 작은 것이 닿으면 그만큼만 닿은 것이다
  const shade = (b, u) => {
    const x = (v) => Math.abs(v[0] * u[0] + v[1] * u[1] + v[2] * u[2]);
    return 4 * (b.h[1] * b.h[2] * x(b.u) + b.h[0] * b.h[2] * x(b.v) + b.h[0] * b.h[1] * x(b.w));
  };
  const thin = (k) => {
    const f = things.form(k);
    return Math.max(0.05, Math.min(f.hi[0] - f.lo[0], f.hi[1] - f.lo[1], f.hi[2] - f.lo[2]));
  };
  // 제 겉을 마주 보는 조각인가. 움푹한 안쪽(그릇의 속, 다리 사이)은 저와 주고받으므로 입만큼만 바깥과 주고받는다
  const inward = (B, a, u, far) => B.some((b) => {
    const c = chord(b, [a[0] + u[0] * 1e-4, a[1] + u[1] * 1e-4, a[2] + u[2] * 1e-4], u, far);
    return c !== null && c[1] - c[0] > 1e-4;
  });
  // 그것의 겉 { A 넓이, touch 번호 → { S 마주 보는 넓이, R 그 틈이 막는 만큼 }, soil 땅에 닿은 넓이, open 드러난 조각들 [{ a, n, S }] }
  const view = (k) => {
    const t = time.now(),
      o = things.of(k);
    stale(t);
    const was = M.get(k);
    if (was && was.at === o.at && was.form === things.form(k) && was.n === o.n) return was;
    const body = !!bodies.of(k),
      C = cloak.around(k, t, WRAP, WRAP, body ? BESIDE : WRAP),
      n = things.form(k).flows ? 1 : o.n,
      touch = new Map(),
      open = [],
      B = things.boxes(k, t);
    let A = 0,
      soil = 0;
    for (const { a, n: u, S: S0, H } of C.L) {
      const S = S0 * n,
        g = u[1] < -0.3 ? (a[1] - (ground.y(a[0], a[2]) ?? -1e9)) / -u[1] : Infinity,
        x = H[0];
      A += S;
      if (B.length > 1 && inward(B, a, u, 2 * things.form(k).reach)) continue;
      if (g < TOUCH && g <= (x?.gap ?? Infinity) + 1e-6) {
        soil += S;
        continue;
      }
      let s = 0;
      if (x) {
        const [pass, path] = cloak.airs(things.of(x.k), x.fill ?? 1, x.thick);
        /* 성긴 것은 그 사이로 바람이 든다. 불을 덮을 때와 같은 틈이다 */ s = Math.min(S, x.b ? shade(x.b, u) : S) * facing(x.gap, body && bodies.of(x.k) ? thin(x.k) : Math.max(thin(x.k), Math.sqrt(S0)), body && bodies.of(x.k) ? BESIDE : WRAP) * (path || bodies.of(x.k) ? 1 : 1 - pass);
        if (s > 1e-6) {
          const y = touch.get(x.k) ?? touch.set(x.k, { S: 0, R: 0 }).get(x.k);
          y.R = (y.R * y.S + gap(x.gap) * s) / (y.S + s);
          y.S += s;
        }
      }
      if (S - s > 1e-9) open.push({ a, n: u, S: S - s });
    }
    const v = { at: o.at, form: things.form(k), n: o.n, A, touch, soil, open, ks: new Set([...C.ks, ...touch.keys()]), mid: C.mid, R: C.R };
    if (things.still(k)) M.set(k, v);
    return v;
  };
  const skin = (k) => things.form(k).skin * (things.form(k).flows ? 1 : things.of(k).n);
  // 둘이 맞닿은 { S, R } 나 null. 작은 쪽에서 잰다. 어느 쪽에서 물어도 같다
  const pair = (k, j) => {
    const [a, b] = [things.of(k), things.of(j)],
      held = (o, h) => (o.at.worn === h || o.at.back === h || o.at.hand?.includes(h) ? h : 0);
    for (const [o, h] of [[a, j], [b, k]])
      if (held(o, h)) {
        const B = view(h).A;
        return { S: o.at.worn === h ? B : Math.min(skin(o.k) / 2, (o.at.back === h ? BACK : PALM) * B), R: gap(0) };
      }
    if (!things.still(k) || !things.still(j)) return null;
    const [u, v] = [view(k), view(j)],
      x = u.touch.get(j),
      y = v.touch.get(k);
    if (!x && !y) return null;
    if (Math.abs(u.A - v.A) < 1e-9) return x && (!y || x.S >= y.S) ? x : y;
    const [me, it, A] = u.A < v.A ? [x, y, u.A] : [y, x, v.A];
    return me ?? { S: Math.min(it.S, A / 2), R: it.R };
  };
  // 그것에 닿은 것들 [{ k, S 넓이, R 틈이 막는 만큼 }]
  const of = (k) => {
    const o = things.of(k),
      h = o.at.worn ?? o.at.back ?? o.at.hand?.[0],
      ks = h !== undefined ? (o.at.hand ?? [h]) : [...(things.still(k) ? view(k).ks : []), ...(bodies.of(k) ? things.kept(k).filter((x) => x.at.worn !== undefined || x.at.back !== undefined || x.at.hand).map((x) => x.k) : [])];
    return [...new Set(ks)]
      .sort((a, b) => a - b)
      .flatMap((j) => {
        const x = j !== k && things.of(j) ? pair(k, j) : null;
        return x ? [{ k: j, ...x }] : [];
      });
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
  const bare = (k) => (things.still(k) ? view(k).open.reduce((s, x) => s + x.S, 0) : Math.max(0, skin(k) - of(k).reduce((s, x) => s + x.S, 0)));
  return { of, view, bare, half, far, share, gap };
};
