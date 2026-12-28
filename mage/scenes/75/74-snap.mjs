// 검토 74-1: 그 나뭇가지가 받는 힘 ÷ 버티는 힘을 분마다 센다(법칙이 부르는 함수 그대로). 1을 넘었는데 줄곧 산 세계에서 안 부러지면, 다시 세야 할 때를 놓친 것이다. node scenes/74/snap.mjs [분]
import '../../engine/test/line.js';
import { build } from '../../engine/3-run/build.js';
import { load } from '../../engine/0-land/load.js';
import { steady } from '../../engine/test/skies.js';
import { balance } from '../../engine/0-kernel/strain.js';
import { copy } from './same.mjs';
const L0 = load('hill'), L = { ...L0, truth: { ...L0.truth, sky: steady({ rain: 6, wind: 2, air: L0.truth.sky.air }) } }, make = (saved) => build(L, { strict: true, people: [], ...(saved ? { saved } : {}) }), k = 2979953718494626;
const reckon = (w) => { const f = w.bench.from, T = w.bench.own.things.read, { ks, T: H } = f.group([k]), F = f.frame(ks, { T: H, push: ks.flatMap((q) => f.currents(q, 0).map(([p, x]) => [q, p, x])) }), r = balance(F.P, F.L), i = F.K.indexOf(k), b = r.moves[i] ? null : f.bent(k, f.loads(k, F, r)); return { n: ks.length, r: b?.r, moves: r.moves[i], turns: r.turns, lean: F.L.filter((l) => l.a === i || l.b === i).length, wet: T.of(k).s.wet ?? 0, kg: T.kg(k) }; };
if (process.argv[3]) { const w = make(); w.run(60 * +process.argv[3]); const f = w.bench.from, T = w.bench.own.things.read, { ks, T: H } = f.group([k]), F = f.frame(ks, { T: H }), r = balance(F.P, F.L), i = F.K.indexOf(k); console.log('닿은 점', F.L.map((l, j) => `${l.kind} ${l.p.map((v) => v.toFixed(4))} 쪽 ${l.n?.map((v) => v.toFixed(3))} 힘 ${r.f[j].map((v) => v.toFixed(3))}`).join('\n   ')); console.log('휨에 넘기는 힘', f.loads(k, F, r).map(([p, x]) => `${p.map((v) => v.toFixed(4))} 힘 ${x.map((v) => v.toExponential(2))}`).join('\n   ')); process.exit(0); }
const w = make(), N = +(process.argv[2] ?? 12); for (let m = 0; m <= N; m++) { const q = reckon(w); console.log(`${m}분: 걸린 힘 ÷ 버티는 힘 ${q.r?.toFixed(3)} 움직이나 ${q.moves} 무리 ${q.n} 닿은 점 ${q.lean} 젖음 ${q.wet.toFixed(3)} 무게 ${q.kg.toFixed(3)} 부러졌나 ${w.bench.own.things.read.of(k).shape ? '예' : '아니오'}`); if (m < N) w.run(60); }
