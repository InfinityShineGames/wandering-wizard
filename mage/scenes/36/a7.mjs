import { man, rest, grip, go, pose } from '../../engine/test/kit.js';
import { scene, ground } from '../../engine/test/kit4.js';
import { home } from '../../engine/test/home.js';
import { make as landOf } from '../../engine/2-mind/land.js';
import { load } from '../../engine/0-land/load.js';
const out = (...a) => console.log(...a);
const tryit = (n, f) => { try { f(); } catch (e) { out(n, '오류', e.message.slice(0, 300), e.stack.split('\n').slice(1, 4).join('|')); } };
// 11. 곁에 무엇이 있든 불의 값이 같은가
tryit('11', () => {
  for (const [name, more, two] of [['둘레에 아무것도 없음', [], 0], ['곁에 침대와 가지 더미', [{ kind: '침대', at: { p: [0, 0, 1.4] } }, { kind: '가지', at: { p: [-0.6, 0, 0] } }], 0], ['곁에 누운 여덟 살 아이', [], 1]]) {
    const me = man(1, [2.6, 0, 0], { dir: [-1, 0], nature: { 부지런: 0.5, 겁: 0.2, 성미: 0.5 }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 } });
    const w = home(two ? [me, man(2, [-0.8, 0, 0], { age: 8, tall: 1.2, kg: 24, strong: 4, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 90, gut: 0 } })] : [me], [{ kind: '짚단', at: { p: [0, 0, 0] } }, { kind: '양동이', at: { p: [3.2, 0, 1.2] } }, { kind: '물', n: 6, at: { in: 1 } }, ...more], two ? { force: { 2: [[pose('lie'), rest(9999)]] } } : {});
    w.run(3);
    w.own.fire.do.light({ k: w.T.all().find((o) => o.kind === '짚단').k, t: w.own.time.read.now() });
    let v = null; for (let i = 0; i < 60 && !v; i++) { w.run(1); const d = w.mind(1).doing; if (d?.what === '불 끄기') v = Math.round(d.v * 10) / 10; }
    out('11. 짚불', name, '→ 불 끄기의 값', v, w.mind(1).doing?.what);
  }
});
// 13. 남이 물을 부어 불을 끄는 것을 본 사람에게 무엇이 들어오나
tryit('13', () => {
  const s = scene([{ kind: '짚단', at: { p: [0, 0, 0] } }, { kind: '양동이', at: { p: [1.6, 0, 0.6] } }, { kind: '물', n: 6, at: { in: 1 } }], { light: [['짚단']], people: [man(1, [1.6, 0, 0], { dir: [-1, 0] }), man(2, [-2.6, 0, 0], { dir: [1, 0] })], plans: { 1: [[rest(5), grip([1.6, 0, 0.6], '양동이'), go([0.95, 0, 0]), { act: { do: 'join', how: 'lay', what: { hand: 0, in: '물' }, n: 6, to: { p: [0, 0.3, 0] } } }, rest(999)]], 2: Array(40).fill([rest(3)]) } });
  s.run(60);
  const L = s.log[2];
  out('13. 물 붓는 이의 결과', JSON.stringify(s.did(1).map((d) => [d.how ?? d.act.do, d.no ?? 0])), '불', s.fires().length);
  out('    본 사람: 일어난 일', JSON.stringify(L.flatMap((v) => (v.happened ?? []).map((h) => [v.t - 36000, h]))).slice(0, 700));
  out('    본 사람: 짚의 모습', JSON.stringify(L.flatMap((v) => (v.things ?? []).filter((o) => o.i === 0).map((o) => [v.t - 36000, o.look ?? 0]))).slice(0, 500), '둘러본 수', L.filter((v) => v.floor).length);
});
// 14. 하나도 못 본 사람이 믿는 물의 깊이
tryit('14', () => {
  const { known } = load('river'), L = landOf(known), g = known.ground, c = g.water.findIndex((w) => w > 90), [x, z] = L.mid(c);
  out('14. 이 땅에 처음 와서 아무것도 못 본 사람이 믿는 물 깊이(m)', L.deep({ land: {}, when: {} }, x, z), '참', g.water[c] / 100, '높이', L.y({ land: {}, when: {} }, x, z));
});
