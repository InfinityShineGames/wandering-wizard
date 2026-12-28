// 땔감까지 길이 없어 불을 못 올린 것이 「제 화로까지 길이 없다」로 적힌다. 그 뒤 추워지면 그 숯불을 쬐러 가나
import {hut,fires,body} from './hut.mjs';
for(const wall of [1,0]){
 const box=[[-6.5,-6.5],[-5.5,-6.5],[-4.5,-6.5],[-6.5,-3.5],[-5.5,-3.5],[-4.5,-3.5]].map(p=>({kind:'담',at:{p:[p[0],0,p[1]]}})).concat([-6,-5,-4].flatMap(z=>[-7.1,-3.9].map(x=>({kind:'담',at:{p:[x,0,z],q:[0,Math.SQRT1_2,0,Math.SQRT1_2]}}))));
 const w=hut({ash:0,wood:0,more:[...(wall?box:[]),...(wall?[{kind:'나뭇가지',at:{p:[-5.5,0,-5]}}]:[])],x:{body:body({})}});
 w.mind(1).embers={1:{t:36000,until:42000,coal:36000}};const why=[];let sat=null;
 for(let i=0;i<360;i++){w.run(10);if(i===5||i===70||i===140)w.own.bodies.do.need(w.k(1),{cold:55});const m=w.mind(1);const s=m.doing?.what;if(why.at(-1)?.[1]!==s)why.push([(i+1)*10,s]);if(s==='추움'&&sat===null)sat=(i+1)*10}
 console.log(wall?'담 안에 땔감':'땔감 없음','쬐러 간 때',sat,JSON.stringify(why.slice(0,10)),'실패',JSON.stringify(w.mind(1).fails.map(f=>[f.do,f.what,f.t-36000,f.sour,f.p?.map(v=>+v.toFixed(1)).join()])),'추위',w.mind(1).self.g.cold.toFixed(0))}
