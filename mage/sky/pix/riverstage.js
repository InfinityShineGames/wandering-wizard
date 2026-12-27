// 강가의 땅. 물과 땅의 경계는 마을 엔진의 것(lands/river_ground.js)이고, 물은 북에서 남으로 흐른다
import { SPOTS } from '../land.js'; import { roadAt } from '../nav.js'; import { OUTER } from '../solid.js'; import { bankX, RIDGES } from '../lands/river_ground.js';
import { height, bare as worn } from '../terrain.js'; import { dug, WET, WMATS, pond, top, end } from './dug.js'; import { FALL } from '../lands/river_ground.js'; import { lift } from '../lands/river_ground.js';
import { MATS as M0, TIMES, todAt as tod, hs, nn } from './skystage.js'; export { TIMES, hs, nn };
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const MATS = { ...M0, ...WMATS, 3: { base: '8c8880', rough: 0.05, phys: { hold: 2 } }, 31: { base: '3a86a6', mirror: 1 } }, todAt = tod;
export const rimAt = () => 33.6; const RIDGE = (x, z) => RIDGES.some(([a, b]) => Math.abs(x - a) < 2.5 && Math.abs(z - b) < 0.42), WIDE = 11.5;
const off = (x, z) => x - bankX(z), far = (o, x, z) => { const a = x - o.x, b = z - o.z; if (o.r !== undefined) return Math.hypot(a, b) - o.r; const u = Math.abs(a * o.c - b * o.s) - o.w, v = Math.abs(a * o.s + b * o.c) - o.d; return Math.hypot(Math.max(0, u), Math.max(0, v)); };
export const soil = (x, z) => (x > 17.6 && x < 23.6 && z > 2.0 && z < 8.8) || off(x, z) < 0.55 && off(x, z) > -WIDE - 0.4 || Math.hypot(x + 9.4, (z - 14.6) * 0.72) < 3.1;
// 땅의 높이와 밟힌 데는 마을 엔진의 것(terrain.js)이고, 그림은 그대로 따른다
export const bare = worn, landH = (x, z) => height(x, z) + dug(x, z);
const waterH = (x, z) => { const d = off(x, z); return d < 0.9 && d > -WIDE - 1.6 ? -0.17 : -99; };
// 강 건너와 마을 뒤의 숲. 걸어서 닿지 않는 곳이다
export const FAR = []; { for (let i = 0; i < 46; i++) { const z = -32 + (i * 65) / 46, x = bankX(z) - WIDE - 2.6 - hs(i, 3) * 7.5; if (Math.hypot(x, z) < 33) FAR.push([x, z, hs(i, 5) < 0.18 ? 1 : 0]); } for (let i = 0; i < 40; i++) { const a = -1.75 + (i / 39) * 3.6, r = 30.8 + hs(i, 7) * 2.2, x = Math.cos(a) * r, z = Math.sin(a) * r; if (off(x, z) > 2) FAR.push([x, z, hs(i, 9) < 0.2 ? 1 : 0]); } }
const glsl = pond(-0.94, 0.34) + `
float RXG(float z){return -12.4+1.1*sin(z*.17+.6);}
void landMat(vec3 w,vec4 M,inout float m,inout float t,inout vec3 n){vec2 p=w.xz;float ny=n.y;${top}float g=vn(p*vec2(13.,5.)+vec2(0,vn(p*3.)*3.)),big=fb(p*.32);
 m=1.;t=(g-.5)*2.7+(big-.47)*5.2-.35;float gust=sin(uT*1.3-p.x*.35-p.y*.22)*.5+sin(uT*2.1-p.x*.7+p.y*.4)*.3;t+=gust*.35;n=normalize(n+vec3((g-.5)*.5,0,.05));
 if(M.a>.5){m=2.;t=(vn(p*vec2(5.,9.))-.5)*2.6-.5+(n.z>.05?-.6:.3);}
 float pd=M.b+(fb(p*1.6)-.47)*1.1;
 if(pd<.78&&ny>.6&&M.a<.5){m=2.;t=(fb(p*4.)-.47)*3.-.1+smoothstep(.78,.4,pd)*.5;if(pd>.62)t-=.7;if(vn(p*9.)>.80)m=3.,t=.3+vn(p*21.);}
 // 물가: 젖은 모래에서 자갈로, 자갈톱에는 둥근 돌이 깔린다
 float bar=1.-smoothstep(2.4,4.2,length((p-vec2(-9.4,14.6))*vec2(1.,.72)));
 {float wet=step(-1.,M.g),e=wet>.5?w.y-M.g:.5;float lim=.13+.10*vn(p*3.);if((wet>.5&&e<lim)||bar>.30+.35*vn(p*2.3)){vec2 q=p*vec2(3.1,3.6);vec2 i=floor(q);float bd=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=i+vec2(x,y);vec2 h=vec2(h2(c),h2(c+17.));float d=length((c+.5+(h-.5)*.8-q)*vec2(1.,1.2))-(.24+.26*h2(c+5.));if(d<bd)bd=d,id=h2(c+3.);}
  if(bd<0.&&(bar>.15||id>.45)){m=id>.72?4.:3.;t=(id-.5)*3.+(bd>-.08?-1.2:.4)-(e<.03?1.2:0.);n=normalize(n+vec3(.25*(id-.5),0,.25*(id-.5)));}else{m=2.;t=(vn(p*17.)-.5)*1.6+(e<.05?-1.7:.7);}}}
 ${end}}
void waterMat(vec3 w,vec4 M,inout float m,inout float t,inout vec3 n){float dp=M.g-M.r;vec2 p=w.xz;float u=p.x-RXG(p.y);float s=vn(vec2(u*3.2+vn(p*1.1)*1.4,p.y*.7-uT*1.1)),s2=vn(vec2(u*8.,p.y*1.8-uT*1.9));m=31.;t=-.5*smoothstep(.3,1.,dp);n=vec3(0,1,0);float ed=.07+.07*vn(p*4.+vec2(0,-uT*.9));float rif=smoothstep(3.4,1.,length((p-vec2(-14.6,-9.6))*vec2(.8,.6)));/* 여울: 바닥이 얕아 물이 부서진다 */
 if(dp<ed||s*.7+s2*.3>.775-rif*.16){m=29.;t=dp<ed?.4:s2*2.-.5;}else if(s>.60)t+=.8;}`;
const sky = `float stageR(){return 0.;}float stageRim(float a){return 0.;}void stageFloor(vec2 w,inout float m,inout float t,inout vec3 n){}bool stageSide(float a,float y,inout float m,inout float t,inout vec3 n){return false;}
vec3 stageSky(vec2 p0,float b0){vec2 w=p0*.05+vec2(uT*.008,0);float a=fb(w*1.3+fb(w*2.1)*.8);float l=floor(clamp((a-.3)*2.4,0.,1.)*6.+b0*.8)/6.;return uFog.rgb*mix(.70,1.06,l);}`;
export const STAGE = { pointer: false, reflect: 0.0, times: TIMES, smoke: 29, fogY: [-1.6, -9], minS: 5, walk: 60, lift: `(${FALL.toFixed(4)}*(p.x+12.))`, liftAt: lift, wet: WET, land: { x0: -34, z0: -34, x1: 34, z1: 34, step: 0.2, h: landH, water: waterH, path: (x, z) => bare(x, z) + 0.55, field: (x, z) => (RIDGE(x, z) ? 1 : 0), on: (x, z) => Math.hypot(x, z) < 33.6 + 0.8 * (nn(Math.atan2(z, x) * 5 + 9, 3) - 0.5), glsl }, glsl: sky };
