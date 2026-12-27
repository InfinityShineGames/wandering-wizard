const MATS={32:{base:'b0402c'},33:{base:'d8693e'},34:{base:'7c2a26'},35:{base:'d99a78'},36:{base:'cf7a62'},37:{base:'8c3638'},38:{base:'a05a4c'},39:{base:'6f93b8'},40:{base:'5a2c34'},41:{base:'a04a3a'},42:{base:'d8c08c'},43:{base:'3a3038'},44:{base:'d08a54'},45:{base:'8a4a34'},46:{base:'b08a7c'},47:{base:'c8a284'},48:{base:'8c7480'},49:{ramp:'141420 1b1a28 232130 2c293a 383446 484256 5e566a 7a7084',soft:1,ground:1},50:{base:'b89478'},52:{base:'a89c8c'},53:{base:'5c8048',soft:1},54:{base:'86a050',soft:1},55:{base:'9c3a30',soft:1},56:{base:'6a3a34'},57:{base:'5878a0'},58:{base:'ece6da'},59:{base:'f4ead0'},60:{ramp:'4a3438 6c4c44 94705a b89674 d4b892 e8d4b2 f6e8d0 fffaf0'},51:{ramp:'0c3a3c 125c58 1c8478 32ac98 58ccb4 8ae4cc bcf4e2 e6fff6',glow:1},61:{base:'b89868'},62:{base:'c8ac68',soft:1},63:{base:'6c7ca0'}};
const KEYL=[[.07,.075,.20],[.12,.14,.32],[.22,.25,.45],[.40,.44,.60],[.68,.69,.72],[1.0,.95,.82],[1.26,1.18,.95],[1.6,1.5,1.24]];
const KEYN=[[.018,.022,.075],[.035,.045,.14],[.06,.08,.22],[.105,.14,.33],[.18,.235,.45],[.29,.37,.60],[.46,.57,.80],[.74,.90,1.10]];
const STAGE={pointer:false,reflect:.12,minS:8,maxS:900,px:560,times:[{key:KEYL,lamp:0,sun:[-.42,.80,.43],cloud:0,I:1.02,A:.30,fog:[0,0,0,0]},{key:KEYN,lamp:1,sun:[-.30,.78,.55],cloud:0,I:.86,A:.24,fog:[0,0,0,0]}],glsl:`float stageR(){return 400.;}float stageRim(float a){return 0.;}bool stageSide(float a,float y,inout float m,inout float t,inout vec3 n){return false;}vec3 stageSky(vec2 p0,float b0){return vec3(.08,.11,.18);}void stageFloor(vec2 w,inout float m,inout float t,inout vec3 n){m=49.;t=-1.;}`};
// ---- 한 장씩 얹는 것: 빠진 가시, 이빨, 발톱 껍질, 털, 잎, 마른 풀, 벌레. [이름, 삼각형들]
const FLOOR=-1.06,seed=s=>()=>((s=Math.imul(s^s>>>15,2246822519)^Math.imul(s^s>>>13,3266489917))>>>0)/4294967296;
const topY=x=>{const u=Math.min(1,Math.max(0,(x-1.2)/1.5));return 3.0-.80*u*u*(3-2*u)};
const LEAVES=()=>{const out={},add=(a,b,s)=>a.map((v,i)=>v+b[i]*s),sub=(a,b)=>a.map((v,i)=>v-b[i]),cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 let keep=null;const tri=(T,p,m,t)=>{if(keep&&p.some(keep))return;let n=nrm(cr(sub(p[1],p[0]),sub(p[2],p[0])));if(n[1]<0)n=n.map(v=>-v);T.push([p,nrm([n[0]*.6,n[1]+.5,n[2]*.6+.2]),m,t,[0,0,0]])};
 // 휘어진 가는 잎: a 에서 방향 d 로 길이 l, 폭 w, 끝이 휘는 만큼 u
 const blade=(T,a,d,l,w,u,m,t)=>{d=nrm(d);const s=nrm(cr(d,[.13,1,.21])),b=add(add(a,d,l*.5),[0,1,0],u*.5),c=add(add(a,d,l),[0,1,0],-u*.4),L=add(a,s,w),R=add(a,s,-w),L2=add(b,s,w*.8),R2=add(b,s,-w*.8);tri(T,[L,R,L2],m,[t-1,t-1,t]);tri(T,[R,R2,L2],m,[t-1,t,t]);tri(T,[L2,R2,c],m,[t,t,t+1])};
 const leaf=(T,a,ang,s,tl,m,t)=>{const u=[Math.cos(ang),tl,Math.sin(ang)],v=[-Math.sin(ang),tl*.4,Math.cos(ang)],h=add(a,[0,1,0],s*.14);tri(T,[add(a,u,-s),add(h,v,s*.5),add(a,u,s*1.1)],m,[t-.4,t+.3,t+.6]);tri(T,[add(a,u,-s),add(h,v,-s*.5),add(a,u,s*1.1)],m,[t-.8,t-.4,t])};
 // 가시: 속이 찬 가는 원뿔. a 에서 d 로 l 만큼, 끝이 검다
 const cone=(T,a,d,l,r,m)=>{d=nrm(d);const s=nrm(cr(d,[.13,1,.21])),u=cr(d,s),N=5,ring=(k,q)=>[...Array(N)].map((_,i)=>{const t=i*6.283/N;return add(add(add(a,d,l*k),s,Math.cos(t)*q),u,Math.sin(t)*q)}),A=ring(0,r*.7),B=ring(.3,r),C=ring(.74,r*.5),tip=add(a,d,l);for(let i=0;i<N;i++){const j=(i+1)%N,t=i<2?.8:-.5;tri(T,[A[i],A[j],B[i]],m,[t,t,t]);tri(T,[A[j],B[j],B[i]],m,[t,t,t]);tri(T,[B[i],B[j],C[i]],m,[t,t,t]);tri(T,[B[j],C[j],C[i]],m,[t,t,t]);tri(T,[C[i],C[j],tip],14,[-1,-1,-1])}};
 const R=seed(7),rr=(a,b)=>a+(b-a)*R();
 {const T=out.stings=[];// 바닥에 떨어진 것
  for(const[x,z,a,l]of[[-2.55,-.30,.4,.29],[-1.98,.34,2.7,.27],[.62,.02,1.2,.30],[1.55,-.10,.25,.26],[-2.85,-1.1,1.9,.24]])cone(T,[x,.018,z],[Math.cos(a),.0,Math.sin(a)],l,.012,42);
  // 뒷벽과 입구 쪽 벽, 뿌리에 박힌 것: 방 안에서 바깥을 보고 쏜 방향
  for(const[x,y,z,d]of STUCK)cone(T,[x-d[0]*.21,y-d[1]*.21,z-d[2]*.21],d,.30,.013,42)}
 {const T=out.teeth=[];const tooth=(x,z,a,s)=>{const c=Math.cos(a),q=Math.sin(a),h=s*.32,P=[[x-c*s*.5,.006,z-q*s*.5],[x+c*s*.5,.006,z+q*s*.5],[x-q*s*1.1,.006+h*.3,z+c*s*1.1]],m=[x-q*s*.35,.006+h,z+c*s*.35];for(let i=0;i<3;i++)tri(T,[P[i],P[(i+1)%3],m],59,[i?.4:1.2,i?.4:1.2,1.4])};
  for(let i=0;i<34;i++)tooth(-.25+rr(-1,1)*rr(.1,.75),.18+rr(-.26,.22),rr(0,6.28),rr(.024,.040));for(let i=0;i<9;i++)tooth(rr(.5,2.4),-.5+rr(-.3,.5),rr(0,6.28),rr(.020,.034))}
 {const T=out.sheaths=[];for(let i=0;i<16;i++){const a=rr(0,6.28);blade(T,[3.12+rr(-.02,.28),.018,-1.18+rr(-.14,.22)],[Math.cos(a),.06,Math.sin(a)],rr(.040,.062),.0085,.014,43,rr(0,1.6))}}
 {const T=out.hair=[];// 누운 자리와 옆구리가 스친 벽에 남은 붉은 털
  for(let i=0;i<230;i++){const a=rr(0,6.283),r=rr(.70,1.08);blade(T,[-1.02+Math.cos(a)*r*1.22,.008,-.80+Math.sin(a)*r*.66],[rr(-1,1),rr(0,.12),rr(-1,1)],rr(.03,.09),.0034,.008,R()<.8?55:33,rr(-1,1.4))}
  for(let i=0;i<60;i++)blade(T,[rr(.75,2.6),.016,-.55+rr(-.5,.5)],[rr(-1,1),rr(0,.1),rr(-.6,.6)],rr(.03,.08),.0034,.008,55,rr(-1,1))}
 {const T=out.fig=[];for(const[cx,cy,cz,r,n]of[[2.72,4.74,-1.78,.52,150],[1.08,4.82,-2.0,.50,140],[2.0,5.02,-1.48,.54,150],[2.15,4.42,-1.92,.42,90],[1.55,4.55,-2.05,.44,100],[2.95,4.42,-1.6,.34,70]])for(let i=0;i<n;i++){const a=rr(0,6.283),h=rr(-1,1),q=Math.sqrt(1-h*h),k=r*Math.cbrt(rr(.25,1)),c=[cx+Math.cos(a)*q*k,cy+h*k*.72,cz+Math.sin(a)*q*k];leaf(T,c,rr(0,6.283),rr(.050,.082),rr(-.7,.1),R()<.62?53:54,h*1.3+rr(-.6,.6))}
  // 바위 위와 턱에 떨어진 마른 잎
  for(let i=0;i<46;i++)leaf(T,[rr(2.75,3.95),.022,rr(-1.9,.2)],rr(0,6.283),rr(.032,.052),0,R()<.6?62:54,rr(-1,.8))}
 {const T=out.grass=[];const tuft=(x,y,z,n,l)=>{for(let i=0;i<n;i++)blade(T,[x+rr(-.05,.05),y-.05,z+rr(-.05,.05)],[rr(-.55,.55),1,rr(-.5,.5)],rr(.5,1)*l,.0072,rr(-.05,.01),62,rr(-1.4,1.2))};
  for(let i=0;i<78;i++){const x=rr(-3.3,2.5),z=rr(-2.9,-1.95),y=topY(x);if(y*.588+z*.809>.30)continue;tuft(x,y,z,13,rr(.18,.38))}for(const[x,z]of[[3.9,-1.1],[4.1,-.5],[3.75,-2.2],[4.2,-1.8],[4.15,.25],[3.4,-2.5]])tuft(x,.02,z,20,rr(.22,.36))}
 {const T=out.bugs=[];// 덩이에 붙은 나방 애벌레 집과 딱정벌레
  for(const[x,z]of PELLETS)for(let i=0;i<4;i++){const a=rr(0,6.283),q=rr(.03,.13),c=[x+Math.cos(a)*q,q<.06?.082:.010,z+Math.sin(a)*q*.8];if(i%2)blade(T,c,[Math.cos(a*3),.05,Math.sin(a*3)],.022,.0050,.004,58,.2);else cone(T,c,[Math.cos(a*2),0,Math.sin(a*2)],.018,.0062,43)}}
 return out};
const PELLETS=[[-2.62,-.10],[-2.42,.10],[-2.36,-.28],[-2.78,-.42],[-2.12,-.10]],STUCK=[[.35,1.18,-1.66,[.35,.05,-.94]],[.78,.98,-1.22,[.62,-.05,-.78]],[2.60,.98,-1.18,[.86,.02,-.5]],[-.05,.42,-2.50,[.25,.05,-.97]]];
