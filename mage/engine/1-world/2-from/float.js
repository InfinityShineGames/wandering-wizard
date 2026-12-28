// 물에 뜨나. 뜨는 것은 물낯에 잠긴 만큼에서 멈추고, 못 뜨는 것은 바닥에 있다
// 산 몸이 떠 있을 때 물낯에서 몸의 자리까지(m): 엎드린 몸의 머리만 물 밖에 있다 · 이만큼 지치거나 앓으면 못 뜬다. 잠정
const AFLOAT = 0.4,
  SPENT = 98,
  /* 한번 가라앉은 몸이 다시 뜨려면 이만큼은 쉬어야 한다 */ AGAIN = 85,
  ILL = 66;
import { MOUTH } from '../../0-kernel/body.js';
// woven 물이 새어 드는 재질인가
export const make = ({ things, bodies, ground, woven }) => {
  // 물이 못 드는 속의 부피(L)
  const dry = (k) => (woven(k) ? 0 : (things.cave(k)?.L ?? 0));
  // 다 잠기면 밀어내는 물(m3). 산 몸은 숨을 쉬는 동안 제 무게보다 조금 더 밀어낸다
  const hull = (k) => {
    if (bodies.of(k)) return (things.load(k) * (draft(k) === null ? 0.97 : 1.03)) / 1000;
    /* 속이 빈 것은 입까지 잠겨도 속에 물이 없다: 벽과 속을 함께 민다 */ return ((things.form(k).bulk + dry(k)) / 1000) * things.of(k).n;
  };
  // 물을 밀어내는 덩이들. 제 자리에서 잰 상자마다 다 잠기면 밀어내는 물 m3. 속이 빈 그릇은 바닥과 벽이 따로가 아니라 겉이 한 덩이로 민다
  const hulls = (k) => {
    const f = things.form(k),
      all = hull(k);
    if (dry(k)) return [{ c: [0, 1, 2].map((i) => (f.lo[i] + f.hi[i]) / 2), h: [0, 1, 2].map((i) => Math.max(0.001, (f.hi[i] - f.lo[i]) / 2)), u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1], m3: all }];
    const size = (b) => b.h[0] * b.h[1] * b.h[2],
      sum = f.boxes.reduce((s, b) => s + size(b), 0) || 1;
    return f.boxes.map((b, i) => ({ c: b.c, h: b.h, u: b.u, v: b.v, w: b.w, round: !!f.parts[i]?.rod, m3: (all * size(b)) / sum }));
  };
  // 물낯에서 얼마나 잠기나(m). 못 뜨면 null
  const draft = (k) => {
    const b = bodies.of(k);
    if (b) return b.alive && !b.asleep && b.g.tired < (b.told.deep === 'under' ? AGAIN : SPENT) && b.sick < ILL ? AFLOAT : null;
    const f = things.form(k);
    if (f.flows) return null;
    const dens = things.load(k) / Math.max(1e-6, hull(k));
    return dens >= 1000 ? null : ((f.hi[1] - f.lo[1]) * dens) / 1000;
  };
  return {
    draft,
    hull,
    hulls,
    // 지금 이 몸의 입이 물에 잠겼나. 떠 있는 몸은 머리를 물 밖에 둔다. 남이 들거나 업은 몸은 그 높이에서 본다
    under: (k, t) => {
      const b = bodies.of(k),
        p = things.at(k, t).p,
        y = ground.level(p[0], p[2]),
        pose = things.pose(k),
        d = y === null ? 0 : y - p[1];
      return d > (MOUTH[pose] ?? 0.9) * b.tall && !(pose === 'crawl' && d <= AFLOAT + 0.05 && draft(k) !== null);
    },
    // 이 점에서 물이 k 를 띄우면 떠 있을 자리의 높이. 물이 얕아 바닥에 닿거나 못 뜨면 null
    at: (k, p) => {
      const y = ground.level(p[0], p[2]);
      if (y === null) return null;
      const d = draft(k);
      if (d === null) return null;
      const h = y - d - (bodies.of(k) ? 0 : things.form(k).lo[1]);
      return h > ground.y(p[0], p[2]) + (bodies.of(k) ? 0.45 : 0.01) ? h : null;
    },
  };
};
