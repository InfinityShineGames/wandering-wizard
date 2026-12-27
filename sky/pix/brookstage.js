// 개울의 땅. 물과 바닥의 높이는 마을 엔진의 것(lands/brook_ground.js, stream.js)이고, 물은 북에서 남으로 흐른다. 물이 불고 바닥이 메워지면 그림도 따라 바뀐다
import { SPOTS, HOMES } from '../land.js'; import { HW, HD } from '../solid.js'; import { midX, halfW, ROWS, lift, FRUIT } from '../lands/brook_ground.js'; import { LV } from '../stream.js'; import { height, bare as worn } from '../terrain.js'; import { dug, DUG, WET, WMATS, pond, top } from './dug.js';
import { MATS as M0, TIMES, todAt as tod, hs, nn } from './skystage.js'; export { TIMES, hs, nn }; const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; void SPOTS; void DUG;
export const MATS = { ...M0, ...WMATS, 3: { base: '8b8781', rough: 0.05, phys: { hold: 2 } }, 31: { base: '427f8e' }, 62: { base: '6f8b8a' } }, todAt = tod, rimAt = () => 33.6, FAR = [];
const RID = Object.values(ROWS).flat(), RIDGE = (x, z) => RID.some(([a, b]) => Math.abs(x - a) < 2.4 && Math.abs(z - b) < 0.40);
export const off = (x, z) => Math.abs(x - midX(z)) - halfW(z);
export const soil = (x, z) => RID.some(([a, b]) => Math.abs(x - a) < 2.6 && Math.abs(z - b) < 0.75) || off(x, z) < 0.12 || Math.hypot(x + 2.0, z + 4.6) < 1.7 || Math.hypot(x - 8.4, z + 3.2) < 1.6;
// 집은 터를 고르고 앉혔다. 마루 밑의 땅은 마루보다 낮다
const under = (x, z) => Object.values(HOMES).some((h) => { const a = x - h.x, b = z - h.z, u = a * h.f[1] - b * h.f[0], v = a * h.f[0] + b * h.f[1]; return Math.abs(u) < HW - 0.05 && Math.abs(v) < HD - 0.05; });
export const bare = worn, landH = (x, z) => (under(x, z) ? Math.min(height(x, z), -0.06) : height(x, z)) + dug(x, z);
// 줄마다의 수위. 아직 세지 않았으면 평소 높이
const Z0 = -(WET.half) + 0.25;
export const level = (z) => { if (!LV.H) return -0.86; const n = LV.H.length, u = Math.max(0, Math.min(n - 1.001, (z - Z0) / 0.5)), i = Math.floor(u), f = u - i; return LV.H[i] * (1 - f) + LV.H[i + 1] * f; };
export const may = (x, z) => off(x, z) < 2.6;
// 기슭을 넘은 물은 가장자리로 갈수록 땅에 잦아든다
export const surf = (x, z) => { const l = level(z), o = off(x, z); return o < 0.3 ? l : l - sm(0.3, 2.4, o) * (Math.max(0, l - landH(x, z)) + 0.06); };
for (let i = 0; i < 84; i++) { const a = (i / 84) * 6.2832, r = 25.6 + hs(i, 3) * 7, x = Math.cos(a) * r, z = Math.sin(a) * r; if (off(x, z) > 1.4 && Math.hypot(x, z) < 33) FAR.push([x, z, hs(i, 5) < 0.2 ? 1 : 0]); }
FAR.push(...FRUIT.map(([x, z]) => [x, z, 2]));
const mid = `float BMX(float z){return 2.95+.45*sin(z*.33+2.2)*smoothstep(3.,14.,abs(z));}`;
const glsl = pond(0.05, 1) + mid + `
void stones(vec2 p,inout float m,inout float t,inout vec3 n,float dark){vec2 q=p*vec2(3.3,3.8);vec2 i=floor(q);float bd=9.,id=0.;vec2 bc=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=i+vec2(x,y);vec2 h=vec2(h2(c),h2(c+17.));vec2 e=(c+.5+(h-.5)*.8-q)*vec2(1.,1.15);float d=length(e)-(.26+.28*h2(c+5.));if(d<bd)bd=d,id=h2(c+3.),bc=e;}
 if(bd<0.){m=id>.74?4.:3.;t=(id-.5)*2.8+(bd>-.09?-1.3:.4)-dark;n=normalize(n+vec3(-bc.x*1.6,0.,-bc.y*1.6));}else{m=2.;t=(vn(p*17.)-.5)*1.6-1.2-dark;}}
void landMat(vec3 w,vec4 M,inout float m,inout float t,inout vec3 n){vec2 p=w.xz;float ny=n.y;${top}float g=vn(p*vec2(13.,5.)+vec2(0,vn(p*3.)*3.)),big=fb(p*.32);
 m=1.;t=(g-.5)*2.7+(big-.47)*5.0-.45;float gust=sin(uT*1.3-p.x*.35-p.y*.22)*.5+sin(uT*2.1-p.x*.7+p.y*.4)*.3;t+=gust*.3;n=normalize(n+vec3((g-.5)*.5,0,.05));
 if(M.a>.5){m=2.;t=(vn(p*vec2(5.,9.))-.5)*2.6-.7+(n.z>.05?-.6:.3);}
 float pd=M.b+(fb(p*1.6)-.47)*1.1;
 if(pd<.78&&ny>.6&&M.a<.5){m=2.;t=(fb(p*4.)-.47)*3.-.3+smoothstep(.78,.4,pd)*.5;if(pd>.62)t-=.7;if(vn(p*9.)>.78)m=3.,t=.3+vn(p*21.);}
 // 돌밭: 둥근 돌이 깔린다
 float rock=max(1.-smoothstep(1.2,1.9,length(p-vec2(-2.,-4.6))),1.-smoothstep(1.1,1.7,length(p-vec2(8.4,-3.2))));if(rock>.25+.4*vn(p*2.3)){stones(p,m,t,n,0.);}
 // 무너진 흙비탈: 붉은 속흙이 드러났다
 if(length((p-vec2(-3.4,14.2))*vec2(1.,1.5))<1.5+.5*vn(p*3.)){m=2.;t=(fb(p*3.)-.47)*3.6+.2;}
 // 개울 안: 물가는 진흙, 바닥은 자갈. 사람이 부은 것은 모난 돌이 쌓여 보인다
 float lv=M.g>-90.?M.g:-9.,cut=w.y;
 if(M.g>-90.&&cut<-.10-.06*vn(p*4.)){float dark=smoothstep(.05,-.10,w.y-lv)*1.2+.3*step(ny,.7);if(ny>.80||Q.b>.05)stones(p*1.02,m,t,n,dark+.2);else{m=2.;t=(vn(vec2(p.y*2.,w.y*14.))-.5)*2.6-.9-dark;if(vn(p*6.+w.y*3.)>.74)m=24.,t=-.4;}}
 if(Q.b>.05&&M.g>-90.)stones(p*1.35,m,t,n,smoothstep(.06,-.06,w.y-lv)*1.3-.35);else if(abs(Q.b)>.013+.012*jig&&M.a<.5){m=2.;float cl0=vn(p*vec2(8.,8.));t=(cl0-.5)*2.4+(Q.b<0.?-.9:.35);if(Q.b>0.&&cl0>.74)m=3.,t=.4;}
 if(m<2.5||m==3.||m==4.)t-=(m==1.?.55:1.2)*smoothstep(.42,.95,Q.g+jig*.22)+.5*smoothstep(.0012,.004,Q.r);}
// 물: 얕고 빠른 데에서 부서지고, 불면 흙빛이 돈다
void waterMat(vec3 w,vec4 M,inout float m,inout float t,inout vec3 n){float dp=M.g-M.r;vec2 p=w.xz;float u=p.x-BMX(p.y),hi=smoothstep(-.7,-.1,M.g);float v=1.+1.2*hi;float s=vn(vec2(u*3.4+vn(p*1.1)*1.3,p.y*.8-uT*1.3*v)),s2=vn(vec2(u*8.,p.y*2.-uT*2.2*v));m=31.;t=-2.1*smoothstep(.2,1.35,dp)+.7*smoothstep(.5,.1,dp)+(vn(p*vec2(1.4,.5)+vec2(0,-uT*.35))-.5)*1.2;n=vec3(0,1,0);float ed=(.05+.06*vn(p*4.+vec2(0,-uT*.9)))*(1.-.72*hi),rif=smoothstep(.55,.15,dp);
 if(dp<ed||s*.7+s2*.3>.82-rif*.15-hi*.08){m=29.;t=dp<ed?.3:s2*2.-.7;}else if(s>.60)t+=.8;if(m==31.&&vn(p*vec2(2.6,.7)+vec2(0,-uT*1.1))*.55+vn(p*vec2(7.,2.)+vec2(0,-uT*1.9))*.25+hi*.75>1.02)t+=.5,m=62.;
 /* 얕은 데서는 부어 놓은 돌이 비쳐 보인다 */float fb0=wet(p).b;if(fb0>.05&&dp<1.0&&m!=29.){float m2=m,t2=t;vec3 n2=n;stones(p*1.35,m2,t2,n2,.9+dp*1.7);if(m2>2.5)m=m2,t=t2;}}`;
const sky = `float stageR(){return 0.;}float stageRim(float a){return 0.;}void stageFloor(vec2 w,inout float m,inout float t,inout vec3 n){}bool stageSide(float a,float y,inout float m,inout float t,inout vec3 n){return false;}
vec3 stageSky(vec2 p0,float b0){vec2 w=p0*.05+vec2(uT*.009,0);float a=fb(w*1.3+fb(w*2.1)*.8);float l=floor(clamp((a-.3)*2.4,0.,1.)*6.+b0*.8)/6.;return uFog.rgb*mix(.72,1.06,l);}`;
export const STAGE = { pointer: false, reflect: 0.0, times: TIMES, smoke: 29, fogY: [-3.4, -10], minS: 5, walk: 60, liftAt: lift, lift: '0.', wet: WET, land: { x0: -34, z0: -34, x1: 34, z1: 34, step: 0.2, h: landH, water: (x, z) => (may(x, z) ? surf(x, z) : -99), may, path: (x, z) => bare(x, z) + 0.55, field: (x, z) => (RIDGE(x, z) ? 1 : 0), on: (x, z) => Math.hypot(x, z) < 33.6 + 0.8 * (nn(Math.atan2(z, x) * 5 + 9, 3) - 0.5), glsl }, glsl: sky };
