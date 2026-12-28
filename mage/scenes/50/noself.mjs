// 볼일이라는 것을 아예 겪어 본 적 없는 사람
import { yard, line, g } from '../45/kit.mjs';
export const noself = (H) => { const w = yard({ n: 6, H, mut: (l) => (l.body = l.body.filter((r) => r.do !== 'part')) }); return { full: g(w).full, part: line(w).part ?? 0, all: line(w) }; };
if (process.argv[1].endsWith('noself.mjs')) console.log(JSON.stringify(noself(+process.argv[2])));
