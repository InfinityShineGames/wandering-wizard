// 자러 갈 때의 불 값: 침대에는 매기고 맨바닥에는 안 매긴다. 제 불을 돌보러 가는 것에도 매기나
import {hut,fires,body} from './hut.mjs';
const run=(name,o,emb,sec=2400)=>{const w=hut(o);w.mind(1).embers=emb;const L=[];let last='';for(let i=0;i<sec/20;i++){w.run(20);const m=w.mind(1),s=[m.doing?.what,JSON.stringify(m.doing?.key),w.pose(1),w.at(1).map(v=>+v.toFixed(1)).join(),m.self.asleep?'잠':''].join(' ');if(s!==last&&L.length<9){L.push((i+1)*20+' '+s);last=s}}
 console.log(name,'묻힘',fires(w).some(f=>f.buried),'산 불',fires(w).length,'emb',JSON.stringify(w.mind(1).embers),'\n  '+L.join('\n  '))};
for(const sleepy of [30,45,60,80])run('졸림'+sleepy+' 재없음 땔감1',{ash:0,wood:1,x:{body:body({sleepy})}},{1:{t:36000,until:42000,coal:36000}});
run('졸림60 침대에서 먼 데, 땔감1',{ash:0,wood:1,x:{body:body({sleepy:60}),at:{bed:0,p:[6,0,5]}}},{1:{t:36000,until:42000,coal:36000}});
run('부지런0 졸림80 재',{x:{body:body({sleepy:80}),nature:{부지런:0,겁:0.5}}},{1:{t:36000,until:42000,coal:36000}});
