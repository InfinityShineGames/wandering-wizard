// 저장해 이어도 같은가: brook 을 땀 흘리는 데까지 살리고, 가운데서 저장해 이은 것과 견준다. node scenes/K13/save.mjs [초]
import { load } from '../../engine/0-land/load.js';
import { build } from '../../engine/3-run/build.js';
const land = load('brook'), n = +(process.argv[2] ?? 1200), a = build(land, {}), wet = (w) => { for (const o of w.bench.own.things.read.all()) if (o.at.worn !== undefined) w.bench.own.things.do.turn(o.k, { wet: 0.5 }); };
wet(a); a.run(n); const s = JSON.parse(JSON.stringify(a.save())); const b = build(land, { saved: s }); a.run(n); b.run(n);
const [x, y] = [a, b].map((w) => JSON.stringify(w.save().own.things)); let i = 0; while (i < x.length && x[i] === y[i]) i++;
console.log(x === y ? '같다' : '다르다 ' + x.slice(i - 80, i + 40) + ' / ' + y.slice(i - 20, i + 40), '묻은 것', a.bench.own.things.read.all().filter((o) => o.at.smear !== undefined).length);
