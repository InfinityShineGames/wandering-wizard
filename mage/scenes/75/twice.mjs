// 검토 75의 1번: 한 까닭이 바로 온 것과 나중에 돌아오는 것으로 갈려 온다. 정말 얼마씩인가(마음 없이 몸만). node scenes/75/twice.mjs
// 짐작: 마 하나가 바로 더는 배고픔도, 나중에 돌아오는 배고픔도 그때 고프던 만큼에 비례한다. 둘을 더한 것은 거의 같다. 찬물의 추위도 바로 온 것이 돌아온다. 추위가 0이면 바로 온 것이 안 보인다
import { scene } from '../../engine/test/kit4.js';
import { man, rest, grip } from '../../engine/test/kit.js';
import { K, B } from '../tmp/kit.mjs';
/* 처음 돌린 것은 버렸다: 마의 속(truth)을 안 넣어 먹을 기운이 0이었다 */ const r = (v) => Math.round(v * 10) / 10, T0 = Date.now();
const one = (what, n, body, eat, air) => {
  const w = scene([{ kind: '양동이', at: { p: [0.5, 0, 0.3] } }, what === '마' ? { kind: '마', n: 1, at: { p: [-0.4, 0, 0.3] } } : { kind: '개울물', n: 3, at: { in: 0 } }], { people: [man(1, [0, 0, 0], { clad: [{ kind: '옷' }], body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold: 0, ...body } })], plans: { 1: [[...(eat ? (what === '마' ? [grip([-0.4, 0, 0.3], '마'), { act: { do: 'gulp', what: { hand: 0, like: '마' }, n } }] : [grip([0.5, 0, 0.3], '양동이'), { act: { do: 'gulp', what: { hand: 0, in: '개울물' }, n } }]) : []), rest(1e6)]] }, sky: { air: { day: air, night: air }, wind: 0, cover: 0.5, rain: 0 }, more: { kinds: Object.fromEntries(['마', '개울물', '양동이', '옷'].map((k) => [k, K.kinds[k]])), truth: Object.fromEntries(['마', '개울물', '양동이', '옷'].map((k) => [k, B.kinds[k] ?? {}])), mats: B.mats } }),
    g = () => ({ ...w.bench.from.feels.of(w.k(1)) }), out = [g()];
  for (const s of [what === '마' ? 180 : 24, 60, 540, 1200, 1800, 7200, 10800]) { w.run(s); out.push(g()); }
  return { out, did: w.did(1).filter((d) => d.do === 'gulp').map((d) => [d.n, d.sec, d.no]) };
};
for (const [what, n, g, L, air] of [['마', 1, 'hunger', [10, 30, 60, 90], 20], ['개울물', 1.2, 'cold', [0, 20, 46], 12], ['개울물', 1.2, 'hunger', [10, 50, 92], 20]]) {
  console.log(`# ${what} ${n} → ${g}, 공기 ${air}도 | 안 먹은 짝과의 차이: 처음 · 삼킨 바로 뒤 · 1분 · 10분 · 30분 · 한 시간 · 세 시간 · 여섯 시간`);
  for (const v of L) {
    if (Date.now() - T0 > 95000) { console.log('  못 돌림(때가 다 됨)', v); continue; }
    const a = one(what, n, { [g]: v }, 1, air), b = one(what, n, { [g]: v }, 0, air), D = a.out.map((x, i) => x[g] - b.out[i][g]);
    console.log('  처음', v, '|', D.map(r).join(' · '), '| 바로', r(D[1]), '나중', r(D[7] - D[1]), '합', r(D[7]), '| 안 먹은 이의 값', b.out.map((x) => r(x[g])).join(' '), '| 삼킴', JSON.stringify(a.did));
  }
}
console.log('돈 때', Math.round((Date.now() - T0) / 1000) + '초');
