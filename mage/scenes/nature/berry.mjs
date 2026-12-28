// 배고픈 사람이 처음 보는 열매를 먹고 하루 남짓을 산다. 열매의 속만 바꾼다: 겁과 창의력이 어디로 가나. node scenes/nature/berry.mjs 독|기름진|그대로
import { scat, spots } from '../../engine/test/lives.js';
const of={그대로:null,독:{of:{물:.88,당:.05,'떫은 독':.004,섬유:.066}},기름진:{of:{물:.3,당:.5,섬유:.2}}}[process.argv[2]];
const S=spots(4); const w=scat(S,{loose:1,kinds:['산열매'],body:{hunger:60},more:[0,1,2].map(i=>({kind:'산열매',at:{p:[.6+i*.2,0,.6]}})),truth:of&&{산열매:of}});
const f=(o)=>JSON.stringify(Object.fromEntries(Object.entries(o).map(([k,v])=>[k,Array.isArray(v)?v.map(x=>+x.toFixed(3)):+v.toFixed(4)])));
for (let h=0;h<30;h+=6){ w.run(6*3600); const m=w.mind(1); console.log(process.argv[2],h+6,'앓음',m.self.sick.toFixed(0),'오늘',f(m.today),'쌓임',f(m.bent),'해 보는 중',Object.keys(m.trials).length, JSON.stringify(Object.values(m.trials).map(o=>[o.t,o.did.sick,o.did.hunger,o.thought.hunger])).slice(0,300)); }
