// 뼈대 · 문틀 · 줄로 묶은 뼈대에서 하나를 뺀다
import { world } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { more as M } from '../../engine/test/tools.js';
const deepOf=(d)=>({ ...M, kinds:{...M.kinds, 기:{mat:'나무',parts:[{rod:[[0,-d,0],[0,2,0]],r:.06}]}, 보:{mat:'나무',parts:[{rod:[[-1.1,0,0],[1.1,0,0]],r:.05}]}, 보z:{mat:'나무',parts:[{rod:[[0,0,-1.1],[0,0,1.1]],r:.05}]}}});
export const frame=({d=.05,fit=1,tie=0,slope=0,saved,salt,door}={})=>{
  const f=(x)=>slope*x*100, g=ground(f);
  const Y=(x)=>slope*x;
  const P=door?[[-1,0],[1,0]]:[[-1,-1],[1,-1],[1,1],[-1,1]];
  const first=[...P.map(([x,z])=>({kind:'기',at:{p:[x,Y(x),z]}}))];
  const q=[0,0,Math.sin(Math.atan(slope)/2),Math.cos(Math.atan(slope)/2)];
  const bs=door?[['보',0,0,[0,1]]]:[['보',0,-1,[0,1]],['보z',1,0,[1,2]],['보',0,1,[3,2]],['보z',-1,0,[0,3]]];
  for(const [k,x,z] of bs)first.push({kind:k,at:{p:[x,Y(x)+1.9-(k==='보z'?.1:0),z],...(k==='보'?{q}:{})}});
  if(tie)for(let i=0;i<bs.length*2;i++)first.push({kind:'끈',at:{p:[5,Y(5),i*.4-3]}});
  const w=world([],first,{}, {ground:g,more:deepOf(d),saved,salt});
  if(saved)return w;
  const A=w.T.all(),G=A.filter(o=>o.kind==='기'),B=A.filter(o=>o.kind.startsWith('보')),R=A.filter(o=>o.kind==='끈');
  let n=0;
  bs.forEach(([k,x,z,[a,b]],i)=>{[[a,-1],[b,1]].forEach(([c,s])=>{
    const y=1.9-(k==='보z'?.1:0), pa=[0,y,0], pb=k==='보z'?[0,0,s*1]:[s*Math.hypot(1,slope),0,0];
    if(tie){const r=R[n++];w.bench.sub.submit([['things.move',r.k,1,r.at,{hung:G[c].k,on:G[c].k,p:pa}],['joins.tie',{a:G[c].k,pa,b:B[i].k,pb,by:{k:{of:0},turns:5},firm:1}]]);}
    else w.bench.sub.submit([['joins.tie',{a:G[c].k,pa,b:B[i].k,pb,by:{fit:1},firm:1}]]);
  });});
  w.slope=slope;return w;};
export const lose=(w,k)=>{const o=w.T.of(k),J=w.own.joins.read.of(k),L=[];
 for(const j of J)L.push(['joins.untie',j.i]);
 let n=0;for(const r of w.T.all())if(r.at.hung!==undefined&&(r.at.hung===k||J.some(j=>j.by.k===r.k)))L.push(['things.move',r.k,1,r.at,{p:[5,5*(w.slope??0),3+.3*n++]}]);
 L.push(['things.lose',k,1,o.at,'몸이 씀']);w.bench.sub.submit(L);};
const pos=(w)=>w.T.all().map(o=>[o.kind,w.T.at(o.k,w.own.time.read.now()).p]);
const cm=(w)=>{let s=[0,0,0],m=0;for(const o of w.T.all()){if(o.kind==='끈')continue;const k=w.T.kg(o.k),p=w.T.at(o.k,w.own.time.read.now()).p;m+=k;p.forEach((v,i)=>s[i]+=v*k);}return s.map(v=>+(v/m).toFixed(3));};
if(process.argv[2]==='main'){
 for(const [nm,o] of Object.entries({'5cm홈':{},'5cm홈비탈10%':{slope:.1},'5cm홈비탈25%':{slope:.25},'5cm끈':{tie:1},'60cm홈':{d:.6},'문틀5cm':{door:1},'문틀끈5cm':{door:1,tie:1},'60cm끈':{d:.6,tie:1}})) for(const out of [[],[0],[1],[0,1],[0,2]]){
  if(o.door&&out.length>1)continue;
  try{const w=frame(o);w.run(3);const G=w.T.all().filter(x=>x.kind==='기');out.forEach(i=>lose(w,G[i].k));
  const t0=Date.now();let stop=null,L=[];let last=0;
  for(let s=1;s<=60;s++){w.run(1);const n=w.T.ways().length;if(n)last=s;L.push(n);}
  const a=pos(w),c=cm(w);w.run(540);const b=pos(w);let mv=0,big='';a.forEach((x,i)=>{if(!b[i])return;const d=Math.hypot(...x[1].map((v,j)=>v-b[i][1][j]));if(d>mv){mv=d;big=x[0];}});
  console.log(nm,'뺌',out.join()||'없음','마지막 움직인 초',last,'60초 뒤 움직이는 수',L[59],'중심',c.join(),'그 뒤 9분 최대 이동 m',mv.toFixed(4),big,'10분 때',w.T.ways().length,'이음',w.own.joins.read.all().length,'벽시계',Date.now()-t0);}catch(e){console.log(nm,out,'!!',e.stack.split('\n').slice(0,4).join('|'));}
 }}
