// 깊은 물의 몸. 힘이 남은 몸은 엎드려 떠서 버티고, 버티는 데 쓴 일만큼 태우고 지친다. 못 뜨는 몸은 가라앉아 숨이 막히고, 오래 막히면 숨진다
import { FLAIL } from '../0-kernel/body.js';
import { toils } from '../0-kernel/toil.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.pose', 'things.boxes', 'bodies.all', 'time.now', 'ground.level', 'ground.run', 'ground.y', 'from.float', 'from.gap', 'from.up', 'from.sea'],
  submit: ['things.move', 'things.shape', 'bodies.need', 'bodies.feel', 'bodies.told', 'news.put'],
};
// 선 키의 이만큼 넘게 잠기면 발이 뜬다 · 흐르는 물에서 버티는 한계: 깊이 × 빠르기(㎡/s), 무릎 위로 잠겼을 때. 땅 자료의 stream.bears. 없으면 이 값
const NECK = 0.8,
  BOTH = 0.8,
  KNEE = 0.4,
  /* 가라앉는 빠르기(m/s). 잠정 */ SINK = 0.5,
  /* 물에 빠진 것이 보이고 첨벙거리는 소리가 들리는 데(m). 잠정 */ FAR = 25;
export const make = (read, submit, truth) => {
  const { things, bodies, time, ground, from } = read,
    both = truth.ground?.stream?.bears?.both ?? BOTH;
  return {
    run: (T) => {
      const t = time.now();
      for (const b of bodies.all()) {
        if (!b.alive) continue;
        const o = things.of(b.k);
        /* 남이 안거나 업은 몸은 그 사람을 따라간다. 뜨지도 가라앉지도 않고, 입이 물 밖이면 숨을 쉰다 */ const borne = !!o.at.hand || o.at.back !== undefined;
        const w = things.at(b.k, t),
          p = w.p,
          y = ground.level(p[0], p[2]),
          deep = y === null ? 0 : y - p[1],
          pose = things.pose(b.k),
          v = ground.run(p[0], p[2]),
          fast = Math.sqrt(v[0] * v[0] + v[1] * v[1]),
          h = deep > 0 ? from.float.at(b.k, p) : null,
          up = !borne && h !== null && (p[1] > ground.y(p[0], p[2]) + 0.3 || deep > NECK * b.tall || (deep > KNEE && deep * fast > both * Math.min(1, b.tall / 1.6)) || (pose === 'lie' && deep > 0.4)),
          ops = [];
        if (up) {
          if (pose !== 'crawl') ops.push(['things.shape', b.k, from.up(b.k, 'crawl')]);
          if (!b.feet && !o.at.way && Math.abs(p[1] - h) > 0.02) ops.push(['things.move', b.k, 1, o.at, { p: [p[0], h, p[2]], q: w.q }]);
          /* 버티는 데 쓴 일만큼 태우고 지친다 */ ops.push(['bodies.need', b.k, toils(from.float.works(b.k, from.sea(p[0], p[2]).dens) * T, b)]);
        }
        /* 못 뜨는 몸은 바닥까지 가라앉는다 */ const low = !borne && h === null && deep > 0.1 && !b.feet && !o.at.way ? from.gap(b.k, things.boxes(b.k, t)) : null;
        if (low > 0.1) ops.push(['things.move', b.k, 1, o.at, { way: [p, [p[0], p[1] - low, p[2]]], from: t, v: SINK, end: t + Math.max(1, Math.ceil(low / SINK)), q: w.q, falls: 1 }]);
        /* 숨은 breath.js 가 센다 */ const under = !up && from.float.under(b.k, t);
        const now = up ? (b.g.tired > FLAIL ? 'spent' : 'afloat') : under ? 'under' : undefined;
        if (b.told.deep !== now) {
          ops.push(['bodies.told', b.k, 'deep', now], ['bodies.feel', b.k, { what: 'deep', is: now ?? 'out' }]);
          /* 뜨고 허우적거리고 잠기고 나오는 것은 곁에서도 보이고 들린다. 살아 있는지 얼마나 버틸지는 안 보인다 */ ops.push(['news.put', { t, kind: 'event', by: b.k, p, what: up ? { swims: 1, ...(now === 'spent' ? { flails: 1 } : {}) } : under ? { sunk: 1 } : { ashore: 1 }, loud: now === 'spent' ? 0.3 : up ? 0.15 : 0.05, noise: 'splash', far: FAR }]);
        }
        if (ops.length) submit(ops, b.k);
      }
    },
  };
};
