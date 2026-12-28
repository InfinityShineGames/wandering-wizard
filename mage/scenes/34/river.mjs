import { load } from '../../engine/0-land/load.js';
import { build } from '../../engine/3-run/build.js';
const L=load('river'), w=build(L,{}), {minds}=w.bench;
const [who,from,to]=[process.argv[2],+process.argv[3],+process.argv[4]];
let n=0;
for(const [k,h] of minds){const j=h.judge;h.judge=()=>{const r=j(),m=h.save();
 const nm=L.known.faces[m.me]?.name;
 if(nm===who&&m.t>from&&m.t<to&&!r.keep&&n++<14)console.log(m.t,m.self.p.map(v=>+v.toFixed(2)),m.self.pose,m.doing?.what,JSON.stringify(m.doing?.key),JSON.stringify(m.doing?.acts).slice(0,420),'손',JSON.stringify(m.self.hands).slice(0,120),'실패',JSON.stringify(m.fails.slice(-3)).slice(0,260),JSON.stringify(m.sky));return r}}
w.run(to-w.bench.own.time.read.now());
