// 검토 75(대원칙) 초점 3의 짝: 눌려 들어가는 바닥(0-kernel/drape.js press) · 부위가 버티는 세기(0-kernel/harm.js) · 다리가 삼키는 일. node scenes/75/laws.mjs [이름의 한 토막 …]. 엔진은 읽기만 한다
// 짐작은 돌리기 앞에 적었고, 돌린 뒤에 고치지 않았다
import { scene } from '../../engine/test/kit4.js';
import { man, rest } from '../../engine/test/kit.js';
import { eases } from '../../engine/0-kernel/drape.js';
import { legs } from '../../engine/0-kernel/harm.js';
const r = (v, n = 2) => (Array.isArray(v) ? v.map((x) => r(x, n)) : typeof v === 'number' ? Math.round(v * 10 ** n) / 10 ** n : v),
  say = (...a) => console.log(' ', ...a),
  slab = (h, y = 0) => [{ block: [0, y + h[1], 0], h }],
  who = (key, p, x = {}) => man(key, p, { ...x, at: { p, dir: [0, 1], pose: x.pose ?? 'lie' }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold: 0, ...x.body } }),
  now = (w) => w.own.time.read.now(),
  put = (w, k, p) => w.bench.sub.submit([['things.move', k, w.T.of(k).n, w.T.of(k).at, { p, q: [0, 0, 0, 1] }]], 0, '검토'),
  W = (w, k = w.k(1)) => JSON.stringify(Object.fromEntries(Object.entries(w.own.bodies.read.of(k).wounds ?? {}).map(([a, b]) => [a, r(b, 1)])));
/* 판돌 위에 누운 몸. 밑에 무른 켜 soft(m), 등 밑에 솟은 돌 high(m), 여러 개 n */
const bed = ({ soft = 0, high = 0, wide = 0.15, n = 1, x = {}, mat = '마른풀', nm = '요', mats, dead, H = 0 }) => {
  const kinds = { 판: { mat: '돌', parts: slab([0.6, 0.05, 1.2]) }, [nm]: { mat, parts: slab([0.6, soft / 2, 1.2]) }, 솟은돌: { mat: '돌', parts: slab([wide, high / 2, wide]) } },
    y = 0.1 + soft,
    w = scene([{ kind: '판', at: { p: [0, 0, 0] } }, ...(soft ? [{ kind: nm, at: { p: [0, 0.1, 0] } }] : []), ...(high ? Array.from({ length: n }, (_, i) => ({ kind: '솟은돌', at: { p: [0, y, n === 1 ? 0 : -0.76 + (1.52 * i) / (n - 1)] } })) : [])], { people: [who(1, [0, y + high, 0], x)], plans: { 1: [[rest(1e6)]] }, more: { kinds, ...(mats ? { mats } : {}) } });
  if (dead) w.own.bodies.do.die(w.k(1), now(w), 'x');
  const u = w.bench.from.under.of(w.k(1)), s = w.T.of(w.k(1)).shape[0];
  const e = u && eases({ kg: w.T.load(w.k(1)), r: s.r, long: Math.abs(s.rod[1][2] - s.rod[0][2]), share: u.share, soft: u.soft });
  if (H) w.run(H);
  return { share: r(u?.share, 3), soft: r(u?.soft, 3), eases: r(e, 3), by: u?.by ? w.T.of(u.by).kind : 0, sore: H ? r(w.own.bodies.read.of(w.k(1)).g.sore, 1) : undefined };
};
const line = (nm, o) => say(nm, JSON.stringify(bed(o)));
const P = {
  솟음: ['등 밑의 솟은 돌만 0 · 0.5 · 1 · 2 · 3 · 5 · 8 · 9.9 · 10.1 · 12 · 18cm. 켜 없음과 켜 10cm. 짐작: 이어서 준다. 그러나 under.js 의 「부스러기는 몸을 안 들어 올린다」(높이 10cm, 너비 20cm)에서 뚝 갈린다', async () => {
    for (const soft of [0, 0.1]) for (const high of [0, 0.005, 0.01, 0.02, 0.03, 0.05, 0.08, 0.099, 0.101, 0.12, 0.18]) line(`켜 ${soft * 100}cm 솟음 ${r(high * 100, 1)}cm(너비 18cm)`, { soft, high, wide: 0.09 });
    for (const wide of [0.05, 0.099, 0.101, 0.2, 0.4]) line(`솟음 5cm 너비 ${r(wide * 200, 1)}cm`, { high: 0.05, wide });
  }],
  무게: ['같은 몸 모양에 무게만 6.3 · 63 · 630kg. 켜 10cm 위에 5cm 솟음. 짐작: 눌려 들어가는 만큼(share)이 무게를 안 읽어 셋이 글자까지 같다', async () => {
    for (const kg of [6.3, 63, 630]) line(kg + 'kg', { soft: 0.1, high: 0.05, wide: 0.12, x: { kg } });
    line('63kg 숨진 이', { soft: 0.1, high: 0.05, wide: 0.12, dead: 1 });
    line('이름만 다른 켜', { soft: 0.1, high: 0.05, wide: 0.12, nm: '거시기' });
  }],
  켜: ['켜의 두께 0 · 1 · 3 · 10 · 30cm, 켜의 재질만 마른풀 · 천 · 가죽 · 흙, 솟은 돌의 수 0 · 1 · 3 · 5. 짐작: 재질이 얼마나 뻣뻣한지는 안 읽어, 무른 표시만 있으면 셋이 같다', async () => {
    for (const soft of [0, 0.01, 0.03, 0.1, 0.3]) line(`켜 ${soft * 100}cm`, { soft, high: 0.05, wide: 0.12 });
    for (const mat of ['마른풀', '천', '가죽', '흙', '나무']) line('재질 ' + mat, { soft: 0.1, high: 0.05, wide: 0.12, mat });
    for (const n of [0, 1, 3, 5]) line('솟은 돌 ' + n, { soft: 0.1, high: n ? 0.05 : 0, wide: 0.12, n: n || 1 });
  }],
  배김: ['깨어 두 시간 누워 있으면 배기는 만큼. 솟음 9.9cm와 10.1cm(너비 18cm), 5cm와 0. 짐작: 9.9는 0과 같고 10.1은 훨씬 더 배긴다', async () => {
    for (const high of [0, 0.05, 0.099, 0.101]) line(`솟음 ${r(high * 100, 1)}cm`, { high, wide: 0.09, H: 7200 });
  }],
  다리셈: ['셈만: 다리가 다 삼키는 높이 = legs ÷ 무게. 어른 63kg 1.7m, 같은 키에 126kg, 아이 16kg 1.0m, 거인 500kg 3.4m. 힘(strong)은 저마다 12. 그리고 힘을 무게대로. 짐작: 무게를 안 읽어 거인은 0.3m, 아이는 2.8m', async () => {
    const g = { tired: 5, cold: 0, hunger: 5 };
    for (const [nm, kg, tall, strong] of [['어른', 63, 1.7, 1], ['같은 키 두 배 무게', 126, 1.7, 1], ['아이', 16, 1, 1], ['아이(힘도 무게대로)', 16, 1, 16 / 63], ['거인', 500, 3.4, 1], ['거인(힘도 무게대로)', 500, 3.4, 500 / 63]]) { const J = legs({ alive: 1, strong, sick: 0, g, tall, wounds: {} }, 1, 0); say(nm, r(J, 0) + 'J', '| 안 다치고 뛰어내리는 높이', r(J / (kg * 9.8), 2) + 'm'); }
  }],
  떨어짐: ['돌판에 떨어진다. 자는 채 1m: 무게만 6.3 · 63 · 630(키도 닮은꼴로), 숨진 이. 깬 채 서서 2m: 어른 · 아이 · 거인(힘은 저마다 12) · 숨진 이. 짐작: 자는 채는 무게를 바꿔도 같다(닮은꼴). 서서는 다리가 무게를 안 읽어 거인이 훨씬 더 다친다', async () => {
    const f = (nm, { x = {}, pose = 'lie', h = 1, awake, dead } = {}) => {
      const w = scene([{ kind: '판', at: { p: [0, 0, 0] } }], { people: [who(1, [4, 0, -4], { ...x, pose })], plans: { 1: [[rest(1e6)]] }, more: { kinds: { 판: { mat: '돌', parts: slab([1.2, 0.05, 1.6]) } } } });
      if (dead) w.own.bodies.do.die(w.k(1), now(w), 'x'); else if (!awake) w.own.bodies.do.sleep(w.k(1), now(w));
      put(w, w.k(1), [0, 0.1 + h, 0]); w.run(4);
      say(nm, '| 상처', W(w), '| 앓음', r(w.own.bodies.read.of(w.k(1)).sick, 0));
    };
    f('자는 채 1m 어른 63kg'); f('자는 채 1m 아이 6.3kg 0.79m', { x: { kg: 6.3, tall: 0.79, age: 5 } }); f('자는 채 1m 거인 630kg 3.66m', { x: { kg: 630, tall: 3.66 } }); f('숨진 이 1m', { dead: 1 });
    for (const [nm, x] of [['어른', {}], ['같은 키 126kg', { kg: 126 }], ['아이 16kg', { kg: 16, tall: 1, age: 5 }], ['거인 500kg', { kg: 500, tall: 3.4 }]]) f('깬 채 서서 2m ' + nm, { x, pose: 'stand', awake: 1, h: 2 });
    f('숨진 이 서서 2m', { pose: 'stand', dead: 1, h: 2 });
    f('자는 아이 16kg 0.6m', { x: { kg: 16, tall: 1, age: 5 }, h: 0.6 }); f('자는 어른 0.6m', { h: 0.6 }); f('자는 어른 0.3m', { h: 0.3 });
  }],
};
const only = process.argv.slice(2), T0 = Date.now();
for (const [n, [guess, f]] of Object.entries(P)) {
  if (only.length && !only.some((q) => n.includes(q))) continue;
  /* 자리를 얻은 뒤로 90초까지 */ if (Date.now() - T0 > 90000) { console.log('# ' + n + ' 못 돌림(때가 다 됨)'); continue; }
  console.log(`# ${n}\n  ${guess}`);
  try { await f(); } catch (e) { console.log('  못 돌림:', e.stack.split('\n').slice(0, 4).join(' | ')); }
}
