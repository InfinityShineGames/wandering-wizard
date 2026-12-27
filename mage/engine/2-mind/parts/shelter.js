// 비를 피한다. 젖으면 추워질 것을 안다: 맞고 있는 비의 값은 앞으로 더 추워질 만큼이다
import { press, cl, BOTHER } from '../tools.js';
// 비를 맞으며 있으면 이만큼 더 추워지리라 여긴다. 옛 엔진의 값
const COLDER = 34,
  /* 비를 피해 앉아 있는 동안(초). 그 값은 이만큼 맞고 있을 때의 것이다. 옛 엔진의 24분 */ SIT = 1440,
  /* 비를 맞은 데에서 이 안은 거기나 같다(m) */ WET = 0.4;
export const make = (C, M, W, X) => {
  const { T } = X,
    /* 젖는 것이 싫은 만큼. 이미 젖었으면 덜 아깝다 */ bad = (m) => press(cl(m.self.g.cold + COLDER, 0, 100)) - press(m.self.g.cold) + (1 - Math.min(1, m.self.wet)) * (10 + 6 * m.nature.겁);
  /* 지붕 밑이라고 믿고, 거기 앉았다가 비를 맞은 적도 없다 */ const dry = (m, x, y, z) => T.lid(m, [x, y, z]) && !m.fails.some((f) => f.do === 'dry' && T.gap(f.p, [x, y, z]) < WET);
  return {
    born: (m) => {
      m.sky = null;
    },
    // 하늘을 새로 안다. 비가 오기 시작하거나 그치면 하던 일을 다시 따져 본다
    near: (m, v) => {
      const was = m.sky;
      m.sky = v.weather ?? was;
      /* 지붕 밑인 줄 알고 멈췄는데 맞고 있으면 거기는 지붕 밑이 아니다 */ if (m.sky?.wets && v.self.act?.do !== 'go' && dry(m, ...v.self.p)) {
        m.fails.push({ do: 'dry', p: v.self.p, t: v.t });
        return 1;
      }
      return was && m.sky && !was.rain !== !m.sky.rain ? 1 : 0;
    },
    // 비 오는 한데로 나서는 것의 값. 다른 갈래의 후보에서 이만큼 빠진다
    toll: (m, p, sec) => (m.sky?.rain && !T.lid(m, p) ? bad(m) * Math.min(1, sec / SIT) : 0),
    cand: (m, x) => {
      if (!m.sky?.wets) return;
      for (const p of T.roofs(m)) x.add('비', bad(m) - BOTHER - X.cost(m, x.far(p), 0) * 0.7, () => ((P) => P && [...X.go(m, P, 0.6), { act: { do: 'pose', pose: 'sit' } }, { act: { do: 'rest' }, for: SIT }])(W.near(m, p, 1.2, (a, y, z) => dry(m, a, y, z))), { p: p.map(Math.round) }, p);
    },
  };
};
