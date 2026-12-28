import {hut,fires,man,body} from './hut.mjs';
const F=(deg,n)=>{const a=deg*Math.PI/180;return [2-n*Math.cos(a),0,-5+n*Math.sin(a)]};
const run=(name,o,sec=1500)=>{const w=hut(o);let lit=null,wild=null,kinds={};for(let i=0;i<sec/30;i++){w.run(30);for(const f of fires(w).filter(f=>!f.ember)){const q=w.T.all().find(q=>q.k===f.k);if(f.home){lit??=(i+1)*30}else if(!q?.at.hand){wild??=(i+1)*30;kinds[q?.kind+' '+w.T.at(f.k,w.own.time.read.now())?.p?.map(v=>+v.toFixed(1)).join()]=1}}}
 const m=w.mind(1);console.log(name,JSON.stringify({lit,wild,kinds:Object.keys(kinds).slice(0,6),end:fires(w).filter(f=>!f.ember).length,emb:m.embers[1],fails:m.fails.map(f=>[f.do,f.what??f.like??'',f.t-36000,f.sour]).slice(0,5),doing:m.doing?.what,alive:w.own.bodies.read.of(w.k(1)).alive}))};
for(const deg of [0,90]){
for(const n of [0.5,0.7,0.9])run(`짚 앞${n} ${deg}도`,{deg,more:[{kind:'짚더미',at:{p:F(deg,n)}}]});
for(const n of [0.45,0.6])run(`양동이 앞${n} ${deg}도`,{deg,more:[{kind:'양동이',at:{p:F(deg,n)}}]});
for(const n of [0.7,1.0])run(`벽 앞${n} ${deg}도`,{deg,more:[-1,0,1].map(i=>({kind:'담',at:deg?{p:[2+i,0,-5+n]}:{p:[2-n,0,-5+i],q:[0,Math.SQRT1_2,0,Math.SQRT1_2]}}))});
run(`사람 앞0.6 ${deg}도`,{deg,people:[man(2,F(deg,0.6),{body:body({tired:60}),nature:{부지런:0,겁:0.5}})],o:{force:{2:[[{act:{do:'pose',pose:'sit'}},{act:{do:'rest'},for:3000}]]}}});
}
