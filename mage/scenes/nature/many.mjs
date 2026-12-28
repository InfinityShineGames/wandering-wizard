// 축 하나만 다른 사람들의 첫날 열여섯 시간을 흩뜨린 장면 여럿에서 재어 견준다. 한 장면은 자리의 우연이 커서 여럿을 본다
// node scenes/nature/many.mjs <적을 파일> <돌 초> <몇째 일꾼> <일꾼 수> 축,축 …    ·    node scenes/nature/many.mjs <적은 파일>   모아 본다
import fs from 'node:fs';
import { scat, spots } from '../../engine/test/lives.js';
const [file, sec, me, all, axes] = process.argv.slice(2),
  t0 = Date.now(),
  read = () => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
if (sec === undefined) {
  const G = new Map();
  for (const r of read()) (G.get(r.k + ' ' + r.v) ?? G.set(r.k + ' ' + r.v, []).get(r.k + ' ' + r.v)).push(r);
  for (const [k, L] of [...G].sort()) {
    const of = (n) => (L.reduce((s, r) => s + r[n], 0) / L.length).toFixed(1);
    console.log(k, `(${L.length}) 걸은 m ${of('m')} · 일 ${of('acts')} · 삼킴 ${of('gulp')} · 처음 보는 것을 삼킴 ${of('odd')} · 배고픔 평균 ${of('hunger')} · 목마름 ${of('thirst')} · 지침 ${of('tired')} · 배김 ${of('sore')} · 추위 ${of('cold')} · 고쳐 안 것 ${of('know')}`);
  }
} else {
  const jobs = [];
  for (const seed of [1, 2, 3, 4, 5, 6]) for (const k of axes.split(',')) for (const v of k === '가운데' ? [0.5] : [0.1, 0.9]) jobs.push({ k, v, seed });
  for (const [i, j] of jobs.entries()) {
    if (i % +all !== +me || read().some((r) => r.k === j.k && r.v === j.v && r.seed === j.seed)) continue;
    if (Date.now() - t0 > +sec * 1000) break;
    const S = spots(j.seed),
      w = scat(S, { loose: 1, nature: { [j.k]: j.v }, more: [...[0, 1, 2].map((n) => ({ kind: '산열매', at: { p: [S.raw[0] + 0.3 * n, 0, S.raw[1] + 1] } }))], kinds: ['산열매'] }),
      sum = {};
    let n = 0;
    for (; n < 192; n++) {
      w.run(300);
      for (const [g, x] of Object.entries(w.mind(1).self.g)) sum[g] = (sum[g] ?? 0) + x;
    }
    const D = w.did(1),
      gulp = D.filter((d) => d.do === 'gulp' && d.n > 0);
    fs.appendFileSync(file, JSON.stringify({ ...j, m: D.reduce((s, d) => s + (d.moved ?? 0), 0), acts: D.length, gulp: gulp.length, odd: gulp.filter((d) => d.act.what.like && !['마', '개울물'].includes(d.act.what.like)).length, ...Object.fromEntries(Object.entries(sum).map(([g, x]) => [g, x / n])), know: Object.keys(w.mind(1).know).length }) + '\n');
  }
}
