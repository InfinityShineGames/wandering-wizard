// 성격이 다른 한 사람이 같은 데에서 며칠을 사는 것. 저장해 두고 이어 돌린다
// node scenes/nature/days.mjs <저장할 데> <씨> <날> '{"의지":0.9}' [익은 마 몇 개] [이번에 돌 초]
// 하루마다: 잔 시간, 성격이 옮겨진 만큼, 걸은 길, 무엇을 몇 번, 느낌마다 가장 높던 때
import fs from 'node:fs';
import { scat, spots } from '../../engine/test/lives.js';
const [file, seed = 1, days = 3, nat = '{}', food = 30, sec = 160] = process.argv.slice(2),
  S = spots(+seed),
  t0 = Date.now(),
  old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : null,
  /* 세계가 서는 고장이 있어도 며칠을 본다 */ w = scat(S, { loose: 1, nature: JSON.parse(nat), more: +food ? [{ kind: '익은 마', n: +food, at: { p: [S.cooked[0] + 0.5, 0, S.cooked[1] + 0.5] } }] : [], ...(old ? { saved: old.w } : {}) }),
  f = (x) => +x.toFixed(3);
let { n: step, top, sum, slept = 0 } = old ?? { n: 0, top: {}, sum: { m: 0, c: {} } };
/* 세 시간마다 저장한다. 끊겨도 거기서 잇는다 */ const PART = 3;
if (old) for (const l of old.log) console.log(l);
const log = old?.log ?? [];
while (step < (+days * 24) / PART && Date.now() - t0 < +sec * 1000) {
  const n = w.did(1).length;
  for (let i = 0; i < PART * 6; i++) {
    w.run(600);
    if (w.own.bodies.read.of(w.k(1))?.asleep) slept += 1 / 6;
  }
  const m = w.mind(1);
  step++;
  for (const [g, v] of Object.entries(m.self.g)) top[g] = Math.max(top[g] ?? 0, Math.round(v));
  for (const q of w.did(1).slice(n)) {
    const k = q.do === 'gulp' ? '삼킴' : (q.how ?? q.do) + (q.no ? '!' : '');
    sum.c[k] = (sum.c[k] ?? 0) + 1;
    sum.m += q.moved ?? 0;
  }
  if ((step * PART) % 24 === 0) {
    log.push(`날 ${(step * PART) / 24} 잔 시간 ${slept.toFixed(1)} 옮겨진 것 ${JSON.stringify(Object.fromEntries(Object.keys(m.nature).filter((k) => m.nature[k] !== m.inborn[k]).map((k) => [k, f(m.nature[k] - m.inborn[k])])))} 쌓인 것 ${JSON.stringify(Object.fromEntries(Object.entries(m.bent).map(([k, v]) => [k, v.map(f)])))} 이 하루 ${JSON.stringify(Object.fromEntries(Object.entries(m.today).map(([k, v]) => [k, v.slice(0, 2).map(f)])))} 걸은 m ${Math.round(sum.m)} ${JSON.stringify(sum.c)} 높던 것 ${JSON.stringify(top)}`);
    console.log(log.at(-1));
    top = {};
    slept = 0;
    sum = { m: 0, c: {} };
  }
  fs.writeFileSync(file, JSON.stringify({ w: structuredClone(w.save()), n: step, slept, top, sum, log }));
}
console.log((step * PART) / 24 + '날째', ((Date.now() - t0) / 1000) | 0, '초');
