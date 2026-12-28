// 몸 하나가 밀렸거나 기운 데에 있으면 어디까지 미끄러져 가나. 내리막은 끌고 문질림은 막는다. 멎거나, 막히거나, 디딜 데가 없어질 때까지. 맞아서 밀린 것도 젖은 비탈에 선 것도 이 셈 하나다
const G = 9.8,
  /* 한 걸음의 때(초) · 끝까지 볼 때 */ DT = 0.05,
  LONG = 60,
  /* 이만큼 앞뒤의 높이로 기울기를 잰다(m). 발 하나 */ FOOT = 0.1,
  /* 이보다 낮은 턱은 넘고, 이보다 깊으면 떨어진다(m) */ OVER = 0.2,
  DROP = 0.5;
export const make = ({ things, bodies, ground, floors, clear, grips, afloat, time }) => {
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
  // 서 있지 못하고 미끄러지나
  const slips = (k) => {
    const p = things.at(k, time.now()).p,
      s = under(k, p);
    /* 떠 있거나 발이 안 닿으면 딛는 데가 없다 */ if (!s || s.y < p[1] - OVER || afloat(k, p)) return false;
    const [a, b] = lean(k, p, s);
    return Math.sqrt(a * a + b * b) > grips(k, s.k, p);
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
  return { to, slips };
};
