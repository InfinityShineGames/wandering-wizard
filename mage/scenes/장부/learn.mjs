// 「바르게만 배우도록 막는 것」: 사람이 잘못 짚거나 「아닌데?」로 고칠 수 있나. node scenes/장부/learn.mjs [번호 …]
import { load } from '../../engine/0-land/load.js';
import { make as common } from '../../engine/2-mind/common.js';
import { make as foods } from '../../engine/2-mind/food.js';
import { make as learn } from '../../engine/2-mind/parts/learn.js';
import { day } from '../../engine/test/lives.js';
const { known } = load('brook'),
  C = common(known),
  F = foods(C),
  only = process.argv.slice(2),
  T = (n, f) => (!only.length || only.includes(n)) && console.log(n, f()),
  me = (eats) => ({ t: 1e5, eats, lure: {}, nature: { 겁: 0.5 }, age: 30, bit: [], saw: [], sick0: 0 }),
  g = (o) => ({ hunger: 10, thirst: 10, sleepy: 10, ...o });
const sick = (o) => { const m = me({}), P = learn(C, null, null, F); m.bit = [{ x: '나물', t: 1e5 - 600 }]; P.near(m, { t: 1e5, did: [], self: { sick: 30, g: g(o) } }); return m.eats.나물?.ill ? '먹은 나물 탓으로 안다' : '먹은 것을 의심하지 않는다'; };
T('앎1', () => `나물을 먹고 갑자기 앓는다. 멀쩡하던 사람: ${sick({})} · 못 자던 사람: ${sick({ sleepy: 95 })}`);
T('앎2', () => { const m = me({ 마: { h: 10, d: 2 } }); F.tried(m, '마', m.t); return `마를 한 번 못 삼킨 뒤: ${JSON.stringify(F.eff(m, '마'))}`; });
T('앎3', () => { const m = me({ 나물: { h: 5, d: 2, n: 1 } }); F.warn(m, '나물', 'me', 30); const was = F.dare(m, F.eff(m, '나물')); for (let i = 0; i < 40; i++) { F.tried(m, '나물'); F.felt(m, '나물', { hunger: 50, thirst: 50 }, { hunger: 45, thirst: 48 }, 1); m.t += 86400; } return `나물에 한 번 데었다. 꺼리는 만큼 ${was} → 마흔 날을 먹고 멀쩡한 뒤 ${F.dare(m, F.eff(m, '나물'))}`; });
T('앎4', () => { const m = me({ 마: { h: 10, d: 2 } }); F.felt(m, '마', { hunger: 50, thirst: 50, sore: 60, cold: 60 }, { hunger: 40, thirst: 48, sore: 10, cold: 10 }, 1); return `마를 먹는 사이 추위와 배김도 풀렸다. 마에 대해 아는 것: ${JSON.stringify(m.eats.마)}`; });
T('앎5', () => { const w = day(() => {}, { H: 6, more: [{ kind: '돌', at: { p: [0.3, 0, 0.5] } }] }), K = Object.keys(w.mind(1).know); return `돌 곁에서 여섯 시간. 덕을 돌린 것 ${K.join(', ')} · 곁의 것(n)은 ${K.filter((k) => k[0] === 'n').length}개`; });
T('앎7', () => { const m = me({ 나물: { h: 5, d: 2, n: 4 }, 버섯: { h: 5, d: 2, n: 3 } }); return `「앓는다더라」를 듣고 믿나. 네 번 먹어 본 것 ${F.warn(m, '나물', 3)} · 세 번 먹어 본 것 ${F.warn(m, '버섯', 3)}`; });
