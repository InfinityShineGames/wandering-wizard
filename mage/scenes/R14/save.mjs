// R14 · 네 땅을 저장해 이어도 같은가(대본 없이 산 그대로). node scenes/R14/save.mjs <땅> [초]
import { load } from '../../engine/0-land/load.js';
import { build } from '../../engine/3-run/build.js';
const [name, n = 300] = process.argv.slice(2), L = load(name), a = build(L, {}), own = (w) => JSON.stringify(w.save().own), go = (w) => (w.run ?? w.clock.run)(+n);
go(a);
const s = JSON.parse(JSON.stringify(a.save())), b = build(L, { saved: s });
go(a), go(b);
console.log(name, n, own(a) === own(b) ? '같다' : '다르다', '묻은 것', a.bench.own.things.read.all().filter((o) => o.at.smear !== undefined).length);
