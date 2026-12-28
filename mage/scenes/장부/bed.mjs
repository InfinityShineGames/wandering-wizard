// 겪어 재는 도구가 사람을 침대에 제대로 눕히나. 네 시간 누운 뒤의 배긴 만큼을 맨땅과 견준다. node scenes/장부/bed.mjs
import { make } from '../../tools/raise.mjs';
const R = make('brook', ['침대', '옷']), body = { hunger: 50, thirst: 50, tired: 50, sleepy: 60, cold: 40 }, sore = (o) => R.trial({ a: { like: 'me', body }, pose: 'lie', sky: '밤', sec: 14400, ...o }).at(-1)[1].sore.toFixed(1);
console.log('침대', sore({ b: { like: '침대' }, put: { under: 1 } }), '· 맨땅', sore({}));
