// 3D 뷰 조각 — 칸 데이터(높이 · 재질 · 맨 위 손상 · 나무)를 블록 겉면으로 바꾼다(docs/ARCHITECTURE.md 1-5).
// 엔진은 칸만 알고, 3D 뷰는 이 조각이 만든 겉면(기둥마다 쌓인 블록의 자리와 밝기)을 그린다. 2D 뷰로 바꾸면 2D 조각을 꽂는다.
// 겉면 한 기둥: [칸 번호, 재질, 높이, 솟는 중(1/0), 블록마다 밝기…]. 가까이 가린 기둥을 낮추는 일(시야 자르기)은 카메라를 아는 뷰가 한다.
const shadeOf = (k, l) => { const s = Math.sin(k * 12.9898 + l * 78.233) * 43758.5453; return 0.8 + (s - Math.floor(s)) * 0.24; };
const r3 = (v) => Math.round(v * 1000) / 1000;
/** mats: data/world.json의 materials. cells: 엔진의 칸 목록 [[k, 높이, 재질, 맨 위 체력, 나무 체력, 솟음] …] */
export function createView3d(mats) {
  const full = (t) => (mats[t] ? mats[t].hp : 0);
  return {
    surface(cells, all) {
      const cols = [], trees = [];
      for (const [k, h, t, top, tree, rise] of cells) {
        const sh = []; for (let l = 0; l < h; l++) sh.push(r3(shadeOf(k, l) * (l === h - 1 && top < full(t) ? 0.6 : 1)));
        cols.push([k, t, h, rise, ...sh]); trees.push([k, tree]);
      }
      return { t: 'surface', all: !!all, cols, trees };
    },
  };
}
