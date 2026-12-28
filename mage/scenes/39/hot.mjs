// 달군 돌이 곁의 것과 몸을 데우나 · 추운 밤에 깨어 누운 몸과 잠든 몸
import { scene, say, man, rest, pose } from './k.mjs';
const heat = (w, k, h) => w.bench.sub.submit([['things.turn', k, { heat: h }]], 0);
{ const w = scene([{ kind: '돌', at: { p: [0, 0, 0] } }, { kind: '짚단', at: { p: [0.5, 0, 0] } }, { kind: '돌', at: { p: [-0.5, 0, 0] } }]), S = w.T.all().filter((o) => o.kind === '돌').map((o) => o.k); heat(w, S[0], 800); w.run(600);
  say('800도 돌 곁 10분:', w.T.all().filter((o) => o.kind !== '사람').map((o) => o.kind + ' ' + Math.round(o.s.heat ?? 0) + '도').join(' · ')); }
const cold = { sky: { start: '맑음', rain: { start: 0, stop: 0, fogAfter: 0, mm: [{ of: 1, from: 1, to: 1 }] }, fog: { from: 0, to: 0, start: 0, clears: 24, stop: 0 }, wind: { start: 0, stop: 0, strong: [{ of: 1, times: 1 }] }, spell: { days: 8, times: [1] }, air: { day: 2, night: 2, rain: 0 } } };
for (const [n, hot, asleep] of [['찬 돌 곁, 깨어 누움', 0, 0], ['800도 돌 곁, 깨어 누움', 1, 0], ['찬 돌 곁, 잠듦', 0, 1]]) {
  const w = scene([{ kind: '돌', at: { p: [0.65, 0, 0] } }], { people: [man(1, [0, 0, 0], { at: { p: [0, 0, 0], pose: 'lie', dir: [0, 1] }, body: { cold: 10, sleepy: asleep ? 80 : 5 } })], plans: { 1: [[pose('lie'), rest(1e6)]] }, more: { top: cold } });
  if (hot) heat(w, w.find('돌').k, 800); if (asleep) w.bench.sub.submit([['bodies.sleep', w.k(1), w.own.time.read.now()]], 0);
  w.run(3600); const b = w.own.bodies.read.of(w.k(1)); say('2도의 밤 한 시간.', n, '추위 10 →', b.g.cold.toFixed(1), '잠', b.asleep, '돌', Math.round(w.find('돌').s.heat ?? 0) + '도'); }
