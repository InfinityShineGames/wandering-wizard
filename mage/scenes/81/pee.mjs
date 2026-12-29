// 목마른 이 곁의 오줌과 물. 제 오줌을 마시나, 물을 마시나. 물이 있고 없음 · 오줌이 든 데(양동이/땅) · 처음 아는 것의 짝. node scenes/81/pee.mjs [이름]
import { yard, know } from '../tmp/kit.mjs';
const go = (name, { near = '오줌', thirst = 60, x = 60, sec = 2400, dark, foul } = {}) => {
  const w = yard({ n: 6, food: ['익은 마'], H: 0, h: dark ? 1 : 10, x, who: { at: { pose: 'sit' }, p: [0, 0, 1], body: { hunger: 5, thirst, tired: 5, sleepy: 5, gut: 0 } }, more: [{ kind: '양동이', at: { p: [1.2, 0, 1] } }] });
  const T = w.own.things.read, P = T.all().filter((o) => o.kind === '양동이').sort((a, b) => T.at(b.k, 0).p[0] - T.at(a.k, 0).p[0])[0], S = w.bench.sub;
  const add = (kind, n, at) => S.submit([['things.gain', { kind, n }, at, '담는다']], 0);
  if (near !== '빈') for (const [k, n] of { 오줌: [['오줌', 2]], 물: [['개울물', 2]], 둘: [['오줌', 2]] }[near]) add(k, n, { in: P.k });
  if (near === '둘') { const Q = T.all().find((o) => o.kind === '양동이' && o.k !== P.k); add('개울물', 2, { in: Q.k }); }
  let seen = 0; const L = [];
  for (let s = 0; s < sec; s += 10) { w.run(10); for (const d of w.did(1).slice(seen)) if (d.do === 'gulp') L.push(`${s}s ${d.act.what?.like ?? JSON.stringify(d.act.what).slice(0, 40)} ${(d.n ?? 0).toFixed(2)}${d.no ? ' 안됨' : ''}`); seen = w.did(1).length; }
  const g = w.own.bodies.read.of(w.k(1)).g;
  console.log(name.padEnd(14), '삼킨 것', L.join(' ; ').slice(0, 420) || '없음', '| 목마름', g.thirst.toFixed(0), '앓음', (w.own.bodies.read.of(w.k(1)).sick ?? 0).toFixed(1), '| 양동이', T.in(P.k).map((o) => o.kind + ' ' + o.n.toFixed(2) + ' ' + Object.keys(o.s).join('/')).join());
};
const S = { 오줌만: {}, 오줌만_몹시: { thirst: 90 }, 물만: { near: '물' }, 둘다: { near: '둘' }, 개울과오줌: { x: 5 }, 어두운데오줌: { dark: 1 }, 빈양동이: { near: '빈' } };
for (const n in S) if (!process.argv[2] || process.argv[2].split(',').includes(n)) try { go(n, S[n]); } catch (e) { console.log(n, '!!', e.stack.split('\n').slice(0, 4).join(' / ').slice(0, 500)); }
