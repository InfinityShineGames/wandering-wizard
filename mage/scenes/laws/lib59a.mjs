// 감사 59가의 장면 도구. ENG 로 엔진 사본을 고른다
export const ENG = process.env.ENG ?? new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const Y = await import(ENG + '/engine/test/yard.js');
export const { yard, live, one } = Y;
export const push = (like, dir = [0, -1, 0], p = [0, 0, 0], x = {}) => ({ act: { do: 'force', with: x.with === undefined ? null : { hand: x.with }, on: { p, like, ...(x.at ? { at: x.at } : {}) }, dir, size: x.size ?? 1 }, ...(x.for ? { for: x.for } : {}) });
export const grip = (p, like, n = 1) => ({ act: { do: 'join', how: 'grip', what: { p, like }, n } });
export const rest = (n) => ({ act: { do: 'rest' }, for: n });
export const give = (w, kind, work) => w.bench.sub.submit([['things.turn', w.all(kind)[0].k, { work }]], 0, '감사');
export const r = (x, n = 3) => (typeof x === 'number' ? +x.toPrecision(n) : x);
export const show = (...x) => console.log(...x.map((v) => (typeof v === 'string' ? v : JSON.stringify(v, (k, q) => (typeof q === 'number' ? r(q, 4) : q)))));
// 땅 자료의 수를 바꾼다. fix(truth, known) 는 깊은 사본을 받는다
export const tweak = (L, fix) => { const c = { known: L.known, truth: { ...L.truth, mats: structuredClone(L.truth.mats), stuff: structuredClone(L.truth.stuff), kinds: structuredClone(L.truth.kinds) } }; c.known = { ...c.known, kinds: structuredClone(c.known.kinds) }; fix(c.truth, c.known); return c; };
export const safe = (n, f) => { try { f(); } catch (e) { show(n, '돌릴 수 없음', String(e.message).slice(0, 160)); } };
