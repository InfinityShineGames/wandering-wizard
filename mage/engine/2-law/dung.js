// 먹은 것의 남는 몫이 몸속에서 똥이 된다. 몸이 그것을 놓는 것은 놓기(drop)다
export const needs = { read: ['things.gut', 'things.kg', 'bodies.all', 'time.now'], submit: ['things.lose', 'things.gain'] };
// 먹은 것 1kg에서 남는 몫. 하루 1.5kg을 먹고 0.25kg을 눈다. 오줌과 땀과 숨은 「몸이 씀」이다 · 삭는 빠르기 kg/분(live.js 와 같은 값) · 세는 간격(초)
const LEFT = 0.17,
  GONE = 0.0042,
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
          if (!truth.kinds[o.kind]?.eat?.kcal) continue;
          const each = things.kg(o.k) / o.n,
            n = Math.min(o.n, (GONE * LEFT * (EACH / 60)) / each);
          submit([['things.lose', o.k, n, o.at], ['things.gain', { kind: dung, n: n * each, s: {} }, { gut: b.k }]], b.k);
        }
      }
    },
  };
};
