import { go } from './s.js'; import { ground } from '../../engine/test/kit4.js';
const h=+process.argv[2]; const I = (x, z) => Math.abs(x) < h && Math.abs(z) < 7;
const w = go({ gnd: ground((x, z) => (I(x, z) ? -250 : 0), (x, z) => (I(x, z) ? 235 : 0)), x0: 0, tired: 10, hold: 0, sec: 0, v: { mate: undefined }, mate: { mate: undefined, at: [-7.7, 0, 7.7], dir: [-1, 0, 0], nature: { 인정: 0, 겁: 1 }, body: { tired: 95 } } });
const h0=w.bench.minds.get(w.k(0)),j=h0.judge;let n=0;h0.judge=()=>{const r=j();const m=h0.save();if(!r.keep&&n++<24)console.log(m.t-36000,m.self.p.map(v=>v.toFixed(2)).join(),m.self.pose,'깊',m.deep,m.doing?.what,JSON.stringify(r.acts).slice(0,240),'fails',JSON.stringify(m.fails.map(f=>[f.do,f.p.map(v=>+v.toFixed(2)),m.t-f.t])));return r;};
for(let t=0;t<300;t+=10){w.run(10);}
console.log(w.at(0).map(v=>v.toFixed(2)).join());
