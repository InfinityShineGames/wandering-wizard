// 하루의 물과 마른 것의 셈(kg): 먹고 마신 것 = 몸에 는 것 + 뱃속에 는 것 + 오줌 + 똥 + 숨과 땀. 앉아 있는 이에게 하루 세 끼를 넣고 네 시간마다 누인다. node scenes/80/ledger.mjs <먹을 것> [하루 kg] [마실 물 kg] [며칠]
import { man, pose, rest } from '../../engine/test/kit.js';
import { scene } from '../../engine/test/kit4.js';
import { K, B } from '../tmp/kit.mjs';
const [food = '익은 마', eat = 2, drink = 1.5, days = 3] = process.argv.slice(2), V = { act: { do: 'part', how: 'drop', what: { gut: 1 } } };
const raw = food === '마', like = '마', s1 = raw ? {} : { s: { set: 1 } };
const kinds = Object.fromEntries(['마', '개울물', '옷', '뒷거름', '오줌'].filter((k) => K.kinds[k]).map((k) => [k, structuredClone(K.kinds[k])]));
const w = scene([], { sky: { air: { day: 22, night: 22 }, wind: 0 }, more: { kinds, truth: B.kinds, mats: structuredClone(K.mats) }, people: [man(1, [0, 0, 0], { clad: [{ kind: '옷' }], body: { hunger: 20, thirst: 10, tired: 5, sleepy: 5, gut: 0 } })], plans: { 1: [[pose('sit'), ...Array.from({ length: 6 * days }, () => [rest(4 * 3600), V]).flat(), rest(1e8)]] } });
const k = w.k(1), T = w.own.things.read, L = w.bench.from.flesh.lives(), two = (o) => ((q) => [q, T.kg(o.k) - q])(T.own(o.k)), add = (a, b, s = 1) => a.map((v, i) => v + s * b[i]);
const body = () => ((h) => [h[L.sap], Object.entries(h).reduce((s, [n, v]) => s + (n === L.sap ? 0 : v), 0)])(T.holds(k)), low = (n) => T.gut(k).filter((o) => o.at.low === 1 && o.kind === n).map(two).reduce((a, b) => add(a, b), [0, 0]), gut = () => T.gut(k).map(two).reduce((a, b) => add(a, b), [0, 0]);
let D, was, n = 0;
for (let d = 0; d < days; d++) {
  const b0 = body(), g0 = gut(); D = { in: [0, 0], 오줌: [0, 0], 뒷거름: [0, 0], 번: [0, 0] };
  for (let m = 0; m < 1440; m++) {
    if ([60, 360, 660].includes(m)) for (const th of [{ kind: like, n: 1 }, { kind: '개울물', n: drink / 3 }]) {
      const g = gut(), one = K.kinds[th.kind].flows ? th.n : null;
      w.bench.sub.submit([['things.gain', { kind: th.kind, n: one ?? 1, ...(th.kind === like ? s1 : {}) }, { gut: k }, '넣음']], 'x' + n++);
      if (one === null) { const o = T.gut(k).find((x) => x.kind === th.kind && !x.at.low), each = T.kg(o.k) / o.n; const more = eat / 3 / each - 1; if (more > 1e-6) w.bench.sub.submit([['things.gain', { kind: th.kind, n: more, ...s1 }, { gut: k }, '넣음']], 'x' + n++); }
      D.in = add(D.in, add(gut(), g, -1));
    }
    was = ['오줌', '뒷거름'].map(low); w.run(60);
    ['오줌', '뒷거름'].forEach((q, i) => { const now = low(q); if (now[0] + now[1] < was[i][0] + was[i][1] - 0.004) (D[q] = add(D[q], was[i])), D.번[i]++; });
  }
  const B1 = add(body(), b0, -1), G = add(gut(), g0, -1), air = add(add(add(add(D.in, B1, -1), G, -1), D.오줌, -1), D.뒷거름, -1), f = ([a, b]) => `물 ${a.toFixed(3)} 마른 것 ${b.toFixed(3)}`;
  console.log(`${d + 1}일 ${food} | 들어온 ${f(D.in)} = 몸 ${f(B1)} + 뱃속 ${f(G)} + 오줌(${D.번[0]}번) ${f(D.오줌)} + 똥(${D.번[1]}번) ${f(D.뒷거름)} + 숨과 땀 ${f(air)} | 세계의 어긋남 ${w.even().toExponential(1)} 배고픔 ${w.own.bodies.read.of(k).g.hunger.toFixed(0)} 목마름 ${w.own.bodies.read.of(k).g.thirst.toFixed(0)}`);
}
process.exit();
