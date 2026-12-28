// 잘못 안 것이 고쳐지나. 사흘. node scenes/45/false.mjs
import { yard, line, g, know, RAW } from './kit.mjs';
import { gulp } from '../../engine/test/lives.js';
const W = [2, 3, 4];
const M = {
  '물을 마시면 앓더라(+90)': { mut: (l) => W.forEach((i) => gulp(l, i).push({ what: 'sick', rate: 22.5, for: 14400 })) },
  '물은 목을 안 축이더라(줄이 없다)': { mut: (l) => (l.body = l.body.filter((r) => !(W.includes(r.b) && r.do === 'gulp'))) },
  '먹을 것을 먹으면 배가 안 차더라(줄이 없다)': { mut: (l) => (l.body = l.body.filter((r) => !([0, 1].includes(r.b) && r.do === 'gulp'))) },
  '구운 마를 먹으면 더 배고프더라(+27)': { mut: (l) => gulp(l, 1).filter((x) => x.what === 'hunger').forEach((x) => (x.rate = 6.7)) },
  '구운 마를 먹으면 앓더라(+90)': { mut: (l) => gulp(l, 1).push({ what: 'sick', rate: 22.5, for: 14400 }) },
  '돌 곁에 있으면 목이 안 마르더라(-60)': { mut: (l) => l.body.push({ b: 18, gap: 0.6, l: [{ what: 'thirst', rate: -60, for: 3600 }] }), more: [{ kind: '돌', at: { p: [1, 0, 0] } }] },
  '누우면 배고픔이 풀리더라(-30)': { mut: (l) => l.body.forEach((r) => r.pose === 'lie' && (r.l.find((x) => x.what === 'hunger').rate = -30)) },
  '겪은 줄이 없는 먹을 것만 있다(산열매)': { food: ['산열매'], pick: ['산열매'] },
};
for (const [k, o] of Object.entries(M)) { try { const w = yard({ n: 14, ...o, H: 24 }), out = [JSON.stringify(g(w))]; for (let d = 0; d < 2; d++) { w.run(86400); out.push(JSON.stringify(g(w))); } const b = w.own.bodies.read.of(w.k(1)); console.log(`\n${k}\n  하루 ${out[0]}\n  사흘 ${out[2]} 살아 ${b.alive} 앓음 ${Math.round(b.sick ?? 0)}\n  ${JSON.stringify(line(w))}\n  ${JSON.stringify(know(w))}`); } catch (e) { console.log(k, '| 멈춤', e.message.slice(0, 300)); } }
