// 날씨. 반 시간마다 지금의 공기에서 다음 공기가 나온다(0-kernel/air.js). 그동안 땅과 물건에서 오른 물을 공기가 받고, 내린 물이 공기에서 나간다. 비가 셀수록 천둥이 잦다
import { calm, pass } from '../0-kernel/air.js';
import { darkAt } from '../0-kernel/day.js';
import { chance } from '../0-kernel/rand.js';
export const needs = { read: ['time.now', 'time.seed', 'sky.plan', 'sky.rain', 'sky.air', 'sky.up', 'ground.wide', 'ground.tilt'], submit: ['sky.turn', 'news.put'] };
const HALF = 1800,
  DAY = 86400,
  WAYS = [[1, 0], [0.8, 0.6], [0, 1], [-0.8, 0.6], [-1, 0], [-0.8, -0.6], [0, -1], [0.8, -0.6]],
  /* 한 시간에 18mm 오는 비에서 한 분에 칠 확률. 솟는 공기가 셀수록 가파르게 잦다(Price · Rind 1992: 구름 높이의 다섯제곱쯤) · 듣는 데서 이만큼 크다. 잠정 */ CLAP = 0.05,
  LOUD = 0.35;
export const make = (read, submit, truth) => {
  const { time, sky, ground } = read,
    A = truth.sky;
  return {
    run: () => {
      if (!A) return;
      const t = time.now(),
        dice = (what, n = 0) => chance(time.seed(), t, '하늘', what, n),
        was = sky.plan(),
        d = Math.floor(t / DAY);
      if (!was) submit([['sky.turn', calm(A)]], 0);
      else if (t % HALF === 0)
        submit([['sky.turn', pass(was, A, { T: sky.air(t), high: 1 - darkAt((t % DAY) / 3600), /* 둘레의 땅도 이 땅만큼 젖었다고 본다 */ up: sky.up() / ground.wide(), tilt: ground.tilt(), more: (A.wet ?? []).find((o) => d >= o.from && d < o.to)?.more ?? 0 }, HALF / 3600, /* 가운데가 0이고 폭이 1인 우연 */ (what) => (dice(what, 0) + dice(what, 1) + dice(what, 2) - 1.5) * 2)]], 0);
      const r = sky.rain() / 18;
      if (dice('천둥') < CLAP * r * r * r * r) {
        /* 몇백 미터 밖 하늘에서. 소리는 거리로 여려지므로 그만큼 크게 난다 */ const a = WAYS[Math.floor(dice('천둥', 1) * WAYS.length)],
          d = 300 + 900 * dice('천둥', 2);
        submit([['news.put', { t, kind: 'noise', p: [a[0] * d, 200, a[1] * d], loud: LOUD * (1 + (d * d) / 60), noise: 'boom' }]], 0);
      }
    },
  };
};
