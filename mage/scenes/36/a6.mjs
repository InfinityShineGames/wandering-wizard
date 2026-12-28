import { man, rest, grip, wear } from '../../engine/test/kit.js';
import { scene } from '../../engine/test/kit4.js';
import { home } from '../../engine/test/home.js';
const out = (...a) => console.log(...a);
const tryit = (n, f) => { try { f(); } catch (e) { out(n, '오류', e.message.slice(0, 300), e.stack.split('\n').slice(1, 4).join('|')); } };
tryit('11', () => {
  for (const [name, bed] of [['둘레 8m에 탈 것이 없음', null], ['제 침대에 닿아 있음', [0, 0, 1.25]]]) {
    const w = home([man(1, [2.6, 0, 0], { dir: [-1, 0], nature: { 부지런: 0.5, 겁: 0.2, 성미: 0.5 }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 }, ...(bed ? { at: { bed: 3, p: undefined, dir: [-1, 0] } } : {}) })].map((q) => (bed ? { ...q, at: { p: [2.6, 0, 0], dir: [-1, 0], bed: 3 } } : q)), [{ kind: '짚단', at: { p: [0, 0, 0] } }, { kind: '양동이', at: { p: [3.2, 0, 1.2] } }, { kind: '물', n: 6, at: { in: 1 } }, ...(bed ? [{ kind: '침대', at: { p: bed } }] : [])], {});
    w.own.fire.do.light({ k: w.T.all().find((o) => o.kind === '짚단').k, t: w.own.time.read.now() });
    let v = null; for (let i = 0; i < 60 && !v; i++) { w.run(1); const d = w.mind(1).doing; if (d?.what === '불 끄기') v = [Math.round(d.v * 10) / 10, w.at(1).map((q) => Math.round(q * 10) / 10)]; }
    out('11. 짚불', name, '→ 불 끄기의 값과 선 데', JSON.stringify(v), w.mind(1).doing?.what, 'bed', w.mind(1).bed);
  }
});
tryit('5b', () => {
  for (const how of ['입음', '손에 듦', '바닥']) {
    const s = scene([{ kind: '짚단', at: { p: [0, 0, 0] } }, { kind: '옷', at: { p: [0.6, 0, 0] } }], { people: how === '바닥' ? [] : [man(1, [0.6, 0, 0.5])], plans: { 1: [[grip([0.6, 0, 0], '옷'), ...(how === '입음' ? [wear(0)] : []), { act: { do: 'go', path: [[0.6, 0, 0]], pace: 0.3 } }, rest(3000)]] } });
    s.run(40); s.own.fire.do.light({ k: s.find('짚단').k, t: s.own.time.read.now() }); s.run(360);
    const b = s.own.bodies.read.all()[0];
    out('5. 짚불에서 0.6m, 6분. 옷이', how, '→', JSON.stringify(s.show('옷')), JSON.stringify(s.find('옷')?.s), b ? '사람 덴 데 ' + JSON.stringify(b.wounds) : '');
  }
});
