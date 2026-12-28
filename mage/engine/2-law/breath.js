// 숨. 못 들이는 동안 모자란 만큼이 차고, 트이면 풀린다. 다 모자라면 숨진다. 언제 막혔고 언제 트였는지는 그 초에 적는다
// 지금 막는 것은 물뿐이다. 이어 붙일 것: 땅과 물건에 묻힌 입, 남은 산소가 적은 방, 힘껏 쓴 몸이 태우는 만큼(사용자 2026-12-28 19:59 「물로 마치고 나머지는 확장해」)
import { breath as lack, LACK, FILL } from '../0-kernel/body.js';
export const needs = {
  read: ['bodies.all', 'time.now', 'from.float'],
  submit: ['bodies.gasp', 'bodies.ail', 'bodies.die'],
  on: ['things.place', 'things.shape', 'ground', 'bodies.told', 'bodies.sleep', 'bodies.wake'],
};
// 모자랐던 만큼 앓는다. 반쯤까지는 거의 없고 끝에서 이만큼이다. 잠정
const HARM = 80;
export const make = (read, submit, truth) => {
  const { bodies, time, from } = read;
  // names 바뀐 것의 이름마다 그 번호들. 없으면 모두 본다
  const run = (_, names) => {
    const t = time.now(),
      who = names?.get && !names.has('ground') ? new Set([...names.values()].flatMap((L) => [...L])) : null;
    for (const b of bodies.all()) {
      if (!b.alive || (who && !who.has(b.k))) continue;
      const v = lack(b.gasp, t),
        shut = from.float.under(b.k, t),
        r = shut ? LACK : v > 0 ? FILL : 0,
        ail = HARM * (v / 100) * (v / 100) - b.sick;
      if (v >= 100) submit([['bodies.die', b.k, t, truth.why.gone]], b.k);
      else if (r !== b.gasp.r) submit([['bodies.gasp', b.k, v, t, r], ...(ail > 0 ? [['bodies.ail', b.k, ail]] : [])], b.k);
      else if (shut && ail > 0) submit([['bodies.ail', b.k, ail]], b.k);
    }
  };
  return { run };
};
