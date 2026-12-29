// 검토 75 초점 1의 짝: 덕 나누기(2-mind/credit.js)만 떼어. 세계 없이 식만 부른다. node scenes/75/credit.mjs
// 짐작은 돌리기 앞에 적었고, 돌린 뒤에 고치지 않았다
import { credit } from '../../engine/2-mind/credit.js';
const r = (v) => Math.round(v * 100) / 100, HELD = 30,
  idle = { cold: [20, 12], hunger: [7.2, 0], hurt: [0, 0] };
/* 한 가지를 거듭 겪는다. was → now 를 n 번. 저마다 { b 믿는 것, held 몇 번 겪은 셈인가 } */
const again = (cues, g, was, now, n, h = 0.01, doubt = 0.6) => {
  const L = cues.map((c) => ({ ...c, b: { ...c.b }, n: c.n ?? {} })), out = [L.map((c) => r(c.b[g] ?? 0))];
  for (let i = 0; i < n; i++) {
    const { know, seen } = credit(L, { [g]: was }, { [g]: now }, { h, idle, doubt });
    for (const [k, q, v] of know) L.find((c) => c.key === k).b[q] = v;
    for (const c of L) Object.assign(c, { one: seen[c.key].one, n: seen[c.key].n, held: undefined });
    out.push(L.map((c) => r(c.b[g] ?? 0)));
  }
  return out.map((v) => v.join('/')).join(' → ');
};
console.log('# 찬물: 1.2kg 마실 때마다 추위가 46에서 69로 뛴다. 물려받은 앎은 1kg에 +2. 바르면 +19. 짐작: 서른 번 겪은 셈이라 열 번을 겪어도 거의 안 고쳐진다');
for (const held of [0, 1, 5, 30]) console.log('  겪은 셈', held, '|', again([{ key: '물', x: 1.2, b: { cold: 2 }, held, one: 1.2 }, { key: '서 있기', x: 0.01, b: { cold: 19 }, held, one: 1 }], 'cold', 46, 69, 10));
console.log('# 그 믿음의 크기만 바꾼다(겪은 셈 30): 1kg에 0 · 2 · 10. 짐작: 크게 믿던 것이라야 크게 흔들린다');
for (const b of [0, 2, 10, -10]) console.log('  믿던 것', b, '|', again([{ key: '물', x: 1.2, b: { cold: b }, held: 30, one: 1.2 }], 'cold', 46, 69, 10));
console.log('# 배가 거의 안 고플 때 마 하나: 배고픔 13 → 7.7(바닥이 0이 아니라 7쯤). 물려받은 앎은 하나에 -27.5. 짐작: 셋을 먹으면 마가 거의 아무것도 아닌 것이 된다');
for (const [was, now] of [[13.3, 7.7], [45, 17.5]]) console.log(`  ${was} → ${now} |`, again([{ key: '마', x: 1, b: { hunger: -27.5 }, held: 30, one: 1 }], 'hunger', was, now, 6, 0.05));
