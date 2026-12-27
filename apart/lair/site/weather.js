// 세월: 새것처럼 보이지 않게 한다. 무늬를 고르지 않고 몇 해 됐나 · 비를 맞나 · 볕이 드나 · 연기가 닿나에서 조각마다 값을 낸다
// 값 wx=[바램 0~1, 젖음 0~1, 그을음 0~1, 흙탕이 튀는 땅 높이(-99 없음)]. 셰이더의 aging이 이 값을 읽는다
// 재질의 old: 바래면 되는 재질 번호, fade: 바래는 데 걸리는 해
const weathering=(E,M)=>{const W={};const fade=m=>M[m%100]?.fade||12;
W.tone=(m,y,life=60)=>cl(.8*(1-Math.exp(-y/fade(m)))+.2*Math.min(1,y/life));
// 지은 것 한 채. years(o) 그 조각의 나이, life 지붕이 버티는 해, eave 처마 끝 높이, ov 처마 길이, chim 연기 나오는 곳, wind 연기가 가는 쪽, shade·spray(x,y,z) 그늘과 물보라 0~1, sills 창 자리, c 가운데
W.build=(P,{years,life=60,eave=1e9,ov=.4,chim,wind=[-.8,-.6],shade=()=>0,spray=()=>0,sills=[],c})=>{for(const o of P){const[x,y,z]=o.p,n=qrot(o.q,[0,1,0]),yr=typeof years==='function'?years(o):years,sp=spray(x,y,z);/* 비스듬한 비는 처마 길이만큼 아래부터 벽에 닿는다 */const rain=o.roof||o.out?1:cl((eave-y-ov*.8)/1.1,0,1),north=cl(-n[2]*1.2);let s=0;if(chim){const dx=x-chim[0],dz=z-chim[2],al=dx*wind[0]+dz*wind[1],ac=Math.abs(dx*wind[1]-dz*wind[0]);s=.75*Math.exp(-Math.hypot(dx,dz)/.7)+(al>0?.45*Math.exp(-ac/.45-al/2.2):0);if(y<chim[1]-3||!o.roof)s*=.15}
const run=!o.roof&&sills.some(w=>w[1]>y&&Math.hypot(w[0]-x,w[2]-z)<.45)?1:0;/* 창턱에서 흘러내린 자리 */
o.wx=[cl(W.tone(o.m,yr,life)*(.45+.55*rain)+run*.22),cl((.12+.35*Math.min(1,yr/life)+.35*north+.4*shade(x,z)+.75*sp)*rain+run*.10),cl(s),E.h(x,z)];o.wc=c||[x,z]}};
// 모델로 된 물건
W.prop=(p,yr,{wet=.1,soot=0,life=40,m=30}={})=>{p.wx=[W.tone(m,yr,life),wet,soot,E.h(p.x,p.z)]};
// 처진 정도: 서까래 사이가 내려앉고 가운데가 더 내려앉는다. S 자리(들보가 받치는 곳), u 위치, k 낡음 0~1
W.sag=(S,u,half,k)=>{let i=0;while(i<S.length-2&&u>S[i+1])i++;const t=cl((u-S[i])/(S[i+1]-S[i])),l=S[i+1]-S[i];return k*(.035*l*4*t*(1-t)+.075*Math.max(0,1-(u/half)**2))};
return W};
