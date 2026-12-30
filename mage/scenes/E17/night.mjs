// 땅 brook을 저녁 시각에서 시작해 밤을 산다. 네 시간쯤에 끊어도 저장 파일에서 잇는다
// node scenes/E17/night.mjs <폴더의 mage> <시작 시> <끝 시> <이번에 쓸 초> <저장 파일>. 한 분마다 저장해서, 서면 그 앞 분에서 다시 본다
import fs from 'node:fs';import zlib from 'node:zlib';
const [,,R,start,end,wall,file]=process.argv;const {load}=await import(R+'/engine/0-land/load.js'),{build}=await import(R+'/engine/3-run/build.js');
const L0=load('brook'),L={...L0,truth:{...L0.truth,start:+start*3600}};const S=fs.existsSync(file)?JSON.parse(zlib.gunzipSync(fs.readFileSync(file))):null;
const w=build(L,{strict:true,...(S?{saved:S}:{})}),o=w.bench.own,T=o.things.read,now=o.time.read.now,G=o.ground.read;const t0=Date.now();
const r=(v,d=1)=>v===undefined?'-':(+v).toFixed(d);const h=t=>{const s=(t/3600)%24;return String(Math.floor(s)).padStart(2,'0')+':'+String(Math.floor(s%1*60)).padStart(2,'0')};
const P=o.bodies.read.all().map(b=>b.k);const say=()=>{const M=w.save().minds;console.log(h(now()),'CPU',Math.round((Date.now()-t0)/1000),P.map((k,i)=>{const b=o.bodies.read.of(k);if(!b)return'';const p=T.at(k,now()).p,m=M[i]?.[1],g=m?.self?.g??{};const c=T.worn?T.worn(k).map(q=>q.kind+r(T.of(q.k).s.wet??0,2)).join():'';return `[${b.key??i} ${T.pose(k)}${b.asleep?'잠':''} ${p.map(v=>r(v)).join()} 온${r(T.of(k).s.heat)} 추${r(g.cold,0)} 졸${r(g.sleepy,0)} 때${r(g.dirt,0)} 앓${r(m?.self?.sick,0)} 젖${r(T.of(k).s.wet??0,2)} ${c} 땅${r(G.damp(G.cellOf(p[0],p[2])),2)} ${m?.doing?.what??''} ${m?.self?.act?.do??''}]`}).join('\n   '))};
say();while(now()<+end*3600&&Date.now()-t0<+wall*1000){w.run(Math.min(60,60-now()%60));fs.writeFileSync(file,zlib.gzipSync(JSON.stringify(w.save())));if(now()%900===0)say()}
fs.writeFileSync(file,zlib.gzipSync(JSON.stringify(w.save())));
