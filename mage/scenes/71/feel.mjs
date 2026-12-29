// 검토 71 F: 여덟 칸의 느낌. 아무 일도 없는 마당에 사람 하나를 두고, 놀란 때와 새로 믿게 된 것을 센다
// MAGE=<mage 폴더> node scenes/71/feel.mjs <시간> [씨]
import fs from 'node:fs';
const root = process.env.MAGE ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/\/$/, '');
const { yard, name } = await import(root + '/scenes/tmp/kit.mjs');
const { looked } = await import(root + '/engine/2-mind/trust.js');
const H = +(process.argv[2] ?? 6);
const w = yard({ H: 0, h: 9, n: 12, who: { clad: [{ kind: '옷' }] } }), me = () => w.bench.minds.get(w.k(1)).save();
let last = -1, jolts = 0, looks = 0, thinks = 0, why = null; const big = [], G = {}, steps = {};
const t0 = w.own.time.read.now(), T0 = Date.now();
for (let i = 0; i < H * 360 && Date.now() - T0 < 80000; i++) {
  w.run(10);
  const o = looked.get(me());
  if (o && o.t !== last) {
    last = o.t; looks++;
    if (o.jolt) jolts++;
    for (const g in o.now) { const d = o.now[g] - (o.was[g] ?? 0); if (Math.abs(d) >= 1) (steps[g] ??= []).push(d); }
    for (const [k, g, x] of o.know) { const was = o.L.find((q) => q.key === k)?.b?.[g] ?? 0; if (Math.abs(x - was) >= 3) big.push(`${((o.t - t0) / 3600).toFixed(2)}시간 ${name(k)} ${g} ${was.toFixed(1)}→${x.toFixed(1)}${o.jolt ? ' 놀람' : ''}`); }
  }
}
const b = w.own.bodies.read.of(w.k(1));
console.log(root.split('/').at(-2), `${((w.own.time.read.now() - t0) / 3600).toFixed(1)}시간. 돌아본 것 ${looks} 놀란 것 ${jolts} 3점 넘게 고친 믿음 ${big.length} | 산가 ${b.alive} 다침 ${JSON.stringify(b.wounds)}`);
console.log('느낌이 한 번에 달라진 것:', JSON.stringify(Object.fromEntries(Object.entries(steps).map(([g, L]) => [g, `${L.length}번 가운데값 ${L.map(Math.abs).sort((a, b) => a - b)[L.length >> 1].toFixed(1)}`]))));
console.log(big.slice(0, 14).join('\n'));
