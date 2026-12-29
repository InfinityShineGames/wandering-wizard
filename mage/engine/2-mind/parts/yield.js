// 마주 오는 몸을 보고 비킨다. 비킬지, 어느 쪽으로 얼마나 비킬지는 저마다의 성미와 그 순간 본 것에서 나온다
import { press } from '../tools.js';
import { heading } from '../jam.js';
// 물러나서라도 비켜설 만한 거리(m) · 한 사람과 마주쳐 비켜 보는 수 · 이만큼 안 마주치면 다른 마주침이다(초). 잠정
const BACK = 8,
  MENDS = 6,
  APART = 60,
  /* 몸 하나의 반 너비(m) */ SELF = 0.25,
  /* 앉은 사람이 일어나 비켜 줄 만큼 다가온 거리(m). 서 있는 사람은 앉은 사람을 돌아서 갈 줄 알므로, 이만큼 왔으면 돌아갈 데가 없는 것이다 */ CLOSE = 1;
export const make = (C, M, W) => {
  // 제 길을 가려는 만큼
  const firm = (m) => 0.6 * m.nature.성미 + Math.max(press(m.self.g.hunger), press(m.self.g.thirst)) / 100 + Math.min(0.4, m.self.load / 30);
  // 그 사람 앞길에서 가장 가까운 비켜설 데까지의 길. 문간이면 문간을 벗어난다
  const aside = (m, q) => {
    const /* 걷고 있으면 걷는 쪽, 막혀 섰으면 보고 선 쪽이 그 사람 앞길이다 */ v = q.v[0] || q.v[1] ? q.v : q.dir,
      n = v ? Math.sqrt(v[0] * v[0] + v[1] * v[1]) : 0;
    /* 옆으로 안 가는 것의 앞길은 줄이 아니라 그 밑의 한 점이다. 내가 거기 있을 때만 비킬 데가 있다 */ const down = n < 0.1;
    if (down && !((q.p[0] - m.self.p[0]) * (q.p[0] - m.self.p[0]) + (q.p[2] - m.self.p[2]) * (q.p[2] - m.self.p[2]) < 4 * SELF * SELF)) return null;
    const u = down ? null : [v[0] / n, v[1] / n],
      /* 내 몸 반과 그것의 반. 물건의 크기는 생김새로 안다 */ room = SELF + (q.like === undefined ? SELF : C.form(q).wide / 2),
      off = (d) =>
        W.off(m, d, (x, y, z) => {
          const a = x - q.p[0],
            b = z - q.p[2];
          /* 그 사람이 지나갈 줄에서 몸 둘만큼 떨어진 데. 등 뒤로 돌아가지는 않는다 */ return !u ? a * a + b * b >= room * room : Math.abs(a * u[1] - b * u[0]) >= room && a * u[0] + b * u[1] > 0.2;
        });
    /* 곁에 비켜설 데가 없으면 온 쪽으로 물러나 넓은 데서 비켜선다 */ return off(1.4) ?? off(BACK);
  };
  // 비켜 갈지. 급하거나 성미가 센 사람은 제 길을 가고, 아이와 짐 진 사람 앞에서는 물러난다
  const yields = (m) => {
    const q = m.movers.filter((o) => o.soon !== undefined).sort((a, b) => a.soon - b.soon)[0];
    if (!q || !m.doing) return null;
    /* 몇 번을 비켜도 그대로면 그냥 제 길을 간다. 무슨 일을 하던 중인지가 아니라 그 사람과의 마주침에 센다. 누군지 모르는 이는 모르는 이끼리 센다 */ const who = q.face ?? '누군지',
      f = m.met[who],
      met = f && m.t - f.t < APART ? f.n : 0;
    if (met >= MENDS) return null;
    const p = m.self.p,
      /* 앞에 비키려고 끼워 넣은 걸음과 쉼은 버리고, 제 일의 남은 차례만 잇는다 */ rest = m.doing.acts.slice(m.self.act?.i ?? 0).filter((o) => !o.mend),
      first = rest[0];
    if (!first) return null;
    const road = first.act.do === 'go' && first.act.path ? (first.way ?? first.act.path) : null,
      count = (acts) => {
        if (acts) m.met = { ...m.met, [who]: { n: met + 1, t: m.t } };
        return acts;
      },
      up = m.self.pose === 'stand',
      near = (q.p[0] - p[0]) * (q.p[0] - p[0]) + (q.p[2] - p[2]) * (q.p[2] - p[2]) < CLOSE * CLOSE;
    /* 성미가 세거나 급한 사람은 물러나지는 않는다. 옆으로 붙는 것은 누구나 한다 */ const hard = firm(m) > 0.75;
    if (!road && (hard || first.act.do !== 'rest' || !(up || near))) return null;
    // 비켜서서 보낸다. 앉아 있었으면 일어나 비키고, 거기 다시 앉는다. 얼마나 기다리나는 성미가 정한다. 그래서 둘 다 물러났어도 급한 쪽이 먼저 간다
    const step = (P) => {
      if (!P) return null;
      const s = up ? null : ((o) => (o.via ? null : o.off))(W.start(m)),
        away = [...(s ? [{ act: { do: 'pose', pose: 'stand', at: s }, mend: 1 }] : []), { act: { do: 'go', path: P, pace: 0.3 }, mend: 1 }];
      if (!up) return [...away, { act: { do: 'pose', pose: m.self.pose } }, ...rest];
      const on = road ? W.past(m, P.at(-1), road, P.at(-1)) : null;
      return [...away, { act: { do: 'rest' }, for: 3 + Math.round(9 * (1 - m.nature.성미)), mend: 1 }, ...(on ? [{ ...first, way: road, act: { ...first.act, path: on } }, ...rest.slice(1)] : rest)];
    };
    if (road) {
      const u = heading(p, road) ?? [0, 1],
        /* 그 사람이 내 길의 어느 쪽에 있나. 똑바로 마주 오면 저마다 제 오른쪽 */ side = (q.p[0] - p[0]) * u[1] - (q.p[2] - p[2]) * u[0],
        s = side > 0.05 ? 1 : -1;
      const /* 그 사람까지 내 길을 따라 남은 거리. 코앞이면 나아가지 말고 옆으로만 붙는다 */ far = (q.p[0] - p[0]) * u[0] + (q.p[2] - p[2]) * u[1],
        ahead = Math.max(0, Math.min(0.55, far - 0.5));
      /* 제 쪽으로 넉넉하면 크게, 좁으면 벽에 붙는 만큼. 벌써 그 벽에 붙어 있으면(0) 그대로 간다. 비킨 줄을 따라 그 사람을 지나친 뒤에 제 길로 돌아온다 */ for (const k of [s, -s])
        for (const w of [0.5, 0.35, 0.2, 0.1, 0]) {
          const at = (n) => [p[0] + u[0] * n - u[1] * w * k, p[1], p[2] + u[1] * n + u[0] * w * k],
            a = W.step(m, p, at(ahead)),
            b = a && W.step(m, a, at(Math.max(ahead, far) + 0.5)),
            P = a && (b ? W.past(m, b, road, a) : W.past(m, a, road));
          if (P) return count([{ ...first, way: road, act: { ...first.act, path: b ? [a, ...P] : P } }, ...rest.slice(1)]);
        }
    }
    if (hard) return null;
    /* 옆으로 못 비키면 물러나거나, 그 자리에 멈춰 보낸다 */ return count(step(aside(m, q)) ?? (road ? [{ act: { do: 'rest' }, for: 3, mend: 1 }, ...rest] : null));
  };
  return {
    // 하던 일을 버리지 않고 걸음만 고친다. 고칠 것이 없으면 null
    mend: (m, w) => (w.soon ? yields(m) : null),
  };
};
