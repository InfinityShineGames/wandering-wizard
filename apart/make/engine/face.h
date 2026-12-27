// 사람 얼굴. 비율을 적지 않고 인물(Person)과 보이는 조건(View)에서 계산한다: derive → Face → faceAt
// 좌표: 원점이 머리 가운데, +y 위, +z 앞. 어른 머리 높이가 약 .37
#pragma once
#include "sdf.h"
// 인물. age 나이 / male 0 여성 ~ 1 남성 / bone -1 뼈가 덜 드러남(얇은 선) ~ 1 뼈가 또렷함(굵은 선) / fat 살집 -1~1
// 개인차: len 눈 아래 길이 -1~1, tilt 눈꼬리 기울기, lip 입술 두께 배율, brow 눈썹 안쪽이 내려온 정도 0 순함 ~ 1 매서움 / 꾸밈: lash 속눈썹 화장 0~1
struct Person{F age=25,male=0,bone=0,fat=0,len=0,tilt=.12f,lip=1,brow=.35f,lash=.3f;
 // 생김새: 같은 나이 · 성별 · 골격의 평균에서 이 사람이 벗어난 정도. 모두 -1~1이고 0이 평균
 F wide=0,cheek=0,jaw=0,chin=0;       // 얼굴 너비, 광대, 턱 너비, 턱끝 내밂
 F gap=0,eye=0,open=0;                // 눈 사이, 눈 크기, 눈 뜬 정도(-1 졸린 눈)
 F noseL=0,noseW=0,noseH=0,hook=0;    // 코 길이, 너비, 높이, 콧등(-1 들창코 ~ 1 매부리)
 F mouth=0,browT=0,smile=0;           // 입 너비, 눈썹 굵기, 입꼬리(표정)
};
// 보이는 조건. px 가장 자주 보는 화면에서 머리 높이가 몇 픽셀인가 / pitch 얼굴을 위에서 내려다보는 각(라디안, 고개 든 만큼 뺀 값)
struct View{F px=60,pitch=.25f;};
struct FMat{int skin,blush,lip,lid,white,iris,dark,brow;};
// 기준 두상: 젊은 어른 여성 두상 자료 한 점에서 잰 값. {높이, 반너비, 앞선, 가운데, 뒤선}. 누구의 얼굴도 아니고 derive가 고치는 출발점이다
const F REFH[11][5]={{-.191,.018,.108,.084,.066},{-.180,.043,.133,.066,.030},{-.160,.064,.1405,.046,.0},{-.136,.082,.1375,.022,-.040},{-.117,.091,.1430,.008,-.062},{-.098,.0995,.1445,-.002,-.082},{-.070,.1085,.1425,-.008,-.105},{-.030,.1225,.1410,-.010,-.12},{.009,.1275,.1400,-.010,-.12},{.040,.1315,.1490,-.010,-.12},{.075,.133,.1450,-.010,-.12}};
struct Face{F T[11][5];F lower,n,ridge,noseP,noseW,tipY,lipF,lipW,eyeW,eyeO,iris,tilt,lash,browT,browY,browA,hollow,old,blush,ear,neck,cx,hook,smile;FMat m;};
Face derive(Person p,View v,FMat m){Face f;f.m=m;
 // 자람: 머리통과 눈알은 어릴 때 거의 다 크고, 눈 아래 뼈(코 · 턱)는 열여덟 무렵까지 늦게 자란다 → 어릴수록 눈 아래가 짧고 눈이 커 보인다
 const F grow=ss(0,18,p.age),kid=1-grow;
 // 성별 차이는 사춘기에 뼈로 나타난다. 그 앞에서는 거의 없다
 const F M=p.male*ss(11,19,p.age),B=p.bone*(.25f+.75f*ss(9,20,p.age)),Bp=max(B,0.f);
 // 늙음: 살이 위에서 빠지고 아래로 처지며, 코끝과 눈꺼풀이 내려오고 입술이 얇아진다
 const F a=ss(25,72,p.age);const F fat=p.fat+.8f*kid-.25f*a;f.old=a;
 f.lower=(mix(.62f,1,grow)+.05f*M+.02f*B-.03f*a)*(1+.16f*p.len);
 // 위에서 내려다보면 옆 턱이 앞 턱끝보다 화면에서 높이 올라가 턱이 뾰족해 보인다 → 그만큼 아래 너비를 넓힌다
 const F look=1+.35f*sinf(max(v.pitch,0.f));
 for(int i=0;i<11;i++){for(int k=0;k<5;k++)f.T[i][k]=REFH[i][k];F y=f.T[i][0];auto at=[&](F c,F w){F u=(y-c)/w;return expf(-u*u);};
  F low=ss(-.03,-.10,y),jaw=at(-.120,.035),chin=ss(-.140,-.165,y),cheek=at(-.075,.030),zyg=at(-.012,.030),temple=ss(.02,.06,y);
  f.T[i][1]*=(1+(look-1)*low)*(1+zyg*(.040f*B+.015f*M)+cheek*(.10f*fat-.045f*Bp-.05f*a+.02f*M)+jaw*(.11f*M+.085f*B+.06f*fat+.075f*a)+chin*(.20f*M+.16f*B+.05f*a+.22f*kid)-temple*(.045f*a)+zyg*.055f*p.cheek+(cheek*.11f+jaw*.15f+chin*.10f)*(p.fat>0?p.fat:p.fat*.5f)+jaw*.13f*p.jaw+chin*.13f*p.jaw)*(1+.075f*p.wide);
  f.T[i][2]+=at(.040,.018)*(.004f*M+.003f*Bp-.004f*kid)+chin*(.007f*M+.005f*B-.009f*kid+.003f*a+.009f*p.chin)-at(-.112,.022)*(.006f*a)-at(.009,.016)*(.002f*M+.002f*Bp);}
 f.n=2.08f+.16f*B+.14f*M-.03f*kid;f.ridge=max(0.f,.0085f*M+.0055f*B);
 f.noseP=mix(.42f,1,ss(2,18,p.age))*(1+.20f*M+.24f*B)*(1+.38f*p.noseH)+.12f*a;f.noseW=(1+.28f*p.noseW)*mix(.88f,1,grow)*(1+.20f*M+.13f*B+.16f*a);f.tipY=-.053f+.0035f*kid-.0065f*a-.0085f*p.noseL-.0045f*p.hook;f.hook=p.hook;f.cx=.0640f*(1+.12f*p.gap)*(1+.04f*p.wide);f.smile=p.smile;
 f.lipF=p.lip*(1-.24f*M-.50f*a+.04f*B);f.lipW=.0335f*(1-.20f*kid+.13f*M+.09f*B+.04f*a)*(1+.20f*p.mouth);
 const F es=1+.36f*(1-ss(2,17,p.age))-.07f*M-.05f*B+.17f*p.eye;f.eyeW=.0312f*es;f.eyeO=es*(1-.30f*a)*(1-.14f*M-.09f*B)*(1+(p.open<0?.42f:.22f)*p.open);
 // 눈이 읽히려면 속눈썹 선 한 픽셀과 홍채 두세 픽셀이 필요하다. 실제 비율로 모자랄 때만 키운다
 const F open=.0266f*f.eyeO/.37f*v.px;const F up=min(1.5f,max(1.f,3.5f/open));f.eyeO*=up;f.eyeW*=sqrtf(up);
 f.iris=.0168f*powf(f.eyeW/.0312f,.7f)*sqrtf(max(up,1.f));f.tilt=p.tilt-.13f*a-.02f*M;f.lash=p.lash;
 f.browT=(1+.85f*M+.40f*B-.30f*kid)*(1-.15f*a)*(1+.55f*p.browT);f.browY=.0435f-.0065f*M-.0025f*B-.002f*a+.0075f*kid;f.browY+=.0055f*(1-p.brow);f.browA=.0190f*mix(.45f,1,p.brow)*(1-.45f*M-.15f*Bp-.65f*kid);
 f.hollow=.25f+.75f*Bp+.55f*a-.5f*max(fat,0.f)+.35f*max(p.cheek,0.f)-.5f*min(p.fat,0.f);f.blush=max(0.f,.9f-.7f*a-.6f*M+.4f*kid);f.ear=mix(.86f,1,grow)*(1+.10f*M+.20f*a);f.neck=.060f*mix(.74f,1,grow)*(1+.30f*M+.08f*B)*(1+.18f*max(p.fat,0.f));return f;}
F fmask(V q,const Face&f){F y=cl(q.y,f.T[0][0],f.T[10][0]);int i=0;while(i<9&&y>f.T[i+1][0])i++;F u=(y-f.T[i][0])/(f.T[i+1][0]-f.T[i][0]);F v[4];for(int k=0;k<4;k++){F a=f.T[max(i-1,0)][k+1],b=f.T[i][k+1],c=f.T[i+1][k+1],e=f.T[min(i+2,10)][k+1];v[k]=b+.5f*u*(c-a+u*(2*a-5*b+4*c-e+u*(3*(b-c)+e-a)));}
 F z=q.z-v[2],dz=z>0?v[1]-v[2]:v[2]-v[3];F k=powf(powf(fabsf(q.x)/v[0],f.n)+powf(fabsf(z)/dz,f.n),1/f.n);F r=min(v[0],dz)*(k-1)*.9f;return max(r,fabsf(q.y-y)+r*.3f);}
F segd(F x,F y,F x0,F y0,F x1,F y1){F dx=x1-x0,dy=y1-y0,t=cl(((x-x0)*dx+(y-y0)*dy)/(dx*dx+dy*dy));return hypotf(x-x0-dx*t,y-y0-dy*t);}
H faceAt(V q,const Face&f){if(q.y<.005f)q.y=.005f+(q.y-.005f)/f.lower;V a=q;a.x=fabsf(q.x);F x=a.x,y=q.y,s=sgn(q.x);const F W=f.noseW,P=f.noseP,Lf=f.lipF,A=f.old;
 F d=ell(q-V(0,.035,-.018),{.1365f*(1-.02f*A),.170,.166});d=smin(d,fmask(q,f),.018);
 d=smin(d,ell(q-V(0,-.163,f.T[2][2]-.0205f),{f.T[2][1]*.40f,.019,.020}),.022);
 d=smax(d,-ell(a-V(f.cx-.004f,.012,.180),{.038,.022,.036f+.004f*A}),.030);
 if(f.ridge>.001f)d=smin(d,cap(a,{.016,.031,.1395f+f.ridge*.55f},{.080,.034,.108f+f.ridge*.75f},.011,.009),.020);
 // 코
 d=smin(d,cap(q,{0,.014,.134f+.0035f*P},{0,f.tipY+.007f,.145f+.021f*P},.0075f*W,.0095f*W),.016);d=smin(d,ell(q-V(0,f.tipY,.145f+.0245f*P),{.0130f*W,.0110f*W,.0135}),.008);d=smin(d,ell(a-V(.0150f*W,f.tipY-.0055f,.143f+.010f*P),{.0085f*W,.0085,.0120}),.006);
 if(f.hook>.1f)d=smin(d,ell(q-V(0,-.018,.139f+.017f*P),{.0085f*W,.015,.0085f*f.hook+.004f}),.010);
 // 입술
 {F l=mix(.55f,1,cl(Lf));d=smin(d,ell(a-V(.0105,-.1085,.1435f-.005f*A),{.0210,.0088f*l,.0145f*mix(.9f,1,l)}),.006);d=smin(d,ell(q-V(0,-.1255,.1405f-.004f*A),{.0225,.0095f*l,.0145f*mix(.9f,1,l)}),.007);d=smax(d,-cap(a,{0,-.1172,.1615f-.004f*A},{f.lipW,-.1165f-.003f*A,.147},.0030,.0025),.004);}
 // 귀
 {V e=rx(a-V(.136,-.022,-.050),-.12f);F k=f.ear;F ed=smax(ell(e,{.020f*k,.041f*k,.027f*k}),-ell(e-V(.014,.004,.004),{.012f*k,.027f*k,.016f*k}),.006);d=smin(d,ed,.008);}
 H o{d,f.m.skin,.45};if(q.z>0)o.t-=f.hollow*ss(-.045,-.085,y+(x-.085f)*.6f)*ss(.045,.085,x);if(y<-.178f)o.t-=.8f;if(x>.138f&&q.z<0)o.t-=.5f;if(q.z<.03f)return o;
 if(f.blush>.35f&&len({(x-.076f)/(.026f+.010f*(f.blush>1)),(y+.044f)/(.015f+.007f*(f.blush>1)),0})<1)o.m=f.m.blush;
 const F ny=f.tipY-.0135f;if(y<.004f&&y>-.050f)o.t-=1.15f*min(P,1.2f)*ss(.0065f*W,.0105f*W,x)*ss(.0230f*W,.0150f*W,x)*ss(.004,-.016,y);if(y>-.050f&&y<.0f&&x<.0045f)o.t+=.7f;if(fabsf(y-ny)<.0042f&&x<.021f*W)o.t-=x>.0045f&&x<.0125f*W?3.2f:1.3f;if(y<ny-.0075f&&y>-.096f&&x<.0045f)o.t-=.5f;if(fabsf(y+.1435f)<.005f&&x<.020f)o.t-=1.0f;
 // 주름: 살이 접히는 자리. 나이 A만큼 깊어진다
 if(A>.05f){F w=.0022f+.0012f*A;F g=segd(x,y,.0215f*W,-.052,.0425,-.104);if(g<w)o.t-=2.6f*A;g=segd(x,y,.0400,-.124,.0420,-.150);if(g<w)o.t-=1.8f*A*A;g=min(segd(x,y,.100,.012,.114,.022),min(segd(x,y,.101,.005,.116,.004),segd(x,y,.099,-.003,.112,-.013)));if(g<w*.7f)o.t-=1.9f*A;
  for(F yy:{.076f,.096f,.116f})if(fabsf(y-yy+.010f*x/.07f*x/.07f)<w*.75f&&x<.070f)o.t-=1.8f*A;if(segd(x,y,.009,.026,.0075,.046)<w*.8f)o.t-=1.9f*A;F bg=fabsf(hypotf((x-.060f)/1.5f,y-.012f)-.0300f);if(bg<w&&y<-.006f)o.t-=1.7f*A;}
 {F w=f.lipW,u=x/w,dr=(-.004f*A+.0085f*f.smile)*u*u;if(u<1){F tp=-.1172f+(.0187f*Lf)-.0165f*Lf*powf(u,1.6f)-.0028f*Lf*ss(.22,.0,u)+dr,bt=-.1172f-(.0193f*Lf)+.0185f*Lf*powf(u,1.9f)+dr,ml=-.1172f+.0012f*u*u-.0012f*ss(.2,.0,u)+dr;bool ln=fabsf(y-ml)<.0025f;if(ln||(y<tp&&y>bt)){o.m=f.m.lip;o.t=ln?-3.4f:y>ml?-.6f:.4f+1.7f*ss(.55,.1,u)*ss(.006,.001,fabsf(y+.1255f));}}else if(u<1.12f&&fabsf(y+.1160f-dr)<.0024f)o.t-=1.8f;}
 // 눈
 {const F cx=f.cx;F e=(x-cx)/f.eyeW,Y=y-.0075f-f.tilt*(x-cx),e2=min(1.f,fabsf(e));F hood=1-.30f*A*ss(.1,.9,e);F up=.0164f*f.eyeO*powf(1-powf(e2,2.3f),.62f)*hood,lo=-.0102f*f.eyeO*powf(1-e2*e2,.75f)-.0015f*e;F lw=.0026f+f.lash*(.0024f+.0036f*cl(e*.5f+.5f)),sc=f.iris/.0168f;
  if(fabsf(e)<1&&Y<up&&Y>lo){F ix=q.x-s*(cx-.0015f),iy=Y-.0030f*f.eyeO,r=sqrtf(ix*ix+iy*iy);if(r<f.iris){bool pu=ix*ix*3.2f+iy*iy*.8f<.000052f*sc*sc;F hl=len({ix+.0054f*sc,iy-.0054f*min(sc,f.eyeO),0}),h2=len({ix-.0052f*sc,iy+.0062f*sc,0});o={d,pu?f.m.dark:f.m.iris,pu?-3.f:r>f.iris*.83f?-3.4f:-.9f-iy*110};if(hl<.0043f*sc||h2<.0024f*sc)o={d,f.m.white,3.5f};}else o={d,f.m.white,Y>up-.006f?-1.4f:.5f-.6f*A};}
  else if(Y>=up-.0005f&&Y<up+lw&&e>-1.02f&&e<1.08f)o={d-.0025f*f.lash,f.m.dark,-3.f};
  else if(f.lash>.6f&&e>=.80f&&e<1.40f&&fabsf(Y-.0015f-(e-.8f)*.012f)<.0044f*(1.40f-e)/.60f+.0006f)o={d-.0025f,f.m.dark,-3.f};
  else if(Y<=lo+.0005f&&Y>lo-.0026f&&e>-.55f&&e<1)o={d,f.m.lid,-1.2f};
  else if(e>-.95f&&e<1.22f&&Y>=up&&Y<up+lw+.0075f){bool cr=Y>up+lw+.0052f;if(cr||f.lash>.6f)o={d,f.m.lid,cr?-1.1f:.4f};}
  F bx=(x-.022f+.004f*(f.browT>1.5f))/.086f;if(bx>0&&bx<1){F by=f.browY+f.browA*sinf(cl(bx*1.25f)*PI*.5f)-.016f*ss(.62,1.,bx);if(fabsf(y-by)<.0052f*f.browT*(1-bx*.70f)*ss(-.08,.12,bx)+.0006f)o={d-.0015f,f.m.brow,-3.2f+1.2f*(f.m.brow!=f.m.lid)};}}
 return o;}
