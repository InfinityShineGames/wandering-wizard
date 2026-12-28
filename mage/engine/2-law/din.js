// 부딪힌 것은 떤다. 떨어진 돌도 던진 것도 넘어진 몸도 물에 빠진 것도, 잃은 힘과 얼마나 단번에 섰나만큼 소리가 나고 땅과 닿은 것이 흔들린다(0-kernel/tremble)
// 되풀이해 휘두르는 손과 걷는 발은 이어서 나는 소리로 따로 센다(1-world/2-from/tremors)
import { knocks, rolls } from '../0-kernel/tremble.js';
export const needs = { read: ['things.of', 'things.form', 'time.now', 'blows.all', 'from.hard', 'from.round', 'from.bed'], submit: ['news.put'], on: ['blows.put'] };
// 이보다 여리면 곁에서도 안 들리고, 1m 옆의 땅에 귀를 대도 모른다
const LEAST = 0.02,
  STILL = 1e-6;
export const make = (read, submit, truth, known) => {
  const { things, time, blows, from } = read;
  const liquid = (kind) => !!kind && truth.mats[known.kinds[kind].mat].boils !== undefined;
  return {
    run: () => {
      /* 한 번 부딪히면 때린 것과 맞은 것이 저마다 적힌다. 자리와 세기가 같으면 한 번이다 */ const H = new Map();
      for (const b of blows.all()) {
        if (b.push || b.back || b.by || b.part || b.seen || !(b.J > 0)) continue;
        const key = b.p.join() + ' ' + b.J;
        H.set(key, [...(H.get(key) ?? []), b]);
      }
      for (const L of H.values()) {
        const b = L.find((x) => x.v || x.P > 0);
        if (!b) continue;
        const /* 움직이던 것과 맞은 것 */ mover = L.find((x) => x.fell && x.on)?.on,
          on = L.find((x) => x.on !== mover)?.on ?? 0,
          m = b.v ? (2 * b.J) / (b.v * b.v) : (b.P * b.P) / (2 * b.J),
          f = mover && things.of(mover) ? things.form(mover) : null,
          wet = L.some((x) => x.sea || liquid(x.with)),
          k = knocks({ J: b.J, m, dens: f ? f.kg / Math.max(1e-6, f.bulk / 1000) : 1000, hard: Math.min(...L.map((x) => x.hard), on ? (things.of(on) ? from.hard(on) : Infinity) : from.bed(b.p).hard), round: Math.min(...L.map((x) => x.round ?? Infinity)), wet });
        if (k.loud > LEAST || rolls(b.J, 1) > STILL) submit([['news.put', { t: time.now(), kind: 'noise', p: b.p, on, J: b.J, ...k, noise: wet ? 'splash' : 1 }]], 0);
      }
    },
  };
};
