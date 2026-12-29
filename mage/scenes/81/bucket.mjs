// 1.2m 옆 양동이의 물을 왜 안 마시나. 아는 것과, 어디에 두면 마시나. node scenes/81/bucket.mjs
import { yard } from '../tmp/kit.mjs';
const go = (name, { x = 60, z = 1, at = 1.2, pose = 'sit', n = 4, h = 10, kind = '개울물', thirst = 80 } = {}) => {
  const w = yard({ n: 6, food: ['익은 마'], H: 0, h, x, who: { at: { pose }, p: [0, 0, 1], body: { hunger: 5, thirst, tired: 5, sleepy: 5, gut: 0 } }, more: [{ kind: '양동이', at: { p: [at, 0, z] } }] });
  const T = w.own.things.read, P = T.all().filter((o) => o.kind === '양동이').sort((a, b) => Math.abs(T.at(a.k, 0).p[2] - z) - Math.abs(T.at(b.k, 0).p[2] - z))[0];
  w.bench.sub.submit([['things.gain', { kind, n }, { in: P.k }, '담는다']], 0);
  let first = null; for (let s = 0; s < 900 && first === null; s += 5) { w.run(5); if (w.did(1).some((d) => d.do === 'gulp' && d.act.what?.like !== '익은 마' && !/마/.test(JSON.stringify(d.act.what)))) first = s + 5; }
  const m = w.mind(1), see = [...(m.more ?? []), ...Object.values(m.near ?? {})].filter((o) => /물|오줌/.test(o?.like ?? '')).map((o) => `${o.like} n${o.n} ${JSON.stringify(o.p ?? o.at)}`);
  console.log(name.padEnd(18), '처음 마신 초', first, '| 목마름', w.own.bodies.read.of(w.k(1)).g.thirst.toFixed(0), '| 아는 물', see.slice(0, 3).join(' ') || '없음', '| 하는 일', m.doing?.what, JSON.stringify(m.doing?.acts?.map((a) => a.act.do + ':' + (a.act.how ?? a.act.pose ?? ''))).slice(0, 120));
};
for (const t of [60, 80, 90]) for (const n of [0.5, 1, 2, 3, 4]) go(`목마름${t} 물${n}`, { thirst: t, n, pose: 'stand' });
go('오줌 90', { kind: '오줌', thirst: 90 }); go('오줌 100', { kind: '오줌', thirst: 99 });
