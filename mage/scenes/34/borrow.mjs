import {hut,fires,coal,pit,yaw,side,door} from './hut.mjs';
const run=(name,{d2=0,deg=0,more=[],sky,sec=2400,nw=2,o={},x={},start=36000,salt,cut,home2=[2,4],woodAt=[-2,-5],ash2=0,roof=1})=>{try{
 const base=[{kind:'화로',at:{p:[home2[0],0,home2[1]],q:yaw(d2)}},coal(pit(...home2,d2)),...Array.from({length:nw},(_,i)=>({kind:'나뭇가지',at:{p:[woodAt[0],0,woodAt[1]+i*0.6]}})),...(ash2?[{kind:'재',n:ash2,at:{p:pit(...home2,d2)}}]:[]),...more];
 const mk=()=>{const w=hut({live:0,wood:0,deg,roof,sky,more:base,x,o:{...(start!==36000?{start}:{}),...(salt?{salt}:{}),...o}});
  const H=w.T.all().filter(q=>q.kind==='화로').map(q=>q.k),c=w.T.all().find(q=>q.kind==='나뭇가지'&&Math.hypot(w.T.at(q.k,start).p[0]-pit(...home2,d2)[0],w.T.at(q.k,start).p[2]-pit(...home2,d2)[2])<0.1);
  w.own.fire.do.light({k:c.k,t:start,ember:1,W:0});
  const idx=w.bench.minds&&(()=>{const n=roof?9:4;return n})();
  w.mind(1).embers={1:{t:start-21600,until:0},[idx]:{t:start-21600,until:start+24000}};return {w,H}};
 const {w,H}=mk();let lit=null,wild=0,hold=0,first=null,wildAt=null,hot=0,hb=0;const L=[];
 for(let i=0;i<sec/10;i++){w.run(10);const F=fires(w).filter(f=>!f.ember);
  if(lit===null&&F.some(f=>f.home?.k===H[0]))lit=(i+1)*10;
  const W=F.filter(f=>!f.home);const kk=w.k(1);
  const hands=w.mind(1).self.hands;const h=hands.some(q=>q.lit);if(h){hold+=10}
  const W2=W.filter(f=>!(w.T.all().find(q=>q.k===f.k)?.at.by!==undefined||w.T.all().find(q=>q.k===f.k)?.at.hand!==undefined));
  if(W.length>wild){wild=W.length;wildAt=(i+1)*10;L.push([wildAt,W.map(f=>[w.T.all().find(q=>q.k===f.k)?.kind,JSON.stringify(w.T.all().find(q=>q.k===f.k)?.at).slice(0,60)])])}
 }
 const b=w.own.bodies.read.of(w.k(1));
 console.log(name,JSON.stringify({lit,hold,wild,wildAt,L:L.slice(0,4),end:fires(w).filter(f=>!f.ember).map(f=>[w.T.all().find(q=>q.k===f.k)?.kind,!!f.home]),alive:b.alive,hurt:JSON.stringify(b.hurts??b.wounds??b.burns??b.s??null)?.slice(0,120),fails:w.mind(1).fails.filter(f=>f.do==='aim').map(f=>[f.what,f.t-start,f.sour]),doing:w.mind(1).doing?.what,at:w.at(1).map(v=>+v.toFixed(1))}));return w;
}catch(e){console.log(name,'터짐',e.stack.slice(0,300))}};
const which=process.argv[2];
if(which==='a'){for(const d2 of [0,90,180,270])for(const deg of [0,180])run(`남${d2} 제${deg}`,{d2,deg});run('재덮인남',{ash2:0.6});run('땔감1',{nw:1});run('땔감4',{nw:4});}
else{run('비 지붕없음 남',{sky:'비'});run('비 제집 지붕없음',{sky:'비',roof:0});run('밤',{start:79200});
run('짚길목',{more:[-1.5,-0.5,0.5,1.5].map(x=>({kind:'짚더미',at:{p:[x,0,-1.5]}}))});
run('짚화로곁',{more:[{kind:'짚더미',at:{p:[2.9,0,-4.5]}},{kind:'짚더미',at:{p:[1.1,0,-4.5]}}]});
run('짚남화로앞',{more:[{kind:'짚더미',at:{p:[2.0,0,5.0]}}]});
run('졸린이',{x:{body:{hunger:5,thirst:5,tired:10,sleepy:70,gut:0}}});run('목마른이 물없음',{x:{body:{hunger:5,thirst:80,tired:10,sleepy:8,gut:0}}});}
