// 겪은 줄로 사는 마당 하나에서 고름이 바뀔 때마다 한 줄. 무엇을 거듭하는지, 해 보는 값이 얼마인지 본다
// node scenes/N/yard.mjs [먹을 것 수] [분]   환경 MEM=861,864 면 그 초에 기억에 남은 양동이 줄을 찍는다(같은 것이 여러 줄로 남나)
import { yard, g, line } from '../tmp/kit.mjs';
import { compared } from '../../engine/2-mind/think.js';
const [n = 10, M = 60] = process.argv.slice(2).map(Number), MEM = (process.env.MEM ?? '').split(',').filter(Boolean).map(Number);
const S0 = [], put = compared.set.bind(compared);
let full = 0, quick = 0;
compared.set = (m, s) => (S0.push(s), s.quick ? quick++ : full++, put(m, s));
const c = process.cpuUsage().user, w = yard({ n, H: 0, who: { nature: { 성미: 0.2 } } });
let last = '';
for (let s = 0; s < M * 60; s++) {
  w.run(1);
  const m = w.mind(1), q = `${m.doing?.what ?? '-'} ${JSON.stringify(m.doing?.key ?? {})} | ${m.doing?.acts?.map((x) => x.act.do + (x.act.how ? ':' + x.act.how : '') + (x.act.pose ? ':' + x.act.pose : '')).join(' / ')}`;
  if (q !== last) { const t = S0.at(-1)?.L?.[0]?.tell?.() ?? {}; console.log(`${s + 1}초 ${q.slice(0, 150)} ‖ ${S0.at(-1)?.quick ? '새것만 ' : ''}얻는 것 ${Math.round(t.gain ?? t.win ?? 0)} 해 보는 덕 ${Math.round(t.luck ?? 0)} 후보 ${S0.at(-1)?.L?.length}`); }
  last = q;
  if (MEM.includes(s + 1)) console.log(`  ${s + 1}초 자세 ${m.self.pose} 기억의 양동이`, JSON.stringify(m.more.filter((o) => o.like === '양동이').map((o) => o.p.map((v) => +v.toFixed(1)))), '세계의 양동이', w.T.all().filter((o) => o.kind === '양동이').length);
}
console.log('끝', JSON.stringify(g(w)), JSON.stringify(line(w)), 'CPU', ((process.cpuUsage().user - c) / 1e6).toFixed(1), '온 후보 세기', full, '새것만', quick);
