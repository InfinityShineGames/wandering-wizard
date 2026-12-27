// 마주 오는 몸을 보고 비킨다. 비킬지, 어느 쪽으로 얼마나 비킬지는 저마다의 성미와 그 순간 본 것에서 나온다
import { press } from '../tools.js';
export const make = (C, M, W) => {
  // 비켜 갈지. 급하거나 성미가 센 사람은 제 길을 가고, 아이와 짐 진 사람 앞에서는 물러난다
  const yields = (m) => {
    const q = m.movers.filter((o) => o.soon !== undefined).sort((a, b) => a.soon - b.soon)[0],
      left = m.doing?.acts.slice(m.self.act?.i ?? 0) ?? [];
    if (!q || !left.length || left[0].act.do !== 'go') return null;
    const p = m.self.p,
      path = left[0].act.path,
      to = path.find((s) => (s[0] - p[0]) * (s[0] - p[0]) + (s[2] - p[2]) * (s[2] - p[2]) > 0.2) ?? path.at(-1),
      dx = to[0] - p[0],
      dz = to[2] - p[2],
      n = Math.sqrt(dx * dx + dz * dz) || 1,
      u = [dx / n, dz / n],
      /* 그 사람이 내 길의 어느 쪽에 있나. 똑바로 마주 오면 저마다 제 오른쪽 */ side = (q.p[0] - p[0]) * u[1] - (q.p[2] - p[2]) * u[0],
      s = side > 0.05 ? 1 : -1;
    const firm = 0.6 * m.nature.성미 + Math.max(press(m.self.g.hunger), press(m.self.g.thirst)) / 100 + Math.min(0.4, m.self.load / 30);
    if (firm > 0.75) return null;
    const rest = path.slice(path.indexOf(to));
    for (const k of [s, -s]) {
      const a = [p[0] + u[0] * 0.55 - u[1] * 0.5 * k, p[1], p[2] + u[1] * 0.55 + u[0] * 0.5 * k];
      if (W.open(m, a[0], a[2]) && W.open(m, (a[0] + p[0]) / 2, (a[2] + p[2]) / 2)) return [{ act: { ...left[0].act, path: [a, ...rest] } }, ...left.slice(1)];
    }
    /* 비켜설 데가 없으면 멈춰 보낸다 */ return [{ act: { do: 'rest' }, for: 3 }, ...left];
  };
  return {
    // 하던 일을 버리지 않고 걸음만 고친다. 고칠 것이 없으면 null
    mend: (m) => (m.why.soon ? yields(m) : null),
  };
};
