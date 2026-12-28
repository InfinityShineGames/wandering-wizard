// 탄 것이 없어질 때 세계가 멈추나. 화관을 숯 곁에, 마와 들꽃에 불을 붙이고, 타는 억새 위에 타는 옷을 얹는다. node scenes/장부/ash.mjs
import { make } from '../../tools/raise.mjs';
const R = make('brook'), coal = { like: '나뭇가지', burnt: 0.8, lit: 1 };
for (const [name, o] of [['화관을 숯 곁에', { a: { like: '화관' }, b: coal, put: { gap: 0 } }], ['들꽃에 불', { a: { like: '들꽃', lit: 1 } }], ['마에 불', { a: { like: '마', lit: 1 } }], ['나뭇가지에 불', { a: { like: '나뭇가지', lit: 1 } }], ['타는 억새 위에 타는 옷', { a: { like: '억새', lit: 1 }, b: { like: '옷', lit: 1 }, put: { over: 1 } }]])
  try { console.log(name, '멀쩡', JSON.stringify(R.trial({ ...o, sec: 4 * 3600 }).at(-1)).slice(0, 90)); } catch (e) { console.log(name, '세계가 멈춤:', e.message.slice(0, 80), (/(\w+\.js:\d+)/.exec(e.stack) ?? [])[1]); }
