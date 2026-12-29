// 검토 76(74의 것을 옮김): 뽑아 둔 하루를 한 줄씩 읽는다. node scenes/76/read.mjs <하루.json> [부터 시] [까지 시] [자세히]
import { open } from '../../tools/whyread.mjs';
const [f, a = 0, b = 99, deep] = process.argv.slice(2), O = open([[f]]);
console.log(O.run(`((d) => { D = d; T = d.end; const G = d.G; return d.picks.filter((p) => p.t >= ${+a * 3600} && p.t < ${+b * 3600}).map((p) => hms(p.t) + ' ' + title(p).replace(/ +/g, ' ') + ' | ' + Object.entries(p.g).filter(([, v]) => v >= 10).map(([k, v]) => (NAME[k] ?? NAME[G[k]] ?? k) + Math.round(v)).join(' ') + (p.strange.length ? ' ※' + p.strange.join('/').replace(/ +/g, ' ').slice(0, 220) : '') + (${deep ? 1 : 0} ? '\\n      ' + JSON.stringify(p.L ?? null).slice(0, 1800) : '')).join('\\n'); })(DAYS[0])`));
