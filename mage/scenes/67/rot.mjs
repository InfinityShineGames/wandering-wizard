// 검토 67: 썩음과 익음의 끝. node scenes/67/rot.mjs [이름의 한 토막]
// 짐작은 돌리기 앞에 적었다
import { yard, live } from '../../engine/test/yard.js';
import { festers } from '../../engine/0-kernel/stuff.js';
const DAY = 86400, r = (v, n = 4) => Math.round((v ?? 0) * 10 ** n) / 10 ** n,
  wall = (c, h) => ({ block: c, h }),
  box = (lid) => [wall([0, 0.01, 0], [0.2, 0.01, 0.2]), wall([-0.19, 0.12, 0], [0.01, 0.1, 0.2]), wall([0.19, 0.12, 0], [0.01, 0.1, 0.2]), wall([0, 0.12, -0.19], [0.2, 0.1, 0.01]), wall([0, 0.12, 0.19], [0.2, 0.1, 0.01]), ...(lid ? [wall([0, 0.23, 0], [0.2, 0.01, 0.2])] : [])],
  KINDS = { 닫힌통: [{ mat: '질그릇', parts: box(1) }, {}] },
  W = (first, T = 20, land = 'sky') => live(yard(land, { air: { day: T, night: T, rain: 0 }, first, kinds: KINDS }), { plans: {} }),
  S = (o) => (o ? `썩음 ${r(o.s.rot)} 죽인 몫 ${r(o.s.clean)} 익음 ${r(o.s.set)} 산 속 죽음 ${r(o.s.dead)}` : '없어짐');
const P = {
  온도: ['공기만 바꿔 잘린 채소를 이틀 둔다. 짐작: 얼면 0, 20 ~ 40도에서 가장 빠르고, 55도 바로 밑에서는 느리며 55도 위에서는 0', () => {
    for (const T of [-10, -1, 5, 10, 20, 30, 38, 45, 50, 54, 56, 70]) { const w = W([{ kind: '채소', at: { p: [0, 0, 0] }, s: { dead: 1 } }], T); w.run(2 * DAY); console.log('  공기', T, '도:', S(w.all('채소')[0])); }
  }],
  익는턱: ['67-8: 익기 시작하는 온도 바로 아래와 바로 위. 공기만 바꿔 잘린 채소를 10분과 하루 둔다. 짐작: 온도가 0.2도 다르면 익음도 조금만 다르고(턱이 없다), 하루를 둔 것이 10분 둔 것보다 덜 익지 않는다. 짝: 40도에서는 하루를 두어도 0', () => {
    for (const T of [40, 59.9, 60.1, 61, 62, 63, 65, 70]) { const L = [600, DAY].map((sec) => { const w = W([{ kind: '채소', at: { p: [0, 0, 0] }, s: { dead: 1 } }], T); w.run(sec); return r(w.all('채소')[0]?.s.set); }); console.log('  공기', T, '도: 10분 익음', L[0], '· 하루 익음', L[1]); }
  }],
  양: ['같은 채소 0.5 · 1 · 2 · 40개를 이틀. 짐작: 온전한 것끼리는 몫이 같다', () => {
    for (const n of [1, 40]) { const w = W([{ kind: '채소', n, at: { p: [0, 0, 0] } }], 25); w.run(1.5 * DAY); console.log('  ', n, '개:', S(w.all('채소')[0])); }
  }],
  곁: ['끓여 죽인 채소를 혼자, 썩은 것 곁에, 썩은 것과 한 닫힌 통에 사흘. 짐작: 닿은 썩은 것이 옮긴다', () => {
    const c = (at) => ({ kind: '채소', at, s: { set: 1, dead: 1, clean: 1 } }), b = (at) => ({ kind: '채소', at, s: { dead: 1, rot: 0.9 } });
    for (const [name, L] of (process.argv[3] ? (A) => A.filter((a) => a[0].includes(process.argv[3])) : (A) => A)([['혼자 드러남', [c({ p: [0, 0, 0] })]], ['썩은 것에 닿게', [c({ p: [0, 0, 0] }), b({ p: [0.08, 0, 0] })]], ['닫힌 통에 혼자', [{ kind: '닫힌통', at: { p: [0, 0, 0] } }, c({ in: 0 })]], ['닫힌 통에 썩은 것과', [{ kind: '닫힌통', at: { p: [0, 0, 0] } }, c({ in: 0 }), b({ in: 0 })]]])) {
      const w = W(L, 22), out = []; const k = w.all('채소').find((o) => !(o.s.rot > 0.5)).k;
      for (let d = 0; d < 3; d++) { w.run(DAY); out.push(r(w.own.things.read.of(k)?.s.rot, 3)); }
      console.log('  ', name, out.join(' '));
    }
  }],
  걸음: ['festers 를 한 시간에 한 번 셀 때와 60번 나눠 셀 때. 짐작: 같다', () => {
    for (const [rot, fit] of [[0, 1], [0.3, 1], [0.3, 4.3], [0.6, 4.3], [0, 4.3]]) {
      const run = (n) => { let s = { rot, clean: 0 }; for (let i = 0; i < n; i++) { const q = festers(s, 1, fit, (6 * 3600) / n); s = { rot: s.rot + q.rot, clean: s.clean + q.clean }; } return r(s.rot); };
      console.log('  처음', rot, '빠르기', fit, '| 여섯 시간 뒤: 여섯 걸음', run(6), '360 걸음', run(360));
    }
  }],
  문턱: ['고기와 채소를 한 온도에 붙들고 하루 둔다. 짐작: 온도를 따라 이어진다', () => {
    for (const kind of ['채소']) { const L = []; for (const T of [60, 64.9, 65.1, 67.9, 68.1, 75]) { const w = W([{ kind, at: { p: [0, 0, 0] } }], 20, 'sky'); if (!w.all(kind)[0]) { L.push('없음'); continue; } for (let i = 0; i < 60; i++) { const o = w.all(kind)[0]; w.own.things.do.turn(o.k, { heat: T - (o.s.heat ?? 0), core: T - (o.s.core ?? 0) }); w.run(60); } L.push(T + '도 ' + r(w.all(kind)[0].s.set, 3)); } console.log('  ', kind, '한 시간:', L.join(' · ')); }
  }],
  얼림: ['반쯤 상한 것을 하루 얼렸다 녹인다. 짐작: 얼린 동안만큼 늦어질 뿐 이어서 썩는다', () => {
    for (const cold of [0, 1]) { const w = W([{ kind: '채소', at: { p: [0, 0, 0] }, s: { dead: 1, rot: 0.05 } }], cold ? -10 : 20); w.run(DAY); const a = S(w.all('채소')[0]); const saved = JSON.parse(JSON.stringify(w.save?.() ?? null)); console.log('  ', cold ? '얼림' : '20도', a, saved ? '' : ''); }
  }],
};
for (const [n, [say, f]] of Object.entries(P)) if (!process.argv[2] || n.includes(process.argv[2])) { console.log(n + ': ' + say); try { f(); } catch (e) { console.log('  멈춤:', e.message.slice(0, 300)); } }
