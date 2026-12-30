// 깊은 물의 몸. 입이 잠긴 산 몸은 팔다리로 물이나 바닥을 밀어 입을 내놓고, 버티는 데 쓴 일만큼 태우고 지친다. 힘이 다한 몸은 물건처럼 가라앉거나 뜬다(drift)
import { FLAIL } from '../0-kernel/body.js';
import { toils } from '../0-kernel/toil.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.pose', 'bodies.all', 'time.now', 'ground.level', 'ground.run', 'ground.y', 'from.float', 'from.up', 'from.sea'],
  submit: ['things.move', 'things.shape', 'bodies.need', 'bodies.feel', 'bodies.told', 'news.put'],
  /* 입이 잠기고 나오는 것은 자리나 자세가 바뀐 그 초의 일이다 */ on: ['things.place', 'things.shape'],
};
const /* 물에 빠진 것이 보이고 첨벙거리는 소리가 들리는 데(m). 잠정 */ FAR = 25;
export const make = (read, submit) => {
  const { things, bodies, time, ground, from } = read;
  /* 그 데의 물이 1㎥ 에 몇 kg인가. 물이 없으면 받칠 것도 0이라, 뜨는 힘도 버티는 일도 저절로 0이다 */ const thick = (p) => from.sea(p[0], p[2])?.dens ?? 0;
  return {
    // T 지난 초. 무엇이 바뀐 초에 불리면 { 바뀐 것의 이름 → 번호들 }이 뒤에 온다: 그때는 그 몸만 보고 아직 지난 초가 없다
    run: (T, names) => {
      const t = time.now(),
        sec = names?.get ? 0 : T,
        who = names?.get && new Set([...names.values()].flat());
      for (const b of bodies.all()) {
        if (!b.alive || (who && !who.has(b.k))) continue;
        /* 지난 동안 떠 있던 몸은 버티는 데 쓴 일만큼 태우고 지쳤다. 그러고도 더 버틸 수 있는지는 그 뒤에 본다 */ if (sec && (b.told.deep === 'afloat' || b.told.deep === 'spent')) submit([['bodies.need', b.k, toils(from.float.works(b.k, thick(things.at(b.k, t).p)) * sec, b)]], b.k);
        const o = things.of(b.k);
        /* 남이 안거나 업은 몸은 그 사람을 따라간다. 뜨지도 가라앉지도 않고, 입이 물 밖이면 숨을 쉰다 */ const borne = !!o.at.hand || o.at.back !== undefined;
        const w = things.at(b.k, t),
          p = w.p,
          y = ground.level(p[0], p[2]),
          deep = y === null ? 0 : y - p[1],
          pose = things.pose(b.k),
          can = !borne && deep > 0 && from.float.swims(b.k, thick(p)),
          mouth = from.float.under(b.k, t),
          h = can ? from.float.at(b.k, p) : null,
          up = h !== null && (mouth || p[1] > ground.y(p[0], p[2]) + 0.3),
          ops = [];
        if (up) {
          if (pose !== 'crawl') ops.push(['things.shape', b.k, from.up(b.k, 'crawl')]);
          if (!b.feet && !o.at.way && Math.abs(p[1] - h) > 0.02) ops.push(['things.move', b.k, 1, o.at, { p: [p[0], h, p[2]], q: w.q }]);
        }
        /* 뜨기에는 얕은 물이면 바닥을 짚고 입을 내놓는다 */ else if (can && mouth && pose !== 'crawl' && from.float.swims(b.k, thick(p), 1)) ops.push(['things.shape', b.k, from.up(b.k, 'crawl')]);
        /* 숨은 breath.js 가 센다 */ const under = !up && mouth;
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
