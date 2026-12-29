// 떨어지고 넘어지고 구르고 미끄러지고 부딪히는 계산. 따로 정한 일이 아니라 이 계산 하나에서 함께 나온다. 이름도 사람도 모른다
// 아주 짧은 사이마다 몸을 옮겨 보고, 서로 파고든 만큼 되밀고, 그만큼 빠르기를 고친다(위치로 푸는 방법). 물건은 굳은 몸에 작은 공 여럿을 붙인 것이다. 같은 입력이면 늘 같은 결과가 나온다
// 식과 수는 옛 phys.js. 모양은 조각의 상자에서 나온다
import { grips, PLAIN } from './rub.js';
import { spin as rot } from './shape.js';
import { DRAG } from './strain.js';
const G = 9.81,
  O = [0, 0, 0],
  FR = 60,
  SUB = 8,
  H = 1 / FR / SUB,
  /* 다듬은 돌과 구운 그릇의 겉이 울퉁불퉁한 만큼(m). 이보다 나란하면 여러 데가 함께 받는다. 잠정 */ ROUGH = 0.001,
  /* 이보다 깊이 겹쳐 있으면 부딪힌 것이 아니라 처음부터 겹쳐 있던 것이다(m). 잠정 */ DEEP = 0.04,
  /* 이보다 느리면 멎은 것이다(m²/s²). 1초에 세 치 반 */ REST = 0.0012,
  sqrt = Math.sqrt,
  abs = Math.abs,
  cl = (x, a, b) => (x < a ? a : x > b ? b : x),
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  back = (q, v) => rot([-q[0], -q[1], -q[2], q[3]], v);
const norm = (q) => {
  const l = 1 / sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
  for (let i = 0; i < 4; i++) q[i] *= l;
};
const turn = (q, w, k) => {
  const x = w[0] * k,
    y = w[1] * k,
    z = w[2] * k,
    [a, b, c, d] = q;
  q[0] += 0.5 * (x * d + y * c - z * b);
  q[1] += 0.5 * (y * d + z * a - x * c);
  q[2] += 0.5 * (z * d + x * b - y * a);
  q[3] += 0.5 * (-x * a - y * b - z * c);
  norm(q);
};
// o 에서 q 로 sec 초에 돈 빠르기
const spun = (o, q, sec) => {
  const w = q[3] * o[3] + q[0] * o[0] + q[1] * o[1] + q[2] * o[2],
    k = (w < 0 ? -2 : 2) / sec;
  return [(q[0] * o[3] - q[3] * o[0] - q[1] * o[2] + q[2] * o[1]) * k, (q[1] * o[3] - q[3] * o[1] - q[2] * o[0] + q[0] * o[2]) * k, (q[2] * o[3] - q[3] * o[2] - q[0] * o[1] + q[1] * o[0]) * k];
};
// 상자의 귀가 둥근 만큼(m). 막대와 납작한 것은 그 반 두께이고, 덩이는 조금만 둥글다
const skin = (b) => {
  const [x, , z] = [...b.h].sort((p, q) => p - q);
  return b.round ? Math.min(b.h[0], b.h[1]) : x > 0.45 * z ? x * 0.3 : x;
};
// 상자 하나를 채우는 공들 [x, y, z, 반지름]. 둥근 막대는 줄지어, 납작한 원판은 가운데와 둘레에, 납작한 것은 아홉, 덩이는 여덟 귀와 가운데
const balls = (b) => {
  const at = (i, j, k, r) => [0, 1, 2].map((n) => b.c[n] + b.u[n] * i + b.v[n] * j + b.w[n] * k).concat(r);
  if (b.round && b.h[1] < b.h[0]) {
    const r = b.h[1],
      R = b.h[0] - r,
      D = R * 0.70711;
    return [[0, 0], [R, 0], [D, D], [0, R], [-D, D], [-R, 0], [-D, -D], [0, -R], [D, -D]].map(([i, k]) => at(i, 0, k, r));
  }
  if (b.round) {
    const r = b.h[0],
      l = Math.max(0, b.h[1] - r),
      n = l < 1e-6 ? 1 : Math.max(2, Math.min(7, Math.round(b.h[1] / r)));
    return Array.from({ length: n }, (_, i) => at(0, n > 1 ? l * ((2 * i) / (n - 1) - 1) : 0, 0, r));
  }
  const m = Math.min(...b.h),
    s = [...b.h].sort((x, y) => x - y);
  if (s[0] > 0.45 * s[2]) {
    const r = skin(b),
      L = [];
    for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) L.push(at(i * (b.h[0] - r), j * (b.h[1] - r), k * (b.h[2] - r), r));
    return L;
  }
  const f = (h) => (h <= m * 1.0001 ? [0] : h < 3 * m ? [-1, 1] : [-1, 0, 1]),
    L = [];
  for (const i of f(b.h[0])) for (const j of f(b.h[1])) for (const k of f(b.h[2])) L.push(at(i * (b.h[0] - m), j * (b.h[1] - m), k * (b.h[2] - m), m));
  return L;
};
const inverse = (I) => {
  const [a, b, c, d, e, f] = I /* xx yy zz xy xz yz */,
    A = b * c - f * f,
    B = e * f - d * c,
    C = d * f - b * e,
    D = 1 / (a * A + d * B + e * C);
  return [A * D, (a * c - e * e) * D, (a * b - d * d) * D, B * D, C * D, (d * e - a * f) * D];
};
const by = (I, v) => [I[0] * v[0] + I[3] * v[1] + I[4] * v[2], I[3] * v[0] + I[1] * v[1] + I[5] * v[2], I[4] * v[0] + I[5] * v[1] + I[2] * v[2]];
// 굳은 몸. boxes 는 제 자리에서 잰 상자들(m 은 그 상자의 무게 몫), p q 놓인 데
export const solid = ({ boxes, kg, p, q, v = [0, 0, 0], w = [0, 0, 0], rub = PLAIN, bounce = 0.1, roll = 0.6 }) => {
  const W = boxes.map((b) => b.m ?? 8 * b.h[0] * b.h[1] * b.h[2]),
    all = W.reduce((a, b) => a + b, 0) || 1,
    m = Math.max(0.005, kg),
    c = [0, 1, 2].map((i) => boxes.reduce((s, b, n) => s + b.c[i] * W[n], 0) / all),
    B = boxes.map((b) => ({ ...b, c: [b.c[0] - c[0], b.c[1] - c[1], b.c[2] - c[2]], r: skin(b), R: sqrt(dot(b.h, b.h)) })),
    I = [0, 0, 0, 0, 0, 0];
  B.forEach((b, n) => {
    const k = (m * W[n]) / all,
      e = b.h.map((h) => ((k * h * h) / 3)),
      r = dot(b.c, b.c),
      A = [b.u, b.v, b.w];
    [
      [0, 0],
      [1, 1],
      [2, 2],
      [0, 1],
      [0, 2],
      [1, 2],
    ].forEach(([i, j], x) => {
      /* 상자 하나의 도는 버팀 + 가운데에서 떨어진 만큼 */ let s = 0;
      A.forEach((a, y) => (s += a[i] * a[j] * (e[(y + 1) % 3] + e[(y + 2) % 3])));
      I[x] += s + k * ((i === j ? r : 0) - b.c[i] * b.c[j]);
    });
  });
  /* 가는 것도 조금은 돌기 싫어한다 */ for (let i = 0; i < 3; i++) I[i] += m * 1e-5;
  const o = rot(q, c),
    S = B.flatMap(balls);
  return { p: [p[0] + o[0], p[1] + o[1], p[2] + o[2]], q: [...q], v: [...v], w: [...w], c, B, S, im: 1 / m, m, I, iI: inverse(I), R: Math.max(...S.map((s) => sqrt(s[0] * s[0] + s[1] * s[1] + s[2] * s[2]) + s[3])), mu: rub, e: bounce, roll, still: 0, land: 0, on: new Set() };
};
// 점 p(세계)에 P(N·s)만큼 맞은 몸이 얻는 빠르기 { v, w }
export const struck = (b, p, P) => {
  const c = cross([p[0] - b.p[0], p[1] - b.p[1], p[2] - b.p[2]], P);
  return { v: P.map((x) => x * b.im), w: rot(b.q, by(b.iI, back(b.q, c))) };
};
// 굳은 몸의 놓인 데를 도로 제 자리의 점으로
export const placeOf = (b) => {
  const o = rot(b.q, b.c);
  return { p: [b.p[0] - o[0], b.p[1] - o[1], b.p[2] - o[2]], q: [...b.q] };
};
// B 움직이는 굳은 몸들(solid), S 멈춰 있는 것 [{ boxes 세계의 상자, rub, go [x, y, z] m/s(걷는 몸) }], y 땅의 높이, mud 땅의 겉(0-kernel/rub.js) 또는 그 자리의 것을 주는 (x, z)
// sea(x, z) 물낯의 높이나 null, run(x, z) 물이 흐르는 빠르기. 몸의 hull 은 물을 밀어내는 덩이들 [제 자리에서 잰 상자, m3 다 잠기면 밀어내는 물]
// T 이은 데 [{ a 몇째, b 몇째나 -1, pa 가운데에서 잰 점, pb 가운데에서 잰 점이나 세계의 점, to 멈춰 있는 것의 번호, turn 이만큼(N·m)까지는 비틀어도 안 돈다 }], sec 초
// 돌려주는 것 { quiet 모두 멎었나, rests 몸마다 멎었나, sec 흐른 초, hits [{ i 몇째, s 멈춰 있는 것의 몇째 | b 몸의 몇째 | g 땅 | w 물낯, p, n, J, v, many 나눠 닿은 데의 수(굳은 것은 셋이면 선다), at 그 가운데 한 점 }] }
export const flow = ({ B, S = [], y, sea, rho, run, mud = PLAIN, T = [], sec = 1, least = 0.2 }) => {
  const hits = new Map(),
    top = B.map((b) => 0.5 * b.m * dot(b.v, b.v) + b.m * G * b.p[1]) /* 지닌 힘보다 세게 때릴 수는 없다 */,
    R = S.map((s) => ({ ...s, box: s.boxes.map((b) => ({ ...b, r: sqrt(dot(b.h, b.h)) })) }));
  let time = 0;
  const gain = (b, r, n) => {
    const c = back(b.q, cross(r, n));
    return b.im + dot(c, by(b.iI, c));
  };
  const push = (b, r, n, l) => {
    for (let i = 0; i < 3; i++) b.p[i] += n[i] * l * b.im;
    turn(b.q, rot(b.q, by(b.iI, back(b.q, cross(r, n)))), l);
  };
  /* 처음부터 파묻혀 있던 만큼은 자리만 옮긴다. 옮긴 것은 빠르기가 되지 않는다 */ const ease = (b, r, n, l) => {
    push(b, r, n, l);
    for (let i = 0; i < 3; i++) b.o[i] += n[i] * l * b.im;
    turn(b.oq, rot(b.q, by(b.iI, back(b.q, cross(r, n)))), l);
  };
  const slid = (b, r) => {
    const o = rot(b.oq, back(b.q, r));
    return [b.p[0] + r[0] - b.o[0] - o[0], b.p[1] + r[1] - b.o[1] - o[1], b.p[2] + r[2] - b.o[2] - o[2]];
  };
  const note = (key, i, what, b, r, n, vn, w, many = 1, a = r) => {
    if (vn > -0.25) return;
    const J = Math.min((0.5 * vn * vn) / w, Math.max(0, top[i] - b.m * G * b.p[1])),
      h = hits.get(key);
    if (h && J <= h.J) return;
    hits.set(key, { i, ...what, p: [b.p[0] + r[0], b.p[1] + r[1], b.p[2] + r[2]], n: [...n], J, v: -vn, many, at: [b.p[0] + a[0], b.p[1] + a[1], b.p[2] + a[2]] });
  };
  // 얹힌 것들이 b 를 n 의 거꾸로 누르고 있는 만큼(N·s). 받쳐져 안 밀리는 몸은 위에서 받은 것을 받치는 데로 그대로 넘긴다. 닿은 데를 보는 차례에 안 달리게 앞 걸음의 것과 견주어 큰 쪽을 쓴다
  const pressed = (b, n) => Math.max(0, -dot(b.bore ?? O, n), -dot(b.bore0 ?? O, n));
  // 멈춰 있는 것에 닿았다. go 그것이 가는 빠르기
  const fixed = (b, r, n, d, mu, go, ground, share = 1, spent = b.rubbed) => {
    const w = gain(b, r, n),
      /* 이 짧은 동안 이미 되밀린 만큼은 다시 밀지 않는다. 처음 빠르기로 거듭 밀면 들어온 것보다 세게 튕겨 없던 힘이 생긴다 */ g0 = Math.max(0, -dot(slid(b, r), n) + (go ? dot(go, n) * H : 0)),
      l = Math.min(d, g0 * 1.02) / w,
      sunk = Math.min(d, 0.0015 + g0 * 1.5) / w - l;
    push(b, r, n, l);
    if (sunk > 0) {
      /* 처음부터 겹쳐 있던 것을 뗀다고 땅이나 딴것이 받치는 쪽으로 밀어 넣지는 않는다. 땅은 비키지 않는다 */ if (ground || !b.held.length) ease(b, r, n, sunk);
      else {
        const A = aim(b, r, n, 1);
        if (A.g > 0.05 * w) lay(b, A, sunk);
      }
    }
    const s = slid(b, r);
    if (go) for (let k = 0; k < 3; k++) s[k] -= go[k] * H;
    const k = dot(s, n),
      t = [s[0] - n[0] * k, s[1] - n[1] * k, s[2] - n[2] * k],
      tl = sqrt(dot(t, t));
    if (tl > 1e-9) {
      for (let j = 0; j < 3; j++) t[j] /= tl;
      /* 얹힌 것이 누르는 만큼은 이 짧은 동안 한 번만 문지른다. 닿은 데를 거듭 보아도 더 붙들지 않는다 */ const more = Math.max(0, pressed(b, n) - spent),
        m = Math.min(tl / gain(b, r, t), mu * (l + more));
      b.rubbed += Math.max(0, m / mu - l) / share;
      push(b, r, t, -m);
    }
    b.land = 1;
    hold(b, r, n);
  };
  // 몸 하나를 미는 것과 그 몸이 가는 것은 여섯 수로 적는다: n 세계에서 잰 쪽, w 몸에서 잰 비트는 쪽, t 그것이 몸을 돌리는 쪽
  // 도는 쪽을 몸에서 재는 까닭: 가는 막대는 제 축으로는 만 배나 쉽게 돈다. 세계에서 재어 두면 몸이 조금만 돌아도 축으로 돌던 것이 막대를 휘두르는 것으로 바뀌어 없던 힘이 생긴다
  const lever = (b, r, n) => {
    const w = back(b.q, cross(r, n));
    return { n, w, t: by(b.iI, w) };
  };
  // 두 쪽이 서로 얼마나 거드나. 저와 저의 것은 그쪽으로 얼마나 가볍게 밀리나
  const along = (b, x, y) => b.im * dot(x.n, y.n) + dot(x.w, y.t),
    mix = (x, y, k) => ({ n: x.n.map((v, i) => v + y.n[i] * k), w: x.w.map((v, i) => v + y.w[i] * k), t: x.t.map((v, i) => v + y.t[i] * k) });
  const shift = (b, x, l) => {
    for (let i = 0; i < 3; i++) b.p[i] += x.n[i] * b.im * l;
    turn(b.q, rot(b.q, x.t), l);
  };
  const lay = (b, x, l) => {
    const t = rot(b.q, x.t);
    for (let i = 0; i < 3; i++) {
      b.p[i] += x.n[i] * b.im * l;
      b.o[i] += x.n[i] * b.im * l;
    }
    turn(b.q, t, l);
    turn(b.oq, t, l);
  };
  // b 의 r 을 n 쪽으로 밀 때 정말 움직이는 쪽. 벌써 무엇이 받치고 있는 데는 그리로 밀리지 않고, 미는 힘이 받치는 데로 곧장 간다
  // 받치는 데로 가던 것은 먼저 거기서 멎는다. 받치는 힘은 일을 하지 않으므로 이것은 지닌 힘을 줄이기만 한다
  // calm 이면 자리만 옮기는 것이라 가던 것을 묻지 않는다
  const aim = (b, r, n, calm) => {
    let x = lever(b, r, n);
    const L = b.held.map((h) => ({ h, c: along(b, x, h) })).filter((o) => o.c < -1e-9);
    if (!L.length) return { ...x, g: along(b, x, x) };
    if (L.length > 1) L.sort((p, q) => p.c - q.c);
    const go = [b.p[0] - b.o[0], b.p[1] - b.o[1], b.p[2] - b.o[2]],
      spin = back(b.q, spun(b.oq, b.q, 1)),
      E = [];
    let stop = null;
    const off = (y) => dot(go, y.n) + dot(spin, y.w) + (stop ? along(b, stop, y) : 0);
    for (const { h } of L) {
      /* 앞의 것이 받쳐서 이제 안 눌리는 데와 벌써 떨어지고 있는 데는 받치지 않는다 */ if (along(b, x, h) > -1e-9 || (!calm && off(h) > 1e-6)) continue;
      let y = h;
      for (const e of E) y = mix(y, e, -along(b, y, e));
      const s = along(b, y, y);
      if (s < 1e-6 * along(b, h, h)) continue;
      const e = mix({ n: [0, 0, 0], w: [0, 0, 0], t: [0, 0, 0] }, y, 1 / sqrt(s));
      E.push(e);
      if (!calm) stop = mix(stop ?? { n: [0, 0, 0], w: [0, 0, 0], t: [0, 0, 0] }, e, -off(e));
      x = mix(x, e, -along(b, x, e));
    }
    if (stop) {
      shift(b, stop, 1);
      /* 받치는 데가 멎힌 만큼은 받치는 데를 누른 것이다 */ b.bore = (b.bore ?? O).map((v, i) => v - stop.n[i]);
    }
    return { ...x, g: along(b, x, x) };
  };
  // b 의 r 을 무엇이 n 쪽으로 받치고 있다. 저장하지 않고 짧은 사이마다 다시 모은다
  const bear = (b, n, l) => {
    b.bore = (b.bore ?? O).map((v, i) => v + n[i] * l);
  };
  const hold = (b, r, n) => {
    if (b.held.some((h) => dot(h.n, n) > 0.99 && abs(h.r[0] - r[0]) + abs(h.r[1] - r[1]) + abs(h.r[2] - r[2]) < 0.01)) return;
    b.held.push({ r, ...lever(b, r, n) });
  };
  const touch = (a, ra, b, rb, n, d, ia, ib) => {
    const no = [-n[0], -n[1], -n[2]],
      A = aim(a, ra, n),
      Z = aim(b, rb, no),
      wa = gain(a, ra, n),
      wb = gain(b, rb, n),
      all = Math.max(A.g + Z.g, 0.01 * (wa + wb)),
      va = cross(a.w, ra),
      vb = cross(b.w, rb),
      vn = (a.v[0] + va[0] - b.v[0] - vb[0]) * n[0] + (a.v[1] + va[1] - b.v[1] - vb[1]) * n[1] + (a.v[2] + va[2] - b.v[2] - vb[2]) * n[2],
      ga = slid(a, ra),
      gb = slid(b, rb),
      g0 = Math.max(0, -dot([ga[0] - gb[0], ga[1] - gb[1], ga[2] - gb[2]], n)),
      l = Math.min(d, g0 * 1.02) / all,
      sunk = Math.min(d, 0.0015 + g0 * 1.5) / all - l;
    if (vn < -0.12 && !(a.still > 9 && b.still > 9)) a.still = b.still = 0;
    note('b' + ia + ' ' + ib, ia, { b: ib }, a, ra, n, vn, wa + wb);
    /* 무엇이 무엇을 받치나 */ if (n[1] > 0.3) a.on.add(ib);
    if (n[1] < -0.3) b.on.add(ia);
    shift(a, A, l);
    shift(b, Z, l);
    if (sunk > 0) {
      lay(a, A, sunk);
      lay(b, Z, sunk);
    }
    /* 밀리지 않는 것에 닿은 데는 저도 받친다. 쌓인 것은 밑에서부터 차례로 받쳐진다. 받친 쪽은 민 만큼과 그 위에 얹힌 만큼을 받는다 */ const fa = 1 - Math.min(1, A.g / wa),
      fb = 1 - Math.min(1, Z.g / wb),
      over = l + fb * pressed(a, n) + fa * pressed(b, no),
      /* 얹힌 것이 누르는 만큼은 이 짧은 동안 한 번만 넘긴다. 닿은 데를 거듭 보아도 더 누르지 않는다 */ ma = Math.max(0, pressed(a, n) - a.passed),
      mb = Math.max(0, pressed(b, no) - b.passed);
    /* 받쳐져서 못 밀린 몫만큼 받치는 데로 넘어간다 */ bear(b, no, fb * (l + ma));
    bear(a, n, fa * (l + mb));
    a.passed += fb * ma;
    b.passed += fa * mb;
    if (Z.g < 0.05 * wb) hold(a, ra, n);
    if (A.g < 0.05 * wa) hold(b, rb, no);
    const sa = slid(a, ra),
      sb = slid(b, rb),
      t = [sa[0] - sb[0], sa[1] - sb[1], sa[2] - sb[2]],
      c = dot(t, n);
    for (let j = 0; j < 3; j++) t[j] -= n[j] * c;
    const tl = sqrt(dot(t, t));
    if (tl > 1e-9) {
      for (let j = 0; j < 3; j++) t[j] /= tl;
      const m = Math.min(tl / (gain(a, ra, t) + gain(b, rb, t)), grips(a.mu, b.mu) * over);
      push(a, ra, t, -m);
      push(b, rb, t, m);
    }
    a.met = b.met = 1;
    a.land = Math.max(a.land, 0.6);
    b.land = Math.max(b.land, 0.6);
  };
  // 공 하나와 상자 하나. x y z 는 상자 가운데에서 잰 공의 가운데. 닿았으면 { n 상자에서 공으로, d 파고든 만큼 }
  const meet = (o, x, y, z, r) => {
    const a = x * o.u[0] + y * o.u[1] + z * o.u[2],
      b = x * o.v[0] + y * o.v[1] + z * o.v[2],
      c = x * o.w[0] + y * o.w[1] + z * o.w[2],
      [ha, hb, hc] = o.h;
    if (abs(a) > ha + r || abs(b) > hb + r || abs(c) > hc + r) return null;
    const e = [a - cl(a, -ha, ha), b - cl(b, -hb, hb), c - cl(c, -hc, hc)],
      l2 = dot(e, e);
    let n, d;
    if (l2 > 1e-12) {
      if (l2 >= r * r) return null;
      const l = sqrt(l2);
      n = [e[0] / l, e[1] / l, e[2] / l];
      d = r - l;
    } else {
      const i = [ha - abs(a), hb - abs(b), hc - abs(c)],
        /* 위로 나갈 수 있으면 위로 */ up = [abs(o.u[1]), abs(o.v[1]), abs(o.w[1])],
        k = [0, 1, 2].reduce((m, j) => (i[j] - 0.05 * up[j] < i[m] - 0.05 * up[m] ? j : m), 0);
      n = [0, 0, 0];
      n[k] = [a, b, c][k] < 0 ? -1 : 1;
      d = i[k] + r;
    }
    return { n: [0, 1, 2].map((j) => n[0] * o.u[j] + n[1] * o.v[j] + n[2] * o.w[j]), d };
  };
  // 공은 귀와 끝에만 있어 그 사이로 가는 것이 빠져나간다. 상대와 가장 가까운 데에 공을 하나 더 둔다. 나란히 닿으면 닿은 데가 길므로 상대의 두 끝에서 저마다 찾는다. 덩이든 막대든 판이든 같다
  // B 제 상자(가운데에서 잰, r 귀가 둥근 만큼), o 상대의 상자, c 몸의 가운데에서 잰 상대의 가운데(몸의 쪽으로 돌린), A 몸의 쪽으로 돌린 상대의 축. 돌려주는 것 [[x, y, z, 반지름], …]
  const nearest = (B, o, c, A) => {
    const r = B.r,
      X = [B.u, B.v, B.w],
      long = o.h[0] >= o.h[1] && o.h[0] >= o.h[2] ? 0 : o.h[1] >= o.h[2] ? 1 : 2,
      L = [];
    for (const side of [1, -1]) {
      let p = [0, 1, 2].map((j) => c[j] + A[long][j] * o.h[long] * side);
      for (let n = 0; n < 5; n++) {
        const d = [p[0] - B.c[0], p[1] - B.c[1], p[2] - B.c[2]],
          q = [...B.c];
        const V = X.map((x, i) => {
          const h = Math.max(0, B.h[i] - r);
          return cl(dot(d, x), -h, h);
        });
        /* 원판의 둘레는 둥글다 */ if (B.round && B.h[1] < B.h[0]) {
          const s = sqrt(V[0] * V[0] + V[2] * V[2]),
            h = B.h[0] - r;
          if (s > h) for (const i of [0, 2]) V[i] *= h / s;
        }
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) q[j] += X[i][j] * V[i];
        p = q;
        if (n === 4) break;
        const e = [q[0] - c[0], q[1] - c[1], q[2] - c[2]],
          z = [...c];
        for (let i = 0; i < 3; i++) {
          const v = cl(dot(e, A[i]), -o.h[i], o.h[i]);
          for (let j = 0; j < 3; j++) z[j] += A[i][j] * v;
        }
        p = z;
      }
      if (!L.length || abs(L[0][0] - p[0]) + abs(L[0][1] - p[1]) + abs(L[0][2] - p[2]) > 0.005) L.push([p[0], p[1], p[2], r]);
    }
    return L;
  };
  // 상자 o 와 그 가운데에서 d 만큼 떨어진 점의 거리의 제곱
  const apart = (o, d) => {
    const a = Math.max(0, abs(dot(d, o.u)) - o.h[0]),
      b = Math.max(0, abs(dot(d, o.v)) - o.h[1]),
      c = Math.max(0, abs(dot(d, o.w)) - o.h[2]);
    return a * a + b * b + c * c;
  };
  // 두 상자가 지금 닿을 수 없을 만큼 떨어졌나. 자리는 nearest 와 같다
  const clearOf = (B, o, c, A, more = 0) => {
    const x = B.c[0] - c[0],
      y = B.c[1] - c[1],
      z = B.c[2] - c[2];
    let n = 0;
    for (let i = 0; i < 3; i++) {
      const v = abs(x * A[i][0] + y * A[i][1] + z * A[i][2]) - o.h[i];
      if (v > 0) n += v * v;
    }
    return n > (B.R + more) * (B.R + more);
  };
  // 땅과 멈춰 있는 것에 닿은 데를 모두 찾아 함께 민다. 하나씩 차례로 밀면 먼저 민 귀가 몸을 돌려, 반듯이 떨어진 것도 쓰러진다
  const PASS = 3;
  // 닿은 데들이 받은 세기를 적는다. 넓게 닿은 것은 귀 하나가 아니라 닿은 데의 가운데로 받는다: 반듯이 떨어진 덩이는 온 무게로 친다
  // 어디가 함께 닿았나는 걸음이 어디서 끊겼는지가 아니라 겉이 얼마나 나란한지가 정한다: 가장 먼저 닿은 데보다 겉의 울퉁불퉁한 만큼(ROUGH) 안에 있는 데가, 가까울수록 많이, 함께 받는다. wide 는 그만큼 부풀려 다시 모은 것
  const strikes = (b, i, L, wide) => {
    const seen = new Set();
    for (const [, N, , , key, what, go] of L) {
      /* 묶인 데서 서로 눌리는 것은 이음이 받는 힘이지 부딪힌 것이 아니다 */ if (seen.has(key) || (what.s !== undefined && b.knot.includes(R[what.s].k))) continue;
      seen.add(key);
      const same = (x) => x[4] === key && dot(x[1], N) > 0.9,
        fast = (r) => dot(b.v, N) + dot(cross(b.w, r), N) - (go ? dot(go, N) : 0);
      if (!L.some((x) => same(x) && fast(x[0]) < -0.25)) continue;
      const P = wide().filter(same),
        top = Math.max(...P.map((x) => x[2])),
        W = P.map((x) => Math.max(0, 1 - (top - x[2]) / ROUGH)),
        all = W.reduce((s, w) => s + w, 0),
        r = [0, 1, 2].map((j) => P.reduce((s, x, m) => s + x[0][j] * W[m], 0) / all),
        off = (m) => W[m] * P[m][0].reduce((s, v, j) => s + (v - r[j]) * (v - r[j]), 0);
      note(key, i, what, b, r, N, fast(r), gain(b, r, N), Math.min(3, all), /* 넓게 닿은 것도 정말 닿는 데는 울퉁불퉁한 땅의 몇 점이고, 무게중심을 둘러싸려면 가장자리다 */ P[P.reduce((m, _, n) => (off(n) > off(m) + 1e-9 ? n : m), W.indexOf(1))][0]);
    }
  };
  const floor = (b, i) => {
    /* 이 사이에 가장 가까운 데의 공들 [공, 몇째, 상자] */ const more = [],
      by = b.by;
    for (const [j, o, near] of by) {
      const go = R[j].go,
        c = back(b.q, [o.c[0] + (go ? go[0] * time : 0) - b.p[0], o.c[1] + (go ? go[1] * time : 0) - b.p[1], o.c[2] + (go ? go[2] * time : 0) - b.p[2]]),
        A = [back(b.q, o.u), back(b.q, o.v), back(b.q, o.w)];
      for (const B of near) if (!clearOf(B, o, c, A, 0.02)) for (const s of nearest(B, o, c, A)) more.push([s, j, o]);
    }
    // 지금 닿은 데들 [닿은 점, 쪽, 파고든 만큼, 문질림, 무엇의, …]. grow 만큼 떨어진 것까지
    const contacts = (grow = 0) => {
      const L = [];
      for (const [s, j, o] of more) {
        const r = rot(b.q, s),
          go = R[j].go,
          h = meet(o, b.p[0] + r[0] - o.c[0] - (go ? go[0] * time : 0), b.p[1] + r[1] - o.c[1] - (go ? go[1] * time : 0), b.p[2] + r[2] - o.c[2] - (go ? go[2] * time : 0), s[3] + grow);
        if (h) L.push([[r[0] - h.n[0] * s[3], r[1] - h.n[1] * s[3], r[2] - h.n[2] * s[3]], h.n, Math.min(h.d - grow, 0.02), grips(R[j].rub ?? PLAIN, b.mu), 's' + i + ' ' + j, { s: j }, go]);
      }
      for (const s of b.S) {
        const r = rot(b.q, s),
          x = b.p[0] + r[0],
          py = b.p[1] + r[1],
          z = b.p[2] + r[2],
          g = y(x, z),
          put = (N, d, mu, key, what, go) => L.push([[r[0] - N[0] * s[3], r[1] - N[1] * s[3], r[2] - N[2] * s[3]], N, d, mu, key, what, go]);
        if (g !== null && py - s[3] < g + 0.001 + grow) {
          const e = 0.1,
            N = [((y(x - e, z) ?? g) - (y(x + e, z) ?? g)) / (2 * e), 1, ((y(x, z - e) ?? g) - (y(x, z + e) ?? g)) / (2 * e)],
            l = 1 / sqrt(dot(N, N));
          for (let j = 0; j < 3; j++) N[j] *= l;
          const d = (g - (py - s[3])) * N[1];
          /* 땅속에 박혀 있던 데는 흙을 가르며 나온다 */ if (d > -grow && !(b.sunk && d > s[3] * 2)) put(N, Math.min(d, 0.05), grips(typeof mud === 'function' ? mud(x, z) : mud, b.mu), 'g' + i, { g: 1 });
        }
        for (const [j, o] of by) {
            const go = R[j].go,
              cx = x - o.c[0] - (go ? go[0] * time : 0),
              cy = py - o.c[1] - (go ? go[1] * time : 0),
              cz = z - o.c[2] - (go ? go[2] * time : 0);
            if (cx * cx + cy * cy + cz * cz > (o.r + s[3] + grow) * (o.r + s[3] + grow)) continue;
            const h = meet(o, cx, cy, cz, s[3] + grow);
            if (h) put(h.n, Math.min(h.d - grow, 0.02), grips(R[j].rub ?? PLAIN, b.mu), 's' + i + ' ' + j, { s: j }, go);
          }
      }
      return L;
    };
    for (let n = 0; n < PASS; n++) {
      const L = contacts();
      if (!L.length) return;
      if (!n) strikes(b, i, L, () => contacts(ROUGH));
      for (const [r, N] of L) hold(b, r, N);
      if (L.length === 1) {
        const [r, N, d, mu, , what, go] = L[0];
        fixed(b, r, N, d, mu, go, what.g);
        return;
      }
      /* 같은 쪽으로 미는 것끼리 몫을 나눈다 */ const was = { p: [...b.p], q: [...b.q] },
        sum = { p: [0, 0, 0], q: [0, 0, 0, 0], o: [0, 0, 0], oq: [0, 0, 0, 0] },
        o0 = [...b.o],
        q0 = [...b.oq];
      const spent = b.rubbed;
      for (const [r, N, d, mu, , what, go] of L) {
        const k = L.reduce((c, x) => c + Math.max(0, dot(x[1], N)), 0);
        fixed(b, r, N, d, mu, go, what.g, k, spent);
        for (let j = 0; j < 3; j++) {
          sum.p[j] += (b.p[j] - was.p[j]) / k;
          sum.o[j] += (b.o[j] - o0[j]) / k;
        }
        for (let j = 0; j < 4; j++) {
          sum.q[j] += (b.q[j] - was.q[j]) / k;
          sum.oq[j] += (b.oq[j] - q0[j]) / k;
        }
        b.p = [...was.p];
        b.q = [...was.q];
        b.o = [...o0];
        b.oq = [...q0];
      }
      for (let j = 0; j < 3; j++) {
        b.p[j] += sum.p[j];
        b.o[j] += sum.o[j];
      }
      for (let j = 0; j < 4; j++) {
        b.q[j] += sum.q[j];
        b.oq[j] += sum.oq[j];
      }
      norm(b.q);
      norm(b.oq);
      /* 더 밀 것이 없으면 그만한다 */ if (abs(sum.p[0]) + abs(sum.p[1]) + abs(sum.p[2]) + abs(sum.q[0]) + abs(sum.q[1]) + abs(sum.q[2]) < 1e-7) return;
    }
  };
  // p 의 상자들 가운데 q 의 상자마다 이 60분의 1초에 닿을 만한 것 [[q 의 상자, [p 의 상자, …]], …]
  const close = (p, q) => {
    const more = 0.05 + (sqrt(dot(p.v, p.v)) + p.R * sqrt(dot(p.w, p.w)) + sqrt(dot(q.v, q.v)) + q.R * sqrt(dot(q.w, q.w))) / FR,
      C = p.B.map((x) => rot(p.q, x.c)),
      L = [];
    for (const o of q.B) {
      const c = rot(q.q, o.c),
        d = [p.p[0] - q.p[0] - c[0], p.p[1] - q.p[1] - c[1], p.p[2] - q.p[2] - c[2]],
        w = { u: rot(q.q, o.u), v: rot(q.q, o.v), w: rot(q.q, o.w), h: o.h },
        near = p.B.filter((x, n) => apart(w, [d[0] + C[n][0], d[1] + C[n][1], d[2] + C[n][2]]) < (x.R + more) * (x.R + more));
      if (near.length) L.push([o, near]);
    }
    return L;
  };
  const bump = (a, b, ia, ib, near) => {
    for (const [p, q, ip, iq, N] of [
      [a, b, ia, ib, near[0]],
      [b, a, ib, ia, near[1]],
    ]) {
      if (!N.length) continue;
      /* p 의 쪽에서 본 q 의 상자들 */ const c = back(p.q, [q.p[0] - p.p[0], q.p[1] - p.p[1], q.p[2] - p.p[2]]),
        L = [...p.S];
      for (const [o, M] of N) {
        const f = back(p.q, rot(q.q, o.c)),
          A = [back(p.q, rot(q.q, o.u)), back(p.q, rot(q.q, o.v)), back(p.q, rot(q.q, o.w))],
          g = [c[0] + f[0], c[1] + f[1], c[2] + f[2]];
        for (const B of M) if (!clearOf(B, o, g, A, 0.02)) L.push(...nearest(B, o, g, A));
      }
      for (const s of L) {
        const r = rot(p.q, s),
          d = [p.p[0] + r[0] - q.p[0], p.p[1] + r[1] - q.p[1], p.p[2] + r[2] - q.p[2]];
        if (dot(d, d) > (q.R + s[3]) * (q.R + s[3])) continue;
        const v = back(q.q, d);
        for (const [o] of N) {
          const h = meet(o, v[0] - o.c[0], v[1] - o.c[1], v[2] - o.c[2], s[3]);
          if (!h) continue;
          const n = rot(q.q, h.n),
            rp = [r[0] - n[0] * s[3], r[1] - n[1] * s[3], r[2] - n[2] * s[3]];
          touch(p, rp, q, [p.p[0] + rp[0] - q.p[0], p.p[1] + rp[1] - q.p[1], p.p[2] + rp[2] - q.p[2]], n, Math.min(h.d, 0.02), ip, iq);
        }
      }
    }
  };
  // 물은 잠긴 만큼 띄우고, 물보다 빠르거나 느린 만큼 붙든다. 긴 것은 토막마다 따로 받아 물낯에 눕는다
  const swim = (b) => {
    for (const { r, h, X, m3 } of b.wet) {
      const p = rot(b.q, r),
        A = X.map((x) => rot(b.q, x)),
        e = abs(A[0][1]) * h[0] + abs(A[1][1]) * h[1] + abs(A[2][1]) * h[2],
        deep = cl((b.sea - (b.p[1] + p[1] - e)) / (2 * e), 0, 1);
      if (!deep) continue;
      /* 처음 물낯에 닿은 때의 빠르기. 처음부터 물에 있던 것은 부딪힌 것이 아니다 */ if (b.wash === undefined) b.wash = time < H ? null : { v: sqrt(dot(b.v, b.v)), p: [b.p[0] + p[0], b.sea, b.p[2] + p[2]], J: 0 };
      const J = [0, b.rho * G * m3 * deep * H, 0],
        t = cross(b.w, p),
        u = [b.v[0] + t[0] - b.run[0], b.v[1] + t[1], b.v[2] + t[2] - b.run[1]],
        s = sqrt(dot(u, u));
      if (s > 1e-4) {
        const n = [u[0] / s, u[1] / s, u[2] / s],
          a = 4 * (abs(dot(n, A[0])) * h[1] * h[2] + abs(dot(n, A[1])) * h[0] * h[2] + abs(dot(n, A[2])) * h[0] * h[1]),
          k = Math.min(0.5 * b.rho * DRAG * a * s * s * deep * H, (0.5 * s) / gain(b, p, n));
        for (let i = 0; i < 3; i++) J[i] -= n[i] * k;
        /* 들어가는 동안 물이 앗아 간 세기 */ if (b.wash && deep < 1) b.wash.J += k * s;
      }
      /* 물낯에서 까딱이는 것은 물결을 일으켜 곧 잦아든다. 저절로 멎는 데 드는 만큼의 넷에 하나. 잠정 */ if (deep < 1) J[1] -= u[1] * Math.min(0.5 * b.rho * m3 * sqrt((G * deep) / (2 * e)) * H, 0.5 / gain(b, p, [0, 1, 0]));
      const w = rot(b.q, by(b.iI, back(b.q, cross(p, J))));
      for (let i = 0; i < 3; i++) {
        b.v[i] += J[i] * b.im;
        b.w[i] += w[i];
      }
      /* 물에 떠서 멎은 것도 멎은 것이다 */ b.land = Math.max(b.land, 0.05);
    }
  };
  // 긴 쪽은 둘로 나눈다
  const lumps = (b) =>
    b.hull.flatMap((x) => {
      const X = [x.u, x.v, x.w],
        m = Math.min(...x.h),
        n = x.h.map((h) => (h > 2 * m ? 2 : 1)),
        h = x.h.map((v, i) => v / n[i]),
        L = [];
      for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) {
        const at = [i, j, k].map((v, a) => (n[a] > 1 ? (2 * v - 1) * h[a] : 0));
        L.push({ r: [0, 1, 2].map((a) => x.c[a] - b.c[a] + X[0][a] * at[0] + X[1][a] * at[1] + X[2][a] * at[2]), h, X, m3: x.m3 / (n[0] * n[1] * n[2]) });
      }
      return L;
    });
  // 이은 데는 벌어지지 않고, 너비가 있어 버티는 만큼은 비틀어도 돌지 않는다
  /* 이음이 비트는 힘은 이 짧은 사이에 모두 더해 turn 까지다. 한 사이에 몇 번을 풀든 버티는 만큼은 한 번이다. T 더 비틀 만큼(N·m) → 버티는 데까지 자른 것 */ const holds = (t, T) => {
    const all = [0, 1, 2].map((i) => t.did[i] + T[i]),
      n = sqrt(dot(all, all)),
      s = n > t.turn ? t.turn / n : 1,
      F = all.map((x, i) => x * s - t.did[i]);
    t.did = all.map((x) => x * s);
    return F;
  };
  const tie = (t) => {
    if (t.turn && t.b < 0 && fast(t)) return;
    /* 다 맞았으면 그만한다 */ for (let i = t.turn && t.b >= 0 ? 6 : 1; i > 0 && hinge(t) > 1e-6; i--);
  };
  // 멈춰 있는 것에 이은 것은 돈 것과 벌어진 것을 한꺼번에 되돌린다. 거기 드는 비트는 힘을 이음이 버티지 못하면 0
  const fast = (t) => {
    const a = B[t.a],
      r = rot(a.oq, t.pa),
      d = [0, 1, 2].map((i) => t.pb[i] - a.p[i] - r[i]),
      w = spun(a.oq, a.q, 1),
      L = rot(a.q, by(a.I, back(a.q, w))),
      M = cross(r, d),
      T1 = [0, 1, 2].map((i) => (-L[i] - M[i] * a.m) / (H * H));
    const all = T1.map((x, i) => x + t.did[i]);
    if (dot(all, all) > t.turn * t.turn) return 0;
    t.did = all;
    /* 붙들려 멎은 것도 멎은 것이다 */ a.land = Math.max(a.land, 0.05);
    a.q = [...a.oq];
    for (let i = 0; i < 3; i++) a.p[i] += d[i];
    a.o = [...a.p];
    return 1;
  };
  const hinge = (t) => {
    const a = B[t.a],
      b = t.b >= 0 ? B[t.b] : null,
      ra = rot(a.q, t.pa),
      rb = b ? rot(b.q, t.pb) : null;
    /* 버티는 만큼을 넘으면 돌아간다 */ if (t.turn) {
      const wa = spun(a.oq, a.q, 1),
        wb = b ? spun(b.oq, b.q, 1) : [0, 0, 0],
        w = [wa[0] - wb[0], wa[1] - wb[1], wa[2] - wb[2]],
        s = sqrt(dot(w, w));
      if (s > 1e-9) {
        const n = [w[0] / s, w[1] / s, w[2] / s],
          bend = (o) => rot(o.q, by(o.iI, back(o.q, n))),
          A = bend(a),
          B1 = b ? bend(b) : [0, 0, 0],
          k = s / (dot(A, n) + dot(B1, n)),
          F = holds(t, n.map((x) => (-x * k) / (H * H)));
        turn(a.q, rot(a.q, by(a.iI, back(a.q, F))), H * H);
        if (b) turn(b.q, rot(b.q, by(b.iI, back(b.q, F))), -H * H);
      }
    }
    /* 이 사이에 벌어진 만큼은 이음이 당겨 막은 것이라 빠르기가 되고, 전부터 벌어져 있던 만큼은 자리만 맞춘다. 앞에서는 모두 빠르기가 되어, 닿은 데가 밀어 놓은 것을 이음이 당길 때마다 없던 힘이 생겼다 */ const pull = (d, most, move) => {
      const l = sqrt(dot(d, d));
      if (l < 1e-9) return 0;
      const n = [d[0] / l, d[1] / l, d[2] / l],
        k = Math.min(l, most) / (gain(a, ra, n) + (b ? gain(b, rb, n) : 0));
      move(a, ra, n, -k);
      if (b) move(b, rb, n, k);
      return l;
    };
    /* 멎을 수 있는 것에 이은 것도 멎을 수 있다 */ const on = b ? Math.max(a.land, b.land) : 1;
    if (on) for (const x of b ? [a, b] : [a]) x.land = Math.max(x.land, 0.05);
    const sa = slid(a, ra),
      sb = b ? slid(b, rb) : [0, 0, 0];
    const one = pull([sa[0] - sb[0], sa[1] - sb[1], sa[2] - sb[2]], 1, push);
    const qa = rot(a.q, t.pa),
      qb = b ? rot(b.q, t.pb) : null,
      pb = b ? [b.p[0] + qb[0], b.p[1] + qb[1], b.p[2] + qb[2]] : t.pb;
    return Math.max(one, pull([a.p[0] + qa[0] - pb[0], a.p[1] + qa[1] - pb[1], a.p[2] + qa[2] - pb[2]], 0.02, ease));
  };
  // 이 몸이 그 상자 속에 얼마나 들어가 있나(m). 귀만이 아니라 그 상자에 가장 가까운 데도 본다: 상판 한가운데로 솟은 것은 귀에 안 걸린다
  const inside = (b, o) => {
    const c = back(b.q, [o.c[0] - b.p[0], o.c[1] - b.p[1], o.c[2] - b.p[2]]),
      A = [back(b.q, o.u), back(b.q, o.v), back(b.q, o.w)];
    return Math.max(0, ...[...b.S, ...b.B.flatMap((x) => nearest(x, o, c, A))].map((s) => {
      const r = rot(b.q, s);
      return meet(o, b.p[0] + r[0] - o.c[0], b.p[1] + r[1] - o.c[1], b.p[2] + r[2] - o.c[2], s[3])?.d ?? 0;
    }));
  };
  for (const [i, b] of B.entries()) {
    b.o = [...b.p];
    b.oq = [...b.q];
    b.knot = T.flatMap((t) => (t.a === i && t.b < 0 && t.to ? [t.to] : []));
    /* 산 몸이나 부드러운 것과 처음부터 겹쳐 있으면 그것이 비켜 준다. 서로 떨어질 때까지 밀지 않는다 */ /* 끼워 맞춘 것도 처음부터 겹쳐 있다. 이음이 붙드는 것을 겉이 밀어내지 않는다 */ b.not = R.map((s) => (s.gives || b.gives || b.knot.includes(s.k)) && s.box.some((o) => inside(b, o) > (b.knot.includes(s.k) ? 0.002 : DEEP / 2)));
  }
  const mixed = new Set();
  B.forEach((a, i) =>
    B.forEach((b, j) => {
      if (i === j || !(a.gives || b.gives)) return;
      if (b.B.some((o) => inside(a, { ...o, c: rot(b.q, o.c).map((v, n) => v + b.p[n]), u: rot(b.q, o.u), v: rot(b.q, o.v), w: rot(b.q, o.w) }) > DEEP / 2)) mixed.add(Math.min(i, j) * 1000 + Math.max(i, j));
    }),
  );
  let quiet = 0;
  while (time < sec - 1e-9) {
    /* 이 60분의 1초 동안 닿을 만한 것만 추린다 */ for (const b of B) {
      b.was = [...b.p];
      b.turned = [...b.q];
      const m = b.R + 0.05 + (sqrt(dot(b.v, b.v)) + b.R * sqrt(dot(b.w, b.w))) / FR;
      b.sea = b.hull && sea ? sea(b.p[0], b.p[2]) : null;
      if (b.sea === null || b.p[1] - m > b.sea) b.sea = null;
      else {
        b.wet ??= lumps(b);
        b.rho = rho?.(b.p[0], b.p[2]) ?? 1000 /* 재는 이가 안 알려 주면 맹물 */;
        b.run = run ? run(b.p[0], b.p[2]) : [0, 0];
      }
      /* [몇째, 상자, 제 상자들 가운데 거기 닿을 만한 것] */ b.by = [];
      const C = b.B.map((x) => rot(b.q, x.c));
      R.forEach((s, j) => {
        if (b.not[j]) return;
        const g = s.go;
        for (const o of s.box) {
          const d = [b.p[0] - o.c[0] - (g ? g[0] * time : 0), b.p[1] - o.c[1] - (g ? g[1] * time : 0), b.p[2] - o.c[2] - (g ? g[2] * time : 0)];
          if (dot(d, d) > (o.r + m) * (o.r + m) || apart(o, d) > m * m) continue;
          const near = b.B.filter((x, n) => apart(o, [d[0] + C[n][0], d[1] + C[n][1], d[2] + C[n][2]]) < (x.R + m - b.R) * (x.R + m - b.R));
          if (near.length) b.by.push([j, o, near]);
        }
      });
    }
    const pair = [];
    for (let i = 0; i < B.length; i++)
      for (let j = i + 1; j < B.length; j++) {
        const d = [B[i].p[0] - B[j].p[0], B[i].p[1] - B[j].p[1], B[i].p[2] - B[j].p[2]],
          k = B[i].R + B[j].R + 0.08;
        /* 이어진 둘은 서로 밀어내지 않는다: 끼워 맞춘 것은 처음부터 겹쳐 있다 */ if (dot(d, d) < k * k && !mixed.has(i * 1000 + j) && !T.some((t) => (t.a === i && t.b === j) || (t.a === j && t.b === i))) {
          const near = [close(B[i], B[j]), close(B[j], B[i])];
          if (near[0].length || near[1].length) pair.push([i, j, near]);
        }
      }
    pair.sort((x, z) => Math.min(B[x[0]].p[1], B[x[1]].p[1]) - Math.min(B[z[0]].p[1], B[z[1]].p[1]));
    /* 누가 누구를 받치나는 닿을 때마다 다시 적는다. 둘 다 멎은 사이는 앞의 것이 그대로다 */ const both = new Set(pair.filter(([i, j]) => B[i].still > 12 && B[j].still > 12).flatMap(([i, j]) => [i * 1000 + j, j * 1000 + i]));
    B.forEach((b, i) => (b.on = new Set([...b.on].filter((j) => both.has(i * 1000 + j)))));
    for (let s = 0; s < SUB; s++) {
      /* 멎어 있는 것은 60분의 1초마다 한 번만 받쳐지는지 본다. 저를 받친 것이 깨어 있으면 저도 깨어 제 무게로 누른다 */ for (const b of B) b.idle = s > 0 && b.still > 12 && b.land > 0 && !b.push?.length;
      for (let woke = true; woke; ) {
        woke = false;
        for (const b of B) if (b.idle && [...b.on].some((j) => !B[j].idle)) woke = !(b.idle = false);
      }
      for (const b of B) {
        b.o = [...b.p];
        b.oq = [...b.q];
        b.bore0 = b.bore;
        b.bore = O;
        b.rubbed = 0;
        b.passed = 0;
        if (b.idle) continue;
        b.v[1] -= G * H;
        /* 바람과 물이 미는 힘 */ if (b.f) for (let i = 0; i < 3; i++) b.v[i] += b.f[i] * b.im * H;
        /* 손이 미는 힘 { r 몸에서 잰 점, F, v 이보다 빨리 가면 손이 못 따라간다 } */ for (const h of b.push ?? []) {
          const l = sqrt(dot(h.F, h.F));
          if (!l) continue;
          /* 가벼운 것은 다 밀기 앞에 손만큼 빨라진다. 거기까지만 민다 */ const f = cl((h.v - dot(b.v, h.F) / l) / (l * b.im * H), 0, 1);
          if (!f) continue;
          const s = struck(b, rot(b.q, h.r).map((x, i) => x + b.p[i]), h.F.map((x) => x * H * f));
          for (let i = 0; i < 3; i++) {
            b.v[i] += s.v[i];
            b.w[i] += s.w[i];
          }
        }
        b.land = b.met = 0;
        b.held = [];
        if (b.sea !== null) swim(b);
        for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * H;
        turn(b.q, b.w, H);
      }
      for (const t of T) {
        t.did = [0, 0, 0];
        tie(t);
      }
      for (const [i, b] of B.entries()) if (!b.idle) floor(b, i);
      for (const [i, j, near] of pair) if (!(B[i].idle && B[j].idle)) bump(B[i], B[j], i, j, near);
      if (T.length) for (let i = T.length - 1; i >= 0; i--) tie(T[i]);
      /* 다른 것에 밀린 것은 받치는 데를 다시 본다 */ if (pair.length || T.length) for (const [i, b] of B.entries()) if (!b.idle && (b.met || T.length)) floor(b, i);
      for (const b of B) {
        if (b.still > 9 && b.land && !b.push?.length) {
          b.p = [...b.o];
          b.q = [...b.oq];
          b.v = [0, 0, 0];
          b.w = [0, 0, 0];
          continue;
        }
        const vy = b.v[1];
        for (let i = 0; i < 3; i++) b.v[i] = (b.p[i] - b.o[i]) / H;
        b.w = spun(b.oq, b.q, H);
        if (b.land) {
          const dv = b.v[1] - vy;
          if (vy < -0.35 && dv > 0 && b.e) b.v[1] += -vy * b.e * cl(dv / -vy, 0, 1) * 0.5;
          const j = cl(1 - b.roll * b.land * H * 6, 0, 1);
          for (let i = 0; i < 3; i++) b.w[i] *= j;
        }
      }
      time += H;
    }
    for (const b of B) {
      /* 정말 옮겨 간 만큼으로 잰다: 눌려서 떨기만 하고 제자리인 것은 멎은 것이다. 가는 막대가 제자리에서 도르르 도는 것도 거의 멎은 것이다 */ const u = [0, 1, 2].map((i) => (b.p[i] - b.was[i]) * FR),
        w = back(b.q, spun(b.turned, b.q, 1 / FR)),
        e = dot(u, u) + (3 * dot(w, by(b.I, w))) / b.m;
      b.still = e < REST && b.land ? b.still + 1 : 0;
      /* 깔린 것이 조금씩 밀려나는 것은 공으로 굴리는 셈의 어긋남이다. 느리게 넘어가는 것은 갈수록 빨라지지만, 이것은 빨라지지 않는다 */ if (e > 0.01 || !b.land) b.slow = 0;
      else if (!b.slow) [b.slow, b.at0] = [1, e];
      else if (++b.slow > 40 && e <= b.at0) b.still = Math.max(b.still, 13);
      if (b.still > 8)
        for (let i = 0; i < 3; i++) {
          b.v[i] *= 0.8;
          b.w[i] *= 0.7;
        }
    }
    if (time > (B.some((b) => b.push?.length) ? 0.5 : least) && B.every((b) => b.still > 12)) {
      quiet = 1;
      break;
    }
  }
  B.forEach((b, i) => b.wash?.v > 0.25 && hits.set('w' + i, { i, w: 1, p: b.wash.p, n: [0, 1, 0], J: b.wash.J, v: b.wash.v, many: 1 }));
  /* 하나가 아직 떨고 있어도, 저도 저를 받치는 것도 저와 이어진 것도 멎었으면 그것은 멎은 것이다 */ const rests = B.map((b) => quiet > 0 || (b.still > 12 && b.land > 0 && !b.push?.length));
  for (let more = !quiet; more; ) {
    more = false;
    B.forEach((b, i) => {
      if (!rests[i] || !([...b.on].some((j) => !rests[j]) || T.some((t) => (t.a === i && t.b >= 0 && !rests[t.b]) || (t.b === i && !rests[t.a])))) return;
      rests[i] = false;
      more = true;
    });
  }
  return { quiet, rests, sec: time, hits: [...hits.values()].filter((h) => h.J > 0.01) };
};
