// 정의(적힌 것만 읽고, 적힌 것은 다 읽는다)를 깨기 쉬운 줄을 무리마다 센다. node scenes/60/count.mjs [엔진 폴더] [무리의 이름이면 그 줄을 모두 보인다]
// 글자로 세는 것이라 정당한 줄도 섞인다. 늘었나 줄었나를 견주는 자이지 판정이 아니다. 주석은 뺀다
import fs from 'node:fs';
import path from 'node:path';
const root = process.argv[2] ?? new URL('../../engine/', import.meta.url).pathname,
  show = process.argv[3],
  walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.js$/.test(e.name) ? [path.join(d, e.name)] : [])),
  bare = (l) => l.replace(/\/\*.*?\*\//g, '').replace(/^\s*\/\/.*$/, '').replace(/^\s*\*.*$/, '').replace(/\s\/\/ .*$/, ''),
  /* 견주는 수 가운데 셈의 찌꺼기(1e-3 밑)와 0 · 1 은 뺀다 */ sharp = (l) => [...l.matchAll(/(?:<=?|>=?)\s*-?(\d+(?:\.\d+)?(?:e-?\d+)?)\b/g)].some((m) => +m[1] > 1e-3 && +m[1] !== 1);
const G = {
  '몸이거나 산 것인지로 가름': (l) => /bodies\.of\([^)]*\)\)?\s*(&&|\|\||\?|\)|;|=>)|!bodies\.of\(|\.alive\b|\bflesh\s*\?/.test(l),
  '흐르는 것 · 부드러운 것 같은 표시로 가름': (l) => /\.flows\b|\bflows\(|\.soft\b|\.drapes\b|\.opens\b|\.mill\b|\.dull\b|\.ply\b/.test(l),
  '물인지(끓는 온도가 있나)로 가름': (l) => /\.boils\b|boils\(/.test(l),
  '생김새의 이름에 딸린 표를 읽음': (l) => /truth\.kinds|\.kind\s*===|kind\s*===|\.like\s*===/.test(l),
  '자세의 이름으로 가름': (l) => /===?\s*'(lie|sit|stand|crawl|kneel)'|'(lie|sit|stand|crawl|kneel)'\s*:|\['stand'/.test(l),
  '첫 조각만 보거나 조각 수로 가름': (l) => /parts\[0\]|boxes\[0\]|parts\.length|boxes\.length|boxes\([^)]*\)\[0\]|shape\?\.\[0\]|shape\[0\]/.test(l),
  '나이 · 성별로 가름': (l) => /\.age\b|\.sex\b/.test(l),
  '코드 속 숫자와 바로 견줌': sharp,
  '코드 속 이름 붙은 숫자와 견줌': (l) => /(?:<=?|>=?)\s*-?[A-Z][A-Z]{2,}\b/.test(l),
};
const LAYERS = ['0-kernel', '1-world', '2-law', '2-mind'],
  T = {};
for (const d of LAYERS)
  for (const f of walk(path.join(root, d)))
    fs.readFileSync(f, 'utf8').split('\n').forEach((raw, i) => {
      const l = bare(raw);
      for (const g in G)
        if (G[g](l)) {
          ((T[g] ??= {})[d] ??= []).push(`${path.relative(root, f)}:${i + 1}`);
          if (show === g) console.log(`${path.relative(root, f)}:${i + 1}  ${l.trim().slice(0, 170)}`);
        }
    });
if (!show) for (const g in T) console.log(g, '|', LAYERS.map((d) => `${d} ${T[g][d]?.length ?? 0}`).join(' · '));
