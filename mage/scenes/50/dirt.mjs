// 더러움(또는 추위)만 높은 사람. 무엇을 해 보나. 못 삼킨 것을 해 본 것으로 적나
import { yard, line, g, L } from '../45/kit.mjs';
export const dirty = (H, body = { dirt: 80 }) => { const w = yard({ n: 6, H: 0, who: { body } }), out = []; const m = w.mind(1);
  w.run(H * 3600);
  const D = w.did(1), t = D.filter((d) => d.do === 'gulp' && d.act.what?.like === '양동이');
  return { w, D, n: t.length, no: t.filter((d) => d.no).length, seen: Object.fromEntries(Object.entries(w.mind(1).seen).filter(([k]) => /^[eo] (19|20)/.test(k)).map(([k, v]) => [k, v.c])) }; };
if (process.argv[1].endsWith('dirt.mjs')) { const r = dirty(+process.argv[2], JSON.parse(process.argv[3] ?? '{"dirt":80}')); console.log('양동이 삼키기', r.n, '안 됨', r.no, '해 봤다고 적힌 것', JSON.stringify(r.seen), JSON.stringify(line(r.w)), JSON.stringify(g(r.w)));
  console.log(r.D.filter((d) => d.act.what?.like === '양동이' || d.do === 'pose').map((d) => [Math.round((d.t ?? d.from ?? 0) / 60) % 1440, d.why, d.do === 'join' ? d.how : d.do, d.act.pose ?? '', d.no ?? ''].join(' ')).slice(0, 30).join(' | ')); }
