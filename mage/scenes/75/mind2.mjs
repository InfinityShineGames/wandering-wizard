// 검토 75(대원칙) 초점 1 · 2의 짝: 까닭 하나만 뒤집는다. node scenes/75/mind2.mjs [이름의 한 토막 …]. 엔진은 읽기만 한다
// 짐작은 돌리기 앞에 적었고, 돌린 뒤에 고치지 않았다
import { yard, K, RAW, L as LOOK } from '../tmp/kit.mjs';
const T0 = Date.now(),
  r = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n,
  say = (...a) => console.log(' ', ...a),
  now = (w) => w.own.time.read.now(),
  B = (w) => w.own.bodies.read.of(w.k(1)),
  acts = (w, n = 8) => { const L = []; for (const d of w.did(1)) { const s = (d.do === 'join' || d.do === 'part' ? d.how : d.do) + (d.act.what?.like ? ':' + d.act.what.like : d.act.pose ? ':' + d.act.pose : d.act.to?.worn ? ':입기' : '') + (d.no ? '!' : ''); if (/^go/.test(s)) continue; L.at(-1)?.[0] === s ? L.at(-1)[1]++ : L.push([s, 1]); } return L.slice(0, n).map(([s, c]) => s + (c > 1 ? '×' + c : '')).join(' '); },
  ate = (w, like) => r(w.did(1).filter((d) => d.do === 'gulp' && d.n > 0 && (d.act.what.in ?? d.act.what.like) === like).reduce((s, d) => s + d.n, 0), 2),
  watch = (o, sec, step, f) => { const w = yard({ ...o, H: 0 }), L = []; o.go?.(w); for (let t = 0; t < sec; t += step) { if (Date.now() - T0 > 100000) throw new Error('때가 다 됨(100초)'); w.run(step); L.push(f(w)); } return [w, L]; },
  base = { food: [], x: 30, n: 0 };
const P = {
  언물: ['추위 46, 목마름 29, 배고픔 5, 새벽 네 시, 공기 8도, 개울이 3m, 옷 입음. 찬물에 대한 앎만: 물려받은 그대로(바로 +2.8, 나중 -0.93이 세 시간) · 하루의 04:14에 된 것(+2.33, -1.16). 짐작: 뒤의 사람만 추위를 덜려고 마신다. 앞의 사람도 목이 말라 조금은 마신다', () => {
    for (const [nm, k] of [['그대로', {}], ['04:14의 앎', { 'e 10': { cold: 2.33 }, 'l e 10': { cold: -1.16 } }]]) {
      const [w] = watch({ ...base, x: 3, h: 4, sky: { air: { day: 8, night: 8 }, wind: 0.5, cover: 0.5, rain: 0 }, who: { clad: [{ kind: '옷' }], body: { cold: 46, thirst: 29, hunger: 5, sleepy: 40 } }, go: (w) => { const m = w.mind(1); Object.assign(m.know, structuredClone(k)); m.kv++; } }, 1800, 300, () => 0);
      say(nm, '| 삼십 분에 마신 물', ate(w, '개울물'), '| 추위', r(B(w).g.cold), '| 까닭', w.mind(1).doing?.what, '|', acts(w, 6));
    }
  }],
  더운옷: ['옷을 입고 있다. 공기만 14 · 26 · 34도, 볕 없음, 낮 열 시. 짐작: 더워도 안 벗는다. 물려받은 옷의 줄은 밤에 앉아 잰 것 하나라 옷이 덥게 한다는 것이 없다', () => {
    console.log('  물려받은 옷의 줄:', JSON.stringify(RAW.body.filter((q) => q.worn && !LOOK[q.b].lit && !LOOK[q.b].wet).map((q) => q.l)));
    for (const T of [14, 26, 34]) {
      const [w, L] = watch({ ...base, h: 10, sky: { air: { day: T, night: T }, wind: 0.2, cover: 1, rain: 0 }, who: { clad: [{ kind: '옷' }], body: { thirst: 5, hunger: 5, sleepy: 5 } } }, 5400, 300, (w) => (w.T.worn(w.k(1)).length ? 1 : 0));
      say('공기', T + '도 | 벗은 때(분)', L.indexOf(0) < 0 ? '안 벗음' : (L.indexOf(0) + 1) * 5, '| 더위', r(B(w).g.heat ?? 0), '추위', r(B(w).g.cold), '|', acts(w, 6));
    }
  }],
};
const only = process.argv.slice(2);
for (const [n, [guess, f]] of Object.entries(P)) {
  if (only.length && !only.some((q) => n.includes(q))) continue;
  /* 자리를 얻은 뒤로 90초를 넘기면 남은 것은 다음에 */ if (Date.now() - T0 > 90000) { console.log('# ' + n + ' 못 돌림(때가 다 됨)'); continue; }
  console.log(`# ${n}\n  ${guess}`);
  try { f(); } catch (e) { console.log('  못 돌림:', e.stack.split('\n').slice(0, 4).join(' | ')); }
}
console.log('돈 때', Math.round((Date.now() - T0) / 1000) + '초');
