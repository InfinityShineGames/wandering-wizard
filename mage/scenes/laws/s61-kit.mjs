// 감사 61(카드 189 · 190 · 191)의 작은 세계. node scenes/laws/s61-wet.mjs 이름 …  엔진은 ENG(없으면 여기 것)
const E = process.env.ENG ?? new URL('../../engine', import.meta.url).pathname;
export const { scene, ground, cell } = await import(E + '/test/kit4.js');
export const { tub, man } = await import(E + '/test/kit.js');
export const r = (v, n = 4) => (typeof v === 'number' ? +v.toPrecision(n) : v);
export const show = (n, x) => console.log(n + ' ' + JSON.stringify(x, (k, v) => r(v)));
export const box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x });
// 같은 겉모양을 상자 n³ 개로 나눠 적는다
export const cut = (mat, h, n, x = {}) => ({ mat, parts: Array.from({ length: n ** 3 }, (_, i) => [i % n, Math.floor(i / n) % n, Math.floor(i / n / n)]).map(([a, b, c]) => ({ block: [h[0] * ((2 * a + 1) / n - 1), (h[1] * (2 * b + 1)) / n, h[2] * ((2 * c + 1) / n - 1)], h: h.map((v) => v / n) })), ...x });
export const kinds = {
  천: box('천', [0.2, 0.01, 0.2]), 큰천: box('천', [0.2, 0.04, 0.2]), 솜: box('천', [0.2, 0.02, 0.2]),
  널: box('나무', [0.4, 0.02, 0.2]), 돌널: box('돌', [0.4, 0.02, 0.2]), 쇠널: box('쇠', [0.4, 0.02, 0.2]), 밀랍널: box('밀랍', [0.4, 0.02, 0.2]), 흙널: box('질그릇', [0.4, 0.02, 0.2]),
  통: { mat: '질그릇', holds: 500, opens: 1, parts: tub([0.4, 0.3, 0.4], 0.02) }, 짚통: { mat: '마른풀', holds: 60, opens: 1, parts: tub([0.4, 0.3, 0.4], 0.02) },
  찻물: { mat: '물', flows: 1 }, 밀가루: { mat: '낟알', flows: 1 }, 메밀가루: { mat: '낟알', flows: 1 }, 상: box('돌', [0.5, 0.3, 0.5]), 달걀: { mat: '날것', parts: [{ block: [0, 0.02, 0], h: [0.02, 0.02, 0.02] }] },
};
export const flour = { of: { 전분: 0.7, 단백질: 0.12, 물: 0.12, 섬유: 0.05, 광물: 0.01 }, grain: 0.00015, leak: 0.3 };
export const DRY = { soils: { 흙: { in: 0, hold: 0, film: 0 } }, damp: 0 };
// first 를 두고 after 를 한 뒤 sec 초 산다
export const live = (first, { S = [], sec = 60, rain, g, tight = 1, people = [], kinds: K = {}, truth = {}, mats, after, at = 10 } = {}) => {
  const w = scene(first, { ground: g, people, more: { kinds: { ...kinds, ...K }, mats, truth: { 밀가루: flour, 메밀가루: flour, 달걀: { of: { 물: 0.75, 단백질: 0.25 }, leak: 0.002 }, ...truth }, ...(tight ? { ground: DRY } : {}), sky: rain ? { rain } : undefined, top: { start: at * 3600, first: first.map((o, i) => ({ s: S[i] ?? {} })) } } , sky: rain ? { rain } : undefined });
  after?.(w);
  if (sec) w.run(sec);
  return w;
};
// 머금은 물(kg)
export const film = (w, o) => (o.s.wet ?? 0) * w.T.sips(o.k);
export const wets = (w, kind) => w.T.all().filter((o) => o.kind === kind).map((o) => film(w, o));
export const go = async (S) => {
  for (const n of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(S)) { const t = Date.now(); try { show(n, S[n]()); } catch (e) { show(n, '못 돌림: ' + (e.stack ?? e).slice(0, 400)); } console.error('  ', n, Date.now() - t, 'ms'); }
};
