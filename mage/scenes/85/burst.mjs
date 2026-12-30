// 검토 85 · river가 선 자리를 본다. node scenes/85/burst.mjs <저장 파일>
import fs from 'node:fs';
import { load } from '../../engine/0-land/load.js'; import { build } from '../../engine/3-run/build.js';
const S = JSON.parse(fs.readFileSync(process.argv[2])), w = build(load('river'), { strict: true, saved: S.saved }), T = w.bench.own.things.read;
const t0 = w.bench.own.time.read.now(); let s = 0;
try { for (; s < 60; s++) w.run(1); console.log('안 섬', S.min); } catch (e) {
  console.log('저장 뒤', s, '초, 시각', w.bench.own.time.read.now() - t0); const ops = JSON.parse(e.message.slice(e.message.indexOf('['), e.message.lastIndexOf(']') + 1));
  console.log(e.message.slice(0, 1800)); console.log(e.stack.split('\n').slice(1, 9).join('\n').replace(/file:\S*mage/g, ''));
  for (const o of ops) { const k = o.find((x) => typeof x === 'number' && T.of(x)); if (k) { const x = T.of(k); console.log(o[0], x.kind, JSON.stringify(x).slice(0, 500)); } }
  const who = ops[0][1], b = w.bench.own.bodies.read.of(who); if (b) console.log('몸', JSON.stringify(b).slice(0, 1200));
}
