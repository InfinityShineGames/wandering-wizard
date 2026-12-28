// 검토 74-4: 고름 하나의 셈을 편다. node scenes/74/pick.mjs <하루.json> <시:분:초> …
import fs from 'node:fs';
const [f, ...at] = process.argv.slice(2), d = JSON.parse(fs.readFileSync(f)), hm = (t) => [Math.floor(t / 3600) % 24, Math.floor(t / 60) % 60, t % 60].map((v) => String(v).padStart(2, 0)).join(':');
const kin = (k) => { const [a, b, c] = k.split(' '), q = d.kin[a === 'l' ? c : b]; return k + (q && !/^[psx] |^l [ps]/.test(k) ? `(${q.like}${Object.keys(q.look).length ? JSON.stringify(q.look) : ''})` : ''); };
for (const h of at) { const p = d.picks.find((p) => hm(p.t) === h); if (!p) { console.log(h, '없음'); continue; }
  console.log(h, JSON.stringify(p.g), p.pose, p.p, '한 것', JSON.stringify(p.acts));
  for (const c of (p.L ?? []).slice(0, 5)) console.log('   ', c.what, JSON.stringify(c.key), `걸림 ${c.D}분 값 ${c.gain} 운 ${c.luck} 합 ${c.sum} 기다려서 잃는 것 ${c.wait} 수고 ${c.toil}`, '몫', JSON.stringify(c.share), '\n        앎', (c.by ?? []).map(([k, x]) => kin(k) + '×' + x).join(' '), '\n        하면', JSON.stringify(Object.fromEntries(Object.entries(c.to ?? {}).filter(([, v]) => v > 0.5))), '안 하면', JSON.stringify(Object.fromEntries(Object.entries(c.still ?? {}).filter(([, v]) => v > 0.5)))); }
