// 함수만 돌려 본다: 닮은 흐르는 것 · 배김의 해
import { yard, L, RAW, K } from '../51/kit.mjs';
import { make as lore } from '../../engine/2-mind/lore.js';
for (const [k, v] of Object.entries(K.kinds)) if (v.flows) console.log(k, v.mat, JSON.stringify(v.see));
