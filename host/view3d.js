// 3D 뷰 조각 — 칸 데이터(높이 · 재질 · 맨 위 손상 · 나무)를 블록 겉면으로 바꾼다(docs/ARCHITECTURE.md 1-5).
// 엔진은 칸만 알고, 3D 뷰는 이 조각이 만든 겉면(기둥마다 쌓인 블록의 자리와 밝기)을 그린다. 2D 뷰로 바꾸면 2D 조각을 꽂는다.
// 겉면 한 기둥: [칸 번호, 재질, 높이, 솟는 중(1/0), 블록마다 밝기…]. 가까이 가린 기둥을 낮추는 일(시야 자르기)은 카메라를 아는 뷰가 한다.
// 틀: 칸 · 층마다 0~1의 해시(sin 해시의 흔한 상수 12.9898 · 78.233 · 43758.5453). 밝기의 폭과 상한 블록의 어둡기는 겉모습이라 view/look.json surface.
const hash01 = (k, l) => { const s = Math.sin(k * 12.9898 + l * 78.233) * 43758.5453; return s - Math.floor(s); };
const r3 = (v) => Math.round(v * 1000) / 1000; // 틀: 메시지에 싣는 소수 자리
/** mats: data/world.json의 materials, look: view/look.json의 surface. cells: 엔진의 칸 목록 [[k, 높이, 재질, 맨 위 체력, 나무 체력, 솟음] …] */
export function createView3d(mats, look) {
  const full = (t) => (mats[t] ? mats[t].hp : 0), [s0, s1] = look.shade, hurt = look.hurt;
  const shadeOf = (k, l) => s0 + hash01(k, l) * s1;
  return {
    surface(cells, all) {
      const cols = [], trees = [];
      for (const [k, h, t, top, tree, rise] of cells) {
        const sh = []; for (let l = 0; l < h; l++) sh.push(r3(shadeOf(k, l) * (l === h - 1 && top < full(t) ? hurt : 1)));
        cols.push([k, t, h, rise, ...sh]); trees.push([k, tree]);
      }
      return { t: 'surface', all: !!all, cols, trees };
    },
  };
}
