// 검토 68: 썩음이 볕을 두 번 세나. node scenes/68/rotsun.mjs
// 짐작(돌리기 앞): 볕 밑에서 한 시간 80도로 뜨거운 것도 warm(볕까지 더한 공기) - warm(공기) 만큼 썩을 수 있는 것으로 센다. 그늘이면 0이다
import { warm } from '../../engine/0-kernel/stuff.js';
import { scene } from '../../engine/test/kit4.js';
import { steady } from '../../engine/test/skies.js';
const HOUR = 3600;
for (const air of [5, 15, 22, 30]) { const s = (T, sun) => Math.max(0, warm(air + sun) + (warm(T) - warm(air))); console.log(`공기 ${air}도: 한 시간 내내 80도면 그늘 ${s(80, 0).toFixed(2)} · 볕 ${s(80, 12).toFixed(2)} · 한 시간 내내 ${air + 10}도(볕에 데워진 채 적힌 것)면 바른 값 ${warm(air + 10).toFixed(2)}, 센 값 ${s(air + 10, 12).toFixed(2)} · 살 수 있는 끝 ${warm(38).toFixed(2)}`); }
const kinds = { 덩이나물: { mat: '날것', parts: [{ block: [0, 0.05, 0], h: [0.08, 0.05, 0.08] }] }, 지붕: { mat: '돌', parts: [{ block: [0, 1.5, 0], h: [3, 0.05, 3] }] } }, V = { of: { 물: 0.922, 당: 0.032, 단백질: 0.013, 기름: 0.001, 섬유: 0.025, 광물: 0.007 } };
const run = (roof, hot, h = 5) => {
  const w = scene([{ kind: '덩이나물', at: { p: [0, 0, 0] } }, ...(roof ? [{ kind: '지붕', at: { p: [0, 0, 0] } }] : [])], { more: { kinds, truth: { 덩이나물: V }, top: { start: 10 * 3600, sky: steady({ wind: 1, air: { day: 22, night: 22 } }), first: [{ s: { rot: 0.01, ...(hot ? { heat: hot } : {}) } }, {}] } } });
  const at = () => w.find('덩이나물');
  /* 온도가 그대로이게 분마다 도로 데운다: 데우는 까닭을 볕과 가른다 */ const L = [];
  for (let i = 0; i < h * 60; i++) { w.run(60); if (hot && at()) w.own.things.do.turn(at().k, { heat: hot - (at().s.heat ?? 0), core: hot - (at().s.core ?? 0), ...(at().s.clean ? { clean: -at().s.clean } : {}) }); }
  return `${at()?.s.rot?.toFixed(4)} (겉 ${at()?.s.heat?.toFixed(0)}도, 죽은 몫 ${(at()?.s.clean ?? 0).toFixed(2)})`;
};
console.log('10시부터 다섯 시간, 72도로 붙들어 둔 채소의 썩음(처음 0.01) · 그늘', run(1, 72), '· 볕', run(0, 72));
