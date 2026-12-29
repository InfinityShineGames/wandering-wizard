// 미는 힘은 무게를 읽나, 나이와 산 것인지를 읽나. 걸어와 부딪힌다 · 그 자리에 앉는다. 받는 쪽의 무게만 바꾼 줄과, 가벼운 어른 · 무거운 아이. node scenes/81/push.mjs
import { man, rest, pose } from '../../engine/test/kit.js';
import { scene } from '../../engine/test/kit4.js';
import { K } from '../tmp/kit.mjs';
const kinds = Object.fromEntries(['양동이', '돌'].map((k) => [k, structuredClone(K.kinds[k])]));
const run = (name, a, b, { dead, asleep } = {}) => {
  try {
    const P = (i, p, q) => man(i, p, { dir: [i === 1 ? 1 : -1, 0], ...q, body: { hunger: 10, thirst: 10, tired: 5, sleepy: 5, gut: 0 } });
    const w = scene([], { sky: { air: { day: 20, night: 20 }, wind: 0 }, more: { kinds, mats: structuredClone(K.mats) }, people: [P(1, [-3, 0, 0], a), P(2, [0, 0, 0], b)], plans: { 1: [[{ act: { do: 'go', path: [[3, 0, 0]], pace: a.pace ?? 1 } }, rest(1e6)]], 2: [[rest(1e6)]] } });
    if (dead) w.bench.sub.submit([['bodies.die', w.k(2), w.own.time.read.now(), 'breath']], w.k(2));
    const T = w.own.things.read, at = (i) => T.at(w.k(i), w.own.time.read.now()).p; let far = 0;
    for (let s = 0; s < 12; s++) { w.run(1); far = Math.max(far, Math.hypot(at(2)[0], at(2)[2])); }
    const W = (i) => JSON.stringify(Object.fromEntries(Object.entries(w.own.bodies.read.of(w.k(i)).wounds).map(([x, v]) => [x, +v.toFixed(1)])));
    console.log(name.padEnd(22), '받은 이가 밀린 거리', far.toFixed(2), '온 이', at(1).map((v) => v.toFixed(2)).join(), '상처 온', W(1), '받은', W(2));
  } catch (e) { console.log(name, '!!', e.stack.split('\n').slice(0, 4).join(' / ').slice(0, 400)); }
};
const A = { tall: 1.7, kg: 63, age: 30 };
run('어른이 어른을', A, A); run('어른이 30kg 어른을', A, { tall: 1.7, kg: 30, age: 30 }); run('어른이 30kg 아이를', A, { tall: 1.7, kg: 30, age: 8 }); run('어른이 120kg 아이를', A, { tall: 1.7, kg: 120, age: 8 }); run('어른이 120kg 어른을', A, { tall: 1.7, kg: 120, age: 30 });
run('120kg 아이가 어른을', { tall: 1.7, kg: 120, age: 8 }, A); run('30kg 어른이 어른을', { tall: 1.7, kg: 30, age: 30 }, A); run('천천히 어른을', { ...A, pace: 0.3 }, A);
const sit = (name, q, kind, dens, x = 0.28) => {
  try {
    const M = structuredClone(K.mats), kk = structuredClone(kinds); if (dens) M[K.kinds.돌.mat] = { ...M[K.kinds.돌.mat], dens, of: undefined };
    const w = scene([{ kind, at: { p: [x, 0, 0] } }], { sky: { air: { day: 20, night: 20 }, wind: 0 }, more: { kinds: kk, mats: M }, people: [man(1, [0, 0, 0], { ...q, body: { hunger: 10, thirst: 10, tired: 5, sleepy: 5, gut: 0 } })], plans: { 1: [[pose('sit'), rest(1e6)]] } });
    const T = w.own.things.read, o = T.all().find((x) => x.kind === kind); w.run(15); const p = T.at(o.k, w.own.time.read.now()).p;
    console.log('앉기', name.padEnd(18), T.pose(w.k(1)), T.kg(o.k).toFixed(1) + 'kg', '밀린', Math.hypot(p[0] - x, p[2]).toFixed(3), JSON.stringify(w.did(1).slice(0, 2)).slice(0, 160));
  } catch (e) { console.log(name, '!!', e.stack.split('\n').slice(0, 4).join(' / ').slice(0, 400)); }
};
for (const [n, q] of [['어른', A], ['가벼운 어른 25kg', { tall: 1.7, kg: 25, age: 30 }], ['무거운 아이 120kg', { tall: 1.7, kg: 120, age: 8 }]]) { sit(n, q, '양동이'); sit(n, q, '돌'); sit(n + ' 무거운돌', q, '돌', 60000); }
for (const x of [0.15, 0.2, 0.24, 0.32, 0.36, 0.42]) sit('어른, 양동이 ' + x + 'm', A, '양동이', 0, x);
