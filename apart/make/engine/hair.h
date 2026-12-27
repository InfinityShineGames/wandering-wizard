// 머리카락. 가닥을 하나씩 놓지 않고 「결이 어디로 흐르는가」에서 계산한다
// 결은 축 하나로 정한다: 축을 둘러싼 각이 가닥 사이의 자리(across), 축에서 멀어지는 쪽이 가닥을 따라가는 방향이다
//   축이 좌우(x)면 가르마에서 양옆으로 내려오고, 위(y)면 가마에서 사방으로 퍼지고, 뒤(-z)면 이마에서 뒤로 넘어가고, 올림머리면 묶은 자리로 모인다
// 두께는 머리선에서 0으로 시작해 살갗 밑에서 올라온다(경계에 턱이 없다). 뭉치마다 높이 · 길이 · 밝기가 달라 끝이 저절로 갈라진다
#pragma once
#include "face.h"
struct Hair{int m=0;V axis=V(1,0,0);F part=0;      // 재질, 결의 축, 가르마 자리(x). 9면 가르마 없음
 F line=.105f,vol=.016f,lift=0;                    // 이마 머리선 높이, 부피, 앞머리를 세운 높이
 F bang=9,slope=0;                                 // 앞머리 끝 높이(9면 없음), 좌우 기울기
 F len=.05f,open=.95f,flare=0,back=0;              // 귀 아래로 내려온 길이(.12부터 늘어진다), 얼굴 앞을 여는 각, 끝이 벌어지는 정도, 등에 걸쳐 뒤로 밀리는 거리
 F wave=0,curl=0;                                  // 물결, 곱슬(0~1)
 int clumps=26;F bald=9;                           // 둘레의 뭉치 수, 이 높이 위로는 머리가 없다
 bool bun=false;V bunAt=V(0,.215,-.10);F bunR=.066f;int beard=0;F beardLen=0;};
struct Strand{F h,t,tip,rnd;};// 뭉치의 높이(0~1), 명암, 끝까지의 비율(뭉치 가운데 0, 가장자리 1), 뭉치마다 다른 수
Strand strand(F a,F v,int n,F wave,int seed){// a 둘레 각, v 가닥을 따라간 거리
 F u=a/(2*PI)*n;u+=.55f*(vn(V(u*.45f,seed*3.1f,v*2.5f))-.5f)*2+wave*.60f*sinf(v*25+7*vn(V(u*.35f,v*2.2f,seed)))*(.4f+.9f*vn(V(u*.5f,v*4+9,seed)));
 F c=floorf(u),f=u-c,r=h3((int)c,seed,11);F w=fabsf(2*f-1);F big=1-powf(w,2.2f);
 F u2=u*3.3f+r*5+.6f*vn(V(u,v*7,seed));F f2=u2-floorf(u2),r2=h3((int)floorf(u2),seed,23);F small=1-powf(fabsf(2*f2-1),1.8f);
 return{big*(.62f+.38f*r)*.78f+small*.22f,(big-.60f)*1.5f+(small-.5f)*(.7f+.5f*r2)+(r-.5f)*1.1f,w,r};}
F angleAbout(V q,V ax,V c){ax=nor(ax);V up=fabsf(ax.y)>.8f?V(0,0,1):V(0,1,0);V r=nor(V(up.y*ax.z-up.z*ax.y,up.z*ax.x-up.x*ax.z,up.x*ax.y-up.y*ax.x)),s=V(ax.y*r.z-ax.z*r.y,ax.z*r.x-ax.x*r.z,ax.x*r.y-ax.y*r.x);V p=q-c;return atan2f(dot(p,r),dot(p,s));}
// q는 머리 가운데가 원점. skin은 그 자리에서 살갗까지의 거리(머리 · 목)
H hairAt(V q,const Hair&h,const Face&f,function<F(V)>skin,F gray=0){V a=q;a.x=fabsf(q.x);const V C(0,.02f,-.02f);bool lng=h.len>.12f;
 F sc=ell(q-V(0,.035,-.018),{.1365f,.170,.166});F low=ss(.03,-.05,q.y);F sk=low>0?mix(sc,skin(q),low):sc;H o{9,h.m,0};
 // 결: 정수리 쪽은 축을 따르고, 늘어진 곳은 아래로 흐른다
 F side=q.x<h.part&&h.part<8?1:0;F down=ss(.06,-.08,q.y)*(lng?1:.5f);F A=angleAbout(q,h.axis,C),D=atan2f(q.x,q.z-C.z);F v=len(q-C-nor(h.axis)*dot(q-C,nor(h.axis)));v=mix(v+fabsf(q.x)*.5f,-q.y,down);
 // 축이 x면 A가 좌우에서 같으므로 좌우를 다른 씨로 나눈다
 bool xax=fabsf(h.axis.x)>.7f;F across=xax?mix(A,fabsf(D)-1.2f,down*.8f):mix(A,D,down*.8f*(fabsf(h.axis.y)>.7f?1:.6f));Strand S=strand(across,v,h.clumps,h.wave,xax?(q.x<h.part?1:2):3);
 F lump=0;if(h.curl>0){F c1=1-cl(cracks(q+V(3,1,2),.034f)/.017f),c2=vn(q*95.f);lump=h.curl*((1-c1)*.8f+.35f*c2);S.h=mix(S.h,(1-c1)*.7f+c2*.3f,h.curl);S.t=mix(S.t,(.5f-c1)*2.2f+(c2-.5f)*1.4f,h.curl);}
 // 머리가 난 자리: 이마 선, 귀, 목덜미
 F fr=ell(V(q.x,q.y-h.line+.200f,q.z-.150f),{.128f+.010f*f.old,.200,.200});F in=fr;
 F nape=lng?-.12f:mix(-.050f,-.125f,ss(-.02,-.10,q.z))-(h.len-.05f);in=min(in,q.y-nape);if(!lng)in=min(in,ell(a-V(.150,-.030,-.040),{.034,.050,.040}));if(h.bald<8)in=min(in,min(h.bald+.45f*(-q.z-.09f)-q.y,-.048f-q.z));
 in+=.016f*(S.h-.5f);
 F grow=ss(-.002,.050,in);F th=h.vol*(1+.45f*ss(.05,.19,q.y))+h.lift*ss(.06,.16,q.y)*ss(.0,.13,q.z);F off=-.012f+(th+.012f)*grow+(.0125f+.006f*h.vol/.016f*.5f)*(S.h-.35f)*grow+lump*.010f*grow;
 if(h.part<8&&xax)off-=.010f*ss(.011,.002,fabsf(q.x-h.part-.006f*sinf(q.z*30)))*ss(-.05,.02,q.z)*ss(.10,.14,q.y);
 F shine=1.7f*expf(-powf((q.y-.128f+.030f*(S.rnd-.5f))/.020f,2))*(1-h.curl);
 o={max((sk-off)*.8f,-in-.030f),h.m,S.t*.85f+shine-.9f*(1-grow)};
 // 앞머리: 이마를 덮고 뭉치마다 다른 높이에서 끝난다
 if(h.bang<8){Strand B=strand(atan2f(q.x-h.part*(h.part<8),q.z+.06f)+(h.slope!=0?q.y*h.slope*9:0),.2f-q.y,h.clumps+6,h.wave*.6f,5);F hem=h.bang+h.slope*q.x+.030f*powf(B.tip,1.6f)+.026f*(B.rnd-.3f)-.05f*ss(.075,.125,fabsf(q.x));F bd=sc-.006f-h.vol*.55f*ss(h.bang,.13f,q.y)-.011f*(B.h-.2f);bd=max(bd,max(hem-q.y,-.02f-q.z));bd=max(bd,q.y-.165f);o=U(o,{bd*.75f,h.m,B.t*.9f+1.4f*expf(-powf((q.y-.120f+.03f*(B.rnd-.5f))/.018f,2))});}
 // 늘어진 머리: 어깨로 떨어지는 막. 끝은 뭉치마다 갈라진다
 if(lng&&q.y<.09f){F k=cl((.05f-q.y)/(h.len+.05f));F rx=.150f+h.vol*.9f+.012f*sinf(cl(k*1.3f)*PI)+h.flare*.060f*k*k-.030f*(1-h.flare)*k*k,rz=.150f+h.vol*.8f+.010f*k+h.flare*.03f*k;F zc=-.030f-.030f*k-h.back*ss(.10f,.55f,k)*ss(1.1f,2.1f,fabsf(D));F R=sqrtf(q.x*q.x/(rx*rx)+(q.z-zc)*(q.z-zc)/(rz*rz));F D2=(R-1)*min(rx,rz);
  F an=fabsf(atan2f(q.x,q.z-zc));Strand E=strand(D,-q.y,h.clumps,h.wave,7);if(h.curl>0){E.h=S.h;E.t=S.t;}F hem=-h.len+.060f*powf(E.tip,1.7f)+.070f*(E.rnd-.35f)+.02f*(h.curl);F thin=.034f-.016f*k;F dd=D2-.016f*(E.h-.35f)-lump*.012f+.010f*ss(hem+.10f,hem,q.y);
  dd=max(dd,-(D2+thin));dd=max(dd,hem-q.y);dd=max(dd,(h.open-.10f*(E.h-.5f)-.18f*sinf(k*PI)-an)*rx*.8f);dd=max(dd,q.y-.07f);
  F sh=1.1f*expf(-powf((q.y+.12f+.05f*(E.rnd-.5f))/.030f,2))*(1-h.curl);o.d=smin(o.d,dd*.75f,.012f)<dd*.75f-.004f&&o.d<dd*.75f?o.d:o.d;H e{dd*.75f,h.m,E.t*.95f+sh-.5f*(D2<-thin*.6f)+.5f*ss(.6,1,k),ss(-.05,-.40,q.y)*.6f};o=U(o,e);}
 // 묶은 머리: 결이 모이는 자리에 감긴 뭉치
 if(h.bun){V c=q-h.bunAt;F r=h.bunR;V ax=nor(h.bunAt-C);F y=dot(c,ax);V fl=c-ax*y;F rr=len(fl);F th2=angleAbout(q,ax,h.bunAt);F sp=th2/(2*PI)*3+rr/r*2.2f+y/r*1.2f;F s=sp*2-floorf(sp*2),w=1-powf(fabsf(2*s-1),2);F fine=sinf(sp*46);F d=ell({rr,y,0},{r,r*.80f,r})-.008f*w-.0018f*fine;o=U(o,{d*.8f,h.m,(w-.5f)*1.8f+fine*.5f+(y>r*.4f?.6f:0)});F nk=len(fl)-r*.62f-.004f*sinf(th2*14);o=U(o,{max(nk,fabsf(y+r*.70f)-.014f)*.8f,GOLD,.2f});}
 // 수염: 살갗에서 자라 아래로 흐른다. 입술과 볼 위는 비운다
 if(h.beard&&q.z>-.05f){F y=q.y<.005f?.005f+(q.y-.005f)/f.lower:q.y,x=a.x;F fd=skin(q);F lt=-.1172f+.019f*f.lipF+.003f,lb=-.1172f-.020f*f.lipF-.001f;Strand M=strand(q.x*22+(q.x>0?1:-1)*(q.y+.09f)*16,x,20,0,9),B=strand(q.x*17,-q.y,24,h.wave,13);
  F tp=-.074f-.22f*x-.006f*M.tip,bt=lt-.0035f-.34f*x+max(0.f,x-.030f)*.5f;F im=min(min(tp-y,y-bt),f.lipW*1.42f-x)+.004f*(M.h-.5f);if(q.z>0)o=U(o,{(fd+.004f-.0155f*ss(-.001,.010,im)-.004f*M.h*ss(0,.008,im))*.8f,h.m,M.t*.9f+.2f});
  if(h.beard>1){F top=h.beard==3?mix(lb,-.030f,ss(.040,.108,x)):mix(lb-.007f,-.080f,ss(.038,.110,x));F ib=top-y+.010f*(B.h-.5f);F ln=(h.beard==3?.026f:.011f)*ss(-.075,-.155,y);F bd=fd+.005f-(.014f+ln+.009f*B.h)*ss(-.002,.022,ib);F wj=mix(f.T[4][1],f.T[7][1],ss(-.12,-.05,y))+.014f;bd=max(bd,x-wj*mix(.50f,.97f,ss(-.205,-.085,y)));
   F hem=-.190f*f.lower-h.beardLen*(1-powf(cl(x/.085f),1.6f))+.035f*powf(B.tip,1.5f)+.028f*(B.rnd-.5f);if(h.beardLen>.02f){F k=cl((-.12f-q.y)/(h.beardLen+.08f));F bw=.074f*(1-.55f*k*k),bz=.105f-.030f*k;F b2=ell({q.x,0,q.z-bz},{bw,1,.034f-.010f*k})-.010f*(B.h-.4f);b2=max(b2,max(hem-q.y,q.y+.125f*f.lower+.02f));bd=smin(bd,b2,.012f);}
   bd=max(bd,hem-q.y);o=U(o,{bd*.7f,h.m,B.t*.95f+.1f+.5f*ss(-.16,-.30,q.y)});}}
 return o;}
