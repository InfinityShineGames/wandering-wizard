// 검토 68: 젖은 성긴 것이 마르는 동안, 붙들어 둔 「맞닿은 넓이」가 옛 젖음에 머무나. 줄곧 산 것과 이은 것을 1분씩 나란히 살린다
// node scenes/68/wet.mjs [엔진 폴더] . 짐작(돌리기 앞): 젖고 바람이 있을 때만 갈라진다. 마른 것 · 바람 없는 것 · 성기지 않은 것은 같다
const E = process.argv[2] ?? '../../engine/';
const { scene } = await import(E + 'test/kit4.js'), { steady } = await import(E + 'test/skies.js'), { man, rest } = await import(E + 'test/kit.js');
const box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x }),
  kinds = { 덩이돌: box('돌', [0.12, 0.1, 0.12]), 성긴천: box('천', [0.2, 0.05, 0.2], { fill: 0.3 }), 촘촘천: box('천', [0.2, 0.05, 0.2]) };
const run = (name, { cloth = '성긴천', wet = 0.8, wind = 4.5, T = 60, at = [0, 0.2, 0], cut = 600, len = 1800, who }) => {
  const mk = (saved) => scene([{ kind: '덩이돌', at: { p: [0, 0, 0] } }, { kind: cloth, at: { p: at } }], { people: who ? [man(1, [0, 0, 0], { at: { p: [1, 0, 0], dir: [0, 1], pose: 'lie' } })] : [], plans: { 1: [[rest(1e6)]] }, saved, more: { kinds, top: { start: 36000, sky: steady({ wind }), first: [{ s: { heat: T } }, { s: wet ? { wet } : {} }] } } });
  const a = mk(); a.run(cut);
  const s = JSON.parse(JSON.stringify(a.save())), b = mk(s);
  for (let t = 60; t <= len; t += 60) {
    a.run(60); b.run(60);
    const A = JSON.stringify(a.save()), B = JSON.stringify(b.save());
    if (A !== B) {
      const f = (w, k) => w.own.things.read.all().find((o) => o.kind === k), P = (w) => { const x = f(w, '덩이돌'), y = f(w, cloth), q = x && y && w.bench.from.bonds.of(x.k).find((z) => z.k === y.k); return `돌 ${x?.s.heat} 천 ${y?.s.heat} 젖음 ${y?.s.wet} 맞닿은 넓이 ${q?.S}`; };
      return console.log(name, `+${t}초에 갈라짐\n   산 것 ${P(a)}\n   이은 것 ${P(b)}`);
    }
  }
  console.log(name, '끝까지 같다');
};
run('젖은 성긴 천 · 바람 4.5', {});
run('마른 성긴 천 · 바람 4.5', { wet: 0 });
run('젖은 성긴 천 · 바람 0', { wind: 0 });
run('젖은 촘촘한 천 · 바람 4.5', { cloth: '촘촘천' });
