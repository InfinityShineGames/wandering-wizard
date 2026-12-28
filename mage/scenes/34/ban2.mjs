import {home,man,ground,door,body} from './hut.mjs';
const open=+process.argv[2],thirst=+(process.argv[3]??70);
const first=[{kind:'침대',at:{p:[0,0,-5]}},...door(0,0.01)];
const w=home([man(1,[0,0,-4],{nature:{부지런:1,겁:0.5},body:body({thirst}),at:{bed:0,dir:[0,1]}})],first,{ground:ground((x,z)=>(z>5&&z<7?-60:0),(x,z)=>(z>5&&z<7?45:0))});
const t0=w.own.time.read.now();let op=0,last='';
for(let i=0;i<14000/20;i++){const t=i*20;if(!op&&t>=open){op=1;for(const q of w.T.all().filter(q=>q.kind==='담'&&Math.abs(w.T.at(q.k,t0+t).p[0])<1.2))w.own.things.do.move(q.k,1,q.at,{p:[q.at.p[0]*10,0,-7.5]},undefined)}
 w.run(20);const m=w.mind(1),s=[m.doing?.what,JSON.stringify(m.doing?.key),w.at(1).map(v=>+v.toFixed(1)).join(),w.pose(1),m.self.asleep?'잠':'',w.own.bodies.read.of(w.k(1)).alive,'목'+Math.round(m.self.g.thirst/5)*5].join(' ');
 if(s!==last){console.log(t+20,s,JSON.stringify(m.fails.filter(f=>f.sour).map(f=>[f.do,f.t-t0,f.sour]).slice(-2)));last=s}}
console.log(JSON.stringify(w.mind(1).fails.slice(-6)));
console.log(Object.keys(w.own.bodies.read.of(w.k(1))).join(), JSON.stringify(w.own.bodies.read.of(w.k(1)).g??0));
