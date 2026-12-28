import {hut,fires,body} from './hut.mjs';
const out=[];
const run=(name,o,sec=1800)=>{let r;try{const w=hut(o);let lit=null,wild=0,hand=0;for(let i=0;i<sec/30;i++){w.run(30);const F=fires(w).filter(f=>!f.ember);if(F.some(f=>f.home)&&lit===null)lit=(i+1)*30;wild=Math.max(wild,F.filter(f=>!f.home).length)}
 r={lit,wild,fed:w.did(1).filter(d=>d.how==='lay'&&d.left.some(q=>q.like==='나뭇가지')).length,grip:w.did(1).filter(d=>d.how==='grip').length,emb:w.mind(1).embers[1],doing:w.mind(1).doing?.what}}catch(e){r='터짐 '+e.message.slice(0,200)}
 console.log(name,JSON.stringify(r))};
for(const deg of [0,45,90,135,180,225,270,315])run('deg'+deg,{deg});
for(const wood of [0,2,3,6])run('땔감'+wood,{wood});
for(const [n,at,deg] of [['뒷벽붙음',[2,-7.0],0],['침대옆0.9',[0.9,-6],0],['구석90',[3.0,-7],90],['구석180',[3.0,-7],180]])run(n,{at,deg});
for(const n of [0,0.3,0.6])run('부지런'+n,{x:{nature:{부지런:n,겁:0.5}}});
for(const deg of [0,90,180,270])run('물동이앞'+deg,{deg,more:[{kind:'양동이',at:{p:[2+0.55*Math.sin(deg*Math.PI/180),0,-5+0.55*Math.cos(deg*Math.PI/180)]}}]});
run('비지붕없음',{roof:0,sky:'비'});
run('비지붕',{sky:'비'});
run('밤',{o:{start:79200},until:86400});
run('불씨오래',{until:36060});run('불씨믿음없음',{until:30000});
