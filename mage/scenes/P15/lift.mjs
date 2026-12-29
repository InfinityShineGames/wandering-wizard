// 40-3-5바: 재를 다섯 시간 뒤에 걷으면 붉은 것이 보이나
import { make } from '../../tools/raise.mjs';
const R = make('brook');
for (const [n, leave] of [['걷음', 5 * 3600], ['안 걷음', undefined]]) {
  const r = R.trial({ a: { like: '나뭇가지', s: { burnt: 0.8, heat: 600 }, fire: { W: 500, ember: 2 } }, b: { like: '재', n: 1 }, put: { over: 1 }, sec: 6 * 3600, leave, step: 300 });
  console.log(n, JSON.stringify(r.slice(-3)).slice(0, 700), JSON.stringify(r.end).slice(0, 300), 'dim', r.dim);
}
