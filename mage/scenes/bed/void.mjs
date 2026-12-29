// 시켜서 누운 채(on) 또는 1m 떨어진 데(off)에서 볼일을 보게 하고, 한 시간 뒤까지 무엇이 달라지나
import { home } from '../../engine/test/home.js';
import { man, pose, rest } from '../../engine/test/kit.js';
import { scene } from '../../engine/test/kit4.js';
import { K } from '../tmp/kit.mjs';
const pick = Object.fromEntries(['침대', '옷', '양동이'].map((k) => [k, structuredClone(K.kinds[k])]));
const VOID = { act: { do: 'part', how: 'drop', what: { gut: 1 } } };
const go = (where) => {
  const first = [{ kind: '침대', at: { p: [0, 0, 0] } }];
  const w = scene(first, { sky: { air: { day: 12, night: 12 }, wind: 0 }, more: { kinds: pick, mats: structuredClone(K.mats) }, people: [man(1, where === 'off' ? [1.6, 0, 0] : [0, 0, 0], { ...(where === 'off' ? {} : { at: { bed: 0 } }), clad: [{ kind: '옷' }], body: { hunger: 10, thirst: 10, tired: 5, sleepy: 5, gut: 70 } })], plans: { 1: [[...(where === 'off' ? [] : [pose('lie')]), ...(where === 'no' ? [] : [VOID]), rest(1e8)]] } });
  const all = () => w.own.things.read.all(), k = w.k(1);
  for (const m of [0, 1, 5, 30, 60]) {
    while (w.own.time.read.now() < 36000 + m * 60 + 1) w.run(m ? 10 : 1);
    const g = w.own.bodies.read.of(k).g, T = w.T, f = (o) => `${o.kind} ${T.kg(o.k).toFixed(3)} ${o.at.on ?? ''}${o.at.p?.map((v) => v.toFixed(2)) ?? JSON.stringify(o.at)} ${JSON.stringify(o.s)} ${JSON.stringify(o.of ?? {})}`;
    console.log(where, m + '분', 'cold', g.cold.toFixed(1), 'full', g.full?.toFixed(1), 'dirt', g.dirt.toFixed(1), 'at', T.at(k, 0).p.map((v) => v.toFixed(2)).join());
    for (const o of all()) if (o.k !== k) console.log('   ', f(o).slice(0, 330));
  }
};
for (const x of (process.argv[2] ?? 'on,off').split(',')) go(x);
