// 검토 78 · 초점 4: 달라졌는데 다시 판단하나. 짝마다 까닭만 뒤집는다. node scenes/78/again.mjs [비|집어감|없어짐|타는냄새]
import { yard } from '../tmp/kit.mjs';
const T0 = Date.now(), r = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n,
  acts = (w, k = 1, n = 14) => w.did(k).map((d) => (d.do === 'join' || d.do === 'part' ? d.how : d.do) + (d.act.what?.like ? ':' + d.act.what.like : d.act.pose ? ':' + d.act.pose : '') + (d.do === 'go' ? '→' + r(d.at?.[0] ?? 0) : '') + (d.cut ? '(끊음)' : '') + (d.no ? '!' : '') + d.sec + '초').slice(0, n).join(' '),
  who = (x = {}) => ({ clad: [{ kind: '옷' }], p: [0, 0, 1], ...x, body: { hunger: 60, thirst: 5, sleepy: 5, ...x.body } }),
  far = (n = 3) => Array.from({ length: n }, (_, i) => ({ kind: '마', at: { p: [-7 + i * 0.35, 0, 1] } })),
  take = (w, to) => { for (const o of w.T.all().filter((o) => o.kind === '마' && !o.at.hand)) w.bench.sub.submit([['things.move', o.k, o.n, o.at, to]], 0, '검토'); };
const J = {
  // 가던 것이 없어짐: 마를 가지러 2초 간 때에 눈앞에서 치운다. 그대로인 짝과
  없어짐() { for (const gone of [0, 1]) { const w = yard({ H: 0, x: 6, n: 0, food: [], h: 9, more: far(), who: who() }); let t = 0; while (t < 30 && !w.T.of(w.k(1)).at.way) { w.run(1); t++; } w.run(1); const a = [...w.at(1)]; if (gone) take(w, { p: [-60, 0, -60], q: [0, 0, 0, 1] }); const L = []; for (let i = 0; i < 12; i++) { w.run(1); L.push(r(w.at(1)[0])); } console.log(gone ? '눈앞에서 없어짐' : '그대로', '| 길 나선 초', t, '| 그 뒤 1초마다 x', L.join(' '), '|', acts(w)); } },
  // 남이 먼저 집어 감: 먼저 닿는 데 배고픈 이를 하나 더 둔다. 마는 하나
  집어감() { for (const two of [0, 1]) { const w = yard({ H: 0, x: 6, n: 0, food: [], h: 9, more: far(1), who: two ? [who(), who({ p: [-6, 0, 1.6] })] : who() }), L = []; for (let i = 0; i < 25; i++) { w.run(1); L.push(r(w.at(1)[0])); } console.log(two ? '남이 마 1.2m 곁에 있음' : '혼자', '| 1초마다 x', L.join(' '), '|', acts(w, 1, 8), two ? '| 딴 이 ' + acts(w, 2, 5) : ''); } },
  // 날씨: 한데서 앉아 쉬는 이. 처마가 5m 옆. 열 시에 비가 오기 시작한다
  비() { for (const wet of [0, 1]) { const w = yard({ H: 0, x: 9, n: 0, food: [], h: 9.9, sky: { air: { day: 12, night: 12 }, wind: 1, cover: 0.5, rain: (t) => (wet && t % 86400 > 36000 ? 6 : 0) }, who: who({ body: { hunger: 5 } }) }); w.run(300); const n = w.did(1).length, a = [...w.at(1)]; w.run(1500); const bb = w.own.bodies.read.of(w.k(1)); console.log(wet ? '비 옴' : '갬', '| 추위', Math.round(bb.g.cold), '젖음', JSON.stringify(bb.wet ?? bb.g.wet ?? null).slice(0, 60), '| 앞에 있던 데', a.map((v) => r(v)).join(), '뒤에', w.at(1).map((v) => r(v)).join(), '|', acts({ did: () => w.did(1).slice(n) }), '| 까닭', w.mind(1).doing?.what); } },
};
for (const n of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(J)) { console.log(`\n== ${n}`); try { J[n](); } catch (e) { console.log('멎음', e.stack.slice(0, 400)); } } console.log('돈 때', Math.round((Date.now() - T0) / 1000) + '초');
