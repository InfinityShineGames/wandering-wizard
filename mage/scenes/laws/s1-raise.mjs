// 겪어 재기가 적은 「깔고 눕기」가 정말 누운 것인가. 깔고 누우라고 한 판과 아무것도 없이 선 판 · 누운 판을 나란히 놓는다. node scenes/laws/s1-raise.mjs
import { make } from '../../tools/raise.mjs';
const R = make('brook'), H = 3600, me = { like: 'me', body: { hunger: 50, thirst: 50, tired: 50, sleepy: 60, cold: 40, sore: 40 } },
  end = (o) => { const T = R.trial({ a: me, sky: '밤', sec: 4 * H, step: 300, ...o }), l = T.at(-1)[1]; return ['tired', 'sleepy', 'sore', 'cold', 'hunger', 'sick', 'hurt'].map((g) => g + ' ' + Math.round((l[g] ?? 0) * 10) / 10).join(' ') + ' 잔 적 ' + (T.some(([, q]) => q.sleeps) ? 1 : 0); };
console.log('맨몸으로 섬      ', end({ pose: 'stand' }));
console.log('맨몸으로 누움    ', end({ pose: 'lie' }));
for (const like of ['침대', '옷', '양동이', '디딤나무', '돌']) console.log(like, '깔고 누우라 함', end({ pose: 'lie', b: { like }, put: { under: 1 } }));
