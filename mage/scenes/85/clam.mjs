// 검토 85 · 조개가 깨질 때 무게가 맞나. river의 자료로 조개마다 위에서 돌을 떨어뜨린다. ROOT=<딴 mage> node scenes/85/clam.mjs
const R = process.env.ROOT ?? new URL('../../', import.meta.url).pathname;
const { load } = await import(R + '/engine/0-land/load.js'), { build } = await import(R + '/engine/3-run/build.js');
const L0 = load('river'), first = L0.truth.first ?? L0.known.first; console.log('조개', (L0.known.first ?? []).filter((o) => o.kind === '조개').length, JSON.stringify(L0.truth.kinds?.조개)?.slice(0, 300), JSON.stringify(L0.known.kinds.조개).slice(0, 400));
const w = build(L0, { strict: true, people: [] }), T = w.bench.own.things.read, now = () => w.bench.own.time.read.now();
let C = []; for (let i = 0; i < 1; i++) { try { w.run(2); } catch (e) { console.log('세우자마자 섬', e.message.slice(0, 200)); } }
C = T.all().filter((o) => o.kind === '조개' && o.at.p && !o.marks?.broken); console.log('땅에 놓인 조개', C.length, '담긴 것', T.all().filter((o) => o.kind === '조개' && !o.at.p).length);
const S = T.all().filter((o) => o.kind === '돌' && o.at.p).slice(0, 8); let ok = 0, bad = 0;
for (const [i, c] of C.slice(0, 8).entries()) { const s = S[i]; if (!s || !T.of(c.k)) continue; const p = T.at(c.k, now()).p; try { w.bench.sub.submit([['things.move', s.k, s.n, T.of(s.k).at, { p: [p[0], p[1] + 1.5, p[2]] }]]); w.run(5); ok++; } catch (e) { bad++; console.log('섬', T.kg(s.k).toFixed(1) + 'kg 돌', e.message.slice(0, 260)); } }
console.log('떨어뜨린 것 무사', ok, '섬', bad, '깨진 조개', T.all().filter((o) => o.kind === '조개' && o.marks?.broken).length, '성한 조개', T.all().filter((o) => o.kind === '조개' && !o.marks?.broken).length);
