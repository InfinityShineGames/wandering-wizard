// 불과 조약돌 사이의 돌벽 · 천막. 가린 것 뒤에는 빛이 지나는 만큼만 가고, 막힌 열은 가린 것이 제 온도로 내준다. node scenes/C/wall.mjs
const M = process.env.MAGE ?? new URL('../..', import.meta.url).pathname, { scene } = await import(M + '/engine/test/kit4.js');
const kinds = { 돌벽: { mat: '돌', parts: [{ block: [0, 0.5, 0], h: [0.03, 0.5, 0.5] }] }, 천막: { mat: '천', parts: [{ block: [0, 0.5, 0], h: [0.002, 0.5, 0.5] }] }, 조약돌: { mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.05] }] } };
for (const wall of [null, '돌벽', '천막']) {
  const w = scene([{ kind: '통나무', at: { p: [0, 0, 0] } }, { kind: '조약돌', at: { p: [0.9, 0.3, 0] } }, ...(wall ? [{ kind: wall, at: { p: [0.6, 0, 0] } }] : [])], { sky: { wind: 0.5, air: { day: 10, night: 10 }, cover: 1 }, more: { kinds }, light: [['통나무', 0]] });
  const B = w.bench.from.burn, s = w.find('조약돌').k, v = wall && w.find(wall).k, L = [];
  for (const i of [1, 5, 10, 20, 30, 60]) { w.run(60 * (i - (L.at(-1)?.[0] ?? 0))); const q = B.warmth([0.9, 0.35, 0], 0.05, 0); L.push([i, `${i}분 불 ${(w.fires()[0]?.W / 1000 || 0).toFixed(1)}kW · 뒤의 자리 ${q.q.toFixed(0)}W/㎡ · 조약돌 ${w.T.of(s).s.heat.toFixed(1)}도${v ? ` · ${wall} ${w.T.of(v).s.heat.toFixed(1)}도(데워진 데 +${(w.T.of(v).s.spot ?? 0).toFixed(1)})` : ''}`]); }
  console.log((wall ?? '가린 것 없음') + '\n  ' + L.map((x) => x[1]).join('\n  '));
}
