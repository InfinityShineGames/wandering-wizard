// 발과 땅. 디딘 겉이 버티는 만큼만 걷고 밀고 끌고 당기며, 그보다 세면 발이 밀린다. 얼음판이든 젖은 널이든 묻지 않는다: 문질림(0-kernel/rub.js) × 누르는 무게다
// 몸 하나가 밀렸거나 기운 데에 있으면 어디까지 미끄러져 가나. 내리막은 끌고 문질림은 막는다. 멎거나, 막히거나, 디딜 데가 없어질 때까지. 맞아서 밀린 것도 젖은 비탈에 선 것도 이 셈 하나다
const G = 9.8,
  /* 한 걸음의 때(초) · 끝까지 볼 때 */ DT = 0.05,
  LONG = 60,
  /* 이만큼 앞뒤의 높이로 기울기를 잰다(m). 발 하나 */ FOOT = 0.1,
  /* 이보다 낮은 턱은 넘고, 이보다 깊으면 떨어진다(m) */ OVER = 0.2,
  DROP = 0.5,
  /* 1m/s 로 걷는 데 드는 문질림. 발은 보폭만큼 비스듬히 땅을 밀고 보폭은 빠르기의 제곱근을 따른다. 어른의 여느 걸음(1.3m/s)이 쓰는 문질림의 가운데가 0.19였다(PMC4487864). 제곱근은 잠정 */ GAIT = 0.17;
export const make = ({ things, bodies, ground, floors, clear, grips, afloat, draft, time }) => {
  // 딛고 있는 것 { y, k }. k 0 은 땅. 없으면 null
  const under = (k, p) => floors(p[0], p[2], k).find((s) => !s.slight && s.y <= p[1] + OVER) ?? null;
  // 그 겉의 기울기 [x 로 1m 에 오르는 높이, z 로]. 턱의 가장자리에 걸치면 덜 기운 쪽을 딛는다. 땅은 칸마다 한 높이라 딛은 칸과 그 이웃으로 잰다: 턱의 옆면에는 아무도 안 선다
  const lean = (k, p, s) => {
    const c = s.k ? null : ground.midOf(ground.cellOf(p[0], p[2])),
      [x, z] = c ?? [p[0], p[2]],
      l = c ? ground.C : FOOT,
      y = (x, z) => (c ? ground.y(x, z) : floors(x, z, k).find((f) => f.k === s.k)?.y),
      h = c ? ground.y(x, z) : s.y,
      one = (dx, dz) => {
        const L = [1, -1].flatMap((d) => ((v) => (v === undefined || v === null ? [] : [((v - h) * d) / l]))(y(x + dx * d, z + dz * d)));
        return L.length ? L.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a)) : 0;
      };
    return [one(l, 0), one(0, l)];
  };
  // p 에 디딘 발 { k 딛는 것, mu 문질림, up 기울기 [x, z] }. 떠 있거나 발이 안 닿으면 null
  const foot = (k, p = things.at(k, time.now()).p) => {
    const s = under(k, p);
    return !s || s.y < p[1] - OVER || afloat(k, p) ? null : { k: s.k, mu: grips(k, s.k, p), up: lean(k, p, s) };
  };
  // 발이 땅을 누르는 힘(N). 물에 잠긴 만큼은 물이 받친다
  const weighs = (k, kg, p) => 9.8 * kg * (1 - Math.min(1, Math.max(0, (ground.level(p[0], p[2]) ?? -1e9) - p[1]) / (draft(k) ?? Infinity)));
  // 이 몸이 저쪽에 힘 F [x, y, z](N)를 주려 할 때 발이 버티는 몫 0 ~ 1. 되받는 힘과 비탈이 끄는 힘을 문질림이 함께 버틴다. 위로 밀면 발이 더 눌리고, 내리누르면 제 무게까지다
  const bears = (k, F) => {
    const p = things.at(k, time.now()).p,
      f = foot(k, p);
    /* 뜬 몸은 버틸 데가 없고, 남이 든 몸은 든 이가 버틴다 */ if (!f) return afloat(k, p) ? 0 : 1;
    const N = weighs(k, things.load(k), p),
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
      f = foot(k, p);
    return f ? Math.max(0, f.mu - Math.sqrt(f.up[0] * f.up[0] + f.up[1] * f.up[1])) * weighs(k, kg, p) : afloat(k, p) ? 0 : Infinity;
  };
  // p 를 디디고 q 쪽으로 낼 수 있는 빠르기(m/s). 발이 땅을 미는 만큼만 나아가고, 내리막은 거들고 오르막은 깎는다. 옆으로 기운 만큼은 버티는 데 쓴다. 헤엄치는 데는 묻지 않는다
  const walks = (k, p, q) => {
    const f = foot(k, p),
      x = q[0] - p[0],
      z = q[2] - p[2],
      n = Math.sqrt(x * x + z * z);
    if (!f || n < 1e-9) return Infinity;
    const up = (f.up[0] * x + f.up[1] * z) / n,
      side = (f.up[1] * x - f.up[0] * z) / n,
      free = Math.max(0, Math.sqrt(Math.max(0, f.mu * f.mu - side * side)) - up) / GAIT;
    return free * free;
  };
  // 서 있지 못하고 미끄러지나
  const slips = (k) => {
    const f = foot(k);
    return !!f && Math.sqrt(f.up[0] * f.up[0] + f.up[1] * f.up[1]) > f.mu;
  };
  // v 처음 빠르기 [x, z](m/s). 돌려주는 것 { p 멎은 데, base 거기서 딛는 것(0 땅, null 디딜 데가 없다) }
  const to = (k, v = [0, 0]) => {
    const t = time.now();
    let p = things.at(k, t).p,
      [x, z] = v,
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
        if (!clear([seen[0], seen[1] + 0.9, seen[2]], [q[0], q[1] + 0.9, q[2]]) || things.near(q, 0.1, t).some((o) => o.k !== k && bodies.of(o.k))) break;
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
  return { to, slips, bears, braces, walks, foot };
};
