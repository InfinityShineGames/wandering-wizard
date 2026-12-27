#include "sdf.h"
// 잘라 본 곰굴. x 비탈 아래쪽, y 위, z 보는 쪽. 굴 바닥이 y=0
enum{HUM=32,SOIL,TILL,PEB,ROOTM,ROOTC,SNOW,ICEM,FURM,FURL,DARK,BONEM,LEAFA,LEAFB,GRASS=48,FIR,BARK,CAP_,STEM,MOSSM,HONEY,POLI,SPOIL_,WOODC,CLAWM,CUBM=61,VOLEM,MANM};
static bool B_=true;                       // 둘째 굴인가
const V CC(-.35,.24,-.42),CR(.75,.68,.72); // 방
F mound(F x,F z){return B_?.36f*expf(-powf((x-2.62f)/(x<2.62f?.50f:.85f),2)-powf((z+.15f)/.95f,2)):0;}
F base(F x,F z){F y=1.62f-.65f*x;y=y>1.98f?1.98f+(y-1.98f)*.18f:y;if(y<.10f)y=.10f+(y-.10f)*.35f;return y+.10f*(vn(V(x*1.3f,3,z*1.3f))-.5f)+.05f*(vn(V(x*4,7,z*4))-.5f);}
F surf(F x,F z){return base(x,z)+mound(x,z);}
F cut(V p){return p.y*.588f+p.z*.809f-.25f;}
F room(V p){return max(ell(p-CC,CR),-(p.y-.0f));}
F tun(V p,F x1,F r){return max(cap(V(p.x,p.y,(p.z+.12f)/1.12f),{.15,.24,0},{x1,.26,0},r,r),-p.y);}
F air(V p){return smin(room(p),tun(p,2.6,.36),.10);}
F clip(V p){return max(cut(p),max(max(-1.95f-p.x,p.x-3.6f),max(max(-2.45f-p.z,p.z-.95f),-.55f-p.y)));}
F roots(V p,F&u){static const F R[17][10]={{.10,1.05,-.75,.50,.36,-.32,.040,.015},{.45,1.0,-.80,.72,.27,-.28,.036,.014},{-.30,1.15,-1.0,.16,.52,-.60,.036,.015},{.70,.95,-.70,.98,.38,-.34,.034,.014}, // 밑동에서 끝까지: b c r0 r1
 {-1.0,1.58,-1.2,-.45,1.02,-.45,.085,.030},{-.6,1.60,-1.3,.20,.98,-.55,.080,.024},{-.2,1.75,-1.6,.95,.92,-.55,.075,.020},{-1.5,1.6,-1.3,-1.20,.72,-.6,.075,.022},{-.9,1.55,-1.3,-.12,.88,-.85,.06,.018},{-1.2,1.5,-1.4,-.80,.84,-.78,.06,.016},
 {-.3,1.6,-1.0,.28,.98,-.20,.05,.016},{-1.7,1.55,-1.1,-1.75,.9,-.2,.07,.03},{.2,1.5,-1.6,1.2,.80,-.75,.06,.018},{-.7,1.4,-1.0,-.50,.80,-.62,.030,.009},{-.1,1.35,-.9,-.05,.72,-.66,.026,.008},{-1.05,1.35,-1.0,-.86,.68,-.72,.026,.008},{.4,1.2,-.8,.46,.50,-.40,.022,.007}};
 V T(-1.3,2.02,-1.95);F d=9;for(auto&r:R){F k;F e=curve(p,T,{r[0],r[1],r[2]},{r[3],r[4],r[5]},r[6],r[7],&k);if(e<d)d=e,u=k;}return d+.006f*(vn(p*22)-.5f);}
F pebble(V p,F s,F lim){V q=p*(1/s);int X=floorf(q.x),Y=floorf(q.y),Z=floorf(q.z);F d=9;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){int i=X+x,j=Y+y,k=Z+z;if(h3(i,j,k+9)>lim)continue;V c(i+h3(i+1,j,k),j+h3(i,j+5,k),k+h3(i,j,k+3));V r(.22f+.26f*h3(i,j,k),.16f+.18f*h3(i,j+2,k),.2f+.22f*h3(i+4,j,k));d=min(d,ell(q-c,r)*s);}return d;}
F claws(V p){ // 뒷벽과 천장에 난 긁힌 자국: 네 줄씩
 static const F C[7][5]={{-.80,.62,-.25,.15,0},{-.52,.74,.15,.16,0},{-.16,.72,-.1,.16,0},{.08,.56,.35,.14,0},{-.70,.36,.3,.13,0},{-.34,.42,-.35,.14,0},{.22,.44,.6,.12,0}};F e=9;if(p.z>-.60f)return 9;
 for(auto&c:C){F x=p.x-c[0],y=p.y-c[1],s=sinf(c[2]),k=cosf(c[2]),a=x*k+y*s,b=-x*s+y*k;for(int i=0;i<4;i++){F l=c[3]*(1-.12f*fabsf(i-1.5f));e=min(e,max(fabsf(a-(i-1.5f)*.058f-b*b*.25f)-.016f*(1-powf(cl(fabsf(b)/l),3)),fabsf(b)-l));}}return e;}
H block(V p){F s=surf(p.x,p.z),d=(p.y-s)*.78f,A=air(p)-.035f*(fbm(p*3.4f)-.46f)-.012f*(vn(p*13)-.5f);F dep=s-p.y,mo=mound(p.x,p.z);H o;
 F raw=max(d,-A);F pb=pebble(p,.34,.26),pb2=pebble(p+V(5,5,5),.17,.10);
 // 무엇으로 된 층인가
 F e=dep+.05f*(vn(p*5)-.5f);int m;F t=(fbm(p*9)-.47f)*3.2f;bool bare=B_&&p.x>1.35f&&p.x<2.6f&&fabsf(p.z+.3f)<1.0f;F hm=bare?.0f:.17f;
 if(mo>.03f&&e<mo){m=SPOIL_;t+=(vn(p*16)-.5f)*2.2f;}else if(e<mo+hm){m=HUM;t+=(vn(V(p.x*30,p.y*9,p.z*30))-.5f)*1.6f;}else if(p.y<-.16f+.12f*(vn(V(p.x*1.6f,1,p.z*1.6f))-.5f)){m=TILL;t+=(vn(V(p.x*4,p.y*26,p.z*4))-.5f)*1.4f;}else{m=SOIL;t+=.35f*sinf(p.y*17+3*vn(p*1.7f));}
 F cw=-A>-.05f&&A>-.10f?claws(p):9;if(cw<0){raw=max(raw,-(A-.030f));t=-2.6f;}else if(cw<.016f)t+=1.1f;
 bool in=raw>-.05f&&fabsf(A)<.06f;if(pb<.0f||(mo>.05f&&e<mo&&pebble(p+V(2,1,3),.17,.62)<0)||pb2<0){m=PEB;t=(vn(p*12)-.45f)*2+.2f;if(in)raw-=.018f;}
 if(B_&&in&&p.x>.32f&&p.x<1.42f&&p.y>.08f&&m!=PEB){F k=ss(.32f,.5f,p.x)*(1-ss(1.3f,1.5f,p.x));if(k>.3f+.4f*vn(p*7)){m=POLI;t=.6f+(vn(V(p.x*3,p.y*18,p.z*18))-.5f)*1.6f;}}
 if(p.y<.03f&&in)t-=.4f;o={max(raw,clip(p)),m,t};
 F u=0,r=max(roots(p,u),clip(p));if(r<o.d+.004f){bool face=cut(p)>-.012f;F q=vn(V(p.x*10,p.y*30,p.z*10));o={min(r,o.d),face?ROOTC:ROOTM,face?.6f:(q-.5f)*2.4f+1.3f};}
 return o;}
F paw(V p,F x,F z,F a,F s){F g=surf(x,z);V q=ry(p-V(x,0,z),a);F d=len({q.x/(.085f*s),0,(q.z+.02f*s)/(.075f*s)})-1;for(int i=0;i<5;i++){F t=(i-2)*.036f*s;d=min(d,len({(q.x-t)/(.021f*s),0,(q.z-(.088f-.012f*fabsf(i-2.f))*s)/(.030f*s)})-1);}return d;}
H snow(V p){F s=surf(p.x,p.z),th=.46f+.12f*(vn(V(p.x*1.1f,1,p.z*1.1f))-.5f)+.03f*(vn(V(p.x*5,2,p.z*5))-.5f);if(B_)th+=.30f*expf(-powf((p.x-1.80f)/.50f,2)-powf((p.z+.15f)/.8f,2));
 F top=s+th,dip=0;
 if(!B_){static const F K[9][3]={{2.98,-2.10,.0},{2.86,-1.86,0},{2.72,-1.62,0},{2.66,-1.36,0},{2.44,-1.14,0},{2.40,-.88,0},{2.20,-.66,0},{2.16,-.42,0},{1.98,-.24,0}};for(int i=0;i<9;i++){F q=paw(p,K[i][0]+(i&1?.10f:-.06f),K[i][1],-.45f+2.95f*0+PI,1.25);if(q<.25f)dip=max(dip,.10f*ss(.25f,-.15f,q));}}
 else for(int i=0;i<15;i++){F u=i/14.f,x=3.50f-2.30f*u+.16f*sinf(u*5),z=-1.95f+.95f*sinf(u*2.6f)+(i&1?.03f:-.03f);F q=len({(p.x-x)/.034f,0,(p.z-z)/.040f})-1;if(q<.4f)dip=max(dip,.050f*ss(.4f,-.3f,q));}
 F d=(p.y-(top-dip))*.8f,gr=(s-p.y)*.78f;F A=air(p);F g=max(gr,A<0?-9.f:gr);/* 흙이 아닌 곳 */ g=(A<.0f&&p.x>1.1f)?A:gr;F keep;
 if(B_)keep=max(tun(p,2.6,.36),p.x-1.40f-.10f*vn(V(1,p.y*5,p.z*5)));else keep=min(max(cap(p,{1.0,.28,-.12},{3.4,.42,-.12},.41,.60),-9.f),9.f);
 F o=max(max(d,g),-keep);F t=(fbm(p*6)-.47f)*1.4f+dip*-16;int m=SNOW;
 if(B_){F h=cap(p,{1.34,.46,-.045},{1.84,1.50,-.80},
.050,.044)+.010f*(vn(p*18)-.5f);o=max(o,-h);if(h<.045f){m=ICEM;t=1.2f+(vn(p*20)-.5f)*2;}if(p.x<1.58f&&p.y<.80f&&keep<.05f){m=ICEM;t=(vn(p*14)-.5f)*2.4f+.8f;}}
 if(p.y<s+.05f)t-=.5f;{F a=p.x+1.3f,b=p.z+1.95f,w=sqrtf(a*a+b*b)-(.215f+.17f*expf(-(max(p.y,2.0f)-2.0f)*5.5f))-.05f;o=max(o,-w);a=p.x-2.02f;b=p.z+1.62f;o=max(o,-(sqrtf(a*a+b*b)-.052f));}
 return{max(o,clip(p)-.0f),m,t};}
H trunk(V p){V T(-1.3,0,-1.95);V q=p-T;F y=p.y,r=.20f+.16f*expf(-(y-2.0f)*5.5f);F a=atan2f(q.x,q.z);F d=sqrtf(q.x*q.x+q.z*q.z)-r-.05f*expf(-(y-2.0f)*4)*cosf(a*5+1)-.014f*vn(V(a*7,y*5,3))-.010f*(vn(V(a*16,y*3,1))-.5f);d=max(d*.8f,max(y-3.0f-.0f,surf(p.x,p.z)-y));H o{d,BARK,(vn(V(a*9,y*4,2))-.5f)*3.4f};if(y>2.985f){F R=sqrtf(q.x*q.x+q.z*q.z);o.m=WOODC;o.t=sinf(R*150)*.8f;}
 static const F K[5][5]={{2.62,.9,.55,.12,.028},{2.76,-.7,.42,.08,.024},{2.55,2.4,.5,.05,.026},{2.86,.1,.38,.14,.022},{2.80,-2.2,.45,.1,.022}};for(auto&k:K){V b(T.x+sinf(k[1])*.18f,k[0],T.z+cosf(k[1])*.18f),e(T.x+sinf(k[1])*(k[2]+.1f),k[0]-k[3],T.z+cosf(k[1])*(k[2]+.1f));F c=curve(p,b,(b+e)*.5f+V(0,.05,0),e,k[4],.007);if(c<o.d)o={c,BARK,(vn(p*30)-.5f)*2};}return o;}
// ---- 자는 곰. 등을 말고 코를 앞발에 묻었다
const V AX[6]={{-.42,.24,.04},{-.34,.27,-.27},{-.02,.29,-.40},{.32,.29,-.27},{.47,.265,.02},{.41,.24,.28}};const F AR[6]={.245,.262,.270,.275,.215,.17};
const V HD(.27,.235,.46),HF=nor(V(-.84,-.24,.46)),HS=nor(V(.48,0,.876)),HU=nor(V(-.20,.97,.12));
V HL(V p){V q=p-HD;return{dot(q,HS),dot(q,HU),dot(q,HF)};}// 머리 기준: x 옆, y 위, z 앞
H bear(V p){F d=9,bk=0;V tg(0,0,1);F best=9;for(int i=0;i<5;i++){V s=AX[i+1]-AX[i],q=p-AX[i];F t=cl(dot(q,s)/dot(s,s));F e=len(q-s*t)-mix(AR[i],AR[i+1],t);if(e<best)best=e,tg=nor(s*-1.f),bk=i+t;d=smin(d,e,.07);}
 d=smin(d,ell(p-V(.0,.17,-.10),{.40,.17,.30}),.08);d=smin(d,ell(p-V(.34,.45,-.26),{.16,.12,.16}),.10);/* 어깨 혹 */
 d=smin(d,ell(p-V(-.47,.20,.17),{.165,.195,.23}),.05);d=smin(d,cap(p,{-.45,.09,.34},{-.22,.072,.46},.082,.066),.05);d=smin(d,cap(p,{.53,.17,.12},{.56,.10,.50},.110,.085),.05);d=smin(d,cap(p,{.56,.09,.52},{.24,.072,.72},.082,.070),.04);
 V h=HL(p),q(fabsf(h.x),h.y,h.z);F hd=ell(h,{.170,.155,.180});hd=smin(hd,ell(q-V(.095,-.035,.03),{.088,.092,.10}),.05);hd=smin(hd,cap(h,{0,-.025,.13},{0,-.050,.275},.084,.060),.035);hd=smin(hd,cap(q,{.035,.085,.10},{.08,.088,.03},.034,.038),.03);
 F bd=d;d=smin(d,hd,.045);bool head=hd<bd+.012f;V dir=head?nor(HF*-1.f+HU*.2f):nor(tg+V(0,-.45,0));bool mz=head&&h.z>.13f;Fur f=fur(p,dir,mz?.018:head?.026:.036,mz?.003:head?.008:.017);F lt=ss(.30f,.56f,p.y+.10f*(vn(p*7)-.5f));
 H o{d-f.d,FURM,(f.t+.2f)*1.15f+lt*.9f-.5f};if(!head&&p.y>.38f&&f.t>.25f+1.5f*(1-ss(.38f,.56f,p.y)))o.m=FURL;if(head)o.t+=.55f;if(head&&f.t>.35f&&h.y>-.02f)o.m=FURL;if(mz&&h.z>.150f)o.m=FURL,o.t=f.t*.7f+.7f;
 {V e=q-V(.118,.122,-.035);F E=max(ell(e,{.066,.072,.036}),-ell(e-V(0,.006,.034),{.042,.048,.030}));o=U(o,{E-.004f*vn(p*60),e.z>.002f&&len({e.x,e.y,0})<.045f?FURL:FURM,e.z>.002f&&len({e.x,e.y,0})<.045f?-1.2f:1.4f});}
 {F x=q.x-.088f;F k=h.y-.034f+x*x*10.f;F ey=max(fabsf(k)-.0105f,fabsf(x)-.036f);if(h.z>.04f&&hd<.03f){if(ey<0)o={o.d+.003f,DARK,-2.5};else if(k>0&&k<.034f&&fabsf(x)<.040f)o.t+=1.f;}}
 o=U(o,{ell(h-V(0,-.032,.328),{.040,.031,.026}),DARK,.2f+(h.y>-.018f?2.0f:0)});if(h.z>.17f&&fabsf(h.y+.080f+q.x*.10f)<.008f&&hd<.02f)o={o.d+.002f,DARK,-1.5};
 for(int s=0;s<2;s++)for(int i=0;i<5;i++){V a=s?V(-.165f-.004f*i,.050f,.528f-.032f*i):V(.180f+.004f*i,.050f,.785f-.032f*i);V b=a+V(-.055,-.030,.012);F c=curve(p,a,a+V(-.034,.004,.006),b,.013,.004);o=U(o,{c,CLAWM,1.4});}
 return{o.d*.85f,o.m,o.t};}
// ---- 깔개의 바탕 (풀잎과 가지는 화면 쪽에서 한 장씩 얹는다)
F bedA(F r){return .085f*(1-ss(.55f,1.f,r))+.0f;}F bedB(F r){return .040f+.175f*expf(-powf((r-.86f)/.17f,2));}
H bear(V);H bed(V p){F r=len({p.x/.68f,0,p.z/.66f});F h=(B_?bedB(r)*(1-ss(.98f,1.12f,r)):bedA(r))+.03f*(vn(p*9)-.5f);F d=max(max((p.y-h)*.6f,-p.y),(r-1.12f)*.6f);if(d<.05f)d=max(d,-(bear((p-V(.0,.040f,-.005))*(1/.86f)).d*.86f-.005f));return{d,B_?GRASS:LEAFB,(vn(p*24)-.5f)*3-1.6f};}
H clod(V p){F d=ell(p-V(0,.35,0),{.5,.42,.44});for(int i=0;i<8;i++){V n=nor({h3(i,5,1)-.5f,h3(i,5,2)*.8f-.15f,h3(i,5,3)-.5f});d=max(d,dot(p-V(0,.35,0),n)-.36f);}return{d*.8f,SOIL,(fbm(p*6)-.45f)*3};}
// 어린 전나무 줄기: 둘째 굴에서는 아래 가지가 꺾여 밑동만 남았다
H sapl(V p){H o{cap(p,{0,-.01,0},{.02,1.15,0},.034,.008),BARK,(vn(V(p.x*40,p.y*12,p.z*40))-.5f)*3};if(B_)for(int i=0;i<9;i++){F a=i*2.4f,y=.36f+i*.045f;V b(0,y,0),e(sinf(a)*(.10f+.02f*(i%3)),y-.01f,cosf(a)*(.10f+.02f*(i%3)));F c=cap(p,b,e,.014,.012);bool tip=len(p-e)<.018f;o=U(o,{c,tip?WOODC:BARK,tip?1.2f:.2f});}return o;}
// 태어난 지 열흘쯤 된 새끼. 몸길이 23cm, 털이 짧고 눈을 감았다. z 앞이 머리
H cub(V p){V q(fabsf(p.x),p.y,p.z);F d=ell(p-V(0,.040,-.035),{.041,.038,.068});d=smin(d,ell(p-V(0,.043,.055),{.034,.032,.038}),.018);d=smin(d,ell(p-V(0,.034,.092),{.017,.015,.020}),.012);d=smin(d,cap(q,{.030,.024,.020},{.047,.009,.048},.013,.010),.010);d=smin(d,cap(q,{.032,.024,-.075},{.050,.010,-.098},.015,.011),.010);d=smin(d,ell(q-V(.027,.064,.040),{.010,.011,.007}),.006);
 F f=vn(V(p.x*110,p.y*70,p.z*45))-.5f;H o{d-.0022f*f,CUBM,f*2.4f+(p.y-.03f)*22};if(ell(p-V(0,.036,.112),{.009,.007,.006})<0)o.m=DARK,o.t=-1;F ey=fabsf(p.y-.047f+(q.x-.017f)*(q.x-.017f)*30.f);if(p.z>.07f&&ey<.0028f&&fabsf(q.x-.017f)<.010f)o.m=DARK,o.t=-2;if(p.z>.085f&&o.m==CUBM)o.t+=1.1f;return o;}
// 들쥐와 풀을 둥글게 만 둥지
H volen(V p){F d=ell(p-V(0,.045,0),{.075,.052,.070})+.007f*(vn(V(p.x*60,p.y*140,p.z*60))-.5f);d=max(d,-ell(p-V(.02,.046,.066),{.028,.024,.040}));H o{max(d,-p.y),GRASS,(vn(V(p.x*70,p.y*190,p.z*70))-.5f)*4.2f-.4f};
 V q=p-V(.022,.034,.060);F v=ell(q,{.017,.016,.032});v=smin(v,ell(q-V(0,.003,.028),{.011,.011,.015}),.008);v=smin(v,len(V(fabsf(q.x),q.y,q.z)-V(.010,.015,.018))-.006f,.003);H w{v,VOLEM,(vn(p*160)-.5f)*2+(q.y)*45};if(len(V(fabsf(q.x),q.y,q.z)-V(.0085,.008,.033))<.0036f)w.m=DARK,w.t=-2;return U(o,w);}
// 크기를 견줄 사람. 키 170cm
H man(V p){V q(fabsf(p.x),p.y,p.z);F d=ell(p-V(0,1.585,.01),{.078,.115,.095});d=smin(d,cap(p,{0,1.40,0},{0,1.50,0},.055,.050),.03);d=smin(d,ell(p-V(0,1.20,0),{.175,.24,.105}),.05);d=smin(d,ell(p-V(0,.95,0),{.155,.14,.105}),.06);d=smin(d,cap(q,{.0,1.36,0},{.18,1.355,0},.075,.062),.04);d=smin(d,cap(q,{.19,1.35,0},{.235,1.08,-.01},.052,.042),.03);d=smin(d,cap(q,{.235,1.08,-.01},{.245,.80,.05},.040,.034),.02);d=smin(d,cap(q,{.085,.90,0},{.095,.48,.01},.080,.058),.03);d=smin(d,cap(q,{.095,.48,.01},{.10,.08,-.01},.055,.040),.02);d=smin(d,cap(q,{.10,.045,-.03},{.105,.040,.13},.042,.036),.02);return{d,MANM,(p.y-.9f)*1.2f};}
int main(){model("block",{{0,block,{-2.0,-.6,-2.5},{3.65,2.35,1.0}}},.022);model("snow",{{0,snow,{-2.0,-.1,-2.5},{3.65,2.85,1.0}}},.022);model("bed",{{0,bed,{-.9,-.02,-.9},{.9,.30,.9}}},.017);model("trunk",{{0,trunk,{-2.2,1.6,-2.6},{-.4,3.05,-1.1}}},.022);B_=false;model("sapl",{{0,sapl,{-.2,-.4,-.2},{.2,1.2,.2}}},.010);B_=true;
 model("bear",{{0,bear,{-.85,-.02,-.80},{.80,.68,.92}}},.0105);model("cub",{{0,cub,{-.08,-.01,-.13},{.08,.09,.13}}},.0030);model("volen",{{0,volen,{-.09,-.01,-.09},{.09,.11,.12}}},.0034);model("man",{{0,man,{-.32,-.02,-.16},{.32,1.74,.22}}},.018);model("clod",{{0,clod,{-.6,-.05,-.6},{.6,.9,.6}}},.05);}
