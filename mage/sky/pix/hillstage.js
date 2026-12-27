// 비탈의 땅. 산허리를 깎아 층층이 낸 터의 높이는 마을 엔진의 땅 자료(lands/hill_ground.js)와 같다. 북쪽이 높고 남쪽 아래는 구름이다
import { SPOTS } from '../land.js'; import { roadAt } from '../nav.js'; import { ROWS, SPRING, STEP, FALL, LEAN, lift } from '../lands/hill_ground.js'; import { height, bare as worn } from '../terrain.js'; import { dug, WET } from './dug.js';
import { MATS as M0, TIMES, todAt as tod, hs, nn } from './skystage.js'; export { TIMES, hs, nn };
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const MATS = { ...M0, 3: { base: '8b8580', rough: 0.05, phys: { hold: 2 } }, 31: { base: '4a8aa0', mirror: 1 }, 62: { base: '728a90', mirror: 1 }, 63: { base: '93a5a6' } }, todAt = tod, rimAt = () => 33.6, FAR = [];
const RID = Object.values(ROWS).flat(), RIDGE = (x, z) => RID.some(([a, b]) => Math.abs(x - a) < 2.4 && Math.abs(z - b) < 0.40);
export const soil = (x, z) => RID.some(([a, b]) => Math.abs(x - a) < 2.6 && Math.abs(z - b) < 0.75) || Math.hypot(x - SPRING[0], z - SPRING[1]) < 1.15;
export const bare = worn;
export { DUG } from './dug.js';
// 땅의 높이는 마을 엔진의 것(terrain.js)이고, 그림은 그대로 따른다
export const landH = (x, z) => height(x, z) + dug(x, z);
const waterH = (x, z) => (Math.hypot(SPRING[0] - x, SPRING[1] - z) < 1.1 ? -0.13 : -99);
for (let i = 0; i < 74; i++) { const a = Math.PI + (i / 73) * Math.PI, r = 26 + hs(i, 3) * 6.5, x = Math.cos(a) * r, z = Math.sin(a) * r; FAR.push([x, z, hs(i, 5) < 0.2 ? 1 : 0]); } for (let i = 0; i < 16; i++) { const s = i & 1 ? 1 : -1, z = 2 + hs(i, 11) * 15; FAR.push([s * (25.5 + hs(i, 13) * 6), z, hs(i, 9) < 0.3 ? 1 : 0]); }
const steps = STEP.map(([a, b, u, v]) => `${(v - u).toFixed(3)}*smoothstep(${a.toFixed(2)},${b.toFixed(2)},p.y)`).join('+');
const glsl = `
void pond(vec3 w,float d,float run,inout float m,inout float t,inout vec3 n){vec2 p=w.xz,dn=vec2(-.196,.981);float a=dot(p,dn),c=dot(p,vec2(-dn.y,dn.x)),s=vn(vec2(c*7.,a*1.6-uT*(1.2+run*2.)));m=62.;t=-.9*smoothstep(.01,.09,d)+(vn(p*2.3)-.5)*.7;n=vec3(0,1,0);if(run>.12&&s>.80-.14*run)m=63.,t=.2+(s-.7)*2.;else if(s>.66)t+=.7;}
// 얕은 물에서는 바닥의 도드라진 데가 드러난다
bool dry(vec2 p,float d,float jig){return d<.0045+.004*jig||(d<.045&&vn(p*5.3+3.)*.62+vn(p*13.)*.38>.53+d*9.);}
void landMat(vec3 w,vec4 M,inout float m,inout float t,inout vec3 n){vec2 p=w.xz;vec4 Q=wet(p);float ny=n.y;float jig=vn(p*6.)-.5;vec2 gc=vec2(wet(p+vec2(.25,0)).b-wet(p-vec2(.25,0)).b,wet(p+vec2(0,.25)).b-wet(p-vec2(0,.25)).b)*2.;n=normalize(n-vec3(gc.x,0,gc.y)*1.9);
 if(!dry(p,Q.r,jig)){pond(w,Q.r,Q.a,m,t,n);return;}float g=vn(p*vec2(13.,5.)+vec2(0,vn(p*3.)*3.)),big=fb(p*.32);
 m=1.;t=(g-.5)*2.7+(big-.47)*5.-.55;float gust=sin(uT*1.3-p.x*.35-p.y*.22)*.5+sin(uT*2.1-p.x*.7+p.y*.4)*.3;t+=gust*.3;n=normalize(n+vec3((g-.5)*.5,0,.05));
 if(M.a>.5){m=2.;t=(vn(p*vec2(5.,9.))-.5)*2.6-.9+(n.z>.05?-.6:.3);}
 float pd0=M.b+(fb(p*1.6)-.47)*.5;
 // 깎아 낸 비탈: 흙이 흘러내리지 않게 돌을 줄지어 박고, 틈에는 풀이 난다
 bool wayy=pd0<.62;if(ny<.80&&M.a<.5&&w.z<14.&&w.z>-15.&&wayy){/* 길이 지나는 데는 돌계단 */float st=w.y/.219,fs=fract(st);m=3.;t=(h2(vec2(floor(p.x/.62+floor(st)*.5),floor(st)))-.5)*1.6+(fs>.55?1.5:-1.3)-(fs<.12?1.:0.)-(abs(fract(p.x/.62+floor(st)*.5)-.5)>.46?1.4:0.);n=fs>.55?vec3(0,1,0):vec3(0,.2,1);return;}
 if(ny<.80&&M.a<.5&&w.z<14.&&w.z>-15.){float rw=w.y/.30+vn(vec2(p.x*1.2,1.))*.5,ri=floor(rw);float cx=p.x/.52+.5*mod(ri,2.)+vn(vec2(ri,p.x*.7))*.8;vec2 f=vec2(fract(cx),fract(rw))-.5;float id=h2(vec2(floor(cx),ri)),e=max(abs(f.x)*1.05,abs(f.y)*1.1)+.13*vn(vec2(p.x*7.,w.y*8.));if(id>.07&&e<.50){m=3.;t=(id-.5)*2.4-.5+(e>.43?-1.5:.25)+(vn(vec2(p.x*15.,w.y*15.))-.5)*1.2;n=normalize(n+vec3(f.x*1.1,.35+f.y*.8,.35));if(vn(p*5.+w.y*3.)>.70)m=24.;}else{m=vn(p*7.+w.y*5.)>.5?24.:2.;t-=1.9;}if(ny>.70)m=1.,t=.2;}
 float pd=M.b+(fb(p*1.6)-.47)*1.1;
 if(pd<.78&&M.a<.5){m=2.;t=(fb(p*4.)-.47)*3.-.5+smoothstep(.78,.4,pd)*.5;if(pd>.62)t-=.7;if(vn(p*9.)>.76)m=3.,t=.2+vn(p*21.);}
 // 판 데는 속흙이 드러나 붉고, 돋운 데는 성긴 흙덩이다
 if(abs(Q.b)>.013+.012*jig&&M.a<.5){m=2.;float cl0=vn(p*vec2(8.,8.));t=(cl0-.5)*2.4+(Q.b<0.?-.9:.35);if(Q.b>0.&&cl0>.74)m=3.,t=.4;}
 // 젖은 흙은 어둡다. 풀은 조금만
 t-=(m==2.||m==3.?1.7:.55)*smoothstep(.42,.95,Q.g+jig*.22)+.5*smoothstep(.0012,.004,Q.r);
 if(M.g>-90.&&w.y-M.g<.10+.08*vn(p*5.)){m=3.;t=(vn(p*9.)-.5)*2.-1.;}}
void waterMat(vec3 w,vec4 M,inout float m,inout float t,inout vec3 n){float dp=M.g-M.r;vec2 p=w.xz;float s=vn(p*3.2+vec2(uT*.35,-uT*.2));m=31.;t=-.4*smoothstep(.1,.4,dp);n=vec3(0,1,0);if(dp<.05+.05*vn(p*6.+uT*.4)||s>.80){m=29.;t=.2;}else if(s>.62)t+=.7;}`;
const sky = `float stageR(){return 0.;}float stageRim(float a){return 0.;}void stageFloor(vec2 w,inout float m,inout float t,inout vec3 n){}bool stageSide(float a,float y,inout float m,inout float t,inout vec3 n){return false;}
vec3 stageSky(vec2 p0,float b0){vec2 w=p0*.05+vec2(uT*.010,0);float a=fb(w*1.3+fb(w*2.1)*.8);float l=floor(clamp((a-.3)*2.4,0.,1.)*6.+b0*.8)/6.;return uFog.rgb*mix(.72,1.08,l);}`;
export const STAGE = { pointer: false, reflect: 0.0, times: TIMES, smoke: 29, fogY: [-0.8, -6], minS: 5, walk: 60, lift: `(${STEP[0][2].toFixed(2)}+${steps}-${FALL}*p.y+${LEAN}*p.x)`, wet: WET, liftAt: lift, land: { x0: -34, z0: -34, x1: 34, z1: 34, step: 0.2, h: landH, water: waterH, path: (x, z) => bare(x, z) + 0.55, field: (x, z) => (RIDGE(x, z) ? 1 : 0), on: (x, z) => Math.hypot(x, z) < 33.6 + 0.8 * (nn(Math.atan2(z, x) * 5 + 9, 3) - 0.5), glsl }, glsl: sky };
