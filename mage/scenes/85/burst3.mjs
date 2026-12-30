// 검토 85 · 선 그 사람이 쓴 힘이 어느 초에 튀나. node scenes/85/burst3.mjs <저장 파일> <사람 번호>
import fs from 'node:fs';
import { load } from '../../engine/0-land/load.js'; import { build } from '../../engine/3-run/build.js';
const S = JSON.parse(fs.readFileSync(process.argv[2])), who = +process.argv[3], w = build(load('river'), { strict: true, saved: S.saved }), O = w.bench.own, T = O.things.read;
const f = (o) => JSON.stringify(o, (k, v) => (typeof v === 'number' ? +v.toPrecision(5) : v));
let last = 0;
for (let s = 0; s <= 59; s++) { const x = T.of(who), b = O.bodies.read.of(who); console.log(s, f({ burn: b.burn, arm: b.arm, act: b.hands?.act, p: T.at(who, O.time.read.now()).p, pose: T.pose(who), at: Object.keys(x.at) , load: T.load(who)}).slice(0, 420), (b.did ?? []).slice(-2).map((d) => f({ do: d.do, how: d.how, no: d.no, moved: d.moved, sec: d.sec })).join(' ')); if (b.burn.J > 1e7 && !last) { last = 1; const L = O.ledger?.read.lines?.() ?? []; console.log('장부', L.filter((l) => JSON.stringify(l).includes('burn') || JSON.stringify(l).includes('spend')).filter((l)=>JSON.stringify(l).includes(String(who))).slice(-4).map((l) => JSON.stringify(l).slice(0, 700)).join('\n')); } try { w.run(1); } catch { console.log('섬', s); break; } }
