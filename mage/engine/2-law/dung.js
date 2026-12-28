// 먹은 것의 남는 몫이 몸속에서 똥이 된다. 몸이 그것을 놓는 것은 놓기(drop)다
export const needs = { read: ['things.gut', 'things.meal', 'things.mix', 'things.kg', 'bodies.all', 'time.now'], submit: ['things.lose', 'things.gain'] };
// 마른 것이 삭는 빠르기 kg/분(live.js 와 같은 값) · 세는 간격(초). 남는 몫은 먹은 것의 속에서 나온다(0-kernel/stuff.js 의 meal). 오줌과 땀과 숨은 「몸이 씀」이다
const GONE = 0.0042,
  EACH = 600;
// 느린 법칙: 몸속에서 남는다
export const make = (read, submit, truth) => {
  const { things, bodies, time } = read,
    { dung } = truth;
  return {
    run: () => {
      if (time.now() % EACH || !dung) return;
      for (const b of bodies.all()) {
        if (!b.alive) continue;
        for (const o of things.gut(b.k)) {
          if (!things.mix(o.kind).rows.length || o.s.spent >= 1) continue;
          const each = things.kg(o.k) / o.n,
            e = things.meal(o),
            n = Math.min(o.n, (GONE * (1 + (3 * e.L) / each) * Math.min(0.9, e.left / each) * (EACH / 60)) / each);
          if (n > 1e-9) submit([['things.lose', o.k, n, o.at], ['things.gain', { kind: dung, n: n * each, s: { spent: 1, rot: 0.5 } }, { gut: b.k }]], b.k);
        }
      }
    },
  };
};
