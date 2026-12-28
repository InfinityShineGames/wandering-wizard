import {hut,fires,side,door} from './hut.mjs';
const run=(name,o,sec=1500)=>{const w=hut(o);const L=[];let last='';for(let i=0;i<sec/10;i++){w.run(10);const m=w.mind(1),s=[m.doing?.what,JSON.stringify(m.aims.find(a=>a.id===m.doing?.id)?.aim??null),w.at(1).map(v=>+v.toFixed(1)).join(),m.self.hands.map(h=>h.like).join()].join(' ');if(s!==last&&L.length<14){L.push((i+1)*10+' '+s);last=s}}
 const m=w.mind(1);console.log(name,'붙음',fires(w).some(f=>!f.ember&&f.home),'emb',JSON.stringify(m.embers),'실패',JSON.stringify(m.fails.map(f=>[f.do,f.what??f.like,f.t-36000,f.sour])),'\n  '+L.join('\n  '))};
const which=process.argv[2];
if(which==='bed'){for(const x of [0.8,0.9,1.0,1.2])run('침대옆'+x,{at:[x,-6],deg:0},x===0.9?1500:900);}
else{for(const g of [0.5,0.7,0.9])run('앞벽'+g,{at:[2,-5],deg:0,more:[-1,0,1].map(i=>({kind:'담',at:{p:[2+i,0,-5+0.35+g]}}))},900);}
