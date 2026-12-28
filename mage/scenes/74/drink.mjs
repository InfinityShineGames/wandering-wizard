// 검토 74-4: 밤에 추운 이가 찬물을 거듭 마신다. 마실 때마다 추위가 어떻게 되고, 그 물의 앎이 어떻게 고쳐지나. node scenes/74/drink.mjs <하루.json> <앎의 열쇠>
import fs from 'node:fs';
const d = JSON.parse(fs.readFileSync(process.argv[2])), key = process.argv[3] ?? 'e 10', hm = (t) => `${String(Math.floor(t / 3600) % 24).padStart(2, 0)}:${String(Math.floor(t / 60) % 60).padStart(2, 0)}:${String(Math.floor(t % 60)).padStart(2, 0)}`;
const eaten = {}; for (const a of d.acts) if (a.do === 'gulp' && !a.no) (eaten[a.like] ??= { n: 0, kg: 0, got: 0 }), (eaten[a.like].n += 1), (eaten[a.like].kg += a.n ?? 0);
console.log('삼킨 것', JSON.stringify(eaten), '몸짓 하나', JSON.stringify(d.acts.filter((a) => a.do === 'gulp').slice(0, 4)));
for (const h of [[6, 12], [12, 19], [19, 24], [24, 30]]) console.log(h.join('~'), JSON.stringify(d.acts.filter((a) => a.do === 'gulp' && a.t >= h[0] * 3600 && a.t < h[1] * 3600).reduce((s, a) => ((s[a.like] = +((s[a.like] ?? 0) + a.n).toFixed(2)), s), {})));
console.log(key, '의 앎'); for (const [t, v] of d.beliefs[key] ?? []) console.log(' ', hm(t), JSON.stringify(v.b), v.n);
console.log('마실 때의 고름 → 5분 안의 추위');
for (const p of d.picks) { const c = p.L?.[0]; if (!p.acts?.some((a) => a.do === 'gulp' && a.like === '개울물')) continue; const after = d.feel.filter((f) => f[0] >= p.t).slice(0, 3).map((f) => hm(f[0]) + ' 추위 ' + f[5]);
  console.log(' ', hm(p.t), '까닭', p.what, '목마름', p.g.thirst, '배고픔', p.g.hunger, '추위', p.g.cold, '→ 내다본 추위', c?.to?.cold, '안 하면', c?.still?.cold, '몫', JSON.stringify(c?.share), '|', after.join(' ')); }
console.log('배운 것'); for (const o of d.learned) for (const k of o.know) if (k[0] === key && k[1] === 'cold') console.log(' ', hm(o.t), k.join(' '), 'g', JSON.stringify(o.g.cold));
