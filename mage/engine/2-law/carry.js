// 들고 있기. 쥔 이들의 드는 힘을 다 더해 무게를 버티고, 쥔 데가 무게중심을 떠받치나. 하나가 놓거나, 다치거나, 위에 무엇이 더 얹혀 모자라게 되면 그 초에 떨어지기 시작한다
// 버티는 팔은 지친다. 남은 힘이 짐보다 작아지면 팔이 처지며 짐이 밑에 내려앉는다
import { holderOf } from '../1-world/1-own/things.js';
import { winces } from '../0-kernel/might.js';
import { fades } from '../0-kernel/toil.js';
export const needs = { read: ['things.of', 'things.at', 'things.load', 'things.held', 'things.boxes', 'bodies.of', 'bodies.all', 'time.now', 'from.heave', 'from.lift', 'from.bearing', 'from.gap', 'from.seat'], submit: ['things.let', 'things.tip', 'bodies.feel', 'bodies.bear'], on: ['things.place', 'bodies.hurt', 'bodies.sear'] };
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  // 앞에 센 때부터 지금까지 버틴 만큼 지치고, 지금부터 버틸 무게를 적는다
  const bear = (who) => {
    const b = bodies.of(who);
    if (!b?.alive) return;
    const t = time.now(),
      kg = from.bearing(who),
      most = from.lift(who),
      weak = b.arm.kg || b.arm.weak ? 100 * fades(b.arm.weak / 100, most > 0 ? b.arm.kg / most : 0, t - b.arm.t) : 0;
    if (kg !== b.arm.kg || weak > 0.01 || b.arm.weak) submit([['bodies.bear', who, kg, t, weak > 0.01 ? weak : 0]], who);
  };
  // slow 팔이 서서히 처졌다: 힘이 모자라도 내려가는 짐은 붙들 수 있으므로 떨어뜨리지 않고 밑에 닿을 때까지 따라 내려간다
  const holds = (k, slow) => {
    const o = things.of(k);
    if (!o?.at.hand) return;
    const how = from.heave(k);
    if (how) {
      /* 쥔 데가 무게중심을 떠받치지 못하면 먼 끝이 땅에 끌린다. 쥔 손은 끝이 무거운 것을 느낀다 */ if (how.low?.join() !== o.at.low?.join()) {
        submit([['things.tip', k, how.low ?? null]], k);
        if (how.low) for (const h of o.at.hand) submit([['bodies.feel', h, { what: 'heavy', n: Math.round(things.load(k)) }]], h);
      }
      return;
    }
    const w = things.at(k, time.now()),
      far = slow ? from.gap(k, things.boxes(k, time.now())) : null,
      to = far === null ? { p: w.p, q: w.q } : from.seat(k, [w.p[0], w.p[1] - far, w.p[2]], w.q);
    submit(o.at.hand.map((h) => ['things.let', k, h, to]), k);
    /* 아파서 놓친 손은 무거운 줄 모른다 */ for (const h of o.at.hand) if (bodies.of(h)?.alive && !winces(bodies.of(h), 'arm')) submit([['bodies.feel', h, { what: 'heavy', n: Math.round(things.load(k)) }]], h);
  };
  return {
    run: (moved, names) => {
      if (!names) {
        const L = bodies.all().filter((b) => b.arm.kg || b.arm.weak);
        for (const b of L) bear(b.k);
        for (const b of L) for (const o of things.held(b.k)) holds(o.k, 1);
        return;
      }
      const S = new Set();
      for (const m of moved)
        /* 쥔 것의 위나 속에서 달라졌어도 쥔 손이 느낀다 */ for (let k = m.k; k !== undefined && things.of(k) && !bodies.of(k); k = holderOf(things.of(k).at)[0]) if (things.of(k).at.hand) S.add(k);
      for (const b of [...(names.get('bodies.hurt') ?? []), ...(names.get('bodies.sear') ?? [])]) for (const o of things.held(b)) S.add(o.k);
      /* 쥔 무게가 달라진 이는 여기까지 버틴 만큼을 센다 */ for (const b of bodies.all()) if (b.alive && from.bearing(b.k) !== b.arm.kg) bear(b.k);
      const L = [...S].sort((a, b) => a - b);
      for (const k of L) holds(k);
    },
  };
};
