import {fires,home,man,ground,door,body} from './hut.mjs';
const open=+process.argv[2];
const first=[{kind:'침대',at:{p:[0,0,-5]}},{kind:'통나무',at:{p:[3,0,-5]}},{kind:'통나무',at:{p:[3.3,0,-5]}},{kind:'물통',at:{p:[-3,0,-5]}},{kind:'물',n:78,at:{in:3}},{kind:'양동이',at:{p:[-3,0,-4]}}];
const w=home([man(1,[0,0,-3.5],{nature:{부지런:1,겁:0},body:body(),at:{bed:0,dir:[1,0]}})],first,{});
const L=w.T.all().find(q=>q.kind==='통나무');w.own.fire.do.light({k:L.k,t:36000});let last='';
const _=0;for(let i=0;i<30;i++){w.run(20);const m=w.mind(1),s=[m.doing?.what,w.at(1).map(v=>+v.toFixed(1)).join(),JSON.stringify(m.self.hands.map(h=>[h.like,h.in?.[0]?.n])),'불',fires(w).map(f=>[f.ember?'숯':'불꽃',+(f.W??0).toFixed?.(0)]).join('/'),'안다',Object.values(m.look).filter(l=>l.lit).map(l=>l.lit+'@'+(l.t-36000)).join()].join(' ');if(s.replace(/@\d+/g,'')!==last){console.log((i+1)*20,s);last=s.replace(/@\d+/g,'')}}
console.log(w.did(1).slice(0,14).map(d=>[d.how??d.do,d.no??"",d.cut?"끊김":"",JSON.stringify(d.act?.to??null)].join(" ")).join(" / "));console.log(JSON.stringify(w.mind(1).fails))
