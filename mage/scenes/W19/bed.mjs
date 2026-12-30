// 앓아누운 이의 땅과 침대: 하늘의 추위마다 15분 · 한 시간 · 네 시간 뒤의 추위와 배김. node scenes/W19/bed.mjs [도 …]
import { save } from './save.mjs';
const airs = (process.argv.slice(2).length ? process.argv.slice(2) : ['2', '10', '16', '24']).map(Number);
for (const air of airs) for (const cold of [5, 60]) { const L = [900, 3600, 14400].map((sec) => [0, 1].map((bed) => ((r) => `${r.그이추위}/${r.배김}`)(save({ d: 0, air, pose: 'lie', sick: 70, cold, sec, alone: 1, ...(bed ? { bed: { bed: 1 }, first: [{ kind: '침대', at: { p: [-4, 0, 3] } }] } : {}) })))); console.log(`${air}도 처음 추위 ${cold} | 15분 땅 ${L[0][0]} 침대 ${L[0][1]} | 1시간 ${L[1][0]} · ${L[1][1]} | 4시간 ${L[2][0]} · ${L[2][1]} (추위/배김)`); }
