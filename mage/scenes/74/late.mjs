// 검토 74-4: 앎 하나가 하루 동안 어떻게 고쳐졌나. node scenes/74/late.mjs <하루.json> <느낌> <열쇠 …>
import fs from 'node:fs';
const [f, g, ...keys] = process.argv.slice(2), d = JSON.parse(fs.readFileSync(f)), hm = (t) => `${String(Math.floor(t / 3600) % 24).padStart(2, 0)}:${String(Math.floor(t / 60) % 60).padStart(2, 0)}:${String(Math.floor(t % 60)).padStart(2, 0)}`;
for (const key of keys) { console.log(key, JSON.stringify(d.kin[key.split(' ').at(key.startsWith('l') ? 2 : 1)])); for (const o of d.learned) for (const k of o.know) if (k[0] === key && k[1] === g) console.log('  ', hm(o.t), k[2], '→', k[3], '느낀 것', JSON.stringify(o.g[g]), o.jolt ? '놀람' : ''); }
