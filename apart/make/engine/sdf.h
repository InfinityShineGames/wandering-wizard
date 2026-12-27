// 픽셀 스테이지 모델 도구: 부품을 거리 함수로 적으면 뼈별 메시로 뽑는다. 단위 m, 앞은 +z, 왼쪽은 +x
#pragma once
// 2D 에셋 굽기: 재질번호 · 명암 디테일 · 노멀 · 깊이를 픽셀마다 저장한다
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <string>
#include <functional>
#include <algorithm>
#include <cstring>
#include <array>
using namespace std; typedef float F;
struct V{F x,y,z;V(F a=0,F b=0,F c=0):x(a),y(b),z(c){}};
V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};}V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}V operator*(V a,F s){return{a.x*s,a.y*s,a.z*s};}
F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}F len(V a){return sqrtf(dot(a,a));}V nor(V a){F l=len(a);return l>1e-6?a*(1/l):V(0,1,0);}
F cl(F x,F a=0,F b=1){return x<a?a:x>b?b:x;}F mix(F a,F b,F t){return a+(b-a)*t;}F ss(F a,F b,F x){x=cl((x-a)/(b-a));return x*x*(3-2*x);}
const F S=40,PI=3.14159265f,P=36*PI/180;const F sP=sinf(P),cP=cosf(P);
F h3(int x,int y,int z){unsigned n=x*374761393u+y*668265263u+z*2147483647u*3u+z*1274126177u;n=(n^(n>>13))*1274126177u;n^=n>>16;return (n&0xffffff)/16777216.f;}
F vn(V p){int x=floorf(p.x),y=floorf(p.y),z=floorf(p.z);F fx=p.x-x,fy=p.y-y,fz=p.z-z;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);fz=fz*fz*(3-2*fz);
 auto L=[&](int k){return mix(mix(h3(x,y,z+k),h3(x+1,y,z+k),fx),mix(h3(x,y+1,z+k),h3(x+1,y+1,z+k),fx),fy);};return mix(L(0),L(1),fz);}
F fbm(V p){return vn(p)*.5+vn(p*2.03f)*.25+vn(p*4.1f)*.125+vn(p*8.3f)*.0625;}
F R(){return rand()/(F)RAND_MAX;}F RR(F a,F b){return a+(b-a)*R();}

enum{NONE,MARB,MARBD,ROCK,STONE,OBS,OBSG,STEEL,NAVY,GOLD,SKIN,HAIR,CRIM,AZUR,LEATH,VEYE,GEM,X17,X18,X19,X20,X21,CRYS,WHITE,MOSS,VOIDC,X26,X27,X28,X29,X30};
// d 거리, m 재질, t 명암 단계(-4~4), w 천 흔들림(0~1), b2·k 두 번째 뼈와 섞는 비율
struct H{F d;int m;F t;F w=0;int b2=-1;F k=0;};// U 로 합친 순서가 부품 번호다(처음 것이 0). PART_KEEP 을 주면 그 부품만 남는다: 뜯어보기에서 부품마다 따로 뽑는다
inline thread_local int U_N=0;inline int PART_KEEP=-1;
inline thread_local bool PART_LOW=false;/* 참이면 PART_KEEP 보다 앞선 부품들만 남긴다 */
H U(H a,H b){if(PART_KEEP>=0){int i=++U_N;if(PART_LOW){if(i>=PART_KEEP)b.d=9;}else{if(i==1&&PART_KEEP!=0)a.d=9;if(i!=PART_KEEP)b.d=9;}}return a.d<b.d?a:b;}
F smin(F a,F b,F k){F h=cl(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1-h);}F smax(F a,F b,F k){return -smin(-a,-b,k);}
F cap(V p,V a,V b,F r0,F r1){V q=p-a,s=b-a;F t=cl(dot(q,s)/dot(s,s));return len(q-s*t)-mix(r0,r1,t);}
F ell(V p,V r){F k=len({p.x/r.x,p.y/r.y,p.z/r.z}),g=len({p.x/r.x/r.x,p.y/r.y/r.y,p.z/r.z/r.z});return g<1e-6?-min(r.x,min(r.y,r.z)):k*(k-1)/g;}
F box(V p,V b,F r){V q(fabsf(p.x)-b.x+r,fabsf(p.y)-b.y+r,fabsf(p.z)-b.z+r);return len({max(q.x,0.f),max(q.y,0.f),max(q.z,0.f)})+min(max(q.x,max(q.y,q.z)),0.f)-r;}
V ry(V p,F a){F c=cosf(a),s=sinf(a);return{p.x*c-p.z*s,p.y,p.x*s+p.z*c};}V rx(V p,F a){F c=cosf(a),s=sinf(a);return{p.x,p.y*c-p.z*s,p.y*s+p.z*c};}V rz(V p,F a){F c=cosf(a),s=sinf(a);return{p.x*c-p.y*s,p.x*s+p.y*c,p.z};}
F sgn(F x){return x<0?-1:1;}F tri(F x){x=x-floorf(x);return fabsf(x*2-1);}// 1 끝 0 가운데
// 날: y로 뻗는다. 마름모 단면
F blade(V p,F l,F w,F t,F tip){F k=cl((l-p.y)/tip);F W=w*powf(k,.75)+.001;return max((fabsf(p.x)/W+fabsf(p.z)/t-1)*min(W,t)*.8f,max(-p.y,p.y-l));}
F curve(V p,V a,V b,V c,F r0,F r1,F*u=0){F d=9;V o=a;F ro=r0;for(int i=1;i<=9;i++){F t=i/9.f;V q=a*((1-t)*(1-t))+b*(2*t*(1-t))+c*(t*t);F r=mix(r0,r1,t);F e=cap(p,o,q,ro,r);if(e<d){d=e;if(u)*u=t;}o=q;ro=r;}return d;}
// 겹갑옷: 바깥 껍질을 n겹으로 나누고 끝마다 금테
H lames(F d,F y,F y0,F y1,int n,int m,F rim){F u=(y-y0)/(y1-y0)*n,f=u-floorf(u);bool in=u>0&&u<n;F lip=in?(1-f)*.0f+f*rim*.9f:0;return{d-lip,(in&&f>.80)?GOLD:m,in?(f<.12?-1.6f:(f-.4f)*.7f):0};}

// 털: 흐르는 방향(dir)으로 눕는 털뭉치. d에서 빼면 겉이 뭉치로 갈라지고, t는 뿌리 그늘과 끝 밝음
struct Fur{F d,t;};
Fur fur(V p,V dir,F size,F depth){dir=nor(dir);F a=dot(p,dir);V q=p-dir*a;V s=q*(1/size);F ph=vn(s*.9f+V(3,7,1))*2.5f;F row=a/(size*2.6f)+ph;F f=row-floorf(row);F id=floorf(row);F lock=vn(s*1.7f+V(id*3.1f,id*1.7f,id*2.3f));F k=powf(f,1.4f)*(.45f+.75f*lock);F fine=(vn(s*4.6f+V(id,0,a/size*.7f))-.5f);return{depth*(k+fine*.25f),(k-.42f)*2.1f+fine*1.5f-(f<.10f?1.1f:0)};}
// 결정: 육각에 가까운 모난 기둥이 끝으로 뾰족해진다. y로 뻗는다
F crystal(V p,F l,F w){F k=cl(p.y/l);F W=w*(k<.62f?.72f+.45f*k:(1-k)/.38f)+.0005f;F a=fabsf(p.x)*.866f+fabsf(p.z)*.5f;return max(max(a,fabsf(p.z))-W,max(-p.y,p.y-l))*.75f;}
// 갈라진 틈: 0에 가까울수록 틈. 용암 금, 마른 땅
F cracks(V p,F s){V q=p*(1/s);int X=floorf(q.x),Y=floorf(q.y),Z=floorf(q.z);F a=9,b=9;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){int i=X+x,j=Y+y,k=Z+z;V c(i+h3(i,j,k),j+h3(i+31,j,k),k+h3(i,j+57,k));F d=len(q-c);if(d<a){b=a;a=d;}else if(d<b)b=d;}return (b-a)*s;}
struct Pt{int b;function<H(V)>f;V lo,hi;F g=0;};// g 이 부품만의 칸 크기(0이면 모델 값)
void model(const char*nm,vector<Pt>P,F g0){vector<V>vs;vector<int>ix;vector<array<unsigned char,16>>out;for(auto&pt:P){const F g=pt.g>0?pt.g:g0;V lo=pt.lo,hi=pt.hi;int X=(hi.x-lo.x)/g,Y=(hi.y-lo.y)/g,Z=(hi.z-lo.z)/g;vector<F>d((size_t)(X+1)*(Y+1)*(Z+1));auto I=[&](int x,int y,int z){return ((size_t)z*(Y+1)+y)*(X+1)+x;};
 #pragma omp parallel for schedule(dynamic,4)
 for(int z=0;z<=Z;z++)for(int y=0;y<=Y;y++)for(int x=0;x<=X;x++)d[I(x,y,z)]=(x==0||y==0||z==0||x==X||y==Y||z==Z)?1:pt.f({lo.x+x*g,lo.y+y*g,lo.z+z*g}).d;
 vector<int>id(d.size(),-1);int base=vs.size();for(int z=0;z<Z;z++)for(int y=0;y<Y;y++)for(int x=0;x<X;x++){V c;int n=0;for(int e=0;e<12;e++){int a=e/4,u=e&1,v=(e>>1)&1;int p[3],q[3];p[a]=0;q[a]=1;p[(a+1)%3]=q[(a+1)%3]=u;p[(a+2)%3]=q[(a+2)%3]=v;F A=d[I(x+p[0],y+p[1],z+p[2])],B=d[I(x+q[0],y+q[1],z+q[2])];if((A<0)==(B<0))continue;F t=A/(A-B);c=c+V(x+mix(p[0],q[0],t),y+mix(p[1],q[1],t),z+mix(p[2],q[2],t));n++;}if(n){id[I(x,y,z)]=vs.size();c=c*(1.f/n);vs.push_back({lo.x+c.x*g,lo.y+c.y*g,lo.z+c.z*g});}}
 for(int z=1;z<Z;z++)for(int y=1;y<Y;y++)for(int x=1;x<X;x++)for(int a=0;a<3;a++){int e[3]={a==0,a==1,a==2};F A=d[I(x,y,z)],B=d[I(x+e[0],y+e[1],z+e[2])];if((A<0)==(B<0))continue;int u[3]={a==1,a==2,a==0},v[3]={a==2,a==0,a==1};int q[4]={id[I(x,y,z)],id[I(x-u[0],y-u[1],z-u[2])],id[I(x-u[0]-v[0],y-u[1]-v[1],z-u[2]-v[2])],id[I(x-v[0],y-v[1],z-v[2])]};if(q[0]<0||q[1]<0||q[2]<0||q[3]<0)continue;for(int k:{0,1,2,0,2,3})ix.push_back(q[k]);}
 size_t o0=out.size();out.resize(vs.size());
 #pragma omp parallel for schedule(dynamic,256)
 for(int i=base;i<(int)vs.size();i++){V p=vs[i];const F e=g*.6;V n=nor({pt.f(p+V(e)).d-pt.f(p-V(e)).d,pt.f(p+V(0,e)).d-pt.f(p-V(0,e)).d,pt.f(p+V(0,0,e)).d-pt.f(p-V(0,0,e)).d});F a=0;for(int j=1;j<=4;j++){F r=j*g*3.5f;F m=9;for(auto&o:P)if(p.x>o.lo.x-.1f&&p.x<o.hi.x+.1f&&p.y>o.lo.y-.1f&&p.y<o.hi.y+.1f)m=min(m,o.f(p+n*r).d);a+=cl((r-m)/r,0,1.4);}H h=pt.f(p);auto&Q=out[i];short S3[3]={(short)(p.x*4000),(short)(p.y*4000),(short)(p.z*4000)};memcpy(&Q[0],S3,6);Q[6]=(signed char)(n.x*127);Q[7]=(signed char)(n.y*127);Q[8]=(signed char)(n.z*127);Q[9]=h.m;Q[10]=cl(128+h.t*32,0,255);Q[11]=cl(1-a*.25)*255;Q[12]=pt.b;Q[13]=cl(h.w)*255;Q[14]=h.b2<0?pt.b:h.b2;Q[15]=h.b2<0?0:cl(h.k)*255;}}
 FILE*o=fopen((string(nm)+".raw").c_str(),"wb");int nv=vs.size(),ni=ix.size();fwrite(&nv,4,1,o);fwrite(&ni,4,1,o);fwrite(out.data(),16,nv,o);fwrite(ix.data(),4,ni,o);fclose(o);printf("%s v%d t%d\n",nm,nv,ni/3);}
// 모델 하나를 부품으로 나눠 이름_0, 이름_1 … 로 뽑는다. 부품마다 속까지 닫힌 모양이라 떼어 놓아도 뒤가 비지 않는다.
// 조건문 안에서 U 를 부르면 점마다 번호가 달라져 섞인다. 뜯어볼 모델은 U 를 늘 같은 순서로 부른다
void parts(const char*nm,function<H(V)>f,V lo,V hi,F g,F sc=1){auto e=[f](V p){U_N=0;return f(p);};PART_KEEP=1<<20;U_N=0;f((lo+hi)*.5f);int n=U_N;for(int k=0;k<=n;k++){PART_KEEP=k;V a(1e9f,1e9f,1e9f),b(-1e9f,-1e9f,-1e9f);bool any=false;F st=g*1.0f;int X=(hi.x-lo.x)/st,Y=(hi.y-lo.y)/st,Z=(hi.z-lo.z)/st;
 for(int z=0;z<=Z;z++)for(int y=0;y<=Y;y++)for(int x=0;x<=X;x++){V p(lo.x+x*st,lo.y+y*st,lo.z+z*st);if(e(p).d<st*.6f){any=true;a={min(a.x,p.x),min(a.y,p.y),min(a.z,p.z)};b={max(b.x,p.x),max(b.y,p.y),max(b.z,p.z)};}}if(!any)continue;V m(g*3,g*3,g*3);V s=b-a;F big=max(s.x,max(s.y,s.z));F gg=min(g,max(big/44,g*.36f)*sc);/* 둘이 한자리에 있을 수 없다: 앞선 부품이 차지한 곳은 파낸다. 자루가 지나는 구멍, 테의 안쪽이 이렇게 생긴다 */const int kk=k;model((string(nm)+"_"+to_string(k)).c_str(),{{0,[e,kk](V p){H h=e(p);if(kk>0&&h.d<.05f){PART_LOW=true;H o=e(p);PART_LOW=false;F c=.0012f-o.d;if(c>h.d)h.d=c;}return h;},a-m,b+m}},gg);}PART_KEEP=-1;}
Pt side(int s,V lo,V hi,int b,function<H(V)>f){return s>0?Pt{b,f,lo,hi}:Pt{b,f,{-hi.x,lo.y,lo.z},{-lo.x,hi.y,hi.z}};}
