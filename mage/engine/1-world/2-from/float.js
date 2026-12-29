// 물에 뜨나. 뜨는 것은 물낯에 잠긴 만큼에서 멈추고, 못 뜨는 것은 바닥에 있다. 얼마나 잠기고 밀어내나는 2-from/sunk 가 센다
import { HEAD, MOUTH, PADDLE } from '../../0-kernel/body.js';
import { skinOf } from '../../0-kernel/drape.js';
import { fit } from '../../0-kernel/might.js';
import { DRAG } from '../../0-kernel/strain.js';
import { MOST, treads } from '../../0-kernel/toil.js';
const G = 9.8,
  /* 떠서 버티는 몸은 입을 물낯 위로 이만큼 내놓는다(m) */ LIP = 0.02,
  /* 이만큼 지치면 더 못 버틴다 · 한번 가라앉은 몸이 다시 뜨려면 이만큼은 쉬어야 한다. 둘 다 잠정 */ SPENT = 98,
  AGAIN = 85;
export const make = ({ things, bodies, ground, sunk }) => {
  // 몸이 떠 있으려고 줄곧 하는 일(W). 몸과 짐의 무게에서 물이 받치는 만큼을 빼고, 숨 쉬려고 내놓은 머리만큼을 더한 것을 손발로 버틴다. 뜨는 것을 안으면 덜 든다
  const works = (k, dens = sunk.WATER) => treads(G * (things.load(k) - dens * (sunk.whole(k) - HEAD * sunk.bulk(k))), PADDLE * skinOf(bodies.of(k).tall, things.dry(k)), dens);
  // 제 힘으로 머리를 내놓고 떠 있을 수 있나. 산 사람이 다른 것은 이것뿐이다: 버티는 데 드는 일을 낼 수 있는 동안이다
  const swims = (k, dens = sunk.WATER) => {
    const b = bodies.of(k);
    if (!b || !(fit(b) > 0)) return false;
    const W = works(k, dens);
    return !W || (W <= MOST * fit(b) && b.g.tired < (b.told.deep === 'under' ? AGAIN : SPENT));
  };
  // 물낯에서 얼마나 잠기나(m). 못 뜨면 null. dens 그 물의 빽빽함
  const draft = (k, dens = sunk.WATER) => {
    const f = things.form(k),
      d = things.load(k) / Math.max(1e-6, bodies.of(k) ? sunk.whole(k) : sunk.bulk(k));
    return swims(k, dens) ? MOUTH.crawl * bodies.of(k).tall - LIP : /* 물과 똑같이 무거운 것이 끝자리 때문에 뜨지 않게 */ f.flows || d >= dens * (1 - 1e-9) ? null : ((f.hi[1] - f.lo[1]) * d) / dens;
  };
  return {
    draft,
    works,
    swims,
    hull: sunk.bulk,
    // 아무 데도 안 닿은 채 물속에서 가라앉는 빠르기(m/s): 물이 못 받쳐 주는 무게와 물이 붙드는 힘이 맞는 데. 물은 지금 잠긴 부피만큼만 받친다: 머리를 내놓고 있던 몸은 그 머리의 무게로 잠긴다. 보이는 넓이는 겉의 넷째다(Cauchy)
    sinks: (k, dens) => Math.sqrt((2 * G * Math.max(0, things.load(k) - dens * sunk.whole(k) * (sunk.bath(k)?.part ?? 0))) / ((DRAG * dens * things.form(k).skin) / 4)),
    // 지금 이 몸의 입이 물에 잠겼나. 남이 들거나 업은 몸은 그 높이에서 본다
    under: (k, t) => {
      const p = things.at(k, t).p;
      return sunk.deep([p[0], p[1] + (MOUTH[things.pose(k)] ?? 0.9) * bodies.of(k).tall, p[2]]) > 0;
    },
    // 이 점에서 물이 k 를 띄우면 떠 있을 자리의 높이. 물이 얕아 바닥에 닿거나 못 뜨면 null
    at: (k, p) => {
      const P = sunk.pool(p[0], p[2]),
        d = P && draft(k, P.dens);
      if (!P || d === null) return null;
      const h = P.top - d - (bodies.of(k) ? 0 : things.form(k).lo[1]);
      return h > ground.y(p[0], p[2]) + 0.01 ? h : null;
    },
  };
};
