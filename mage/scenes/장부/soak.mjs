// 타는 억새에 물을 조금 끼얹는다. 김이 되고 남은 물을 억새가 다 머금으면 세계가 멈춘다. node scenes/장부/soak.mjs
import { make } from '../../tools/raise.mjs';
const R = make('brook', ['개울물', '억새', '옷']);
for (const like of ['억새', '옷']) for (const n of [0.1, 0.4, 1, 2]) {
  const name = `타는 ${like}에 물 ${n}kg:`;
  try { console.log(name, JSON.stringify(R.trial({ a: { like, lit: 1 }, b: { like: '개울물', n }, put: { gap: 0 }, sec: 600 }).at(-1))); } catch (e) { console.log(name, '세계가 멈춤', e.message.slice(0, 60), (/(\w+\.js:\d+)/.exec(e.stack) ?? [])[1]); }
}
