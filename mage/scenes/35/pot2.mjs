import { world, man, grip, rest, force } from '../../engine/test/kit.js';
import { more as M } from '../../engine/test/tools.js';
const kinds={...M.kinds, 항아리:{mat:'질',holds:5,opens:1,parts:[{block:[0,.12,0],h:[.1,.12,.1],fill:.2}]}, 베개:{mat:'천',parts:[{block:[0,.06,0],h:[.2,.06,.15]}],fill:.4}, 널:{mat:'나무',parts:[{block:[0,.01,0],h:[1,.01,.2]}]}, 괴:{mat:'돌',parts:[{block:[0,.15,0],h:[.1,.15,.25]}]}, 큰돌:{mat:'돌',parts:[{block:[0,.14,0],h:[.14,.14,.14]}],fill:.55}};
const mats={...M.mats,질:{dens:1800,hard:5e8,stiff:8e9,hold:4e6,ring:.5}};const more={...M,kinds,mats};
const E=(w)=>w.T.all();
for(const sec of [1,2])for(const [dn,dir,ax] of [['옆',[0,0,1],[0,.12,.45]],['아래',[0,-1,0],[0,.24,.55]]])for(const tool of [null,'망치','베개','도끼'])for(const who of [{},{tall:1.1,kg:18,strong:3,age:6}]){
  const w=world([man(1,[0,0,0],who)],[{kind:'항아리',at:{p:[0,0,.55]}},...(tool?[{kind:tool,at:{p:[.3,0,.1]}}]:[])],{1:[[...(tool?[grip([.3,0,.1],tool)]:[]),force({p:[0,0,.55],like:'항아리',at:ax},dir,1,sec,tool?{with:0}:{}),rest(999)]]},{more});
  const B=[];w.run(8);const o=E(w).filter(o=>o.kind==='항아리');const q=w.T.at(o[0].k,w.own.time.read.now());console.log('항아리',sec+'초',dn,tool??'맨손',who.age?'아이':'어른','조각',o.length,'깨짐',!!o[0].marks?.broken,'자리 z',q.p[2].toFixed(2),'no',w.did(1).map(d=>d.no??'-').join());}
// 걸쳐 놓은 널에 떨어뜨리기 (놓임 / 묶임)
for(const h of [1,2,4,8]){const w=world([],[{kind:'괴',at:{p:[-.9,0,0]}},{kind:'괴',at:{p:[.9,0,0]}},{kind:'널',at:{p:[0,.3,0]}},{kind:'큰돌',at:{p:[0,.32+h,0]}}],{},{more});
 const o=E(w).find(o=>o.kind==='큰돌');w.bench.sub.submit([['things.move',o.k,1,o.at,{way:[o.at.p],from:36000,v:0,end:36001,q:[0,0,0,1],falls:1,go:{v:[0,0,0],w:[0,0,0]}}]]);w.run(20);
 const kg=w.T.kg(o.k);console.log('널 두께2cm에',kg.toFixed(0)+'kg',h+'m',(kg*9.8*h).toFixed(0)+'J','조각',E(w).filter(o=>o.kind==='널').length,'돌 y',w.T.at(o.k,w.own.time.read.now()).p[1].toFixed(2));}
