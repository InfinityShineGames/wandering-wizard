// 들고 있기. 쥔 이들의 드는 힘을 다 더해 무게를 버티나. 하나가 놓거나, 다치거나, 위에 무엇이 더 얹혀 모자라게 되면 그 초에 떨어지기 시작한다
import { holderOf } from '../1-world/1-own/things.js';
export const needs = { read: ['things.of', 'things.at', 'things.load', 'things.held', 'time.now', 'from.lift', 'bodies.of'], submit: ['things.let', 'bodies.feel'], on: ['things.place', 'bodies.hurt'] };
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  return {
    run: (moved, names) => {
      const S = new Set();
      for (const m of moved)
        /* 쥔 것의 위나 속에서 달라졌어도 쥔 손이 느낀다 */ for (let k = m.k; k !== undefined && things.of(k) && !bodies.of(k); k = holderOf(things.of(k).at)[0]) if (things.of(k).at.hand) S.add(k);
      for (const b of names.get('bodies.hurt') ?? []) for (const o of things.held(b)) S.add(o.k);
      for (const k of [...S].sort((a, b) => a - b)) {
        const o = things.of(k);
        if (!o?.at.hand) continue;
        const most = o.at.hand.reduce((s, h) => s + from.lift(h), 0);
        if (things.load(k) <= most + 0.01) continue;
        const w = things.at(k, time.now());
        submit(o.at.hand.map((h) => ['things.let', k, h, { p: w.p, q: w.q }]), k);
        for (const h of o.at.hand) if (bodies.of(h)?.alive) submit([['bodies.feel', h, { what: 'heavy', n: Math.round(things.load(k)) }]], h);
      }
    },
  };
};
