// 검토 85 · 선 그 사람의 몸이 앞 1분에 어떻게 변하나. node scenes/85/burst2.mjs <저장 파일> <사람 번호>
import fs from 'node:fs';
import { load } from '../../engine/0-land/load.js'; import { build } from '../../engine/3-run/build.js';
const S = JSON.parse(fs.readFileSync(process.argv[2])), who = +process.argv[3], w = build(load('river'), { strict: true, saved: S.saved }), O = w.bench.own, T = O.things.read, F = w.bench.from;
const f = (o) => JSON.stringify(o, (k, v) => (typeof v === 'number' ? +v.toPrecision(5) : v));
for (let s = 0; s <= 59; s++) { if (s % 5 === 0 || s > 56) { const x = T.of(who), b = O.bodies.read.of(who); console.log(s, 'kg', T.kg(who).toFixed(3), f({ s: x.s, of: x.of, p: x.at.p, on: x.at.on, warm: b.warm, sick: b.sick, act: b.hands?.act, meat: b.meat, strong: b.strong, sunk: F.sunk?.(who) })?.slice(0, 700)); if (s === 0 || s === 58) console.log('  속', f(F.flesh.now(who)).slice(0, 700), '피', f(F.blood?.now(who)).slice(0, 400)); } try { w.run(1); } catch { console.log('섬', s); break; } }
