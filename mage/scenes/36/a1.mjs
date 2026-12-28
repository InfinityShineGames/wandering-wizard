// 법칙 쪽 뒤집은 짝: 표시만 바꾼다
import { world, man, land, grip, wear, rest, go, lay, drop } from '../../engine/test/kit.js';
import { scene, ground } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
const { known: K, truth: B } = load('brook');
const out = (...a) => console.log(...a);
const tryit = (n, f) => { try { f(); } catch (e) { out(n, '오류', e.message.slice(0, 300), e.stack.split('\n')[1]); } };
// 1. 입는 표시
tryit('1', () => {
  for (const use of [['입는다'], undefined]) {
    const w = world([man(1, [0, 0, 0])], [{ kind: '보', at: { p: [0, 0, 0.5] } }], { 1: [[grip([0, 0, 0.5], '보'), wear(0)]] }, { more: { kinds: { 보: { mat: '천', ...(use ? { use } : {}), parts: [{ block: [0, 0.02, 0], h: [0.2, 0.02, 0.15] }] } } } });
    w.run(40);
    out('1. 똑같은 천. 입는다 표시', !!use, '→', JSON.stringify(w.show('보')));
  }
});
// 2. 화덕 표시: 똑같은 돌 모양. 안에서 가지 하나가 탄다
tryit('2', () => {
  for (const label of [1, 0]) {
    const { pit, use, ...bare } = K.kinds.화로;
    const p = K.kinds.화로.pit.p;
    const s = scene([{ kind: label ? '화로' : '돌담', at: { p: [0, 0, 0] } }, { kind: '가지', at: { p: [p[0], p[1], p[2]] } }], { more: { kinds: { 돌담: bare }, truth: { 돌담: { ...B.kinds.화로, hearth: undefined } } }, light: [['가지']] });
    const L = [];
    for (const h of [1, 10, 30, 30, 60, 120, 240]) { s.run(h * 60); const f = s.fires()[0]; L.push(f ? [Math.round(f.W), f.ember ? '숯' : '불꽃', Math.round(f.home?.guard * 100) / 100] : '꺼짐'); }
    const q = s.from ?? s.bench.from; 
    out('2. 똑같은 돌. 화덕 표시', label, JSON.stringify(L));
  }
});
// 3. 산 나무 표시
tryit('3', () => {
  for (const alive of [1, undefined]) {
    const s = scene([{ kind: '짚단', at: { p: [0, 0, 0] } }, { kind: '덤', at: { p: [0.45, 0, 0] } }], { more: { kinds: { 덤: { mat: '마른풀', parts: [{ block: [0, 0.1, 0], h: [0.1, 0.1, 0.2], fill: 0.4 }] } }, truth: { 덤: { rub: 0.5, ...(alive ? { alive } : {}) } } }, light: [['짚단']] });
    s.run(20 * 60);
    out('3. 불 곁의 마른 풀. 산 것 표시', !!alive, '→ 남은 것', JSON.stringify(s.show('덤')), JSON.stringify(s.find('덤')?.s));
  }
});
// 4. 돌이 물에 / 땅에. 곁의 사람 (사용자의 예)
tryit('4', () => {
  for (const [name, dep] of [['땅', 0], ['물 1m', 100]]) {
    const g = ground((x, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? -dep : 0), (x, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? dep : 0));
    const s = scene([{ kind: '돌', at: { p: [1.6, 6, 0] } }], { ground: g, people: [man(1, [2.4, 0, 0], { dir: [-1, 0] })], plans: { 1: [[rest(100)]] }, more: { kinds: { 돌: { mat: '돌', parts: [{ block: [0, 0.3, 0], h: [0.4, 0.3, 0.4] }] } } } });
    const w0 = s.own.ground.read.total(), wet0 = s.T.of(s.k(1)).s.wet ?? 0;
    s.run(8);
    const L = s.log[1].flatMap((v) => [...(v.happened ?? []), ...(v.sounds ?? [])]);
    out('4. 돌 6m 위에서', name, '→ 돌', JSON.stringify(s.show('돌')), '물 무게 변화', Math.round((s.own.ground.read.total() - w0) * 100) / 100, '사람 젖음', wet0, s.T.of(s.k(1)).s.wet ?? 0, '느낌', JSON.stringify(s.log[1].flatMap((v) => v.felt ?? [])).slice(0, 300), '들은/본 일', JSON.stringify(L).slice(0, 500));
  }
});
// 5. 입은 옷과 놓인 옷: 같은 거리의 큰불
tryit('5', () => {
  const s = scene([{ kind: '짚단', at: { p: [0, 0, 0] } }, { kind: '옷', at: { p: [0, 0, 0.45] } }, { kind: '옷', at: { p: [0.62, 0, 0.62] } }], { people: [man(1, [0.62, 0, 0.1])], plans: { 1: [[grip([0.62, 0, 0.62], '옷'), wear(0), rest(3000)]] }, light: [] });
  s.run(30); s.own.fire.do.light({ k: s.find('짚단').k, t: s.own.time.read.now() });
  s.run(10 * 60);
  const b = s.own.bodies.read.all()[0];
  out('5. 불 곁의 두 옷', JSON.stringify(s.show('옷')), JSON.stringify(s.T.all().filter((o) => o.kind === '옷').map((o) => o.s)), '사람', JSON.stringify(b.wounds), 'sick', b.sick, 'alive', b.alive);
});
