// 13 빛의 두 경우를 값으로 잰다: 스스로 낸다(온도와 넓이만 읽나) · 가려진다(어두운 만큼 함께 시원한가). node scenes/LT/light.mjs
import { S as _, L, light, all } from '../laws/경우/13-빛.mjs';
import { man, rest } from '../../engine/test/kit.js';
import { FAR } from '../../engine/0-kernel/sight.js';
const r = (v) => (typeof v === 'number' ? +v.toPrecision(3) : v),
  box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x }),
  kinds = { 작은쇠: box('쇠', [0.03, 0.03, 0.03]), 큰쇠: box('쇠', [0.12, 0.12, 0.12]), 쇠판: box('쇠', [0.5, 0.01, 0.5]), 돌덩이: box('돌', [0.06, 0.06, 0.06]) },
  dark = { h: 1, kinds, sky: { wind: 0.5, cover: 1, damp: 3, air: { day: 15, night: 15 } } },
  far = (w, k) => {
    let d = 0;
    for (let x = 1; x <= 24; x += 0.5) if (w.bench.from.see.sees([0, 1.55, -x], k, w.own.time.read.now(), w.k(1))) d = x;
    return d;
  };
if (!process.argv[2] || process.argv[2] === '낸다') {
  for (const [kind, heat, n, secs] of [['숯', 0, 1, [1, 60, 300, 900]], ['숯', 0, 12, [1, 60, 300, 900]], ['가지', 0, 1, [1, 60, 300]], ['쇠덩이', 1000, 1, [1, 60, 300, 600, 1200]], ['새쇠', 1000, 1, [1, 300]], ['돌덩이', 1000, 1, [1, 300]], ['작은쇠', 800, 1, [1]], ['쇠덩이', 800, 1, [1]], ['큰쇠', 800, 1, [1]], ['쇠판', 800, 1, [1]], ['쇠덩이', 600, 1, [1]], ['쇠덩이', 525, 1, [1]], ['쇠덩이', 450, 1, [1]], ['쇠덩이', 300, 1, [1]], ['흰달걀', 0, 1, [1]]]) {
    const w = L([{ kind, n, at: { p: [0, 0, 0] }, s: heat ? { heat } : {} }], [man(1, [0, 0, -23])], { 1: [[rest(9999)]] }, dark);
    if (!heat && kind !== '흰달걀') light(w, kind);
    let t = 0;
    const out = [];
    for (const s of secs) {
      w.run(s - t);
      t = s;
      const o = all(w, kind)[0];
      if (!o) { out.push([s, '없음']); continue; }
      const f = w.own.fire.read.of(o.k), M = w.bench.from.light.lamps().find((x) => x.k === o.k);
      out.push([s + '초', r(o.s.heat ?? 15) + '도', f ? `불 ${r(f.W)}W 갈래${f.ember ?? 0} 겉${r(f.hot)} ${r(f.on)}` : '-', M ? `${r(M.lm)}lm ${r(M.A)}㎡` : '0lm', far(w, o.k) + 'm'].join(' '));
    }
    console.log(kind, n, heat, '|', out.join(' | '));
  }
}
if (!process.argv[2] || process.argv[2] === '가림') {
  for (const h of [12, 8, 16]) for (const [n, p] of [['한데', null], ['지붕', [0, 0, 0]], ['발', [0, 0, 0]], ...(h === 12 ? [] : [['담옆', [1.2, 0, 0]], ['담옆', [-1.2, 0, 0]]])]) {
    const w = L([...(p ? [{ kind: n, at: { p } }] : []), ...['검은돌', '흰돌', '흰달걀'].map((kind, i) => ({ kind, at: { p: [0, 0, 0.35 * (i - 1)] } }))], [{ ...man(1, [0.35, 0, 0], { body: { cold: 60, hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 } }), kg: 20, tall: 1.2 }], { 1: [[rest(9999)]] }, { h, kinds: { ...kinds, 담옆: box('흙', [0.15, 1.2, 2]) } });
    w.run(1200);
    const M = w.bench.from.mantle;
    console.log(h + '시', n, p?.[0] ?? '', '|', ['검은돌', '흰돌', '흰달걀'].map((k) => { const o = all(w, k)[0], q = w.T.at(o.k, w.own.time.read.now()).p; return `${k} ${r(w.bench.from.light.lux([q[0], q[1] + 0.1, q[2]]))}lx ${r(M.skin(o.k).W)}W ${r(o.s.heat ?? 15)}도`; }).join(' · '), '· 아이 추위', r(w.own.bodies.read.of(w.k(1)).g.cold), r(M.skin(w.k(1)).W) + 'W');
  }
}
