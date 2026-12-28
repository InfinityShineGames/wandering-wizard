// 볼일이 소용없다고 잘못 알게 된 사람. 전에 몇 번 봤나(c)만 바꾼다. 급함이 얼마까지 가나
import { yard, line, g } from '../45/kit.mjs';
export const forget = (c, H, H0 = 0) => {
  const w = yard({ n: 6, H: H0 }), m = w.mind(1);
  m.know['s part'] = { full: 0 }; m.kv++; m.seen['s part'] = { one: 1, n: { full: 50 }, c, t: m.t };
  const p0 = line(w).part ?? 0, at = [];
  for (let h = 1; h <= H; h++) { w.run(3600); if (h % 6 === 0) at.push([h + 'h', '급함', g(w).full, '볼일', (line(w).part ?? 0) - p0]); }
  return at;
};
if (process.argv[1].endsWith('forget.mjs')) console.log('전에', process.argv[2], '번:', JSON.stringify(forget(+process.argv[2], +process.argv[3])));
