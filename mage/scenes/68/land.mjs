// 검토 68: 떨어지던 흐르는 것이 벌써 있던 더미에 내려앉으면 그 번호가 없어진다. node scenes/68/land.mjs [엔진 폴더]
// 짐작(돌리기 앞): 떨어진 것이 작으면 그것의 번호가 더미에 먹혀 세계가 멈춘다. 더미가 없거나 떨어진 것이 더 크면 안 멈춘다
import { pathToFileURL } from 'node:url';
const E = process.argv[2] ? pathToFileURL(process.argv[2].replace(/\/?$/, '/')).href : '../../engine/';
const { scene } = await import(E + 'test/kit4.js'), { steady } = await import(E + 'test/skies.js'), { grip, rest, drop } = await import(E + 'test/kit.js'), { man } = await import(E + 'test/kit.js');
const run = (name, heap, fall, two) => {
  const w = scene([...(heap ? [{ kind: '재', n: heap, at: { p: [0, 0, 0] } }] : []), { kind: '재', n: fall, at: { p: [0.02, 0.5, 0] } }, ...(two ? [{ kind: '재', n: fall, at: { p: [-0.02, 0.9, 0] } }] : [])], { more: { top: { start: 36000, sky: steady({ wind: 0 }) } } });
  try { w.run(30); console.log(name, ':', w.own.things.read.all().map((o) => `${o.kind} ${o.n.toFixed(2)}kg 높이 ${w.own.things.read.at(o.k, 0).p[1].toFixed(2)}`).join(' | ')); } catch (e) { console.log(name, ': 멈춤', e.message, e.stack.split('\n').filter((x) => x.includes('2-law'))[0]?.trim().replace(/file:.*engine\//, '')); }
};
run('더미 없음, 1kg 떨어짐', 0, 1);
run('1kg 더미에 0.5kg', 1, 0.5);
run('1kg 더미에 1kg', 1, 1);
run('1kg 더미에 3kg', 1, 3);
run('더미 없음, 1kg 둘이 잇따라', 0, 1, 1);
{ /* 사람이 그릇의 재를 재 더미 위에 놓는다 */
  const w = scene([{ kind: '재', n: 2, at: { p: [0, 0, 0.5] } }, { kind: '재', n: 0.3, at: { hand: [1] } }].slice(0, 1), { people: [man(1, [0, 0, 0], { hand: [{ kind: '재', n: 0.3 }] })], plans: { 1: [[drop(0)], [rest(20)]] }, more: { top: { start: 36000, sky: steady({ wind: 0 }) } } });
  try { w.run(30); console.log('선 사람이 쥔 재 0.3kg을 놓음 :', w.own.things.read.all().filter((o) => o.kind === '재').map((o) => `${o.n.toFixed(2)}kg @${w.own.things.read.at(o.k, 0).p.map((v) => v.toFixed(2))}`).join(' | ')); } catch (e) { console.log('선 사람이 쥔 재 0.3kg을 놓음 : 멈춤', e.message); } }
{ /* 자연스러운 길: 찬 그릇에 더 부으면 넘친 것이 곁으로 떨어진다. 두 번 넘치면 */
  for (const n of [1, 2]) {
    const w = scene([{ kind: '그릇', at: { p: [0, 0, 0] } }], { more: { top: { start: 36000, sky: steady({ wind: 0 }) } } }), g = w.find('그릇').k;
    try { for (let i = 0; i < n; i++) { w.bench.sub.submit([['things.gain', { kind: '재', n: i ? 0.4 : 3, s: {} }, { in: g }, '하늘이 내림']], 0); w.run(10); } console.log(`찬 그릇이 ${n}번 넘침 :`, w.own.things.read.all().filter((o) => o.kind === '재').map((o) => `${o.n.toFixed(2)}kg ${o.at.in ? '그릇 속' : '바닥'}`).join(' | ')); } catch (e) { console.log(`찬 그릇이 ${n}번 넘침 : 멈춤`, e.message); }
  } }
{ /* 상 밑에 재 더미가 있고 상 위에도 재가 있다. 상이 없어지면(탐 · 부서짐) 위의 재가 밑의 더미에 떨어진다 */
  for (const low of [0, 2]) {
    const w = scene([{ kind: '상', at: { p: [0, 0, 0] } }, { kind: '재', n: 0.5, at: { p: [0, 0.7, 0] } }, ...(low ? [{ kind: '재', n: low, at: { p: [0, 0, 0] } }] : [])], { more: { top: { start: 36000, sky: steady({ wind: 0 }) } } });
    try { w.run(5); const o = w.find('상'); w.bench.sub.submit([['things.lose', o.k, 1, o.at, '탐']], 0); w.run(5); console.log(`상이 타 없어짐, 밑에 재 ${low}kg :`, w.own.things.read.all().filter((o) => o.kind === '재').map((o) => `${o.n.toFixed(2)}kg 높이 ${w.own.things.read.at(o.k, 0).p[1].toFixed(2)}`).join(' | ')); } catch (e) { console.log(`상이 타 없어짐, 밑에 재 ${low}kg : 멈춤`, e.message); }
  } }
