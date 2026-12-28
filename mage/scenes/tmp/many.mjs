// 믿는 것이 많을 때 한 번 생각하는 값. node scenes/tmp/many.mjs <물건 수> <시간>
import { yard } from './kit.mjs';
const [N, H] = process.argv.slice(2).map(Number);
const K=['마','나뭇가지','돌','옷','재'];
const t0=Date.now();
const w = yard({ n: 5, h: 9, H, who: { nature: { 성미: .3 } }, more: Array.from({length:N},(_,i)=>({ kind: K[i%5], at:{ p:[ -9+ (i*7%18), 0.02, -9 + (i*11%19)*0.95 ] } })) });
console.log('물건', N, '시간', H, 'ms', Date.now()-t0, JSON.stringify(Object.entries(w.mind(1).self.g).map(([a,b])=>a+Math.round(b))), '몸짓', w.did?.(1)?.length);
