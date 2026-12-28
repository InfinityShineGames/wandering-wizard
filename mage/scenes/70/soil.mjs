// 검토 70: 땅에 박힌 푯말이 바람을 버틴 뒤 비에 땅이 물러진다. 줄곧 산 세계는 앞에 버틴 답을 그대로 쓰나
import { scene } from '../../engine/test/kit4.js';
import { steady } from '../../engine/test/skies.js';
const copy = (x) => JSON.parse(JSON.stringify(x)),
  up = (w) => { const o = w.find('푯말'); if (!o) return '없음'; const t = w.own.time.read.now(), q = w.T.at(o.k, t); return Math.abs(q.q[0]) + Math.abs(q.q[2]) < 0.05 ? '섬' : '넘어짐'; };
const kinds = { 푯말: { mat: '나무', parts: [{ rod: [[0, 0, 0], [0, 2, 0]], r: 0.05 }, { block: [0, 1.6, 0], h: [0.02, 0.4, +(process.argv[2] ?? 0.4)] }] } };
const make = (deep, wind, saved) => scene([{ kind: '푯말', at: { p: [0, -deep, 0] } }], { saved, more: { kinds, top: { start: 36000, sky: steady({ wind }) } } });
const rain = (w, min, mm) => { for (let i = 0; i < min; i++) w.own.ground.do.flow({ mm }); };
const G = (w) => { const g = w.own.ground.read; return g.damp(g.cellOf(0.01, 0.01)).toFixed(2); };
const MM = +(process.argv[3] ?? 10);
for (const deep of (process.argv[4] ?? '0.28,0.3,0.32,0.34,0.36').split(',').map(Number)) for (const wind of [9, 11, 13]) {
  // 짝: 처음부터 젖은 땅
  const wet = make(deep, wind); rain(wet, 60, MM); wet.run(600);
  const a = make(deep, wind); a.run(600); const dry = up(a);
  if (dry === up(wet)) { console.log(`깊이 ${deep} 바람 ${wind}: 마른 땅 ${dry} · 젖은 땅 ${up(wet)}`); continue; }
  const d0 = G(a), r0 = a.bench.from.root(a.find('푯말').k); rain(a, 60, MM); a.run(120); const g1 = G(a), r1 = a.find('푯말') ? a.bench.from.root(a.find('푯말').k) : 0, puddle = a.own.ground.read.water(0, 0);
  const b = make(deep, wind, copy(a.save())); a.run(1200); b.run(1200);
  console.log(`깊이 ${deep} 바람 ${wind}: 마른 땅 ${dry} · 처음부터 젖은 땅 ${up(wet)} || 버틴 뒤 젖음(물기 ${d0} -> ${g1}, 고인 물 ${(puddle ?? 0).toFixed(3)}m, 뽑는 힘 ${Math.round(r0)}N -> ${Math.round(r1)}N): 줄곧 ${up(a)} · 저장해 이음 ${up(b)}`);
}
