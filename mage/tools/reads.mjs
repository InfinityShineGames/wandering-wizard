// 표시를 누가 읽는지 돌려서 찾는다(사용자 2026-12-30 15:57 「규약과 검사로 강하게 찾아」). 네 땅과 시험의 마당을 살리는 동안 읽는 자리를 붙잡아 정당한 줄(docs/lines-ok.json)과 비교한다
//   node tools/reads.mjs [--min 10] [--lands brook,hill,river,sky] [--tests <파일,…>|0]     run/reads.json 에 적고 어긴 자리를 많이 읽은 차례로 보인다
//     --sec 140  땅 하나를 이만큼(초)만 살리고 저장한다. 같은 줄을 다시 부르면 잇는다
//     --out <이름>  나눠 돌 때 run/reads-<이름>.json 에 적는다. 다 돌면 node tools/reads.mjs join
//   node tools/reads.mjs show [표시]                                                앞에 적은 것을 다시 보인다
// 어긴 자리: 표시를 읽었는데 정당한 줄에 없고, 이름으로 물성을 찾는 것(kinds[o.kind])도 아닌 데. 갈리나 안 갈리나는 묻지 않는다. 읽은 것이 결과를 정하는지는 flipall.mjs 가 본다
process.env.MAGE_SEAT ??= '1';
import fs from 'node:fs';
import { bare, okOf } from './count.mjs';
const ROOT = new URL('../', import.meta.url),
  OUT = new URL('run/reads.json', ROOT),
  A = process.argv.slice(2),
  opt = (k, d) => ((i) => (i < 0 ? d : A[i + 1]))(A.indexOf(k));
/* 오래 걸리거나 세계를 안 세우는 것은 뺀다 */ export const FILES = 'aid air aside between blame break breath clash cling cold fire flame flesh flip force from glow grow hands heat join land lay light limp melt might mix now rest scenes1 scenes2 scenes3 scenes4 scenes5 sear shape share spin spoil stir stores submit sunk toil turn vent water water2 yarn'.split(' ');
/* 어긴 자리인가 */ export const guilty = (Q) => {
  const fine = new Set(okOf(null).map((q) => q.file + '\t' + q.line)),
    rows = new Map(),
    row = (at) => {
      const [f, n] = at.split(':');
      if (!rows.has(f)) rows.set(f, fs.readFileSync(new URL('engine/' + f, ROOT), 'utf8').split('\n').map((l) => bare(l).trim()));
      return [f, rows.get(f)[n - 1]];
    };
  return Q.map((q) => ((([f, l]) => ({ ...q, line: l, ok: fine.has(f + '\t' + l) || q.use === '찾기' }))(row(q.at))));
};
export const show = (R, key) => {
  const G = guilty(R.sites).filter((q) => !key || q.key === key),
    B = G.filter((q) => !q.ok);
  const by = {};
  for (const q of B) (by[q.key] ??= []).push(q);
  console.log(`읽은 자리 ${G.length} · 정당한 것 ${G.length - B.length} · 어긴 자리 ${B.length} (${Object.entries(by).map(([k, L]) => `${k} ${L.length}`).join(' · ')})`);
  for (const q of B.sort((a, b) => b.n - a.n)) console.log(`  ${q.at}  ${q.key}  ${q.n}번(있던 것 ${q.y})  ${q.line.slice(0, 110)}`);
};
const joined = (Rs) => {
  const M = new Map();
  for (const q of Rs.flatMap((r) => r.sites)) {
    const k = `${q.at} ${q.key} ${q.use}`,
      o = M.get(k);
    if (o) (o.n += q.n), (o.y += q.y);
    else M.set(k, { ...q });
  }
  return { at: new Date().toISOString(), sites: [...M.values()], scenes: Rs.flatMap((r) => r.scenes), miss: Rs[0]?.miss ?? [] };
};
if (process.argv[1]?.endsWith('reads.mjs')) {
  if (A[0] === 'join') {
    const D = new URL('run/', ROOT),
      R = joined(fs.readdirSync(D).filter((f) => /^reads-.*\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(new URL(f, D), 'utf8'))));
    fs.writeFileSync(OUT, JSON.stringify(R));
    show(R);
  } else if (A[0] === 'show') show(JSON.parse(fs.readFileSync(OUT, 'utf8')), A[1]);
  else {
    const tap = await import('./tap.mjs'),
      { load } = await import('../engine/0-land/load.js'),
      { build } = await import('../engine/3-run/build.js'),
      { S, SITES } = tap,
      SUM = [] /* 자리마다 { n, y } */,
      SCENES = [];
    let piece = '';
    fs.mkdirSync(new URL('run/', ROOT), { recursive: true });
    /* 한 장면이 읽은 자리들 */ const took = () => {
      const L = [];
      S.N.forEach((n, i) => {
        if (n && !(SITES[i].key === '이름' && !SITES[i].keys) && !(SITES[i].key === 'of' && !SITES[i].body)) L.push(i), ((SUM[i] ??= { n: 0, y: 0 }).n += n), (SUM[i].y += S.Y[i]);
        S.N[i] = S.Y[i] = 0;
      });
      return L;
    };
    for (const name of opt('--lands', 'brook,hill,river,sky').split(',').filter(Boolean)) {
      /* --sec 안에 다 못 살면 저장하고 선다. 같은 줄을 다시 부르면 거기서 잇는다 */ const t = Date.now(),
        keep = new URL(`run/reads-${name}.save`, ROOT),
        had = fs.existsSync(keep) ? JSON.parse(fs.readFileSync(keep, 'utf8')) : null,
        w = build(load(name), { strict: true, ...(had ? { saved: had.w } : {}) }),
        end = +opt('--min', 10);
      let bad = '',
        m = had?.m ?? 0;
      piece = `${name}-${m}`;
      try {
        for (; m < end && Date.now() - t < 1000 * opt('--sec', 1e9); m++) w.run(60);
      } catch (e) {
        bad = e.message.slice(0, 200);
      }
      if (m < end && !bad) fs.writeFileSync(keep, JSON.stringify({ m, w: w.save() }));
      else fs.rmSync(keep, { force: true });
      console.error(`${name} ${m}분까지: 자리 ${took().length}, ${((Date.now() - t) / 1000).toFixed(0)}초${bad && ` · 섬: ${bad}`}`);
    }
    const F = opt('--tests');
    for (const f of F === '0' ? [] : F ? F.split(',') : FILES) {
      if (!fs.existsSync(new URL(`engine/test/${f}.test.js`, ROOT))) continue;
      await import(`../engine/test/${f}.test.js`);
      const t0 = Date.now();
      for (const t of tap.collect()) {
        if (Date.now() - t0 > 90000) break;
        const a = Date.now();
        tap.WORLDS.length = 0;
        let bad = 0;
        try {
          await t.fn({ diagnostic() {} });
        } catch {
          bad = 1;
        }
        const L = took();
        if (tap.WORLDS.length) SCENES.push({ file: f, name: t.name, ms: Date.now() - a, bad, sites: L.map((i) => `${SITES[i].at} ${SITES[i].key}`) });
      }
      console.error(`${f}: ${((Date.now() - t0) / 1000).toFixed(0)}초`);
    }
    const M = new Map();
    SUM.forEach((q, i) => {
      const s = SITES[i],
        key = s.key === '이름' ? [...s.keys].join('/') : s.key === 'of' ? 'bodies.of' : s.key,
        k = `${s.at} ${key} ${s.use}`,
        o = M.get(k) ?? M.set(k, { at: s.at, key, use: s.use, n: 0, y: 0 }).get(k);
      o.n += q.n;
      o.y += q.y;
    });
    const R = { at: new Date().toISOString(), sites: [...M.values()], scenes: SCENES, miss: tap.MISS };
    const out = opt('--out');
    fs.writeFileSync(out ? new URL(`run/reads-${out}${piece && '-' + piece}.json`, ROOT) : OUT, JSON.stringify(R));
    if (!out) show(R);
    if (!out && R.miss.length) console.log(`못 끼운 자리 ${R.miss.length}: ${R.miss.join(' · ')}`);
  }
}
