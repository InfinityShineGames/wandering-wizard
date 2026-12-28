import { day, show, tale } from './p.mjs';
const w = day(() => {}, { fx: 60, H: 10 }), m = w.mind(1);
console.log('60m 밖 먹을 것: 본 데', m.places.length, '안 된 것', JSON.stringify(m.fails).slice(0, 300), '허기', m.self.g.hunger, '하는 일', JSON.stringify(m.doing?.what), JSON.stringify(m.doing?.key));
// 비 오는 낮: 하늘을 아나
const b = show('흙 거짓 믿음 원본', day());
