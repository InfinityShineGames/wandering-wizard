// 기대값 뽑기 — V8의 Math.sin · Math.cos · Math.pow · Math.round를 Rust wiz-base math(sin · cos · pow · round)가 비트까지 같게 내는지 본다.
//   node tools/gen-trig-cases.mjs ["까닭"]
// 씨앗 난수(engine/0-base/rand.js — Rust와 같은 수열)로 입력을 만들고, 결과 f64 비트를 FNV-1a 64로 모은 지문과 앞의 표본을 남긴다.
// 입력을 만드는 규칙은 Rust 시험(crates/0-base/tests/trig_cases.rs)과 같다 — 한쪽을 고치면 다른 쪽도 고친다.
// 기대값 파일은 시험 중에 자동으로 고치지 않는다.
import { writeFileSync } from 'node:fs';
import { Rand } from '../engine/0-base/rand.js';

const WHY = process.argv[2] || '처음 만듦(2026-12-18) — 2-rules · 3-run이 쓰는 Math.sin · cos · pow · round를 V8(node 22)과 비트까지 맞춘다';
const N = 20000;
const bits = (x) => { const d = new DataView(new ArrayBuffer(8)); d.setFloat64(0, x); return d.getBigUint64(0); };
const hex = (b) => b.toString(16).padStart(16, '0');
const M = (1n << 64n) - 1n;
function fnv() { let h = 0xcbf29ce484222325n; return { add(x) { const b = bits(x); for (let s = 0n; s < 64n; s += 8n) { h ^= (b >> s) & 255n; h = (h * 0x100000001b3n) & M; } }, get: () => hex(h) }; }
// 입력: 세 갈래로 번갈아(작은 각 · 큰 각 · 거듭제곱의 밑과 지수)
const r = new Rand(20261218);
const H = { sin: fnv(), cos: fnv(), pow: fnv(), round: fnv() }, samples = [];
for (let i = 0; i < N; i++) {
  const a = (r.next() * 2 - 1) * (i % 2 ? 8 : 100);
  const b = r.next() * 3, y = (r.next() * 2 - 1) * 12;
  const q = (r.next() * 2 - 1) * 2000;
  const s = Math.sin(a), c = Math.cos(a), p = Math.pow(b, y), o = Math.round(q) / 1000;
  H.sin.add(s); H.cos.add(c); H.pow.add(p); H.round.add(o);
  if (i < 40) samples.push([hex(bits(a)), hex(bits(s)), hex(bits(c)), hex(bits(b)), hex(bits(y)), hex(bits(p))]);
}
const out = { _why: `${WHY} — node ${process.versions.node} (V8 ${process.versions.v8})`, seed: 20261218, n: N,
  sin: H.sin.get(), cos: H.cos.get(), pow: H.pow.get(), round: H.round.get(), samples };
writeFileSync(new URL('../crates/0-base/tests/trig_cases.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log('crates/0-base/tests/trig_cases.json', out.sin, out.cos, out.pow, out.round);
