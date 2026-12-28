// 익고 타는 것. 뜨거움이 겉에서 속으로 두께의 제곱만큼 늦게 들고, 굳는 성분은 제 온도를 넘은 데부터 굳는다. 마른 겉은 누렇게 되고 더 뜨거우면 검게 탄다
// 얼마나 뜨거운지와 물이 김이 되는 것은 heat 가 센다. 불이 붙은 뒤는 burn 이 센다
import { able, twice } from '../0-kernel/stuff.js';
export const needs = {
  read: ['things.all', 'things.of', 'things.at', 'things.kg', 'things.own', 'things.damp', 'things.mix', 'things.form', 'bodies.of', 'fire.of', 'time.now', 'sky.air'],
  submit: ['things.lose', 'things.gain', 'things.turn', 'news.put'],
};
// 열이 속으로 번지는 빠르기(㎡/s): 감자 1.70e-7, 사과 1.37e-7, 소고기 1.23e-7(engineeringtoolbox) · 상자 모양의 가장 느린 물결 π²/4
const SPREAD = 1.4e-7,
  WAVE = 2.47,
  /* 100도에서 굳는 데 드는 동안(초). 10도 낮으면 두 배 걸린다. 달걀흰자가 70도에서 열댓 분. 잠정 */ SET = 120,
  /* 겉이 누렇게 되는 데 150도에서 드는 동안(초). 140 ~ 165도에서 빠르다(마이야르). 10도에 두 배. 굽는 빵 껍질 열 분에 맞췄다. 잠정 */ BROWN = 600,
  BLACK = 3,
  /* 숯이 되어 드는 빠르기의 끝: 불 속의 나무가 한 분에 0.65mm(목구조 설계의 값) · 300도의 얇은 것이 숯이 되는 동안(초). 12도에 두 배라 200도에서는 거의 안 준다(나무를 볶는 온도 200 ~ 300도의 값). 잠정 */ CHAR = 0.00065 / 60,
  THIN = 600,
  /* 이만큼 뜨거우면 살아 있던 것이 죽는다(도) · 둘레와 이만큼 안이면 식은 것이다 */ KILL = 55,
  SAME = 2;
export const make = (read, submit, truth, known) => {
  const { things, bodies, fire, time, sky } = read;
  const one = (o, T, t, air) => {
    const m = things.mix(o.kind);
    if (!(m.sets.length || m.browns) || bodies.of(o.k)?.alive || fire.of(o.k) || o.at.gut !== undefined) return [];
    const heat = o.s.heat ?? air,
      was = o.s.core ?? air,
      h = things.form(o.k).half,
      r = T * WAVE * SPREAD * (1 / (h[0] * h[0]) + 1 / (h[1] * h[1]) + 1 / (h[2] * h[2])),
      core = (was + r * heat) / (1 + r),
      d = {};
    /* 속이 겉을 다 따라왔으면 따로 적지 않는다 */ const cold = o.s.heat === undefined && Math.abs(core - air) < SAME;
    if (cold ? o.s.core !== undefined : Math.abs(core - (o.s.core ?? 0)) > 0.05) d.core = (cold ? 0 : core) - (o.s.core ?? 0);
    /* 아직 안 굳은 속의 가운데쯤 온도 */ const set = o.s.set ?? 0,
      can = able(m, things.damp(o.k)),
      left = can > 0 ? Math.max(0, 1 - set / can) : 0,
      mid = core + ((heat - core) * left) / 2,
      all = m.sets.reduce((s, q) => s + q[2], 0);
    if (left > 1e-6) {
      const n = m.sets.reduce((s, [at, , x]) => s + (mid > at ? (x / all) * Math.min(1, (T / SET) * twice((mid - 100) / 10)) : 0), 0);
      if (n > 1e-6) d.set = Math.min(can - set, can * n);
    }
    if (mid > KILL && (o.s.dead ?? 0) < 1) d.dead = Math.min(1 - (o.s.dead ?? 0), T / 300);
    const face = heat + (o.s.skin ?? 0),
      brown = o.s.brown ?? 0;
    if (face > 100 && m.browns > 0 && brown < BLACK) d.brown = Math.min(BLACK - brown, (T / BROWN) * twice((face - 150) / 10) * Math.min(1, 2 * m.browns));
    /* 붙을 만한 것은 불의 법칙이 태운다. 나머지는 겉부터 숯이 되어 든다 */ if (face > 180 && !truth.mats[known.kinds[o.kind].mat].crit) {
      const q = T / (THIN * twice((300 - face) / 12) + 1 / (CHAR * (1 / h[0] + 1 / h[1] + 1 / h[2]))),
        burnt = o.s.burnt ?? 0,
        end = 1 - Math.max(0.01, m.ash);
      if (burnt + q >= end) {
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
