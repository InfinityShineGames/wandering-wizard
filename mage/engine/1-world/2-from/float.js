// 물에 뜨나. 뜨는 것은 물낯에 잠긴 만큼에서 멈추고, 못 뜨는 것은 바닥에 있다. 얼마나 잠기고 밀어내나는 2-from/sunk 가 센다
import { HEAD, MOUTH, PADDLE } from '../../0-kernel/body.js';
import { skinOf } from '../../0-kernel/drape.js';
import { fit } from '../../0-kernel/might.js';
import { DRAG } from '../../0-kernel/strain.js';
import { able, holdsUp, treads } from '../../0-kernel/toil.js';
const G = 9.8,
  /* 떠서 버티는 몸은 입을 물낯 위로 이만큼 내놓는다(m) */ LIP = 0.02;
export const make = ({ things, bodies, ground, sunk }) => {
  const paddle = (k) => PADDLE * skinOf(bodies.of(k).tall, things.dry(k)),
    // 숨 쉬려고 머리를 다 내놓는 데 모자라는 힘(N): 몸과 짐의 무게에서 물이 받치는 만큼을 빼고, 내놓은 머리만큼을 더한 것. 뜨는 것을 안으면 덜 든다
    lacks = (k, dens) => G * (things.load(k) - dens * (sunk.whole(k) - HEAD * sunk.bulk(k))),
    // 손발로 버티는 힘(N)
    lifts = (k, dens) => ((b) => (b && fit(b) > 0 ? holdsUp(able(b, fit(b)), paddle(k), dens) : 0))(bodies.of(k)),
    // 몸이 떠 있으려고 줄곧 하는 일(W). 물을 눌러 낼 수 있는 힘까지다: 누를 물이 없으면(dens 0) 힘도 일도 0이다
    works = (k, dens = sunk.WATER) => treads(Math.min(lacks(k, dens), lifts(k, dens)), paddle(k), dens),
    // 머리를 얼마나 내놓을 수 있나. 1이면 입이 물 밖이고, 0보다 작으면 가라앉는다
    heads = (k, dens) => 1 - (lacks(k, dens) - lifts(k, dens)) / (G * dens * HEAD * sunk.bulk(k));
  // 제 힘으로 머리를 all 만큼 내놓을 수 있나. 0이면 조금이라도 내놓고 떠 있나, 1이면 입이 다 나오나
  const swims = (k, dens = sunk.WATER, all = 1e-9) => fit(bodies.of(k) ?? { alive: 0 }) > 0 && heads(k, dens) >= all;
  // 물낯에서 얼마나 잠기나(m). 못 뜨면 null. dens 그 물의 빽빽함. 힘이 모자란 몸은 모자란 만큼 머리까지 잠긴다
  const draft = (k, dens = sunk.WATER) => {
    const f = things.form(k),
      b = bodies.of(k),
      d = things.load(k) / Math.max(1e-6, b ? sunk.whole(k) : sunk.bulk(k)),
      h = swims(k, dens) && Math.min(1, heads(k, dens));
    if (h) return MOUTH.crawl * b.tall - LIP + (1 - h) * (1 - MOUTH.stand) * b.tall;
    return /* 물과 똑같이 무거운 것이 끝자리 때문에 뜨지 않게 */ f.flows || d >= dens * (1 - 1e-9) ? null : ((f.hi[1] - f.lo[1]) * d) / dens;
  };
  return {
    draft,
    works,
    swims,
    hull: sunk.bulk,
    // 아무 데도 안 닿은 채 물속에서 가라앉는 빠르기(m/s): 물과 제 손발이 못 받쳐 주는 무게와 물이 붙드는 힘이 맞는 데. 물은 지금 잠긴 부피만큼만 받친다: 머리를 내놓고 있던 몸은 그 머리의 무게로 잠긴다. 보이는 넓이는 겉의 넷째다(Cauchy)
    sinks: (k, dens) => Math.sqrt((2 * G * Math.max(0, things.load(k) - dens * sunk.whole(k) * (sunk.bath(k)?.part ?? 0) - lifts(k, dens) / G)) / ((DRAG * dens * things.form(k).skin) / 4)),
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
