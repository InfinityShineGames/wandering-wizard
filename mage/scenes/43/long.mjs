// 나뭇가지의 길이만 바꾼 저녁. TOUCH(0.45m)보다 (두 너비의 합)/4 가 크면 대어 놓은 것을 대어 놓은 줄 모른다
import fs from 'node:fs';
const B0 = process.env.ENG ?? new URL('../../engine', import.meta.url).pathname;
const { home } = await import(B0 + '/test/home.js'), { man } = await import(B0 + '/test/kit.js'), { ground } = await import(B0 + '/test/kit4.js'), { load } = await import(B0 + '/0-land/load.js'), L = await import(B0 + '/test/lives.js');
const { known: K, truth: B } = load('brook'), pick = (l) => Object.fromEntries(l.map((k) => [k, K.kinds[k]]));
console.log(JSON.stringify(K.kinds.나뭇가지).slice(0, 300));
export const eve = (long, H = 5) => {
  const lived = JSON.parse(fs.readFileSync(B0 + '/test/lived.json')), P = structuredClone(K.kinds.나뭇가지);
  for (const p of P.parts) { if (p.rod) p.rod = p.rod.map(([x, y, z]) => [x * long, y, z * long]); if (p.block) { p.block = [p.block[0] * long, p.block[1], p.block[2] * long]; p.h = [p.h[0] * long, p.h[1], p.h[2] * long]; } }
  const F = [{ kind: '나뭇가지', at: { p: [1.5, 0, -1.5] } }, ...[0, 1, 2, 3, 4, 5].map((i) => ({ kind: '나뭇가지', at: { p: [3 + i * 0.25, 0, -1.5] } })), { kind: '침대', at: { p: [-2, 0, 0] } }, { kind: '구운 마', at: { p: [2, 0, 1] } }, { kind: '재', n: 2, at: { p: [2.2, 0, -1.2] } }];
  const w = home([man(1, [0, 0, 0], { at: { bed: 7 }, nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold: 45 } })], F, { ground: ground(), start: 20 * 3600, more: { kinds: { ...pick(['마', '구운 마', '개울물', '양동이', '침대', '재', '돌', '옷', '흙']), 나뭇가지: P }, truth: B.kinds, known: { lived }, top: {} } });
  const twig = w.T.all().find((q) => q.kind === '나뭇가지').k, wide = w.T.form(twig).wide;
  w.own.things.do.state?.(twig, { burnt: 0.8 }); w.own.fire.do.light({ k: twig, t: w.own.time.read.now() });
  w.run(H * 3600); return [w, wide];
};
for (const l of [0.7, 1, 1.15, 1.3, 1.5, 1.8]) { const [w, wide] = eve(l), t = L.tale(w); console.log('길이', l, '너비', wide.toFixed(2), JSON.stringify(t.n), JSON.stringify(t.g)); }
