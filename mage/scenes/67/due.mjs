// 검토 67: 마음이 「마저 올 줄로」 치는 것의 합을 저장된 마음에서 센다. node scenes/67/due.mjs <하루.json.save>
import fs from 'node:fs'; import zlib from 'node:zlib';
const old = JSON.parse(zlib.gunzipSync(fs.readFileSync(process.argv[2])));
const find = (o, d = 0) => { if (!o || typeof o !== 'object' || d > 6) return null; if (o.trace && o.know) return o; for (const k in o) { const r = find(o[k], d + 1); if (r) return r; } return null; };
const m = find(old.world); const kin = old.log.kin;
console.log('때', m.t / 3600, '지금', JSON.stringify(m.self?.g));
for (const g of ['cold', 'sore', 'thirst']) {
  const L = Object.entries(m.trace).map(([k, n]) => [k, n, m.know['l ' + k]?.[g]]).filter((x) => x[2] !== undefined).map(([k, n, v]) => [k, +n.toFixed(2), v, +(n * v * 3).toFixed(1)]).sort((a, b) => Math.abs(b[3]) - Math.abs(a[3]));
  console.log(g, '아직 마저 올 줄로 치는 것의 합', L.reduce((s, x) => s + x[3], 0).toFixed(1), L.slice(0, 7).map(([k, n, v, x]) => { const q = kin[k.split(' ')[1]]; return `${k}(${q?.like ?? ''}) 남은 ${n} × ${v} × 3 = ${x}`; }).join(' · '));
}
