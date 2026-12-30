// 숨. 못 들이는 동안 몸이 지닌 산소가 태우는 만큼 줄고, 트이면 풀린다. 모자란 만큼 상하고, 다 모자라면 숨진다
// 입이 막히는 때는 그 입이 어디로 가나에서 나온다: 걷고 기는 몸도, 안기고 업힌 몸도 그 초에 입이 있을 데를 미리 따라가 본다
// 산소가 준 방에서는 트여 있어도 모자라 간다. 이어 붙일 것: 땅과 물건에 묻힌 입, 힘껏 쓴 몸이 태우는 만큼(사용자 2026-12-28 19:59 「물로 마치고 나머지는 확장해」)
import { breath as lack, breathes } from '../0-kernel/body.js';
import { idles } from '../0-kernel/toil.js';
import { holderOf } from '../1-world/1-own/things.js';
export const needs = {
  read: ['bodies.all', 'things.of', 'things.mid', 'things.dry', 'time.now', 'from.float', 'from.flesh', 'from.room'],
  submit: ['bodies.gasp', 'bodies.ail', 'bodies.die'],
  on: ['things.place', 'things.shape', 'ground', 'bodies.told', 'bodies.sleep', 'bodies.wake', 'airs.turn'],
};
// 산소가 다할 때까지 막힌 몸이 앓는 만큼. 잠정
const HARM = 80;
export const make = (read, submit, truth) => {
  const { bodies, things, time, from } = read;
  // 저를 지닌 것들. 저부터 땅에 놓였거나 가는 것까지. 뿌리내린 포기는 땅이다: 거기서 그친다
  const chain = (k) => {
    const L = [k];
    for (let h = k; things.of((h = holderOf(things.of(h).at)[0])); ) L.push(h);
    return L;
  };
  // names 바뀐 것의 이름마다 그 번호들. 없으면 모두 본다
  const run = (_, names) => {
    const t = time.now(),
      who = names?.get && !names.has('ground') && !names.has('airs.turn') ? new Set([...names.values()].flatMap((L) => [...L])) : null;
    for (const b of bodies.all()) {
      if (!b.alive) continue;
      const L = chain(b.k);
      if (who && !L.some((k) => who.has(k))) continue;
      const { v, r: was, hurt } = lack(b.gasp, t),
        kg = things.dry(b.k),
        burns = idles(kg, b.asleep, b.age),
        rate = (at) => ((x) => (from.float.under(b.k, at) ? x.lack : x.fill))(breathes(kg, burns, from.room.o2(things.mid(b.k, at), at), from.flesh.now(b.k).draws)),
        r = rate(t),
        /* 가는 길에 잠기고 나오는 초 */ way = things.of(L.at(-1)).at,
        then = [];
      if (v >= 100) {
        submit([['bodies.die', b.k, t, 'breath']], b.k);
        continue;
      }
      if (way.way) for (let at = t + 1, q = r; at <= way.end; at++) if (rate(at) !== q) then.push([at, (q = rate(at))]);
      /* 다 풀린 채 트여 있는 몸에는 적을 것이 없다 */ const same = r === was || (v <= 0 && r < 0 && was <= 0);
      if (same && !hurt && !then.length && !b.gasp.then) continue;
      submit([['bodies.gasp', b.k, v, t, v <= 0 && r < 0 ? 0 : r, then], ...(hurt > 0 ? [['bodies.ail', b.k, HARM * hurt]] : [])], b.k);
    }
  };
  return { run };
};
