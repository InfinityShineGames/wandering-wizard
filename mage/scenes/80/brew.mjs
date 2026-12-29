// 큰창자의 셈만 떼어: 무엇이 얼마나 삭나. 온도 · 물 · 성분 · 양을 뒤집은 짝. node scenes/80/brew.mjs
import { brews, COLON } from '../../engine/0-kernel/gut.js';
import { mix } from '../../engine/0-kernel/stuff.js';
import { B } from '../tmp/kit.mjs';
const go = (name, of, { T = 37, a = 1, kg = 1, rot = 0.1, H = COLON / 3600 } = {}) => {
  const m = mix(of, B.stuff); let s = { rot }, ate = 0, J = 0;
  for (let i = 0; i < H * 60; i++) { const q = brews(m, s, kg, T, a, 60); s = { rot: s.rot + q.rot, clean: (s.clean ?? 0) + q.clean }; ate += q.ate; J += q.J; }
  console.log(name, '| 삭은 몫', (s.rot - rot).toFixed(3), '| 없어진 kg', ate.toFixed(4), '| 몸이 얻은 kcal', (J / 4184).toFixed(1));
};
const S = { 물: 0.75, 전분: 0.25 };
go('녹말', S); go('녹말 5도', S, { T: 5 }); go('녹말 60도', S, { T: 60 }); go('녹말 물이 없다시피', S, { a: 0.6 });
go('섬유', { 물: 0.75, 섬유: 0.25 }); go('나무의 실', { 물: 0.75, 셀룰로스: 0.25 }); go('그대로: 모래', { 물: 0.75, 광물: 0.25 }); go('그대로: 오줌', { 물: 0.97, 요소: 0.03 });
go('녹말 열 배', S, { kg: 10 }); go('녹말 두 시간', S, { H: 2 });
