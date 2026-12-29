// 눈에 보이는 포기. 얼마나 자랐나, 시들었나, 흙이 말랐나, 잎이 누런가. 달린 것은 물건이라 따로 보인다. 서 있는 나무도 물건으로 보인다
import { floorCells, catches } from '../../0-kernel/sight.js';
import { gist, place } from '../../0-kernel/gist.js';
import { bounds, boxOf } from '../../0-kernel/shape.js';
import { r2, dist } from './marks.js';
// 마른 흙은 빛이 옅고, 여윈 땅의 잎은 누렇다. 눈에 띄는 데. 잠정
const DRY = 0.3,
  PALE = 0.4,
  /* 흙빛과 잎빛은 이 안에서 알아본다(m) */ CLOSE = 8;
export const needs = { read: ['growth.all', 'ground.half', 'ground.y', 'ground.moist', 'from.see'] };
export const make = ({ growth, ground, from }, truth, known, X) => {
  const { spot } = floorCells(ground.half, ground.y),
    wide = Object.fromEntries((known.plants ?? []).map((o) => [o.kind, ((b) => Math.max(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1]))(bounds((known.kinds[o.kind]?.parts ?? [{ block: [0, 0.1, 0], h: [0.3, 0.1, 0.3] }]).map(boxOf)))]));
  return {
    round: ({ k, t, w, e, tiles }) => {
      const S = new Set(from.see.floor(e, t, k, tiles).filter((c) => c[2] !== 0).map((c) => c[0])),
        L = [];
      for (const o of growth.all()) {
        if (!o.kind || o.of !== undefined || !S.has(spot(o.p))) continue;
        const d = dist(o.p, e),
          size = Math.max(0.1, (wide[o.kind] ?? 0.3) * (o.sown ? 0.3 + 0.7 * o.grown : 0.3)),
          b = from.see.lit(o.p, t);
        if (!catches(d, size, b)) continue;
        /* 자란 만큼과 시든 만큼도 물건의 겉처럼 보이는 만큼만 가른다 */ const part = (x) => r2(gist(x, 1, X.fine(size, d, b)));
        L.push([dist(o.p, w.p), { like: o.kind, p: place(o.p, d), ...(o.sown ? (o.grown < 1 ? { grown: part(o.grown) } : {}) : { bare: 1 }), ...(o.live < 0.95 ? { wilt: part(1 - o.live) } : {}), ...(d < CLOSE && ground.moist(o.p[0], o.p[2]) < DRY ? { dry: 1 } : {}), ...(d < CLOSE && o.poor > PALE ? { pale: 1 } : {}) }]);
      }
      return { plants: L.sort((a, b) => a[0] - b[0] || (JSON.stringify(a[1]) < JSON.stringify(b[1]) ? -1 : 1)).map((x) => x[1]) };
    },
  };
};
