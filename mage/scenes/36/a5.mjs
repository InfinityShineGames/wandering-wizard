import { man, rest, grip, go, drop, wear, lay, pose, world } from '../../engine/test/kit.js';
import { scene, ground } from '../../engine/test/kit4.js';
import { home } from '../../engine/test/home.js';
import { load } from '../../engine/0-land/load.js';
const { known: K, truth: B } = load('brook');
const out = (...a) => console.log(...a);
const tryit = (n, f) => { try { f(); } catch (e) { out(n, '오류', e.message.slice(0, 300), e.stack.split('\n').slice(1, 4).join('|')); } };
// 9. 타는 짚을 흙 · 젖은 천 · 돌판으로 덮는다
tryit('9', () => {
  const kinds = { 흙더미: { mat: '흙', flows: 1, fill: 1, vol: 1 / 1300 }, 이불: { mat: '천', parts: [{ block: [0, 0.03, 0], h: [0.6, 0.03, 0.5] }] }, 돌판: { mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.6, 0.05, 0.5] }] } };
  for (const [name, x] of [['아무것도', null], ['흙 60kg', { kind: '흙더미', n: 60 }], ['다 젖은 이불', { kind: '이불', wet: 1 }], ['돌판', { kind: '돌판' }]]) {
    const s = scene([{ kind: '짚단', at: { p: [0, 0, 0] } }, ...(x ? [{ kind: x.kind, n: x.n, at: { p: [4, 0, 0] } }] : [])], { more: { kinds }, light: [['짚단']] });
    s.run(20);
    if (x) { const o = s.find(x.kind); s.bench.sub.submit([['things.move', o.k, o.n, o.at, { p: [0, 0.21, 0], q: [0, 0, 0, 1] }], ...(x.wet ? [['things.turn', o.k, { wet: 1 }, '하늘이 내림']] : [])], 0); }
    const L = []; for (let i = 0; i < 6; i++) { s.run(60); const f = s.fires().find((q) => s.T.of(q.k)?.kind === '짚단'); L.push(f ? Math.round(f.W) : '꺼짐/다 탐'); }
    out('9. 타는 짚 위에', name, '→ 분마다 세기(W)', L.join(' '), '| 짚', JSON.stringify(s.show('짚단')), x ? JSON.stringify(s.show(x.kind)).slice(0, 120) : '');
  }
});
// 10. 자는(누운) 사람에게 천을 덮어 준다 / 같은 데의 침대에 놓는다
tryit('10', () => {
  for (const who of [1, 0]) {
    const w = world([man(1, [0.75, 0, 0], { dir: [-1, 0] }), ...(who ? [man(2, [0, 0, 0], { at: { dir: [0, 1] } })] : [])], [{ kind: '저고리', at: { p: [1.1, 0, 0] } }, ...(who ? [] : [{ kind: '널', at: { p: [0, 0, 0] } }])], { 1: [[rest(8), grip([1.1, 0, 0], '저고리'), lay(0, { p: [0, 0.35, 0.3] })]], 2: [[pose('lie'), rest(10000)]] });
    w.run(60);
    out('10. 천을 얹는다. 받는 것', who ? '누운 사람' : '널', '→', JSON.stringify(w.show('저고리')), w.did(1).map((d) => d.how ?? d.act.do + '').join(' '), JSON.stringify(w.did(1).at(-1)).slice(0, 200), who ? JSON.stringify([w.at(2), w.T.pose(w.k(2))]) : '');
  }
});
// 11. 옮겨붙을 것이 없는 맨땅의 짚 하나 / 제 침상 곁의 짚. 까닭이 다른데 값이 같은가
tryit('11', () => {
  for (const [name, bed] of [['둘레 8m에 탈 것이 없음', null], ['제 침상에 닿아 있음', [0.95, 0, 0]]]) {
    const w = home([man(1, [2.6, 0, 0], { dir: [-1, 0], nature: { 부지런: 0.5, 겁: 0.2, 성미: 0.5 }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 }, ...(bed ? { at: { bed: 3, dir: [-1, 0] } } : {}) })], [{ kind: '짚단', at: { p: [0, 0, 0] } }, { kind: '양동이', at: { p: [3.2, 0, 1.2] } }, { kind: '물', n: 6, at: { in: 1 } }, ...(bed ? [{ kind: '침상', at: { p: bed } }] : [])], {});
    w.own.fire.do.light({ k: w.T.all().find((o) => o.kind === '짚단').k, t: w.own.time.read.now() });
    let v = null; for (let i = 0; i < 40 && !v; i++) { w.run(1); const d = w.mind(1).doing; if (d?.what === '불 끄기') v = [Math.round(d.v * 10) / 10, w.at(1).map((q) => Math.round(q * 10) / 10)]; }
    out('11. 짚불', name, '→ 불 끄기의 값과 선 데', JSON.stringify(v), w.mind(1).doing?.what);
  }
});
// 12. 불을 끄려다 덴 적이 있든 없든, 물을 부어 꺼진 적이 있든 없든: 기억에 그런 칸이 있나
tryit('12', () => {
  const w = home([man(1, [1.8, 0, 0], { nature: { 부지런: 0.5, 겁: 0.2, 성미: 0.5 }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 } })], [{ kind: '짚단', at: { p: [0, 0, 0] } }, { kind: '양동이', at: { p: [2.5, 0, 1.5] } }, { kind: '물', n: 6, at: { in: 1 } }], {});
  const a = Object.keys(w.mind(1));
  w.own.fire.do.light({ k: w.T.all().find((o) => o.kind === '짚단').k, t: w.own.time.read.now() });
  w.run(300);
  const m = w.mind(1);
  out('12. 물을 부어 불을 끈 뒤의 기억 칸', Object.keys(m).join(','), '| 먹을 것', JSON.stringify(m.eats).slice(0, 200), '| 해 본 일', JSON.stringify({ fails: m.fails, aims: m.aims, embers: m.embers, blaze: m.blaze, events: m.events }).slice(0, 300));
});
