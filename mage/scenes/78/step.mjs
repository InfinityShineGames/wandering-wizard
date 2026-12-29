// 검토 78 · 초점 3-2: 내려서는 것도 떨어지는 것이다. node scenes/78/step.mjs [높이|무게|업은이|거꾸로|잠정]
import { scene } from '../../engine/test/kit4.js';
import { man, rest, pose, carry } from '../../engine/test/kit.js';
const block = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }), T0 = Date.now(), r = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n;
const down = (name, H, x = {}) => {
  const kinds = { 단: block('돌', [0.6, H / 2, 0.6]), 진돌: block('돌', [0.15, 0.1, 0.24]) }, me = man(1, [0, H, 0], { ...x.who, body: { hunger: 20, thirst: 20, tired: 10, sleepy: 8, gut: 0, ...x.body }, ...(x.stone ? { hand: [{ kind: '진돌' }] } : {}) }), two = x.two && man(2, [0, H, 0.35], { ...x.two });
  let w; try { w = scene([{ kind: '단', at: { p: [0, 0, 0] } }], { sky: '맑음', people: two ? [me, two] : [me], plans: { 1: [[rest(2), ...(x.first ?? []), { act: { do: 'pose', pose: 'stand', at: [x.far ?? 1, 0, 0] } }, rest(1e5)]] }, more: { kinds } }); } catch (e) { return console.log(name, '못 세움', e.message.slice(0, 200)); }
  if (x.wound) w.bench.sub.submit([['bodies.hurt', w.k(1), 'leg', x.wound]], 0);
  w.run(x.sec ?? 20);
  const show = (k) => { const b = w.own.bodies.read.of(w.k(k)); return `${JSON.stringify(Object.fromEntries(Object.entries(b.wounds).filter(([, v]) => v > 0.05).map(([p, v]) => [p, r(v)])))}${b.alive ? '' : ' 숨짐'} 높이 ${r(w.at(k)[1], 2)}`; };
  console.log(name.padEnd(34), show(1), two ? '| 업힌 이 ' + show(2) + ' 업혔나 ' + (w.T.of(w.k(2)).at.back !== undefined) : '', '|', w.did(1).slice(0, 4).map((d) => d.do + (d.no ? '!' + d.no : '')).join(' '));
};
const J = {
  높이() { for (const H of [0.3, 0.8, 0.82, 1.2, 1.6, 2, 2.3, 2.6, 3.5, 5]) down(`${H}m`, H); },
  무게() { for (const [n, q] of [['6.3kg(뼈만)', { kg: 6.3 }], ['63kg', {}], ['126kg', { kg: 126 }], ['630kg', { kg: 630 }], ['아이 1.1m 18kg', { age: 6, tall: 1.1, kg: 18, strong: 3 }], ['거인 3.4m 504kg', { tall: 3.4, kg: 504, strong: 48 }]]) for (const H of [1.6, 2.6]) down(`${n} ${H}m`, H, { who: q }); },
  업은이() { for (const H of [0.7, 1.6, 2.6]) { down(`혼자 ${H}m`, H); down(`아이를 업고 ${H}m`, H, { two: { age: 6, tall: 1.1, kg: 18, strong: 3 }, first: [carry({ p: [0, H, 0.35], face: 2 }), rest(1)] }); down(`어른을 업고 ${H}m`, H, { two: {}, first: [carry({ p: [0, H, 0.35], face: 2 }), rest(1)] }); } },
  다리() { for (const [n, x] of [['성한 다리', {}], ['다리 90 다침', { wound: 90 }], ['고단함 95', { body: { tired: 95 } }], ['힘 1/10', { who: { strong: 1.2 } }], ['힘 열 배', { who: { strong: 120 } }]]) for (const H of [0.7, 1.6, 2.2]) down(`${n} ${H}m`, H, x); },
};
for (const n of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(J)) { console.log(`\n== ${n}`); try { J[n](); } catch (e) { console.log('멎음', e.stack.slice(0, 300)); } } console.log('돈 때', Math.round((Date.now() - T0) / 1000) + '초');
