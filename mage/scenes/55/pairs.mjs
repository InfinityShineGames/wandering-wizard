// 검토 45(마음, 55번)의 뒤집은 짝. node scenes/55/pairs.mjs <이름>. 엔진은 읽기만 한다
import { yard as yard0, calmMass, G, name, acts, know, live, meter, ms } from './kit.mjs';
const yard = (o) => calmMass(yard0(o));
import fs from 'node:fs';
import { gap } from '../../engine/2-mind/memory.js';
const LIVED = JSON.parse(fs.readFileSync(new URL('../../engine/test/lived.json', import.meta.url)));
const food = (n, x = 1.5, z = 1) => Array.from({ length: n }, (_, i) => ({ kind: '마', at: { p: [x, 0, z + i * 0.25] } }));
const ate = (w) => w.did(1).filter((d) => d.act.do === 'gulp' && d.act.what.like === '마').reduce((s, d) => s + (d.n ?? 0), 0);
// 나중에 앓게 한다: q(w) 가 준 만큼이 두 시간 뒤에 온다
const lag = (w, H, q, late = 120, f) => { const L = []; live(w, H, (i) => { L.push(q(i)); const x = L[i - late] ?? 0; if (x > 0) w.own.bodies.do.ail(w.k(1), x); f?.(i); }); };
const near = (w, p, r) => gap(w.mind(1).self.p, p) < r;
const P = {
  // 까닭: 곁에 있으면 두 시간 뒤에 앓는다고 「안다」. 그 앎이 있을 때와 없을 때, 앎이 그 자리에서일 때와 나중일 때
  곁의나중앎: () => {
    for (const [t, set] of [['모름', null], ['그 자리에서 앓는다', 'n'], ['나중에 앓는다', 'l n']]) {
      const w = yard({ h: 21, water: null, body: { tired: 70, sleepy: 90 }, p: [-1, 0, 2], more: [{ kind: '돌', at: { p: [3, 0, 1.2] } }, { kind: '침대', at: { p: [3, 0, 2] } }] });
      const m = w.mind(1);
      /* 돌의 이름표는 처음 기억을 다시 잴 때마다 바뀐다. 번호로 적어 두면 딴것에 대한 앎이 된다 */ const S = LIVED.look.flatMap((q, i) => (q.like === '돌' ? [i] : []));
      if (!S.length) throw new Error('처음 기억에 돌이 없다. 이 짝은 아무것도 안 잰다');
      if (set) { for (const i of S) for (const g of ['0', '0.4', '0.8', '1.6']) { m.know[`${set} ${i} ${g}`] = { sick: 30 }; m.seen[`${set} ${i} ${g}`] = { one: 1, n: { sick: 1e5 }, t: m.t }; } m.kv++; }
      w.run(1);
      let n = 0, b = 0;
      live(w, 3, () => { const p = w.mind(1).self.p; if (gap(p, [3, 0, 1.2]) < 1.7) n++; if (gap(p, [-3, 0.4, 2]) < 1) b++; });
      console.log(t, '| 세 시간 가운데 돌 1.7m 안에 있던 분', n, '돌 없는 침대에 있던 분', b, G(w), acts(w));
    }
  },
};
P.먹은탓 = () => tale('먹은탓', (w, D) => { const a = ate(w), n = a - (D.a ?? 0); D.a = a; return n * 25; });
P.곁탓 = () => tale('곁탓', (w) => (near(w, [1.8, 0, 1.6], 1.2) ? 1.2 : 0));
P.탓없음 = () => tale('탓없음', () => 0);
P.둘다 = () => tale('둘다', (w, D) => { const a = ate(w), n = a - (D.a ?? 0); D.a = a; return n * 25 + (near(w, [1.8, 0, 1.6], 1.2) ? 0.6 : 0); });
// 마 여섯 곁에 돌이 있다. 하루 반 살리고 무엇을 탓하나. 하루 뒤로는 앓게 하지 않고 풀리나 본다
function tale(t, q) {
  const w = yard({ body: { hunger: 80 }, more: [...food(12), { kind: '돌', at: { p: [1.8, 0, 1.6] } }] }), D = {}, o = [];
  const T0 = Date.now();
  let H = 0;
  lag(w, +(process.argv[3] ?? 16), (i) => (i < 60 * (process.argv[4] ?? 10) ? q(w, D) : 0), 120, (i) => { if ((i + 1) % 120 === 0) { H = (i + 1) / 60; const m = w.mind(1), v = (k) => m.know[k]?.sick ?? '-'; o.push(`${H}시간: 먹음 ${ate(w).toFixed(1)} 고픔 ${Math.round(m.self.g.hunger)} 앓음 ${Math.round(m.self.sick)} | e0 ${v('e 0')} 나중e0 ${v('l e 0')} | 곁 마 ${Object.keys(m.know).filter((k) => /^n 0 /.test(k)).map((k) => k.slice(4) + ':' + v(k))} 나중 ${Object.keys(m.know).filter((k) => /^l n 0 /.test(k)).map((k) => k.slice(6) + ':' + v(k))} | 곁 돌 ${Object.keys(m.know).filter((k) => /^n 18 /.test(k)).map((k) => k.slice(5) + ':' + v(k))} 나중 ${Object.keys(m.know).filter((k) => /^l n 18 /.test(k)).map((k) => k.slice(7) + ':' + v(k))}`); } if (Date.now() - T0 > 90000) throw Error('때가 다 됐다\n' + o.join('\n')); });
  console.log(t + '\n' + o.join('\n') + '\n가장 앓게 한다고 믿는 것', JSON.stringify(Object.entries(w.mind(1).know).filter(([, e]) => e.sick > 1).sort((a, b) => b[1].sick - a[1].sick).slice(0, 8).map(([k, e]) => [k, e.sick])), acts(w));
}
// 까닭: 추위를 더하는 데가 한 곳인가 온 데인가. 한 시간에 40씩 더 춥다
P.추운데 = () => {
  for (const [t, f, sky] of [['없음', () => 0], ['침대 둘레 2m만', (w) => gap(w.mind(1).self.p, [-3, 0, 2]) < 2], ['온 데', () => 1], ['온 데(하늘 탓: 2도, 바람 12)', () => 0, { wind: 12, air: { day: 2, night: 2 } }]].slice(+(process.argv[3] ?? 0), +(process.argv[4] ?? 9))) {
    const w = yard({ h: 11, sky, body: { cold: 20 } }), o = meter(w), R = [];
    let out = 0;
    live(w, 3, (i) => { if (f(w)) w.own.bodies.do.need(w.k(1), { cold: 6 }); if (gap(w.mind(1).self.p, [-3, 0, 2]) >= 2) out++; const q = w.mind(1).odd.cold; if (q && R.at(-1) !== `${q.r.toFixed(2)}`) R.push(q.r.toFixed(2)); });
    const D = w.did(1);
    console.log(t, '| 걸은 몸짓', D.filter((d) => d.act.do === 'go').length, 'm', Math.round(D.reduce((s, d) => s + (d.moved ?? 0), 0)), '| 2m 밖에 있던 분', out, '| 미치는 데로 여긴 m', R.slice(0, 14).join(' '), G(w), acts(w), ms(o));
  }
};
const t = Date.now();
if (process.argv[1].endsWith('55/pairs.mjs')) for (const k of process.argv[2] ? [process.argv[2]] : Object.keys(P)) { console.log('# ' + k); try { P[k](); } catch (e) { console.log('못 돌림', e.message.slice(0, 1800), e.stack.split('\n').slice(1, 4).join(' ').slice(0, 300)); } }
if (process.argv[1].endsWith('55/pairs.mjs')) console.log('걸린 초', ((Date.now() - t) / 1000).toFixed(1));
