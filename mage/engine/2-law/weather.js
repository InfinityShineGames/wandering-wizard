// 날씨. 반 시간마다 지금의 하늘에서 다음 하늘이 나온다. 비가 오고 그치고, 안개가 끼고 걷히고, 바람이 일고 잔다. 큰비에는 천둥이 친다
import { chance } from '../0-kernel/rand.js';
export const needs = { read: ['time.now', 'time.seed', 'sky.plan', 'sky.rain', 'sky.fog'], submit: ['sky.turn', 'news.put'] };
const HALF = 1800,
  DAY = 86400,
  /* 여느 날 · 안개 낀 날 · 바람 부는 날의 시간마다의 바람(m/s) · 부는 쪽. 옛 엔진의 값 */ FAIR = 4.5,
  CALM = 1.5,
  BLOW = [7, 9, 9, 11],
  WAYS = [[1, 0], [0.8, 0.6], [0, 1], [-0.8, 0.6], [-1, 0], [-0.8, -0.6], [0, -1], [0.8, -0.6]],
  /* 이보다 센 비(mm/h)에 천둥이 친다 · 한 분에 칠 확률 · 듣는 데서 이만큼 크다. 잠정 */ STORM = 18,
  CLAP = 0.05,
  LOUD = 0.35;
export const make = (read, submit, truth) => {
  const { time, sky } = read,
    A = truth.sky;
  // 몫(of)대로 하나를 고른다
  const pick = (L, r) => {
    let left = r * L.reduce((s, o) => s + o.of, 0);
    return L.find((o) => (left -= o.of) < 0) ?? L.at(-1);
  };
  return {
    run: () => {
      if (!A) return;
      const t = time.now(),
        seed = time.seed(),
        dice = (what, n = 0) => chance(seed, t, '하늘', what, n),
        was = sky.plan(),
        now = was ?? { is: A.start, spell: 1, strong: 1, way: 0 };
      if (!was || t % HALF === 0) {
        const h = (t % DAY) / 3600,
          r = dice('다음'),
          next = { ...now };
        if (t % (A.spell.days * DAY) === 0) next.spell = A.spell.times[Math.floor(dice('여드레') * A.spell.times.length)];
        const d = Math.floor(t / DAY),
          wet = (A.wet ?? []).find((o) => d >= o.from && d < o.to)?.times ?? 1;
        if (was) {
          if (now.is === '비') {
            if (r < A.rain.stop) next.is = r < A.rain.fogAfter ? '안개' : '맑음';
          } else if (now.is === '안개') {
            if (h > A.fog.clears && r < A.fog.stop) next.is = '맑음';
          } else if (r < A.rain.start * next.spell * wet) next.is = '비';
          else if (h >= A.fog.from && h < A.fog.to && r < A.fog.start * Math.min(1.1, next.spell + 0.25)) next.is = '안개';
          else if (now.is === '바람') {
            if (r < A.wind.stop) next.is = '맑음';
          } else if (r > 1 - A.wind.start) next.is = '바람';
        }
        if (!was || next.is !== now.is) {
          const mm = pick(A.rain.mm, dice('얼마나'));
          next.mm = Math.round(mm.from + dice('얼마나', 1) * (mm.to - mm.from));
          next.strong = pick(A.wind.strong, dice('세기')).times;
          next.way = Math.floor(dice('쪽') * WAYS.length);
          next.since = t;
        }
        if (!was || next.is !== now.is || next.is === '바람' || next.spell !== now.spell)
          submit([['sky.turn', { next, rain: next.is === '비' ? next.mm : 0, fog: next.is === '안개' ? 1 : 0, dir: WAYS[next.way], wind: next.is === '바람' ? BLOW[Math.floor(t / 3600) % 4] * next.strong : next.is === '안개' ? CALM : FAIR }]], 0);
      }
      if (sky.rain() >= STORM && dice('천둥') < CLAP) {
        /* 몇백 미터 밖 하늘에서. 소리는 거리로 여려지므로 그만큼 크게 난다 */ const a = WAYS[Math.floor(dice('천둥', 1) * WAYS.length)],
          d = 300 + 900 * dice('천둥', 2);
        submit([['news.put', { t, kind: 'noise', p: [a[0] * d, 200, a[1] * d], loud: LOUD * (1 + (d * d) / 60), noise: 'boom' }]], 0);
      }
    },
  };
};
