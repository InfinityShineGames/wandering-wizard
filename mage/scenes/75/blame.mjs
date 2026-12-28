// 검토 75 초점 1의 짝: 먹은 탓(2-mind/parts/learn.js). 세계 없이 그 갈래만 부른다. node scenes/75/blame.mjs
// 짐작: 똑같이 먹고 똑같이 앓아도, 배고픔이 92면 먹은 것을 탓하고 94면 안 탓한다. 바른 답을 적은 줄이다
import { make as learn } from '../../engine/2-mind/parts/learn.js';
for (const [n, g] of [['배고픔 50', { hunger: 50, thirst: 5, sleepy: 5 }], ['배고픔 92', { hunger: 92, thirst: 5, sleepy: 5 }], ['배고픔 94', { hunger: 94, thirst: 5, sleepy: 5 }], ['졸림 94', { hunger: 5, thirst: 5, sleepy: 94 }], ['추위 100', { hunger: 5, thirst: 5, sleepy: 5, cold: 100 }]]) {
  const L = [], p = learn({}, {}, {}, { blame: (m, s) => (L.push(m.bit.map((q) => q.x).join()), 1), heed: () => 0 }), m = { saw: [] };
  p.born(m);
  p.near(m, { t: 0, did: [{ act: { do: 'gulp', what: { like: '낯선 버섯' } }, n: 1 }], self: { sick: 0, g } });
  p.near(m, { t: 3600, did: [], self: { sick: 30, g } });
  console.log(' ', n, '| 버섯을 먹고 한 시간 뒤 앓음 0 → 30 | 탓한 것:', L.join() || '없음');
}
