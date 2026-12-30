// 발과 땅. 디딘 겉이 버티는 만큼만 걷고 밀고 끌고 당기며, 그보다 세면 발이 밀린다. 얼음판이든 젖은 널이든 묻지 않는다: 문질림(0-kernel/rub.js) × 누르는 무게다
// 몸 하나가 밀렸거나 기운 데에 있으면 어디까지 미끄러져 가나. 내리막은 끌고 문질림은 막는다. 멎거나, 막히거나, 디딜 데가 없어질 때까지. 맞아서 밀린 것도 젖은 비탈에 선 것도 이 셈 하나다
import { walks as pace, lean as tilt } from '../../0-kernel/rub.js';
const G = 9.8,
  /* 한 걸음의 때(초) · 끝까지 볼 때 */ DT = 0.05,
  LONG = 60,
  /* 이만큼 앞뒤의 높이로 기울기를 잰다(m). 발 하나 */ FOOT = 0.1,
  /* 턱과 비탈을 가르려고 바로 곁에서 한 번 더 잰다(m). 비탈은 어디서 재도 같고, 턱은 바로 곁이 편평하다 */ BESIDE = 0.001,
  /* 이보다 낮은 턱은 넘고, 이보다 깊으면 떨어진다(m) */ OVER = 0.2,
  DROP = 0.5;
export const make = ({ things, bodies, ground, floors, clear, grips, hard, afloat, currents, time }) => {
  // 딛고 있는 것 { y, k }. k 0 은 땅. 없으면 null
  const under = (k, p) => floors(p[0], p[2], k).find((s) => !s.slight && s.y <= p[1] + OVER) ?? null;
  // 그 겉의 기울기. 땅은 칸마다 한 높이라 딛은 칸과 그 이웃으로 잰다: 턱의 옆면에는 아무도 안 선다
  const lean = (k, p, s) => {
    if (!s.k) return tilt(ground.y, ...ground.midOf(ground.cellOf(p[0], p[2])), ground.C);
    const y = (x, z) => floors(x, z, k).find((f) => f.k === s.k)?.y,
      by = (l) => tilt(y, p[0], p[2], l, s.y),
      up = by(FOOT);
    if (!up[0] && !up[1]) return up;
    /* 딛은 것이 바로 곁까지 편평한데 한 뼘 옆이 높거나 낮으면 턱이다. 발은 편평한 데를 딛고 있다 */ const at = by(BESIDE);
    return up.map((v, i) => (Math.abs(at[i]) < Math.abs(v) - 1e-9 ? at[i] : v));
  };
  // p 에 디딘 몸을 물과 바람이 미는 힘 [x, y, z](N). 물이 받치는 만큼은 위로 든다. 바람은 지금 있는 데의 것이라 그 초에 한 번만 센다
  const AIRS = new WeakMap(),
    sum = (L) => L.reduce((s, [, F]) => s.map((v, i) => v + F[i]), [0, 0, 0]),
    flows = (k, p) => {
      const t = time.now(),
        o = things.of(k);
      let a = AIRS.get(o);
      if (a?.t !== t) AIRS.set(o, (a = { t, F: sum(currents(k, undefined, { gust: 1 }).filter((x) => !x[2])) }));
      const W = (ground.level(p[0], p[2]) ?? -Infinity) > p[1] ? sum(currents(k, 0, { at: { p, q: things.at(k, t).q } })) : [0, 0, 0];
      return a.F.map((v, i) => v + W[i]);
    };
  // 발끝을 박아 밑을 편평하게 딛는 몫 0 ~ 1. 제 무게를 발끝에 모아 디디면 발과 밑이 함께 눌리고, 저마다 무른 만큼 눌린다(모서리로 누르면 눌린 깊이는 힘 ÷ 단단함). 밑이 눌린 몫만큼은 발이 제 디딜 턱을 찍은 것이라 비탈이 아니다. 온몸을 대고 누운 몸은 무게가 퍼져 아무것도 안 찍는다
  const treads = (k, s, p) => (bodies.of(k)?.alive && ['stand', 'crawl'].includes(things.pose(k)) ? ((a) => a / (a + hard(s.k, p)))(hard(k)) : 0);
  // p 에 디딘 발 { k 딛는 것, mu 문질림, N 땅을 누르는 힘, up 기울기 [x, z], F 물과 바람이 미는 힘 }. 미는 힘은 그만큼 기운 것과 같다. 떠 있거나 발이 안 닿으면 null. kg 발에 실린 무게
  const foot = (k, p = things.at(k, time.now()).p, kg = things.load(k)) => {
    const s = under(k, p);
    if (!s || s.y < p[1] - OVER || afloat(k, p)) return null;
    const F = flows(k, p),
      N = Math.max(1e-6, G * kg - F[1]),
      flat = treads(k, s, p);
    return { k: s.k, mu: grips(k, s.k, p), N, F, up: lean(k, p, s).map((v, i) => v * (1 - flat) - F[2 * i] / N) };
  };
  // 이 몸이 저쪽에 힘 F [x, y, z](N)를 주려 할 때 발이 버티는 몫 0 ~ 1. 되받는 힘과 비탈이 끄는 힘을 문질림이 함께 버틴다. 위로 밀면 발이 더 눌리고, 내리누르면 제 무게까지다
  const bears = (k, F) => {
    const p = things.at(k, time.now()).p,
      f = foot(k, p);
    /* 뜬 몸은 버틸 데가 없고, 남이 든 몸은 든 이가 버틴다 */ if (!f) return afloat(k, p) ? 0 : 1;
    const N = f.N,
      holds = (s) => ((n, x, z) => n >= 0 && Math.sqrt(x * x + z * z) <= f.mu * n + 1e-9)(N + s * F[1], s * F[0] + f.up[0] * N, s * F[2] + f.up[1] * N);
    if (holds(1)) return 1;
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 30; i++) ((m) => (holds(m) ? (lo = m) : (hi = m)))((lo + hi) / 2);
    return lo;
  };
  // 옆으로 버티는 가장 큰 힘(N). kg 발에 실린 무게
  const braces = (k, kg = things.load(k)) => {
    const p = things.at(k, time.now()).p,
      f = foot(k, p, kg);
    return f ? Math.max(0, f.mu - Math.sqrt(f.up[0] * f.up[0] + f.up[1] * f.up[1])) * f.N : afloat(k, p) ? 0 : Infinity;
  };
  // p 를 디디고 q 쪽으로 낼 수 있는 빠르기(m/s). 발이 땅을 미는 만큼만 나아가고, 내리막은 거들고 오르막은 깎는다. 옆으로 기운 만큼은 버티는 데 쓴다. 헤엄치는 데는 묻지 않는다
  const walks = (k, p, q) => {
    const f = foot(k, p);
    return f ? pace(f.mu, f.up, q[0] - p[0], q[2] - p[2]) : Infinity;
  };
  // 서 있지 못하고 미끄러지나. 돌려주는 것 { blown 물이나 바람에 밀려서인가 }. 버티면 null
  const slips = (k) => {
    const f = foot(k),
      over = (x, z) => Math.sqrt(x * x + z * z) > f.mu;
    return f && over(...f.up) ? { blown: !over(f.up[0] + f.F[0] / f.N, f.up[1] + f.F[2] / f.N) } : null;
  };
  // 멈춘 데서 d(m)를 달려 발이 낼 수 있는 가장 큰 빠르기(m/s)
  const gains = (k, d) => Math.sqrt((2 * braces(k) * Math.max(0, d)) / things.load(k));
  // 몸 o 의 겉에서 p 까지(m). 속이면 0보다 작다
  const gap = (o, p, t) => Math.min(...things.boxes(o, t).map((b) => Math.max(...[b.u, b.v, b.w].map((a, i) => Math.abs(a.reduce((s, x, j) => s + x * (p[j] - b.c[j]), 0)) - b.h[i]))));
  // v 처음 빠르기 [x, z](m/s), p 떠나는 데. 돌려주는 것 { p 멎은 데, base 거기서 딛는 것(0 땅, null 디딜 데가 없다) }
  const to = (k, v = [0, 0], p = things.at(k, time.now()).p) => {
    const t = time.now();
    let [x, z] = v,
      s = under(k, p),
      seen = p;
    for (let n = 0; s && n < LONG / DT; n++) {
      const [a, b] = lean(k, p, s),
        up = Math.sqrt(a * a + b * b),
        mu = grips(k, s.k, p),
        c = G / (1 + up * up),
        V = Math.sqrt(x * x + z * z);
      /* 선 것은 기울기가 문질림을 넘어야 움직이고, 가던 것은 문질림이 가는 쪽을 거스른다 */ if (V < 1e-6 && up <= mu) break;
      const [ux, uz] = V < 1e-6 ? [-a / up, -b / up] : [x / V, z / V],
        drag = Math.min(mu * c * DT, V < 1e-6 ? Infinity : V + Math.max(0, -(a * ux + b * uz) * c * DT));
      x += -a * c * DT - ux * drag;
      z += -b * c * DT - uz * drag;
      if (up <= mu && Math.sqrt(x * x + z * z) < mu * c * DT) break;
      const q = [p[0] + x * DT, p[1], p[2] + z * DT];
      if (Math.abs(q[0] - seen[0]) + Math.abs(q[2] - seen[2]) > 0.1) {
        if (!clear([seen[0], seen[1] + 0.9, seen[2]], [q[0], q[1] + 0.9, q[2]]) || things.near(q, 0.1, t).some((o) => o.k !== k && bodies.of(o.k) && /* 곁에 있던 몸에서 멀어지는 것은 안 막는다 */ gap(o.k, q, t) < gap(o.k, seen, t))) break;
        seen = q;
      }
      const f = under(k, q);
      if (!f || f.y < p[1] - DROP) return { p: q, base: null };
      s = f;
      p = [q[0], f.y, q[2]];
      /* 깊은 물에 들면 거기서부터는 물의 일이다 */ if (afloat(k, p)) break;
    }
    return { p, base: s ? s.k : null };
  };
  return { to, slips, bears, braces, gains, walks, foot };
};
