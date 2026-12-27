#include "face.h"
// 만티코어의 둥지. 사암 바위그늘을 잘라 본 것. x 입구 쪽, y 위, z 보는 쪽. 바닥이 y=0
enum{CIN=32,CINL,MANE,FACE_,BLU,LIP_,LID_,IRIS_,CHIT,CHITL,SPINE_,CLAW_,CUBM,SPOT,SA,SB,SC,FLOORM,DUST,POL,FIGB,LEAF1,LEAF2,HAIRR,PELL,CLOTH,CHALK,TOOTH,SHED,ROPE,GRASS,MANM};
F cut(V p){return p.y*.588f+p.z*.809f-.42f;}
F top(F x,F z){return 3.02f-.80f*ss(1.2f,2.7f,x)+.16f*(vn(V(x*1.3f,2,z*1.3f))-.5f)+.05f*(vn(V(x*5,4,z*5))-.5f);}
F cave(V p){F X=fabsf(p.x+1.0f)/2.15f,Z=fabsf(p.z+.9f)/1.75f,k=powf(powf(X,2.4f)+powf(Z,2.4f),1/2.4f);F d=(k-1)*1.75f*.85f;/* 무른 층 가운데가 더 파였다 */d+=.16f*ss(1.0f,2.0f,p.y)+.10f*ss(.45f,.0f,p.y)-.07f;F c=2.05f-.30f*k*k*k;return smax(d,p.y-c,.18f);}
F pass(V p){F z=p.z+.55f+.07f*sinf(p.x*2.2f);F d=smax(fabsf(z)-.62f,p.y-1.35f,.30f);return max(d,max(.5f-p.x,p.x-3.4f));}
F air(V p){F a=smin(cave(p),pass(p),.16f)-.10f*(fbm(p*2.1f)-.46f)-.025f*(vn(p*8)-.5f);return max(a,-p.y-.012f*(vn(V(p.x*6,1,p.z*6))-.5f));}
F clip(V p){return max(cut(p),max(max(-3.45f-p.x,p.x-4.55f),max(max(-3.0f-p.z,p.z-1.35f),-1.05f-p.y)));}
const F PR[9][3]={{3.75,-.35,-1.5},{3.45,-.72,-1.62},{3.05,-.34,-1.55},{2.70,-.76,-1.6},{2.28,-.40,-1.5},{1.95,-.74,-1.6},{1.52,-.36,-1.55},{1.18,-.70,-1.45},{.72,-.42,-1.4}};
F pug(V p,int i){V q=ry(p-V(PR[i][0],0,PR[i][1]),PR[i][2]);F d=len({q.x/.050f,0,(q.z+.022f)/.042f})-1;for(int k=0;k<4;k++){F t=(k-1.5f)*.036f;d=min(d,len({(q.x-t)/.018f,0,(q.z-.052f+.010f*fabsf(k-1.5f))/.024f})-1);}return d;}
H block(V p){F A=air(p),edge=.10f*(fbm(V(p.y*2.2f,p.z*1.6f,3))-.46f)+.05f*(vn(V(p.y*7,p.z*3,1))-.5f);F main=smax(p.x-(2.72f+edge+.10f*sinf(p.y*3)),(p.y-top(p.x,p.z))*.85f,.12f),base=smax(p.y-.010f*(vn(p*5)-.5f),p.x-(4.10f+.35f*(vn(V(1,p.y*1.4f,p.z*1.6f))-.5f)+edge),.06f);F d=min(main,base);H o;
 // 층: 굳은 층과 무른 층이 번갈아 쌓였다. 살짝 기울었다
 F y=p.y-.035f*p.x+.05f*(vn(V(p.x*.9f,0,p.z*.9f))-.5f)+.018f*(vn(p*6)-.5f);int m;F t=(fbm(p*7)-.47f)*2.4f,lam=sinf(y*46+2*vn(V(p.x*.6f,y*3,p.z*.6f)));static const F B[7]={-.72f,-.42f,-.10f,.62f,1.30f,2.08f,2.55f};int b=0;while(b<7&&y>B[b])b++;static const int M[8]={SC,SA,SC,SB,SA,SB,SC,SA};m=M[b];t+=lam*(b>=3&&b<=5?.75f:.35f);F gr=9;for(F e:B)gr=min(gr,fabsf(y-e));if(gr<.018f)t-=1.6f;
 F r=max(d,-A);bool face=cut(p)>-.02f;if(!face){r+=.022f*ss(.030f,.0f,gr);r+=.012f*ss(.4f,1.f,lam)*(b>=3&&b<=5);}
 bool in=A<.09f&&A>-.09f&&!face,fl=p.y<.05f&&(A<.06f||(p.x>2.5f&&p.x<4.0f))&&!face&&p.y>-.08f;
 if(fl){m=DUST;t=(fbm(V(p.x*9,1,p.z*9))-.47f)*2.2f;F dx=p.x+2.05f,dz=p.z+.95f,R=hypotf(dx,dz),an=atan2f(dz,dx);
  // 꼬리가 쓸고 간 활 모양 자국
  if(p.x<.6f&&R>.55f&&R<1.75f&&an>.25f&&an<2.4f){F s=sinf(R*34+1.5f*vn(V(p.x*2,0,p.z*2)));t+=s*.95f;r+=.006f*s;}
  F bd=len({(p.x+1.02f)/1.22f,0,(p.z+.80f)/.66f});if(bd<1+.10f*(vn(V(p.x*5,0,p.z*5))-.5f)){F k=ss(1.05f,.80f,bd);t=mix(t,(vn(V(p.x*4,0,p.z*14))-.5f)*1.0f-1.3f,k);r+=.030f*max(0.f,1-bd*bd);}
  if(p.x>.2f&&p.x<2.9f){F z=p.z+.55f+.07f*sinf(p.x*2.2f);if(fabsf(z+.05f)<.17f+.05f*vn(V(p.x*4,0,2)))t-=1.0f+.5f*sinf(z*90);}/* 끌고 온 자국 */
  if(p.x>2.6f){F k=ss(.48f,.60f,fbm(V(p.x*2.6f,5,p.z*2.6f)));t=mix(t,(fbm(p*8)-.47f)*2-1.4f,k);r+=.010f*(1-k);}
  for(int i=0;i<9;i++){F q=pug(p,i);if(q<.2f){r+=.020f*ss(.2f,-.2f,q);t-=1.7f*ss(.2f,-.1f,q);}}}
 else if(in){t-=.2f;// 옆구리가 스치는 모서리는 닳고 기름이 배었다
  if(p.x>.45f&&p.x<2.9f&&p.y>.38f&&p.y<1.12f&&p.z<-.3f){F k=ss(.38f,.6f,p.y)*ss(1.12f,.9f,p.y);if(k>.35f+.5f*vn(p*5)){t=-1.5f+(vn(V(p.x*3,p.y*20,p.z*3))-.5f)*.9f;r-=.012f;}}
  }
 if(d>-.05f&&p.y>1.9f&&!face&&p.x<2.75f&&!in){t+=.5f;if(fbm(V(p.x*3,9,p.z*3))>.55f)t-=1.2f;}
 return{max(r,clip(p)),m,t};}
// 침 자국: 벽 겉에 붙은 가는 홈. 벽보다 촘촘한 칸으로 따로 뽑는다
H scrape(V p){H b=block(p);F dx=p.x+1.05f,dy=p.y+1.35f,R=hypotf(dx,dy),d=9;for(int i=0;i<5;i++){F Ri=1.60f+.090f*i+.02f*sinf(i*7.f)+.03f*sinf(dx*2+i),a=-.80f+.18f*((i*2)%4),e=.80f-.15f*((i*3)%5),w=.013f*ss(.0f,.20f,min(dx-a,e-dx))+.001f;d=min(d,max(fabsf(R-Ri)-w,max(a-dx,dx-e)));}return{max(d,max(b.d-.020f,-b.d-.02f)),SPINE_,-.6f+(vn(p*22)-.5f)*1.6f};}
// ---- 무화과나무: 바위 위에서 자라 뿌리가 처마를 타고 내려온다
F wob(V p){return .012f*(vn(p*9)-.5f);}
H fig(V p){F d=9,u=0;V T(1.72,2.72,-2.05);auto br=[&](V a,V b,V c,F r0,F r1){F k;F e=curve(p,a,b,c,r0,r1,&k);if(e<d+.05f)u=k;d=smin(d,e,.05f);};
 br(T+V(0,-.05,0),{1.66,3.4,-2.0},{1.95,4.05,-2.0},.24,.17);br({1.93,3.95,-2.0},{2.1,4.3,-1.95},{2.7,4.75,-1.8},.15,.05);br({1.9,3.9,-2.0},{1.6,4.4,-2.1},{1.1,4.8,-2.0},.14,.05);br({1.95,4.0,-2.0},{1.9,4.6,-1.7},{2.0,5.0,-1.5},.12,.04);
 br(T,{2.35,2.62,-1.85},{2.95,2.05,-1.50},.17,.12);br({2.95,2.08,-1.50},{3.10,1.2,-1.42},{3.06,-.02,-1.48},.125,.10);/* 발톱을 가는 굵은 뿌리 */
 br(T,{2.3,2.60,-2.2},{2.82,1.7,-2.25},.13,.07);br({2.82,1.72,-2.25},{2.90,.9,-2.2},{2.98,-.02,-2.45},.07,.05);br(T,{1.2,2.98,-1.9},{.55,3.02,-1.72},.12,.03);br(T,{1.3,3.0,-2.4},{.7,3.05,-2.7},.11,.03);br({2.6,2.35,-1.68},{2.86,2.0,-1.1},{2.84,1.62,-.86},.05,.016);br({2.86,2.0,-1.35},{2.96,1.7,-1.0},{2.88,1.45,-1.02},.03,.010);br({3.06,.35,-1.46},{3.2,.1,-1.3},{3.5,.012,-1.22},.06,.02);br({3.06,.3,-1.48},{3.25,.08,-1.7},{3.6,.012,-1.78},.05,.018);
 d+=.018f*(vn(V(p.x*9,p.y*3,p.z*9))-.5f);H o{d,FIGB,(vn(V(p.x*16,p.y*4,p.z*16))-.5f)*2.6f+.2f};
 if(p.y>.70f&&p.y<1.95f&&p.x>2.88f&&p.z<-1.2f&&p.z>-1.62f){F l=(p.x-3.05f)*.90f-(p.z+1.45f)*.44f,fr=(p.x-3.05f)*.44f+(p.z+1.45f)*.90f;if(fr>.02f){F k=0;for(int i=0;i<6;i++){F c=(i-2.5f)*.032f+.016f*sinf(p.y*2.4f+i),y0=.76f+.13f*((i*3)%5),y1=1.92f-.10f*((i*2)%4);if(p.y>y0&&p.y<y1)k=max(k,ss(.013f,.004f,fabsf(l-c)));}if(k>.3f){o.d+=.018f*k;if(k>.55f)o.m=SPINE_;o.t=1.6f*k;}}}
 return o;}
// ---- 어미. 배를 깔고 누워 고개를 들었다
const V HC(.80,1.00,.16),HF=nor(V(.40,.13,.90)),HS=nor(V(.914,0,-.406)),HU=nor(V(-.052,.99,-.12));
const V DM(0,-1,.1);
H beast(V p){F d=cap(p,{.44,.37,0},{-.12,.35,0},.265,.245);d=smin(d,cap(p,{-.12,.35,0},{-.66,.34,-.02},.245,.255),.08);d=smin(d,ell(p-V(.40,.44,.15),{.19,.26,.15}),.08);d=smin(d,ell(p-V(.40,.44,-.17),{.19,.26,.15}),.08);
 V sf(-1,-.25,0);auto L=[&](F e,V dir){if(e<d+.02f)sf=dir;d=smin(d,e,.06f);};L(ell(p-V(-.60,.30,.21),{.29,.29,.16}),V(.2,-1,0));L(ell(p-V(-.62,.30,-.24),{.28,.28,.15}),V(.2,-1,0));
 L(cap(p,{-.56,.10,.34},{-.20,.072,.41},.085,.064),V(1,0,.1));L(cap(p,{.36,.17,.25},{.70,.095,.29},.110,.080),V(1,-.2,0));L(cap(p,{.70,.09,.29},{.93,.070,.31},.078,.066),V(1,0,0));L(cap(p,{.36,.17,-.25},{.74,.095,-.17},.108,.078),V(1,-.2,0));L(cap(p,{.74,.09,-.17},{.98,.070,-.12},.076,.066),V(1,0,0));
 Fur f=fur(p,sf,.055,.020);H o{d-f.d,CIN,f.t*1.1f+.1f};if(p.y<.20f&&d>-.05f)o.t-=.3f;if(f.t>.9f&&p.y>.42f)o.m=CINL;
 // 발: 사자의 발
 auto paw=[&](V c,F a){V q=ry(p-c,a);F e=ell(q,{.070,.052,.085});for(int i=0;i<4;i++)e=smin(e,ell(q-V((i-1.5f)*.036f,-.012,.070f-.008f*fabsf(i-1.5f)),{.023,.030,.036}),.012);H w{max(e,-(q.y+c.y)),CIN,(q.y)*14+.5f};for(int i=0;i<4;i++){F l=len({(q.x-(i-1.f)*.036f+.018f*0),0,0});if(i<3&&l<.005f&&q.z>.055f)w.t-=2.2f;V b((i-1.5f)*.036f,-.020,.098f-.008f*fabsf(i-1.5f));w=U(w,{cap(q,b,b+V(0,-.020,.022),.008,.003),CLAW_,1});}o=U(o,w);};
 paw({.99,.055,.32},-1.45);paw({1.04,.055,-.11},-1.45);paw({-.12,.052,.42},-1.5);
 // 목과 갈기: 개처럼 텁수룩하다
 {F n=cap(p,{.46,.52,.0},{.72,.86,.08},.235,.175);n=smin(n,ell(p-(HC-HF*.10f+V(0,-.02,0)),{.255,.265,.235}),.08);n=smin(n,cap(p,{.74,.78,.16},{.70,.44,.20},.175,.135),.10);n=smin(n,ell(p-V(.44,.62,-.02),{.24,.16,.22}),.10);V a=p-HC;V dir=nor(V(a.x*.6f-.25f,-1.1f,a.z*.5f));Fur g=fur(p,dir,.085,.060);V h(dot(a,HS),dot(a,HU),dot(a,HF));F hole=ell(h-V(0,-.035,.16),{.118,.158,.16});H w{smax(n-g.d,-hole,.02),g.t>.75f?CINL:MANE,g.t*1.5f+.1f};o=U(o,w);}
 return{o.d*.8f,o.m,o.t};}
H bhead(V p){V a=p-HC,q(dot(a,HS),dot(a,HU),dot(a,HF));static Person P;static bool one=false;static Face fc;
 #pragma omp critical
 if(!one){P.age=44;P.male=.12f;P.bone=.6f;P.lash=.15f;P.eye=.45f;P.open=.25f;P.mouth=.9f;P.cheek=.5f;P.brow=.45f;P.noseH=.2f;P.tilt=.16f;P.smile=.5f;fc=derive(P,View{60,.12f},FMat{FACE_,BLU,LIP_,LID_,WHITE,IRIS_,LEATH,MANE});one=true;}
 H o=faceAt(q,fc);
 // 세 줄 이빨: 빗살처럼 맞물린다
 F X=fabsf(q.x),w=.074f;if(q.z>.05f&&X<w){F u=X/w,tp=-.103f+.016f*u*u,bt=-.158f+.052f*u*u;if(q.y<tp+.006f&&q.y>bt-.006f){if(q.y<tp&&q.y>bt){F v=(tp-q.y)/(tp-bt+1e-4f);o.d+=.006f;int r=v<.27f?0:v<.50f?1:v<.70f?2:v<.80f?3:4;F lo[5]={0,.27f,.50f,.70f,.80f},hi[5]={.27f,.50f,.70f,.80f,1.f};F k=(v-lo[r])/(hi[r]-lo[r]);F s=q.x/(r==4?.0125f:.0140f-.0012f*r)+(r&1?.5f:0);F fr=fabsf(s-floorf(s)-.5f)*2;bool tooth=r==3?false:r==4?fr<.25f+.75f*k:fr<1.12f-.85f*k;o.m=tooth?TOOTH:LIP_;o.t=tooth?1.6f-r*.7f-(k>.8f?.4f:0):-3.4f;}else{o.m=LIP_;o.t=-1.2f;}}}
 // 귀: 사람 귀보다 크고 털이 났다
 {V e=rz(V(X-.245f,q.y-.035f,q.z+.005f),-.38f);F E=smax(ell(e,{.034,.105,.066}),-ell(e-V(.004,.006,.040),{.022,.072,.040}),.010);Fur g=fur(p,HU*-1.f+HS*.2f,.030,.014);bool in=e.z>.004f&&fabsf(e.y-.006f)<.080f;o=U(o,{E-(in?0:g.d),in?FACE_:CINL,in?-.9f+e.y*8:g.t*1.2f});}
 // 이마를 덮는 앞머리
 {F c=ell(q-V(0,.050,-.030),{.168,.168,.178});F line=.088f-.030f*ss(.03f,.11f,X)-.05f*ss(.10f,.135f,X)+.012f*(vn(V(q.x*60,2,2))-.5f);Fur g=fur(p,HU*-1.f+HF*.5f,.050,.026);if(q.y>line||q.z<.045f)o=U(o,{c-g.d,g.t>.75f?CINL:MANE,g.t*1.5f});}
 return o;}
// ---- 꼬리: 전갈처럼 마디가 있다. s 0 뿌리 ~ 1 끝
struct Tl{V a,b,c,e;};
V bz(const Tl&T,F t){F u=1-t;return T.a*(u*u*u)+T.b*(3*u*u*t)+T.c*(3*u*t*t)+T.e*(t*t*t);}
H tailOf(V p,const Tl&T,F S_,int mode){// mode 0 산 꼬리 1 허물
 const int N=6;H o{9,CHIT,0};V prev=bz(T,0);for(int i=0;i<N;i++){V q=bz(T,(i+1)/(F)N);V c=(prev+q)*.5f,ax=nor(q-prev);F l=len(q-prev);F r=(.092f-.007f*i)*S_;V w=p-c;F y=dot(w,ax);V rd=w-ax*y;F R=len(rd);F prof=r*(.80f+.24f*powf(cl(.5f+y/l),.7f))*(1-.35f*ss(.36f,.52f,fabsf(y/l)));F e=max((R-prof)*.85f,fabsf(y)-l*.50f);
  V sd=nor(V(ax.z,0,-ax.x)+V(1e-4f,0,0)),up=nor(V(sd.y*ax.z-sd.z*ax.y,sd.z*ax.x-sd.x*ax.z,sd.x*ax.y-sd.y*ax.x));F ang=atan2f(dot(rd,up),dot(rd,sd));F ri=cosf(ang*4);e-=.006f*S_*ss(.6f,1.f,ri);
  H g{e,mode?SHED:(y/l>.28f?CHITL:CHIT),(ri>.7f?1.4f:-.2f)+(y/l)*1.6f+(vn(p*24)-.5f)*1.2f};if(mode){g.d=max(g.d,-(R-prof+.013f));if(vn(p*7+V(i,0,0))>.80f)g.d=max(g.d,.004f);}o=U(o,g);
  // 옆 가시: 한 자쯤. 쏜 자리는 짧은 것이 다시 자란다
  for(int s=-1;s<=1;s+=2)for(int k=0;k<3;k++){F gl=h3(i*3+k,s+3,5);F ln=mode?.022f:(gl<.30f?.05f:gl<.52f?.15f:.30f);V b=c+ax*(l*(k*.27f-.28f))+sd*(s*prof*.0f+s*r*.86f)+up*(.02f);V tipv=nor(sd*(F)s+ax*-.55f+up*.35f);V ee=b+tipv*(ln*S_);F t=cl(dot(p-b,ee-b)/dot(ee-b,ee-b));F dd=len(p-b-(ee-b)*t)-mix(.0135f,.0035f,t)*S_;o=U(o,{dd,mode?SHED:SPINE_,t>.72f&&!mode?-3.2f:1.6f-t*1.4f});}
  prev=q;}
 // 독주머니와 끝 침: 한 큐빗(46cm) 남짓
 V ax=nor(T.e-T.c);V c=T.e+ax*(.085f*S_);V w=p-c;F y=dot(w,ax);F R=len(w-ax*y);F e=(len({R/(.088f*S_),y/(.115f*S_),0})-1)*.085f*S_;V dn=nor(V(ax.x*.75f,ax.y-.75f,ax.z*.75f));F u;F st=curve(p,c+ax*(.07f*S_),c+ax*(.27f*S_)+V(0,.03f*S_,0),c+ax*(.36f*S_)+dn*(.20f*S_),.040f*S_,.0045f*S_,&u);
 if(mode)e=max(e,-(e+.013f));o=U(o,{e,mode?SHED:CHITL,(vn(p*20)-.5f)*2+.4f});o=U(o,{st,mode?SHED:CHIT,mode?.6f:.9f-u*3.6f});o.d*=.8f;return o;}
const Tl TA={{-.90,.36,-.04},{-1.55,.42,-.20},{-1.45,1.72,-.18},{-.72,1.50,.02}},TS={{-.75,.070,.10},{-.25,.070,-.30},{.35,.070,-.28},{.72,.062,.10}};
H tail(V p){return tailOf(p,TA,1,0);}H shed(V p){H o=tailOf(p,TS,.86f,1);o.d=max(o.d,-p.y);return o;}
// ---- 새끼: 얼룩이 있고 꼬리에 아직 침이 없다. 얼굴은 어린아이
Face kidF(){static Face f=[]{Person p;p.age=2.5f;p.fat=.5f;p.eye=.3f;p.lash=.1f;p.smile=.3f;return derive(p,View{44,.1f},FMat{FACE_,BLU,LIP_,LID_,WHITE,IRIS_,LEATH,MANE});}();return f;}
H cubSkin(V p,F d,V dir,F yb){Fur f=fur(p,dir,.030,.012);H o{d-f.d,CUBM,f.t*.9f+.3f};F s=vn(V(p.x*17,p.y*17,p.z*17)+V(3,1,7));if(s>.66f&&p.y>yb)o.m=SPOT,o.t=f.t*.7f;return o;}
H cubHead(V q,F s,H o){static const Face f=kidF();V k=q*(1/s);H h=faceAt(k,f);h.d*=s;Fur g=fur(q,{0,-1,.4},.028,.012);F X=fabsf(k.x);F c=ell(k-V(0,.050,-.030),{.176,.176,.186})*s;F line=.092f-.05f*ss(.05f,.13f,X);if(k.y>line||k.z<.03f)h=U(h,{c-g.d,vn(q*26)>.66f?SPOT:CUBM,g.t+.4f});V e(X-.160f,k.y-.045f,k.z+.02f);h=U(h,{smax(ell(e,{.030,.070,.050}),-ell(e-V(.018,.0,.014),{.018,.045,.032}),.01f)*s,CUBM,e.x>.01f?-1.f:.8f});F n=(ell(k-V(0,-.10,-.075),{.150,.145,.120}))*s;h=U(h,{n-g.d,CUBM,g.t});return U(o,h);}
H cubTail(V p,H o,V a,V b,V c){for(int i=0;i<5;i++){F t=(i+.5f)/5;V q=a*((1-t)*(1-t))+b*(2*t*(1-t))+c*(t*t);F r=.030f-.003f*i;o=U(o,{ell(p-q,{r,r,r*1.05f}),CHITL,(vn(p*50)-.5f)*2+.6f});}return U(o,{len(p-c)-.022f,CHITL,1.2f});}
H cubA(V p){V q(fabsf(p.x),p.y,p.z);F d=ell(p-V(0,.135,-.09),{.125,.135,.135});d=smin(d,cap(p,{0,.16,-.03},{0,.31,.04},.112,.080),.05);d=smin(d,cap(q,{.062,.23,.07},{.066,.035,.115},.040,.030),.03);d=smin(d,ell(q-V(.066,.026,.135),{.034,.026,.046}),.015);d=smin(d,ell(q-V(.115,.075,-.04),{.055,.080,.100}),.04);d=smin(d,ell(q-V(.120,.024,.055),{.032,.024,.052}),.02);H o=cubSkin(p,max(d,-p.y),{0,-1,-.1},.06);o=cubTail(p,o,{0,.07,-.20},{.10,.05,-.36},{.21,.13,-.27});V r=rx(rz(p-V(0,.455,.075),-.14f),.24f);return cubHead(r,.60f,o);}
H cubB(V p){V q(fabsf(p.x),p.y,p.z);F d=cap(p,{0,.135,-.24},{0,.105,.02},.118,.100);d=smin(d,ell(q-V(.10,.085,-.23),{.055,.090,.10}),.04);d=smin(d,cap(q,{.080,.075,.02},{.052,.032,.29},.042,.030),.03);d=smin(d,ell(q-V(.052,.026,.31),{.032,.026,.044}),.015);d=smin(d,ell(q-V(.125,.022,-.13),{.030,.022,.052}),.02);H o=cubSkin(p,max(d,-p.y),{0,-.3,-1},.05);o=cubTail(p,o,{0,.15,-.34},{-.02,.30,-.42},{-.12,.34,-.34});V r=rx(p-V(0,.265,.12),.30f);return cubHead(r,.60f,o);}
// ---- 게워 낸 덩이: 붉은 털과 천 조각이 엉기고 쇠붙이가 박혔다
H pellet(V p){F d=ell(p-V(0,.036,0),{.085,.040,.045});d+=.012f*(fbm(p*22)-.46f);Fur f=fur(p,{1,.2,.4},.018,.006);H o{d-f.d,PELL,f.t*1.2f+(vn(p*30)-.5f)*2};if(vn(p*17+V(5,0,0))>.70f)o.m=CLOTH,o.t=f.t;
 V r=rx(p-V(.030,.074,.012),.5f);F R=hypotf(r.x,r.y);o=U(o,{hypotf(R-.016f,r.z)-.0040f,GOLD,1.4f});V b=rz(p-V(-.040,.070,.016),.4f);o=U(o,{max(hypotf(b.x,b.z)-.012f,fabsf(b.y)-.003f),STEEL,1.f});return o;}
H pellet2(V p){F d=ell(p-V(0,.030,0),{.070,.034,.050});d+=.014f*(fbm(p*20+V(4,4,4))-.46f);Fur f=fur(p,{.6,.1,1},.018,.006);H o{d-f.d,PELL,f.t*1.2f+(vn(p*28)-.5f)*2-.4f};if(vn(p*15)>.74f)o.m=LEATH,o.t=f.t+1;V b=ry(p-V(.02,.062,0),.6f);F fr=max(box(b,{.022,.005,.017},.003),-box(b,{.014,.02,.010},.002));o=U(o,{fr,GOLD,.2f});return o;}
H chalk(V p){F d=9;static const F K[4][4]={{-.066,.021,.010,.026},{-.022,.024,-.006,.029},{.024,.022,.004,.027},{.064,.016,-.010,.018}};for(auto&k:K)d=smin(d,ell(p-V(k[0],k[1],k[2]),{k[3]*1.0f,k[3]*.86f,k[3]*.92f}),.005);d=smin(d,cap(p,{.066,.016,-.010},{.096,.012,.004},.014,.004),.008);d+=.006f*(vn(p*55)-.5f);return{max(d,-p.y),CHALK,(vn(p*38)-.5f)*3-.9f+p.y*22};}
// ---- 꼬리를 짓이길 돌과 밧줄
H stoneB(V p){F d=ell(p-V(0,.075,0),{.115,.078,.092})+.010f*(fbm(p*9)-.46f);return{d,SC,(fbm(p*14)-.47f)*3+(p.y>.11f?.6f:0)};}
H rope(V p){F u,u2;F d=curve(p,{2.35,2.62,-1.55},{2.66,2.62,-1.0},{2.835,1.9,-.62},.017,.017,&u);F e=curve(p,{2.835,1.92,-.62},{2.85,1.5,-.58},{2.83,1.20,-.56},.017,.016,&u2);d=min(d,e);H o{d,ROPE,sinf((p.y+p.x+p.z)*230)*1.6f};for(int i=0;i<7;i++){V b(2.83,1.21,-.56),q=b+V(.05f*sinf(i*2.4f),-.10f-.02f*(i%3),.05f*cosf(i*2.4f));o=U(o,{cap(p,b,q,.0060,.0035),ROPE,.8f});}F k=len(p-V(2.36,2.63,-1.56))-.045f;return U(o,{k,ROPE,sinf(p.x*150)});}
H man(V p){V q(fabsf(p.x),p.y,p.z);F d=ell(p-V(0,1.585,.01),{.078,.115,.095});d=smin(d,cap(p,{0,1.40,0},{0,1.50,0},.055,.050),.03);d=smin(d,ell(p-V(0,1.20,0),{.175,.24,.105}),.05);d=smin(d,ell(p-V(0,.95,0),{.155,.14,.105}),.06);d=smin(d,cap(q,{.0,1.36,0},{.18,1.355,0},.075,.062),.04);d=smin(d,cap(q,{.19,1.35,0},{.235,1.08,-.01},.052,.042),.03);d=smin(d,cap(q,{.235,1.08,-.01},{.245,.80,.05},.040,.034),.02);d=smin(d,cap(q,{.085,.90,0},{.095,.48,.01},.080,.058),.03);d=smin(d,cap(q,{.095,.48,.01},{.10,.08,-.01},.055,.040),.02);d=smin(d,cap(q,{.10,.045,-.03},{.105,.040,.13},.042,.036),.02);return{d,MANM,(p.y-.9f)*1.2f};}
int main(int c,char**v){auto on=[&](const char*n){if(c<2)return true;for(int i=1;i<c;i++)if(!strcmp(v[i],n))return true;return false;};
#define M_(n,...) if(on(n))model(n,__VA_ARGS__);
 M_("block",{{0,block,{-3.5,-1.1,-3.05},{4.6,3.2,1.4}}},.028)M_("scrape",{{0,scrape,{-2.1,.04,-2.95},{.0,.80,-1.75}}},.0095)M_("fig",{{0,fig,{.3,-.1,-2.9},{3.7,5.15,-.7}}},.021)
 M_("beast",{{0,beast,{-1.0,-.02,-.55},{1.3,1.42,.62}},{0,bhead,{.42,.70,-.16},{1.16,1.32,.54},.0046}},.0145)M_("tail",{{0,tail,{-1.75,.15,-.62},{-.10,1.95,.42}}},.0085)M_("shed",{{0,shed,{-.95,-.02,-.55},{1.25,.22,.42}}},.0095)
 M_("cubA",{{0,cubA,{-.24,-.01,-.42},{.28,.60,.24}}},.0050)M_("cubB",{{0,cubB,{-.24,-.01,-.48},{.24,.45,.38}}},.0050)
 M_("pellet",{{0,pellet,{-.11,-.01,-.07},{.11,.11,.07}}},.0032)M_("pellet2",{{0,pellet2,{-.10,-.01,-.08},{.10,.09,.08}}},.0032)M_("chalk",{{0,chalk,{-.10,-.01,-.09},{.11,.09,.07}}},.0045)M_("stoneB",{{0,stoneB,{-.14,-.02,-.12},{.14,.18,.12}}},.008)M_("rope",{{0,rope,{2.2,.95,-1.7},{3.0,2.78,-.45}}},.0070)M_("man",{{0,man,{-.32,-.02,-.16},{.32,1.74,.22}}},.018)}
