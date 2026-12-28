// 물에 뜨나. 뜨는 것은 물낯에 잠긴 만큼에서 멈추고, 못 뜨는 것은 바닥에 있다. 얼마나 잠기고 밀어내나는 2-from/sunk 가 센다
// 산 몸이 떠 있을 때 물낯에서 몸의 자리까지(m): 엎드린 몸의 머리만 물 밖에 있다 · 이만큼 지치거나 앓으면 못 뜬다. 잠정
const AFLOAT = 0.4,
  SPENT = 98,
  /* 한번 가라앉은 몸이 다시 뜨려면 이만큼은 쉬어야 한다 */ AGAIN = 85,
  ILL = 66;
import { MOUTH } from '../../0-kernel/body.js';
export const buoys = (b) => !!b?.alive && !b.asleep && b.g.tired < (b.told.deep === 'under' ? AGAIN : SPENT) && b.sick < ILL;
export const make = ({ things, bodies, ground, sunk }) => {
  // 물낯에서 얼마나 잠기나(m). 못 뜨면 null. dens 그 물의 빽빽함
  const draft = (k, dens = sunk.WATER) => {
    const b = bodies.of(k);
    if (b) return buoys(b) ? AFLOAT : null;
    const f = things.form(k);
    if (f.flows) return null;
    const d = things.load(k) / Math.max(1e-6, sunk.bulk(k));
    return d >= dens ? null : ((f.hi[1] - f.lo[1]) * d) / dens;
  };
  return {
    draft,
    hull: sunk.bulk,
    // 지금 이 몸의 입이 물에 잠겼나. 떠 있는 몸은 머리를 물 밖에 둔다. 남이 들거나 업은 몸은 그 높이에서 본다
    under: (k, t) => {
      const b = bodies.of(k),
        p = things.at(k, t).p,
        pose = things.pose(k);
      return sunk.deep([p[0], p[1] + (MOUTH[pose] ?? 0.9) * b.tall, p[2]]) > 0 && !(pose === 'crawl' && sunk.deep(p) <= AFLOAT + 0.05 && draft(k) !== null);
    },
    // 이 점에서 물이 k 를 띄우면 떠 있을 자리의 높이. 물이 얕아 바닥에 닿거나 못 뜨면 null
    at: (k, p) => {
      const P = sunk.pool(p[0], p[2]),
        d = P && draft(k, P.dens);
      if (!P || d === null) return null;
      const h = P.top - d - (bodies.of(k) ? 0 : things.form(k).lo[1]);
      return h > ground.y(p[0], p[2]) + (bodies.of(k) ? 0.45 : 0.01) ? h : null;
    },
  };
};
