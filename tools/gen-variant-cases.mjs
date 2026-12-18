// 기대값 뽑기 — 데이터만 바꾸는 시험(tools/variants.mjs)을 JS 엔진으로 돌려, 바꾸기 전 · 바꾼 데이터의 메시지 줄을 남긴다.
//   node tools/gen-variant-cases.mjs ["까닭"]
// 뽑는 것: crates/3-run/tests/variant_cases.json — 정의마다 { name, what, changes, seed, meta, steps, base: { print, n, obs }, changed: { out, obs } }
//   Rust data_variants.rs가 레포 data의 사본에 changes를 적용해 같은 입력 줄을 밀고, 바꾼 쪽은 메시지마다(out), 바꾸기 전 쪽은 줄 전체 지문(print)으로 비교한다.
// 바꾼 데이터의 줄이 바꾸기 전과 같으면(데이터를 바꿨는데 결과가 그대로면) 멈춘다. 기대값 파일은 시험 중에 자동으로 고치지 않는다.
import { writeFileSync } from 'node:fs';
import { loadFiles, fnv } from './runner.mjs';
import { VARIANTS, applyChanges, runVariant, streamPrint } from './variants.mjs';

const root = new URL('../', import.meta.url);
const WHY = process.argv[2] || '처음 만듦(2026-12-19) — 옮긴 수를 데이터 사본에서만 바꿨을 때 JS · Rust 엔진이 같은 결과로 바뀌는지';
const data = loadFiles(root);
const result = { _why: `${WHY} — node ${process.versions.node}`, variants: [] };
for (const v of VARIANTS) {
  const a = runVariant(data, v), b = runVariant(applyChanges(data, v.changes), v);
  const pa = streamPrint(a.out, fnv), pb = streamPrint(b.out, fnv);
  if (pa === pb) throw new Error(`${v.name}: 데이터를 바꿨는데 메시지 줄이 그대로`);
  result.variants.push({ name: v.name, what: v.what, changes: v.changes, seed: v.seed, meta: v.meta, steps: b.steps,
    base: { print: pa, n: a.out.length, obs: a.obs }, changed: { out: b.out.map(({ i, step, tick, t, h }) => ({ i, step, tick, t, h })), obs: b.obs } });
  console.log(`${v.name}: ${JSON.stringify(a.obs)} → ${JSON.stringify(b.obs)} (메시지 ${a.out.length} → ${b.out.length})`);
}
const body = JSON.stringify(result).replace('{"_why"', '{\n"_why"').replace(',"variants":', ',\n"variants":');
writeFileSync(new URL('crates/3-run/tests/variant_cases.json', root), body + '\n');
