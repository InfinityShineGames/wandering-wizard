// 땅 하나를 처음 세워 N 초 살린다: CPU, 묻은 것의 수, 부서지고 무너진 소식. node scenes/K13/cpu.mjs <땅> <초> [mage 폴더]
const [land = 'sky', sec = 600, root = new URL('../..', import.meta.url).pathname] = process.argv.slice(2);
const { load } = await import(root + '/engine/0-land/load.js'), { build } = await import(root + '/engine/3-run/build.js');
const W = build(load(land), {}), own = W.bench.own, R = own.things.read, n = R.all().length, put = own.news.do.put, how = {};
own.news.do.put = (e, ...a) => { const h = e.what?.how; if (['broke', 'snap', 'slip', 'up'].includes(h)) (how[h] ??= []).push(e.what.like); return put(e, ...a); };
const c = process.cpuUsage(); (W.run ?? W.clock.run)(+sec); const u = process.cpuUsage(c);
const S = R.all().filter((o) => o.at.smear !== undefined);
console.log(land, sec + '초', 'CPU', (u.user / 1e6).toFixed(1), '것', n, '→', R.all().length, '묻은 것', S.length, 'g', (1000 * S.reduce((s, o) => s + R.kg(o.k), 0)).toFixed(0), JSON.stringify(how), '때', own.bodies.read.all().slice(0, 8).map((b) => (b.g.dirt ?? 0).toFixed(0)).join());
