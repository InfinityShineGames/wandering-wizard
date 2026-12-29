// 안 겪어 본 것을 해 보는 값(luck)이 후보마다 얼마인가. node scenes/L/odd.mjs <배고픔> <먹을 것>
import { yard } from '../tmp/kit.mjs';
import { compared } from '../../engine/2-mind/think.js';
const [hunger = 90, food = '익은 마'] = process.argv.slice(2), M = new Map(), put = compared.set.bind(compared);
compared.set = (m, s) => {
  for (const c of s.L ?? []) ((t) => t?.luck && ((k) => (M.get(k)?.[0] ?? -1e9) < t.luck && M.set(k, [t.luck, t.gain ?? 0, t.toil ?? 0].map(Math.round)))(`${c.what} ${c.key?.pose ?? ''} ${c.key?.try ?? ''} ${t.by?.map((b) => b[0]).join(',') ?? ''}`))(c.tell?.());
  return put(m, s);
};
/* 버섯: 속은 마인데 처음 보는 모습 */ const novel = food === '버섯' ? { kinds: (q) => (q.버섯 = { ...structuredClone(q.마), see: ['갈색', '갓'], parts: [{ block: [0, 0.03, 0], h: [0.05, 0.03, 0.05] }] }), truth: (q) => (q.버섯 = structuredClone(q.마)) } : {};
const w = yard({ ...novel, n: 3, food: [food], H: 0, h: 10, who: { at: {}, p: [0, 0, 3], body: { hunger: +hunger, thirst: 5, tired: 5, sleepy: 5 } } });
w.run(1200);
for (const [k, v] of [...M].sort((a, b) => b[1][0] - a[1][0]).slice(0, 7)) console.log(k.slice(0, 110), 'luck', ...v);
console.log('삼킴', w.did(1).filter((d) => d.do === 'gulp').map((d) => d.act.what.like + ' ' + (+d.n).toFixed(2)).join(' · ') || '없음');
