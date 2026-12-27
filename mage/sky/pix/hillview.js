// 비탈마을의 픽셀 화면. 다른 두 마을과 같은 틀이고, 지은 것과 놓인 것만 다르다. 사람들이 세운 것은 마을 엔진이 적어 둔 조각을 그대로 그린다
import { createEngine, qy, fit } from './kit.js'; import { STAGE, MATS, landH } from './stage.js'; import { builder, homes, ghosts, grow } from './town.js'; import { shrine, privies, worn } from './yard.js'; import { PixView } from './view.js';
import { OVEN } from '../solid.js'; import { Laid } from './laid.js'; import { HillStock } from './hillstock.js'; import { HELD } from './folk.js'; import { poles } from './works.js'; import { ROCK, RACKS, WASH, ROWS, WORK } from '../lands/hill_ground.js';
// 벽과 지붕의 까닭: 숲이 곁이라 널이 흔하고, 가장 오래된 집만 비탈 흙을 발랐다. 지붕은 모두 억새다
const KIND = { h1: ['plaster', 'thatch', 24, 13], h2: ['plank', 'thatch', 9, 18], h3: ['plank', 'thatch', 2, 14] };
const M = { 돌: ['stoneb', 1], 흙: ['clod', 0.95], 메밀빵: ['loaf', 0.8, -0.8], 마: ['yam', 0.95], '구운 마': ['yamc', 0.9], 나물: ['herbl', 0.75], '마른 나물': ['herbd', 0.7], 나물국: ['csoup', 0.9], 메밀: ['sack', 0.42, -0.8], 반죽: ['dough', 0.8, -0.6], '젖은 나무': ['driftw', 1], '마른 나무': ['driftd', 1], 억새: ['reedb', 0.8, 0.5], 장대: ['pole', 1], 들보: ['beam', 1], 뒤지개: ['stick', 1], 디딤나무: ['stump', 0.62], 끈: ['coil', 1], 들꽃: ['posyl', 0.8], 화관: ['wreath', 1], 그릇: ['bowle', 0.8], 양동이: ['pail', 0.95], 옷: ['foldb', 1], 빨랫감: ['heapc', 0.7], '젖은 옷': ['heapc', 0.9], 재: ['ashp', 0.7], 뒷거름: ['muck', 0.8], 거름: ['muck', 1], '못 쓸 것': ['junk', 0.7], 샘물: ['bucket', 0.85], 잎: ['herb', 1], '선 억새': ['tall', 1], '선 메밀': ['fwhite', 1], '선 들꽃': ['posy', 0.8], '선 장대': ['polev', 1], 이엉: ['thatchm', 1], 턱: ['reedb', 0.95, 0.5], 매듭: ['lash', 1] };
Object.assign(HELD, { 메밀빵: ['loaf', 1.1], 메밀: ['sack', 0.7], 나물국: ['csoup', 1.1], 샘물: ['bucket', 0.85], 억새: ['reedb', 0.95], 장대: ['poleh', 1], 뒤지개: ['stick', 1], 디딤나무: ['stump', 0.62], 끈: ['coil', 1.2] });
const U = (v) => { const l = Math.hypot(...v) || 1; return v.map((k) => k / l); };
export class HillView extends PixView {
  static async open(canvas) { const [a, b] = await Promise.all([import('./models.js'), import('./models_river.js')]), m = { ...b.default, ...a.default }; const E = await createEngine({ canvas, models: m, stage: STAGE, materials: MATS }); return new HillView(E, canvas); }
  build(E) {
    this.F = grow(E); poles(E); const X = builder(E), { T, at } = X; this.T = T; homes(E, X, KIND); ghosts(T); T.rot = {}; shrine(E, at, T); privies(E, at, T); worn(E, at, T);
    E.prop({ model: 'kiln', x: OVEN[0], y: -0.02, z: OVEN[1], d: 0, scale: 0.80, r: 1.3, tall: 2 }); E.prop({ model: 'seatrock', x: ROCK.x, y: -0.02, z: ROCK.z, r: 1.8, tall: 1, scale: 0.92 }); WASH.forEach(([x, z], i) => E.prop({ model: 'washr', x, y: 0, z, d: i * 1.3 + 1.6, r: 0.6, tall: 0.5 }));
    // 화덕 곁의 돌 상 둘: 넓적한 돌을 괸 것이라 비를 맞아도 된다. 나무 시렁: 젖은 나무 밑으로 바람이 지나가게 띄운다
    { const L = at(0, 0); for (const [x, y, z] of WORK['s:화덕'].slice(1)) { for (const s of [-1, 1]) L(x + s * 0.20, 0.30, z, [0.075, 0.31, 0.17], 3, qy(s * 0.06)).n = '괸 돌'; L(x, 0.65, z, [0.335, 0.05, 0.235], 4, qy(0.03)).n = '돌 상'; } E.batch(fit.run(L.P), '돌 상'); }
    { const L = at(0, 0); for (const [x, z] of RACKS) { for (const i of [-1, 1]) for (const j of [-1, 1]) L(x + i * 0.42, 0.185, z + j * 0.33, [0.035, 0.19, 0.035], 214, qy(i * j * 0.1)).n = '시렁 다리'; for (let i = 0; i < 6; i++) L(x, 0.385, z - 0.34 + i * 0.136, [0.50, 0.018, 0.045], 228, qy((i % 3 - 1) * 0.025)).n = '시렁 널'; } E.batch(fit.run(L.P), '나무 시렁'); }
    { const L = at(0, 0); for (const [x, z] of Object.values(ROWS).flat()) for (let i = 0; i < 12; i++) { const n = ((i * 37) % 11) / 11; L(x - 2.3 + i * 0.42, 0.045 + n * 0.012, z + (n - 0.5) * 0.05, [0.215, 0.07 + n * 0.015, 0.28], 2, qy((n - 0.5) * 0.12), { tp: [0.9, 0.62, 1] }).n = '흙 이랑'; } E.batch(fit.run(L.P), '이랑'); }
    E.recolor('posy', 'posyl', 0, null, 1); E.recolor('herb', 'herbl', 0, null, 1); this.settle(E, () => new Laid(E, M, { cup: ['샘물', '나물국'], stock: new HillStock() }));
  }
}
