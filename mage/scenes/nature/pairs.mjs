// 축 하나만 다른 두 사람의 같은 하루. node scenes/nature/pairs.mjs <축> <낮은 값> <높은 값> [낮|저녁] · 믿음(고집)은 node scenes/nature/pairs.mjs 믿음
import { day, eve } from '../../engine/test/lives.js';
import { credit } from '../../engine/2-mind/credit.js';
const [what, lo = 0.1, hi = 0.9, when = '낮'] = process.argv.slice(2);
if (what === '믿음') {
  /* 물 한 모금에 앓음이 9 오른다고 아는 사람이, 마셔도 안 앓는 것을 거듭 겪는다. 겪어 본 번(n)마다 그 믿음이 얼마 남나 */ for (const 고집 of [0.1, 0.5, 0.9]) {
    let b = 9,
      n = 0;
    const L = [];
    for (let k = 1; k <= 12; k++) {
      const r = credit([{ key: 'e', x: 1, b: { sick: b }, one: 1, n: n ? { sick: n } : {}, held: 30, like: 1 }], { sick: 0 }, { sick: 0 }, { h: 0.5, idle: { sick: 1 }, doubt: 1 - 0.8 * (1 - 고집) });
      b = r.know.at(-1)?.[2] ?? b;
      n = r.seen.e.n.sick;
      L.push(+b.toFixed(1));
    }
    console.log('고집', 고집, '마실 때마다 남은 믿음', L.join(' '));
  }
} else
  for (const v of [+lo, +hi]) {
    const w = (when === '낮' ? day : eve)(() => {}, { nature: { [what]: v } }),
      D = w.did(1),
      m = w.mind(1),
      n = {};
    for (const d of D) if (d.do === 'gulp') n[(d.act.what.like ?? '손의 것') + (d.no || !(d.n > 0) ? '(안 됨)' : '')] = (n[(d.act.what.like ?? '손의 것') + (d.no || !(d.n > 0) ? '(안 됨)' : '')] ?? 0) + 1;
    console.log(when, what, v, '| 몸짓', D.length, '· 걸은 m', Math.round(D.reduce((s, d) => s + (d.moved ?? 0), 0)), '· 삼킨 것', JSON.stringify(n), '· 집음', D.filter((d) => d.how === 'grip' && !d.no).length, '· 누움', D.filter((d) => d.act.pose === 'lie' && !d.no).length, '· 끝의 느낌', JSON.stringify(Object.fromEntries(Object.entries(m.self.g).map(([g, x]) => [g, Math.round(x)]))), '· 고쳐 안 것', Object.keys(m.know).length, '· 오늘 옮길 것', JSON.stringify(Object.fromEntries(Object.entries(m.today).map(([k, x]) => [k, x.map((y) => +y.toFixed(1))]))));
  }
