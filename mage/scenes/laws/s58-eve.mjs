// 불 하나와 잠자리가 있는 작은 저녁(lives.js 의 eve). 때와 추위를 바꿔 하는 일을 견준다
import { eve, tale } from '../../engine/test/lives.js';
import { calm as still } from '../../engine/0-kernel/air.js';
const [h, cold, H, more] = process.argv.slice(2).map((x) => (isNaN(+x) ? x : +x));
const t = Date.now(), w = eve(() => {}, { h, cold, H, twigs: 3, ...(more === '옷' ? { more: [{ kind: '옷', at: { p: [0, 0, 1] } }] } : {}) }), D = w.did(1);
let s = 0;
console.log(h, cold, JSON.stringify(D.map((d) => [Math.round((s += d.sec) / 60), (d.do === 'join' ? d.how : d.do) + (d.act.what?.like ? ':' + d.act.what.like : d.act.pose ? ':' + d.act.pose : '') + (d.no ? '!' : ''), Math.round(d.sec / 60)]).filter((x) => !/^go/.test(x[1])).slice(0, 14)), '추위', tale(w).g.cold, Math.round((Date.now() - t) / 1000) + '초');
