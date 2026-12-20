// Dimensionless, time-discrete model. No layout, label, spell, achievement or preset inputs.
// E is energy, a + ib is its coherent part (energy-weighted phasor).
export const T=64, D=10, transfer=.98;
const zero=()=>({e:0,a:0,b:0});
function add(q,p,k=1){q.e+=p.e*k;q.a+=p.a*k;q.b+=p.b*k}
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
export function propagate({nodes,edges}){
 const N=nodes.length, outs=nodes.map((_,i)=>edges.filter(([u])=>u==i).map(([,v])=>v));
 const start=sum(nodes,n=>n.charge);
 const store=nodes.map(n=>({e:n.charge,a:n.charge,b:0}));
 const queue=Array.from({length:T+20},()=>Array.from({length:N+1},zero));
 let loss=0,emitted=0,inTransit=0,records=[],err=0;
 for(let t=0;t<=T;t++){
   const inputs=queue[t],moves=[],p=inputs[N];
   inTransit-=sum(inputs,x=>x.e);
   emitted+=p.e;
   for(let i=0;i<N;i++){
     const q=store[i],n=nodes[i],out=outs[i];
     add(q,inputs[i]);if(q.e<1e-9||!out.length)continue;
     const used=Math.min(n.rate,q.e),f=used/q.e,theta=n.phase*Math.PI/180;
     const ca=Math.cos(theta),sa=Math.sin(theta);
     const wave={e:used,a:f*(ca*q.a-sa*q.b),b:f*(sa*q.a+ca*q.b)};
     q.e-=used;q.a*=1-f;q.b*=1-f;
     loss+=used*(1-transfer);inTransit+=used*transfer;
     for(let v of out){
       const dest=t+n.delay;
       add(queue[dest][v],wave,transfer/out.length);
       moves.push({u:i,v,start:t,end:dest,e:used*transfer/out.length})
     }
   }
   const stored=store.map(x=>x.e),balance=start-(sum(stored,x=>x)+inTransit+loss+emitted);
   err=Math.max(err,Math.abs(balance));
   records.push({t,stored,moves,p,loss,inTransit,emitted,err});
 }
 return records
}
// Calibrated coupling of one outlet to a fuel-bearing medium.
// Axial kinetic energy 100 m v², elastic U = k r², incoherent work thermalizes.
const ke=p=>100*p.m*p.v*p.v;
const elastic=p=>p.k*p.r*p.r;
export function packet(p,t,fuel){
 const x=p.a/p.e,y=p.b/p.e;
 return {born:t,m:1,x:0,v:x*Math.sqrt(.96*p.e/100),k:.96*y*y*p.e,
  h:p.e*(1-.96*(x*x+y*y)),r:1,fuel:fuel*.30*p.e,burn:0,lit:false};
}
export function advance(p,account){
  // Dissipative 2D volume relaxation toward the minimum of H0/r² + k r².
  // Work of compression returns to the gas. Net decrease heats the bath.
  const old=p.h+elastic(p),inv=p.h*p.r*p.r;
  const eq=Math.min(6,Math.max(.20,Math.pow(inv/Math.max(1e-12,p.k),.25)));
  const dr=Math.sign(eq-p.r)*Math.min(Math.abs(eq-p.r),.04+.014*Math.sqrt(old));
  p.r+=dr;p.h=inv/(p.r*p.r);
  account.bath+=old-p.h-elastic(p);
  if(p.h>=24)p.lit=true;
  if(p.h<5)p.lit=false;
  p.burn=p.lit?Math.min(1.05,p.fuel):0;
  p.h+=p.burn;p.fuel-=p.burn;
  const leak=p.h*.021,maintenance=elastic(p)*.024;
  account.bath+=leak+maintenance;p.h-=leak;p.k*=.976;
}
function interact(p,b,account,t){
  const rel=p.v-b.v;
  if(rel<=0||b.x-p.x>.55*p.r+.12||b.x<p.x-.55*p.r)return;
  // A finite contact stiffness interpolates between passage and reflection.
  const mu=p.m*b.m/(p.m+b.m), relE=100*mu*rel*rel;
  const mult=Math.min(1,elastic(p)/Math.max(.001,relE*1.6));
  if(mult<1e-7)return;
  const before=ke(p)+ke(b), impulse=2*mu*rel*mult;
  b.v+=impulse/b.m;p.v-=impulse/p.m;
  const heat=Math.max(0,before-ke(p)-ke(b));p.h+=heat;
  account.contacts.push({t,born:p.born,x:p.x,impulse,v:b.v});
}
export function run(board,env={}){
 const circuit=propagate(board),fuel=env.fuel??1, incoming=env.incoming??true;
 const speed=env.speed??.48;
 const b=incoming?{x:D,v:-speed,m:.12}:null;
 const initP=b?b.v*b.m:0,initE=(b?ke(b):0)+sum(board.nodes,n=>n.charge);
 const a={bath:0,residue:0,support:0,target:0,targetP:0,fuelIn:0,contacts:[]};
 const frames=[],parcels=[],landings=[];
 for(const c of circuit){
   const t=c.t;
   if(c.p.e<1){a.bath+=c.p.e}else{
     const p=packet(c.p,t,fuel);
     a.fuelIn+=p.fuel;a.support-=p.m*p.v;parcels.push(p)
   }
   for(let i=0;i<4;i++){
     if(b)b.x+=b.v*.25;
     for(const p of parcels){
       if(p.landed)continue;
       p.x+=p.v*.25;
       if(b)interact(p,b,a,t);
       if(p.x>=D){
         p.landed=true;a.target+=p.h;a.targetP+=p.m*p.v;
         a.bath+=ke(p)+elastic(p);a.residue+=p.fuel;
         landings.push({...p,t});
       }
     }
   }
   for(const p of parcels)if(!p.landed)advance(p,a);
   const active=parcels.filter(p=>!p.landed);
   const energy=sum(active,p=>p.h+elastic(p)+ke(p)+p.fuel)+(b?ke(b):0);
   const momentum=sum(active,p=>p.m*p.v)+(b?b.m*b.v:0);
   const errE=Math.abs(initE+a.fuelIn-energy-a.residue-a.bath-a.target-c.loss-c.inTransit-sum(c.stored,x=>x));
   const errP=Math.abs(initP-a.support-momentum-a.targetP);
   frames.push({...c,b:b?{...b}:null,clouds:active.map(p=>({...p})),...a,contacts:a.contacts.length,
      energy,initE,errE,errP});
 }
 return {frames,landings,contacts:a.contacts};
}
