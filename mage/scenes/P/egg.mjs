// 큰 법칙 1 「속이 다른 둘이 섞인다」: 가루에 물과 달걀을 넣고 이긴다. node scenes/P/egg.mjs
// 앞: 이길 때 먹은 것을 「머금은 물」(무게만 있는 수)로 적어, 달걀 속 0.4kg을 먹은 덩이가 물 0.4kg을 먹은 덩이와 같았다(단백질 50g이 물이 됨)
// 뒤: 먹은 것은 제 속(of)을 가지고 덩이의 속이 된다. 짝: 물만 넣으면 앞뒤가 같고, 이름만 다른 것도 같고, 넣는 차례를 바꿔도 같고, 양이 열 배여도 합이 맞는다
// 남은 것(안 나옴): 통째인 달걀은 깨져도 딱딱한 반쪽 둘이다(2-law/harm.js `K.rind ? 2`와 달걀이 한 덩이로 적힌 자료). 껍데기 그릇에 속을 담아 떨어뜨리면 속이 솥 안이 아니라 허공의 한 점(p)에 놓인다
import { live, all, submit, tub, inside, r } from '../laws/경우/lib.mjs';
const YOLK = { 물: 0.752, 단백질: 0.125, 기름: 0.105, 당: 0.008, 광물: 0.01 }, N = ['물', '단백질', '기름', '전분'];
const kinds = { 흙솥: { mat: '질그릇', holds: 9, opens: 1, parts: tub([0.12, 0.13, 0.12], 0.008) }, 큰솥: { mat: '질그릇', holds: 90, opens: 1, parts: tub([0.26, 0.28, 0.26], 0.012) }, 알껍데기: { mat: '달걀껍데기', holds: 0.06, parts: tub([0.022, 0.027, 0.022], 0.00036) }, 알속: { mat: '물', flows: 1, fill: 1 }, 딴이름: { mat: '물', flows: 1, fill: 1 }, 물: { mat: '물', flows: 1 } };
const sum = (w, pot) => w.T.all().filter((x) => x.kind !== pot).map((x) => inside(w, x)).reduce((a, q) => Object.fromEntries(['kg', ...N].map((n) => [n, a[n] + (q[n] ?? 0)])), Object.fromEntries(['kg', ...N].map((n) => [n, 0])));
const run = (name, flour, put, { pot = '흙솥', kg = 0.8, late = [], J = 3000 } = {}) => {
  const w = live([{ kind: pot, at: { p: [0, 0, 0] } }, { kind: flour, n: kg, at: { in: 0 } }, ...put, { kind: '흙솥', at: { p: [3, 0, 0] } }, ...late.map((o) => ({ ...o, at: { in: 2 + put.length } }))], { S: [{}, { fine: 60000 }], kinds });
  const o = () => all(w, flour).sort((a, b) => b.n - a.n)[0], knead = (J) => { for (let i = 0; i < 20; i++) { submit(w, [['things.turn', o().k, { work: { knead: J / 20 } }]]); w.run(1); } };
  w.run(3); const was = sum(w, pot);
  if (late.length) { knead(200); for (const q of w.T.all().filter((x) => x.at.in === all(w, '흙솥').at(-1).k)) submit(w, [['things.move', q.k, q.n, q.at, { in: all(w, pot)[0].k }]]); }
  knead(J); const q = inside(w, o()), now = sum(w, pot);
  console.log(name, JSON.stringify({ 덩이: Object.fromEntries(['kg', ...N].map((n) => [n, q[n] ?? 0])), 넣은합: was, 뒤의합: now, 어긋남g: Object.fromEntries(N.map((n) => [n, 1000 * (q[n] ?? 0) - 1000 * was[n]])), 밖에남음: w.T.all().filter((x) => x.kind !== '흙솥' && x.kind !== pot && x.k !== o().k).map((x) => [x.kind + (x.marks?.broken ? '(깨짐)' : ''), r(x.n, 3), x.at.in !== undefined ? '그릇 안' : '밖']) }, (k, v) => r(v)));
};
const egg = (n, kind = '알속') => ({ kind, n: 0.0495 * n, of: YOLK, at: { in: 0 } }), water = (n) => ({ kind: '물', n, at: { in: 0 } });
const S = {
  물만: () => run('그대로: 메밀 0.8 + 물 0.4', '메밀', [water(0.4)]),
  속1: () => run('메밀 0.8 + 물 0.4 + 달걀 속 하나', '메밀', [water(0.4), egg(1)]),
  속3: () => run('메밀 0.8 + 물 0.3 + 달걀 속 셋', '메밀', [water(0.3), egg(3)]),
  속만: () => run('메밀 0.8 + 달걀 속 여덟(물 없이)', '메밀', [egg(8)]),
  밀: () => run('밀 0.8 + 물 0.3 + 달걀 속 셋', '밀', [water(0.3), egg(3)]),
  딴이름: () => run('이름만 다른 속 셋', '메밀', [water(0.3), egg(3, '딴이름')]),
  나중: () => run('속 셋을 이기다 나중에', '메밀', [water(0.3)], { late: [egg(3)] }),
  물나중: () => run('물을 이기다 나중에', '메밀', [egg(3)], { late: [water(0.3)] }),
  열배: () => run('열 배: 메밀 8 + 물 3 + 달걀 속 서른', '메밀', [water(3), egg(30)], { pot: '큰솥', kg: 8, J: 30000 }),
  통: () => run('안 나옴: 통째인 달걀을 60cm에서 떨어뜨림', '메밀', [water(0.4), { kind: '달걀', at: { p: [0, 0.6, 0] } }]),
  껍데기: () => run('안 나옴: 껍데기 그릇에 담은 속을 60cm에서', '메밀', [water(0.4), { kind: '알껍데기', at: { p: [0, 0.6, 0] } }, { kind: '알속', n: 0.0495, of: YOLK, at: { in: 3 } }]),
};
for (const n of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(S)) try { S[n](); } catch (e) { console.log(n, '못 돌림', (e.stack ?? String(e)).slice(0, 600)); }
