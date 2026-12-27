// 상하고 삭는다. 날이 갈수록 상하고, 다 상하면 못 쓸 것이, 못 쓸 것은 거름이 되고, 거름은 흙으로 스민다. 살아 달려 있는 것은 상하지 않는다
import { chance } from '../0-kernel/rand.js';
export const needs = { read: ['things.of', 'things.all', 'things.at', 'things.kg', 'things.formOf', 'time.now'], submit: ['things.turn', 'things.lose', 'things.gain'] };
const HOUR = 3600,
  /* 삭으면서 물과 바람으로 날아가는 몫. 옛 자료 ROTS keep 0.6 */ FADES = 0.4,
  /* 상하는 빠르기가 놓인 데마다 다른 만큼(볕, 바람, 습기). 한 집의 것이 같은 날 한꺼번에 상하지 않는다. 잠정 */ VARY = 0.3,
  /* 끓을 만큼 뜨거우면 상하지 않는다 */ HOT = 60;
export const make = (read, submit, truth, known) => {
  const { things, time } = read;
  return {
    run: () => {
      const t = time.now();
      if (t % HOUR) return;
      for (const { k } of things.all()) {
        const o = things.of(k);
        if (!o) continue;
        const R = truth.kinds[o.kind]?.rots;
        if (!R || o.at.twig !== undefined || o.at.gut !== undefined || o.s.heat > HOT) continue;
        const d = (R.day / 24) * (1 - VARY + 2 * VARY * chance('상하기', o.kind, ...things.at(o.k, t).p.map((v) => Math.floor(v * 4))));
        if (R.to === null) {
          const n = Math.min(o.n, o.n * d + 1e-4);
          submit([['things.lose', o.k, n, o.at, truth.why.soil]], o.k);
          continue;
        }
        if ((o.s.rot ?? 0) + d < 1) {
          submit([['things.turn', o.k, { rot: d }]], o.k);
          continue;
        }
        const kg = things.kg(o.k),
          K = known.kinds[R.to],
          keep = K.flows ? 1 - FADES : 1 - FADES / 4,
          n = (kg * keep) / (K.flows ? 1 : things.formOf(R.to).kg);
        submit([['things.lose', o.k, o.n * (1 - keep), o.at, truth.why.rot], ['things.lose', o.k, o.n * keep, o.at], ['things.gain', { kind: R.to, n, s: {} }, o.at]], o.k);
      }
    },
  };
};
