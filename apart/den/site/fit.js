// 조각 맞추기: 단단한 것 둘은 한자리에 있을 수 없다. 겹친 곳을 찾아 하나를 깎는다
// 조각 {p,q,h,tp?,sub?,n}. 축이 나란하면 상대가 차지한 만큼 홈을 파고(sub), 비스듬하면 덜 잃는 쪽 끝을 자른다
const fit=(()=>{
const inv=q=>[-q[0],-q[1],-q[2],q[3]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],SG=[-1,1];
const tap=(o,l)=>{const t=o.tp;if(!t)return l;const y=l[1]/o.h[1],z=l[2]/o.h[2];return[l[0]*(t[0]+(1-t[0])*(z+1)/2),l[1]*(t[2]+(1-t[2])*(z+1)/2),l[2]*(1+(t[1]-1)*(y+1)/2)]};
const subs=o=>o.sub||[[[0,0,0],o.h]];
// 토막 하나의 여덟 꼭짓점(세계)과 면 · 모서리의 방향
const solid=(o,s)=>{const v=[];for(const i of SG)for(const j of SG)for(const k of SG){const w=qrot(o.q,tap(o,[s[0][0]+i*s[1][0],s[0][1]+j*s[1][1],s[0][2]+k*s[1][2]]));v.push([w[0]+o.p[0],w[1]+o.p[1],w[2]+o.p[2]])}const d=(a,b)=>v[b].map((x,i)=>x-v[a][i]);const X=[[0,4],[2,6],[1,5],[3,7]],Y=[[0,2],[4,6],[1,3],[5,7]],Z=[[0,1],[4,5],[2,3],[6,7]],E=o.tp?[...X,...Y,...Z]:[X[0],Y[0],Z[0]],e=E.map(([a,b])=>d(a,b));const f=o.tp?[[1,2],[5,6],[1,4],[3,6],[2,4],[3,5]].map(([a,b])=>{const F=a===1&&b===2?[0,1,2]:a===5?[4,5,6]:a===1?[0,1,4]:a===3&&b===6?[2,3,6]:a===2?[0,2,4]:[1,3,5];return crs(d(F[0],F[1]),d(F[0],F[2]))}):[crs(e[1],e[2]),crs(e[0],e[2]),crs(e[0],e[1])];const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of v)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}return{v,f,e,lo,hi}};
// 두 토막이 서로 파고든 깊이(m). 0 이하면 떨어져 있다
const deep=(A,B)=>{let m=1e9;for(let i=0;i<3;i++){const g=Math.min(A.hi[i],B.hi[i])-Math.max(A.lo[i],B.lo[i]);if(g<=0)return g;m=Math.min(m,g)}const T=[...A.f,...B.f];for(const a of A.e)for(const b of B.e)T.push(crs(a,b));for(const t of T){const l=Math.hypot(...t);if(l<1e-7)continue;let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const p of A.v){const k=dot(p,t)/l;if(k<a0)a0=k;if(k>a1)a1=k}for(const p of B.v){const k=dot(p,t)/l;if(k<b0)b0=k;if(k>b1)b1=k}const g=Math.min(a1-b0,b1-a0);if(g<m)m=g;if(m<=0)return m}return m};
const depth=(a,b)=>{let m=0;for(const s of subs(a)){const A=solid(a,s);for(const t of subs(b))m=Math.max(m,deep(A,solid(b,t)))}return m};
const vol=L=>L.reduce((n,[,h])=>n+h[0]*h[1]*h[2],0);
// a 에서 b 가 차지한 만큼 뺀다. 돌려주는 값은 남은 비율
const carve=(a,b,eps,min)=>{const Q=qmul(inv(a.q),b.q),ax=[[1,0,0],[0,1,0],[0,0,1]].map(v=>qrot(Q,v)),v0=vol(subs(a)),flat=ax.every(v=>Math.max(...v.map(Math.abs))>.9985);let out=[];
 for(const s of subs(a)){let left=[s];for(const t of subs(b)){const B=solid(b,t),next=[];for(const c of left){if(deep(solid(a,c),B)<=eps){next.push(c);continue}
  if(flat&&!b.tp){const l=B.v.map(p=>qrot(inv(a.q),[p[0]-a.p[0],p[1]-a.p[1],p[2]-a.p[2]]));let lo=[0,1,2].map(i=>Math.min(...l.map(p=>p[i]))),hi=[0,1,2].map(i=>Math.max(...l.map(p=>p[i])));if(a.tp){/* 좁아지는 조각은 그 높이의 폭으로 나눠 제 좌표로 옮긴다 */const k=[lo[1],hi[1]].map(y=>1+(a.tp[1]-1)*(cl(y/a.h[1],-1,1)+1)/2),q=Math.max(.05,Math.min(...k)),Q2=Math.max(...k);lo[2]=lo[2]<0?lo[2]/q:lo[2]/Q2;hi[2]=hi[2]>0?hi[2]/q:hi[2]/Q2}
   // 긴 쪽부터 앞뒤로 갈라 낸다. 남는 토막이 길게 남아 나무가 이어져 보인다
   let L=c[0].map((x,i)=>x-c[1][i]),H=c[0].map((x,i)=>x+c[1][i]);const od=[0,1,2].sort((i,j)=>a.h[j]-a.h[i]);for(const i of od){for(const[p,q]of[[L[i],Math.min(H[i],lo[i]-.001)],[Math.max(L[i],hi[i]+.001),H[i]]])if(q-p>2*min){const l2=[...L],h2=[...H];l2[i]=p;h2[i]=q;next.push([l2.map((x,k)=>(x+h2[k])/2),l2.map((x,k)=>(h2[k]-x)/2)])}L[i]=Math.max(L[i],lo[i]);H[i]=Math.min(H[i],hi[i])}}
  else{/* 비스듬히 만난다: 한 축을 골라 양쪽에서 닿지 않는 데까지만 남긴다. 가장 많이 남는 축으로 */let best=null;for(let i=0;i<3;i++){const F=c[1][i]*2,K=[];for(const g of SG){const cut=k=>{const p=[...c[0]],h=[...c[1]];h[i]-=k/2;p[i]-=g*k/2;return[p,h]};if(deep(solid(a,cut(F-2*min)),B)>eps)continue;let u=0,w=F-2*min;for(let n=0;n<14;n++){const k=(u+w)/2;if(deep(solid(a,cut(k)),B)>eps)u=k;else w=k}if((F-w)/2>min)K.push(cut(w))}if(K.length===2&&K[0][1][i]+K[1][1][i]>=c[1][i])K.pop();const v=vol(K);if(K.length&&(!best||v>best[0]))best=[v,K]}if(best)next.push(...best[1])}}left=next}out.push(...left)}
 return[out,vol(out)/v0]};
// 토막들로 조각을 다시 적는다. 한 토막이면 그냥 작은 상자가 된다
const put=(a,L)=>{const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const[c,h]of L)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],c[i]-h[i]);hi[i]=Math.max(hi[i],c[i]+h[i])}if(a.tp){a.sub=L;return}const m=lo.map((v,i)=>(v+hi[i])/2),w=qrot(a.q,m);a.p=a.p.map((v,i)=>v+w[i]);a.h=lo.map((v,i)=>(hi[i]-v)/2);if(L.length>1)a.sub=L.map(([c,h])=>[c.map((v,i)=>v-m[i]),h]);else delete a.sub};
const pairs=(P,f)=>{const G=new Map(),S=1.2,B=P.map(o=>{const s=solid(o,[[0,0,0],o.h]);return[s.lo,s.hi]});P.forEach((o,i)=>{const[l,h]=B[i];for(let x=Math.floor(l[0]/S);x<=Math.floor(h[0]/S);x++)for(let z=Math.floor(l[2]/S);z<=Math.floor(h[2]/S);z++){const k=x*4096+z;(G.get(k)??G.set(k,[]).get(k)).push(i)}});const seen=new Set();for(const L of G.values())for(let a=0;a<L.length;a++)for(let b=a+1;b<L.length;b++){const i=Math.min(L[a],L[b]),j=Math.max(L[a],L[b]),k=i*P.length+j;if(seen.has(k))continue;seen.add(k);const[p,q]=B[i],[r,s]=B[j];if([0,1,2].every(n=>Math.min(q[n],s[n])-Math.max(p[n],r[n])>.0005))f(P[i],P[j])}};
// P 를 맞춘다. rank(조각)이 큰 쪽이 제 모양을 지키고, 같으면 먼저 놓인 쪽이 지킨다. voids 는 비워 둘 자리(문 · 창): {p,q,h,only(조각)}
// near: 이미 서 있는 것들. 제 모양을 지키고 P 만 깎인다
const run=(P,{rank=()=>5,voids=[],near=[],eps=.002,min=.006,keep=.12}={})=>{for(const v of voids){v.q??=[0,0,0,1];for(const o of P)if(!o.gone&&(!v.only||v.only(o))&&depth(o,v)>eps){const[L,k]=carve(o,v,eps,min);if(!L.length||k<.03)o.gone=1;else put(o,L)}}
 if(near.length){const N=new Set(near),D=[];pairs([...near,...P.filter(o=>!o.gone)],(a,b)=>{if(N.has(a)!==N.has(b))D.push(N.has(a)?[a,b]:[b,a])});for(const[a,b]of D){if(b.gone||a.gone||depth(a,b)<=eps)continue;const[L,k]=carve(b,a,eps,min);if(!L.length||k<keep)b.gone=1;else put(b,L)}}
 const D=[];pairs(P.filter(o=>!o.gone),(a,b)=>D.push([a,b]));for(let[a,b]of D){if(a.gone||b.gone||depth(a,b)<=eps)continue;if(rank(a)<rank(b))[a,b]=[b,a];const[L,k]=carve(b,a,eps,min);if(!L.length||k<keep)b.gone=1;else put(b,L)}
 return P.filter(o=>!o.gone||(delete o.gone,0))};
// 남은 겹침: [[이름, 이름, 깊이 m, 자리], …] 깊은 것부터
const check=(P,eps=.004)=>{const R=[];pairs(P,(a,b)=>{const d=depth(a,b);if(d>eps)R.push([a.n,b.n,d,a.p.map((v,i)=>(v+b.p[i])/2)])});return R.sort((a,b)=>b[2]-a[2])};
// 비늘처럼 덮는 한 장: 길이 L, 겹침 o, 아래 끝 두께 T, 위 끝은 T×k. 아랫장 위에 얹히는 기울기와 높이를 낸다
const lap=(L,o,T,k=1,c=.006)=>{const th=T*k,b=(th+o*(T-th)/L+c)/(1-o/L);return{tilt:Math.atan2(b+T/2-th/2,L),e:(b+T/2+th/2)/2,t:T/2,k,top:b+T,at:v=>th+(b+T-th)*v/L,up:Math.atan2(b+T-th,L)}};
return{run,check,depth,carve,put,lap,solid}})();
