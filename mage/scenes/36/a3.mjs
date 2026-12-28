import { man, rest, grip, go, drop, wear } from '../../engine/test/kit.js';
import { scene, ground } from '../../engine/test/kit4.js';
import { home } from '../../engine/test/home.js';
import { load } from '../../engine/0-land/load.js';
const { known: K, truth: B } = load('brook');
const out = (...a) => console.log(...a);
const tryit = (n, f) => { try { f(); } catch (e) { out(n, '오류', e.message.slice(0, 300), e.stack.split('\n').slice(1, 4).join('|')); } };
tryit('4', () => {
  for (const [name, dep] of [['땅', 0], ['물 1m', 100]]) {
    const g = ground((x, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? -dep : 0), (x, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? dep : 0));
    const s = scene([{ kind: '돌', at: { p: [-6, 0, 0] } }, { kind: '짚단', at: { p: [2.6, 0, 0.5] } }], { ground: g, people: [man(1, [2.4, 0, 0], { dir: [-1, 0] })], plans: { 1: [[rest(1000)]] }, more: { kinds: { 돌: { mat: '돌', parts: [{ block: [0, 0.3, 0], h: [0.4, 0.3, 0.4] }] } } } });
    const w0 = s.own.ground.read.total(), k = s.find('돌').k;
    s.run(2);
    s.bench.sub.submit([['things.move', k, 1, s.T.of(k).at, { p: [1.4, 6, 0], q: [0, 0, 0, 1] }]], 0);
    s.run(20);
    const V = s.log[1], y = [[1.4, 0], [0, 0], [2.4, 0]].map(([x, z]) => [s.own.ground.read.y(x, z), s.own.ground.read.level(x, z)]);
    out('4. 0.9톤 돌 6m 위에서', name, '→ 돌', JSON.stringify(s.show('돌')), '무게', Math.round(s.T.kg(k)), '물 무게 변화', Math.round((s.own.ground.read.total() - w0) * 100) / 100, '젖음 사람/짚', s.T.of(s.k(1)).s.wet ?? 0, s.find('짚단').s.wet ?? 0, '땅높이·물낯', JSON.stringify(y), '느낌', JSON.stringify(V.flatMap((v) => v.felt ?? [])).slice(0, 200), '알게 된 일', JSON.stringify(V.flatMap((v) => [...(v.happened ?? []), ...(v.heard ?? [])])).slice(0, 400));
  }
});
const watch = (w, k, min) => { const L = []; for (let i = 0; i < min * 12; i++) { w.run(5); const d = w.mind(k).doing; const s = d ? d.what : '-'; if (L.at(-1) !== s) L.push(s); } return L; };
const acts = (w) => w.did(1).map((d) => (d.act.how ?? d.act.do) + (d.act.what?.like ? '(' + d.act.what.like + ')' : '') + (d.no ? '✗' : '')).join(' ').slice(0, 260);
tryit('6', () => {
  for (const label of [1, 0]) {
    const { pit, use, ...bare } = K.kinds.화로, p = pit.p, d = pit.dir;
    const w = home([man(1, [d[0] * 2.4, 0, d[2] * 2.4], { dir: [-d[0], -d[2]], nature: { 부지런: 0.5, 겁: 0.2, 성미: 0.5 }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold: 60 } })], [{ kind: label ? '화로' : '돌담', at: { p: [0, 0, 0] } }, { kind: '가지', at: { p } }, { kind: '양동이', at: { p: [2.5, 0, 2.5] } }, { kind: '물', n: 6, at: { in: 2 } }], { more: { kinds: { 돌담: bare }, truth: { 돌담: { ...B.kinds.화로, hearth: undefined } } } });
    w.own.fire.do.light({ k: w.T.all().find((o) => o.kind === '가지').k, t: w.own.time.read.now() });
    const L = watch(w, 1, 12), m = w.mind(1);
    out('6. 똑같은 돌담 속 모닥불. 화덕 표시', label, JSON.stringify(pit), '→', L.join(' > '), '|', acts(w), '| 불', w.own.fire.read.all().length, '추위', Math.round(m.self.g.cold), 'look', JSON.stringify(m.look), JSON.stringify(m.more).slice(0, 200));
  }
});
// 8. 불을 한 번도 본 적 없는 사람: 아는 것 하나도 없음
tryit('8', () => {
  for (const [name, x] of [['여느 어른', {}], ['먼 땅에서 온 아홉 살. 아는 것 · 다닌 데 없음', { from: '먼 땅', age: 9, tall: 1.3, kg: 28, strong: 5, knows: { eaten: [], names: [] }, roams: [] }]]) {
    const w = home([man(1, [1.8, 0, 0], { nature: { 부지런: 0.5, 겁: 0.2, 성미: 0.5 }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 }, ...x })], [{ kind: '짚단', at: { p: [0, 0, 0] } }, { kind: '양동이', at: { p: [2.5, 0, 1.5] } }, { kind: '물', n: 6, at: { in: 1 } }], {});
    w.own.fire.do.light({ k: w.T.all().find((o) => o.kind === '짚단').k, t: w.own.time.read.now() });
    out('8. 불붙은 짚 앞의', name, '→', watch(w, 1, 5).join(' > '), '|', acts(w), '| 불', w.own.fire.read.all().length);
  }
});
