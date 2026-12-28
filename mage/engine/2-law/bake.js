// 익고 타는 것. 뜨거움이 겉에서 속으로 두께의 제곱만큼 늦게 들고, 굳는 성분은 제 온도를 넘은 데부터 굳는다. 마른 겉은 누렇게 되고 더 뜨거우면 검게 탄다
// 얼마나 뜨거운지와 물이 김이 되는 것은 heat 가 센다. 불이 붙은 뒤는 burn 이 센다
import { able, dies, pace, turned, warm } from '../0-kernel/stuff.js';
export const needs = {
  read: ['things.all', 'things.of', 'things.at', 'things.kg', 'things.damp', 'things.mix', 'things.form', 'fire.of', 'time.now', 'sky.air'],
  submit: ['things.lose', 'things.gain', 'things.turn', 'news.put'],
};
const /* 다 누레진 것을 1로, 이만큼까지 검어진다 */ BLACK = 3,
  /* 숯이 되는 [온도, 초]: 300도의 얇은 것이 열 분이다(나무를 볶는 온도 200 ~ 300도의 값). 잠정 · 숯이 되어 드는 빠르기의 끝: 불 속의 나무가 한 분에 0.65mm(목구조 설계의 값) */ COALS = [200, 614400],
  CHAR = 0.00065 / 60;
export const make = (read, submit, truth, known) => {
  const { things, fire, time, sky } = read;
  const one = (o, T, t, air) => {
    const m = things.mix(o);
    if (!(m.sets.length || m.browns.length || m.heat) || fire.of(o.k)) return [];
    const heat = o.s.heat ?? air,
      core = o.s.core ?? heat,
      h = things.form(o.k).half,
      d = {};
    /* 아직 안 굳은 속의 가운데쯤 온도 */ const set = o.s.set ?? 0,
      can = able(m, things.damp(o.k)),
      left = can > 0 ? Math.max(0, 1 - set / can) : 0,
      mid = core + ((heat - core) * left) / 2;
    if (left > 1e-6) {
      const n = turned(m.sets, mid, T);
      if (n > 1e-6) d.set = Math.min(can - set, can * n);
    }
    /* 곰팡이와 세균이 둘레보다 따뜻해서 더(차서 덜) 는 동안(초). 썩는 법칙이 정각에 거둔다 */ if (m.food > 0) ((v) => Math.abs(v) > 1e-6 && (d.brood = v))(T * (warm(heat) - warm(air)));
    /* 산 속과, 거기 살던 곰팡이와 세균이 함께 죽는다 */ const kill = dies(mid, T);
    for (const x of kill > 0 ? ['dead', 'clean'] : []) if ((o.s[x] ?? 0) < 1 - 1e-6) d[x] = (1 - (o.s[x] ?? 0)) * kill;
    const face = heat + (o.s.skin ?? 0),
      brown = o.s.brown ?? 0;
    if (m.browns.length && brown < BLACK) ((n) => n > 1e-6 && (d.brown = Math.min(BLACK - brown, n)))(turned(m.browns, face, T) * Math.min(1, 2 * m.browns.reduce((s, q) => s + q[3], 0)));
    /* 뜨거운 겉부터 숯이 되어 든다. 숯이 남는 재질은 숯에서 멎고, 안 남는 것은 재까지 간다 */ const coal = pace(...COALS, face);
    if (m.heat && coal > 0) {
      const char = truth.mats[known.kinds[o.kind].mat].char ?? 0,
        burnt = o.s.burnt ?? 0,
        q = Math.min(T / (1 / coal + 1 / (CHAR * (1 / h[0] + 1 / h[1] + 1 / h[2]))), char ? Math.max(0, 1 - char - burnt) : 1);
      if (!char && burnt + q >= 1 - Math.max(0.01, m.ash)) {
        const kg = things.kg(o.k),
          keep = kg * Math.max(0.01, m.ash);
        return truth.ash
          ? [['things.lose', o.k, o.n, o.at, truth.why.burn], ['things.gain', { kind: truth.ash, n: keep, s: { heat } }, o.at, truth.why.burn], ['news.put', { t, kind: 'event', p: things.at(o.k, t).p, what: { like: truth.ash, was: [o.kind], how: 'fire' }, loud: 0.02 }]]
          : [];
      }
      if (q > 1e-6) d.burnt = q;
    }
    return Object.keys(d).length ? [['things.turn', o.k, d, ...(d.burnt ? [truth.why.burn] : [])]] : [];
  };
  return {
    run: (T) => {
      const t = time.now(),
        air = sky.air(t);
      /* 물건마다 저 하나만 보므로 차례를 타지 않는다. 재가 된 것은 한 무더기로 합쳐질 수 있어 그때그때 다시 본다 */ for (const { k } of things.all()) {
        const o = things.of(k);
        if (!o || (o.s.heat === undefined && o.s.core === undefined)) continue;
        const ops = one(o, T, t, air);
        if (ops.length) submit(ops, k);
      }
    },
  };
};
