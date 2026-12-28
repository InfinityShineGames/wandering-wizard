import { man, rest, grip, go, drop } from '../../engine/test/kit.js';
import { scene, ground } from '../../engine/test/kit4.js';
import { home } from '../../engine/test/home.js';
import { load } from '../../engine/0-land/load.js';
const { known: K, truth: B } = load('brook');
const out = (...a) => console.log(...a);
const tryit = (n, f) => { try { f(); } catch (e) { out(n, '오류', e.message.slice(0, 300), e.stack.split('\n').slice(1, 3).join('|')); } };
tryit('4', () => {
  for (const [name, dep] of [['땅', 0], ['물 1m', 100]]) {
    const g = ground((x, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? -dep : 0), (x, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? dep : 0));
    const s = scene([{ kind: '돌', at: { p: [1.4, 6, 0] } }], { ground: g, people: [man(1, [2.4, 0, 0], { dir: [-1, 0] })], plans: { 1: [[rest(1000)]] }, more: { kinds: { 돌: { mat: '돌', parts: [{ block: [0, 0.3, 0], h: [0.4, 0.3, 0.4] }] } } } });
    const w0 = s.own.ground.read.total(), k = s.find('돌').k;
    s.run(130);
    const V = s.log[1];
    out('4. 돌 6m 위에서', name, '→ 돌', JSON.stringify(s.show('돌')), '돌 무게', Math.round(s.T.kg(k)), '물 무게 변화', Math.round((s.own.ground.read.total() - w0) * 100) / 100, '사람 젖음', s.T.of(s.k(1)).s.wet ?? 0, '느낌', JSON.stringify(V.flatMap((v) => v.felt ?? [])).slice(0, 200), '알게 된 일', JSON.stringify(V.flatMap((v) => [...(v.happened ?? []), ...(v.heard ?? [])])).slice(0, 500));
  }
});
// 6. 마음: 똑같은 돌담 속의 똑같은 불. 화덕 표시만 다르다. 사람은 춥고, 곁에 물 든 양동이가 있다
const why = (w, k) => w.mind(k).doing?.what;
const watch = (w, k, min) => { const L = []; for (let i = 0; i < min * 12; i++) { w.run(5); const d = w.mind(k).doing; const s = d ? d.what : '-'; if (L.at(-1) !== s) L.push(s); } return L; };
tryit('6', () => {
  for (const label of [1, 0]) {
    const { pit, use, ...bare } = K.kinds.화로, p = K.kinds.화로.pit.p, d = K.kinds.화로.pit.dir;
    const w = home([man(1, [0.4 + d[0] * 1.5, 0, d[2] * 2], { nature: { 부지런: 0.5, 겁: 0.2, 성미: 0.5 }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold: 40 } })], [{ kind: label ? '화로' : '돌담', at: { p: [0, 0, 0] } }, { kind: '가지', at: { p } }, { kind: '양동이', at: { p: [2.5, 0, 2.5] } }, { kind: '물', n: 6, at: { in: 2 } }], { more: { kinds: { 돌담: bare }, truth: { 돌담: { ...B.kinds.화로, hearth: undefined } } } });
    w.own.fire.do.light({ k: w.T.all().find((o) => o.kind === '가지').k, t: w.own.time.read.now() });
    const L = watch(w, 1, 12);
    out('6. 똑같은 돌담 속 모닥불. 화덕 표시', label, '→ 한 일', L.join(' > '), '불', w.own.fire.read.all().length ? '살아 있음' : '꺼짐', '물', JSON.stringify(w.T.all().filter((o) => o.kind === '물').map((o) => [o.n, Object.keys(o.at)[0]])));
  }
});
// 7. 마음: 불붙은 짚. 물이 없고 흙과 천이 있다 / 물이 있다 / 물에 씻는다 표시가 없다
tryit('7', () => {
  for (const [name, wash, water] of [['물 있음', 1, 1], ['물은 있으나 「씻는다」 표시가 없음', 0, 1], ['물 없음. 재 10kg 과 빈 양동이와 옷', 1, 0]]) {
    const w = home([man(1, [1.8, 0, 0], { nature: { 부지런: 0.5, 겁: 0.2, 성미: 0.5 }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 } })], [{ kind: '짚단', at: { p: [0, 0, 0] } }, { kind: '짚단', at: { p: [0.75, 0, 0] } }, { kind: '양동이', at: { p: [2.5, 0, 1.5] } }, ...(water ? [{ kind: '물', n: 8, at: { in: 2 } }] : [{ kind: '재', n: 10, at: { p: [2.6, 0, -1] } }]), { kind: '옷', at: { p: [2.6, 0, 0.3] } }], { more: wash ? {} : { kinds: { 물: { mat: '물', flows: 1, use: ['마신다'] } } } });
    w.own.fire.do.light({ k: w.T.all().find((o) => o.kind === '짚단').k, t: w.own.time.read.now() });
    const L = watch(w, 1, 6), D = w.did(1).map((d) => (d.act.how ?? d.act.do) + (d.act.what?.like ? '(' + d.act.what.like + ')' : '') + (d.no ? '✗' : ''));
    out('7. 불붙은 짚.', name, '→', L.join(' > '), '| 몸짓', D.join(' ').slice(0, 300), '| 남은 짚단', w.T.all().filter((o) => o.kind === '짚단').length, '불', w.own.fire.read.all().length);
  }
});
