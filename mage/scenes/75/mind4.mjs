// 검토 75(대원칙) 초점 1 · 2의 짝: 까닭 하나만 뒤집는다. node scenes/75/mind4.mjs [이름의 한 토막 …]. 엔진은 읽기만 한다
// 짐작은 돌리기 앞에 적었고, 돌린 뒤에 고치지 않았다
import { yard, K, RAW, L as LOOK } from '../tmp/kit.mjs';
import { compared } from '../../engine/2-mind/think.js';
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
  몰래낮: ['배고픔 60, 낮 열 시. 마 열둘을 14m 밖에 둔 줄 안다. 세계가 시작하고 아무 일도 하기 앞에 다 치웠다 · 그대로. 짐작: 눈으로 볼 때까지는 하는 일이 같다', () => {
    const out = [0, 1].map((gone) => {
      const w = yard({ ...base, H: 0, h: 10, more: Array.from({ length: 12 }, (_, i) => ({ kind: '마', at: { p: [14 + (i % 4) * 0.35, 0, -6 + Math.floor(i / 4) * 0.3] } })), who: { clad: [{ kind: '옷' }], body: { hunger: 60, thirst: 5, sleepy: 5 } } });
      if (gone) for (const o of w.T.all().filter((o) => o.kind === '마')) w.bench.sub.submit([['things.move', o.k, o.n, o.at, { p: [-60, 0, -60], q: [0, 0, 0, 1] }]], 0, '검토');
      const first = []; for (let i = 0; i < 20; i++) { w.run(3); first.push(w.at(1).map((v) => r(v)).join(',')); } w.run(1140); return [w, first];
    });
    out.forEach(([w, f], g) => say(g ? '치움' : '그대로', '| 처음 3초마다 선 데', f.filter((q, i) => i % 3 === 0).join(' '), '|', acts(w, 6), '| 먹은 마', ate(w, '마')));
    say('처음 갈라진 때(초)', (out[0][1].findIndex((q, i) => q !== out[1][1][i]) + 1) * 3);
  }],
  더미: ['3m 옆에 마 한 더미(한 덩이로 센 열). 배고픔 5라 사는 데로 나르기만 한다. 마의 무게만 1 · 4 · 10 · 30배. 짐작: 몇을 쥘지(hands.js 의 BITES 셋)가 무게를 안 읽어 셋을 쥐려다 못 쥐기를 되풀이한다', () => {
    for (const k of [1, 4, 10, 30]) {
      const [w, L] = watch({ ...base, h: 8, more: [{ kind: '마', n: 10, at: { p: [6, 0, -1] } }], mats: (m) => { m[K.kinds.마.mat].dens *= k; }, who: { clad: [{ kind: '옷' }], body: { hunger: 40, thirst: 5, sleepy: 5 } } }, 1800, 5, (w) => w.T.held(w.k(1)).reduce((s, x) => s + (x.kind === '마' ? x.n : 0), 0));
      const G = w.did(1).filter((d) => d.how === 'grip' && d.act.what?.like === '마');
      say(k + '배', '| 한 번에 쥔 가장 많은 수', Math.max(...L), '| 쥐려 한 수', G.map((d) => (d.act.n ?? 1) + (d.no ? '(못 쥠)' : '')).slice(0, 10).join(' '), '| 먹은 마', ate(w, '마'));
    }
  }],
  옷자세: ['맨몸, 추위 100, 졸림 44, 배고픔 40, 새벽 다섯 시. 2m 옆에 젖은 옷. 자세만 누움 · 섬. 처음 고를 때 입기의 값. 짐작: 누운 이만 입기가 0보다 크다. 까닭이 졸림이다', () => {
    for (const pose of ['lie', 'stand']) for (const hunger of [5, 70]) {
      const w = yard({ ...base, H: 0, h: 5, sky: { air: { day: 8, night: 8 }, wind: 0.5, cover: 0.5, rain: 0 }, more: [{ kind: '옷', at: { p: [2, 0, 1] } }], who: { at: { p: [0, 0, 1], pose, dir: [0, 1] }, body: { cold: 100, hunger, thirst: 5, sleepy: 44, tired: 10 } }, init: (w) => w.own.things.do.turn(w.T.all().find((o) => o.kind === '옷').k, { wet: 1 }) }), S = [];
      let worn = 0;
      for (let i = 0; i < 600; i++) { w.run(1); const n = w.T.worn(w.k(1)).length; if (n > worn) S.push('입음' + (i + 1)); if (n < worn) S.push('벗음' + (i + 1)); worn = n; }
      say(pose, '배고픔', hunger, '|', S.join(' ') || '안 입음', '|', w.did(1).filter((d) => d.do === 'join' || d.do === 'pose').map((d) => (d.how ?? d.act.pose) + (d.act.what ? JSON.stringify(d.act.what) + '→' + JSON.stringify(d.act.to ?? '') : '') + (d.no ? ' 안됨 ' + d.no : '') + (d.cut ? ' 끊김' : '')).slice(0, 9).join(' · '));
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
