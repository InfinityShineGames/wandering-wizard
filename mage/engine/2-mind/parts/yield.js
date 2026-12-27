// 마주 오는 몸을 보고 비킨다. 비킬지, 어느 쪽으로 얼마나 비킬지는 저마다의 성미와 그 순간 본 것에서 나온다
import { press } from '../tools.js';
// 물러나서라도 비켜설 만한 거리(m) · 한 가지 일을 하는 동안 비켜 보는 수. 잠정
const BACK = 8,
  MENDS = 6,
  /* 앉은 사람이 일어나 비켜 줄 만큼 다가온 거리(m). 서 있는 사람은 앉은 사람을 돌아서 갈 줄 알므로, 이만큼 왔으면 돌아갈 데가 없는 것이다 */ CLOSE = 1;
export const make = (C, M, W) => {
  // 제 길을 가려는 만큼
  const firm = (m) => 0.6 * m.nature.성미 + Math.max(press(m.self.g.hunger), press(m.self.g.thirst)) / 100 + Math.min(0.4, m.self.load / 30);
  // 서 있는 데로 누가 온다. 그 사람 앞길에서 가장 가까운 데로 비켜선다. 문간이면 문간을 벗어난다
  const aside = (m, q, left) => {
    const /* 걷고 있으면 걷는 쪽, 막혀 섰으면 보고 선 쪽이 그 사람 앞길이다 */ v = q.v[0] || q.v[1] ? q.v : q.dir,
      n = v ? Math.sqrt(v[0] * v[0] + v[1] * v[1]) : 0;
    if (n < 0.1) return null;
    const u = [v[0] / n, v[1] / n],
      off = (d) =>
        W.off(m, d, (x, y, z) => {
          const a = x - q.p[0],
            b = z - q.p[2];
          /* 그 사람이 지나갈 줄에서 몸 둘만큼 떨어진 데. 등 뒤로 돌아가지는 않는다 */ return Math.abs(a * u[1] - b * u[0]) >= 0.5 && a * u[0] + b * u[1] > 0.2;
        }),
      /* 곁에 비켜설 데가 없으면 온 쪽으로 물러나 넓은 데서 비켜선다 */ P = off(1.4) ?? off(BACK);
    /* 앉아 있었으면 일어나 비켜서, 거기 다시 앉는다 */ if (P && m.self.pose === 'sit') {
      const s = W.start(m);
      return [...(s.off ? [{ act: { do: 'pose', pose: 'stand', at: s.off } }] : []), { act: { do: 'go', path: P, pace: 0.3 } }, { act: { do: 'pose', pose: 'sit' } }, ...left];
    }
    /* 비켜선 채 보내고 나서 하던 것을 잇는다. 얼마나 기다리나는 성미가 정한다. 그래서 둘 다 물러났어도 급한 쪽이 먼저 간다 */ return P && [{ act: { do: 'go', path: P, pace: 0.3 } }, { act: { do: 'rest' }, for: 3 + Math.round(9 * (1 - m.nature.성미)) }, ...left];
  };
  // 아직 안 지난 점들. 지금 있는 토막의 끝부터다
  const ahead = (P, p) => {
    let n = 0;
    for (let i = 1; i < P.length; i++) {
      const x = P[i][0] - P[i - 1][0],
        z = P[i][2] - P[i - 1][2],
        s = Math.max(0, Math.min(1, ((p[0] - P[i - 1][0]) * x + (p[2] - P[i - 1][2]) * z) / (x * x + z * z || 1))),
        a = P[i - 1][0] + x * s - p[0],
        b = P[i - 1][2] + z * s - p[2];
      if (a * a + b * b < 0.36) n = i;
    }
    return P.slice(n);
  };
  // 비켜 갈지. 급하거나 성미가 센 사람은 제 길을 가고, 아이와 짐 진 사람 앞에서는 물러난다
  const yields = (m) => {
    const q = m.movers.filter((o) => o.soon !== undefined).sort((a, b) => a.soon - b.soon)[0],
      /* 남은 차례. 하던 걸음은 벌써 지나온 데를 뺀다 */ left = (m.doing?.acts.slice(m.self.act?.i ?? 0) ?? []).map((o, i) => (i || o.act.do !== 'go' || !o.act.path ? o : { ...o, act: { ...o.act, path: ahead(o.act.path, m.self.p) } }));
    /* 몇 번을 비켜도 그대로면 그냥 제 길을 간다 */ if (!q || !left.length || (m.doing.mends ?? 0) > MENDS) return null;
    if (left[0].act.do === 'rest' && (m.self.pose === 'stand' || (m.self.pose === 'sit' && (q.p[0] - m.self.p[0]) * (q.p[0] - m.self.p[0]) + (q.p[2] - m.self.p[2]) * (q.p[2] - m.self.p[2]) < CLOSE * CLOSE))) return firm(m) > 0.75 ? null : aside(m, q, left);
    if (left[0].act.do !== 'go') return null;
    const p = m.self.p,
      path = left[0].act.path,
      to = path.find((s) => (s[0] - p[0]) * (s[0] - p[0]) + (s[2] - p[2]) * (s[2] - p[2]) > 0.2) ?? path.at(-1),
      dx = to[0] - p[0],
      dz = to[2] - p[2],
      n = Math.sqrt(dx * dx + dz * dz) || 1,
      u = [dx / n, dz / n],
      /* 그 사람이 내 길의 어느 쪽에 있나. 똑바로 마주 오면 저마다 제 오른쪽 */ side = (q.p[0] - p[0]) * u[1] - (q.p[2] - p[2]) * u[0],
      s = side > 0.05 ? 1 : -1;
    if (firm(m) > 0.75) return null;
    const rest = path.slice(path.indexOf(to));
    for (const k of [s, -s]) {
      const a = [p[0] + u[0] * 0.55 - u[1] * 0.5 * k, p[1], p[2] + u[1] * 0.55 + u[0] * 0.5 * k];
      if (W.open(m, a[0], a[2]) && W.open(m, (a[0] + p[0]) / 2, (a[2] + p[2]) / 2)) return [{ act: { ...left[0].act, path: [a, ...rest] } }, ...left.slice(1)];
    }
    /* 옆으로 못 비키면 물러나거나, 그 자리에 멈춰 보낸다 */ return aside(m, q, left) ?? [{ act: { do: 'rest' }, for: 3 }, ...left];
  };
  return {
    // 하던 일을 버리지 않고 걸음만 고친다. 고칠 것이 없으면 null
    mend: (m, w) => (w.soon ? yields(m) : null),
  };
};
