// 물과 파헤친 땅의 그림. 어느 땅에서나 같다. 물의 깊이와 흙이 젖은 만큼과 판 깊이는 마을 엔진의 격자에서 온다
import { WATER } from '../land.js';
export const DUG = { n: 1, half: 24, cut: null }, WET = WATER ? { n: Math.round((2 * WATER.half) / WATER.cell), half: WATER.half } : null;
// 사람들이 파고 돋운 만큼(m)
export const dug = (x, z) => { const { n, half, cut } = DUG; if (!cut) return 0; const u = ((x + half) / (2 * half)) * n - 0.5, v = ((z + half) / (2 * half)) * n - 0.5, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) return 0; const f = u - i, g = v - j, k = j * n + i; return (cut[k] * (1 - f) + cut[k + 1] * f) * (1 - g) + (cut[k + n] * (1 - f) + cut[k + n + 1] * f) * g; };
export const WMATS = { 62: { base: '728a90', mirror: 1 }, 63: { base: '93a5a6' } };
// dir 물결이 흐르는 쪽
export const pond = (x, z) => `
void pond(vec3 w,float d,float run,inout float m,inout float t,inout vec3 n){vec2 p=w.xz,dn=vec2(${x.toFixed(3)},${z.toFixed(3)});float a=dot(p,dn),c=dot(p,vec2(-dn.y,dn.x)),s=vn(vec2(c*7.,a*1.6-uT*(1.2+run*2.)));m=62.;t=-.9*smoothstep(.01,.09,d)+(vn(p*2.3)-.5)*.7;n=vec3(0,1,0);if(run>.12&&s>.80-.14*run)m=63.,t=.2+(s-.7)*2.;else if(s>.66)t+=.7;}
// 얕은 물에서는 바닥의 도드라진 데가 드러난다
bool dry(vec2 p,float d,float jig){return d<.0045+.004*jig||(d<.045&&vn(p*5.3+3.)*.62+vn(p*13.)*.38>.53+d*9.);}`;
export const top = `vec4 Q=wet(p);float jig=vn(p*6.)-.5;vec2 gc=vec2(wet(p+vec2(.25,0)).b-wet(p-vec2(.25,0)).b,wet(p+vec2(0,.25)).b-wet(p-vec2(0,.25)).b)*2.;n=normalize(n-vec3(gc.x,0,gc.y)*1.9);
 if(!dry(p,Q.r,jig)&&n.y>.6){pond(w,Q.r,Q.a,m,t,n);return;}`;
// 판 데는 속흙이 드러나 붉고, 돋운 데는 성긴 흙덩이다. 젖은 흙은 어둡다
export const end = `if(abs(Q.b)>.013+.012*jig&&M.a<.5){m=2.;float cl0=vn(p*vec2(8.,8.));t=(cl0-.5)*2.4+(Q.b<0.?-.9:.35);if(Q.b>0.&&cl0>.74)m=3.,t=.4;}
 if(m<2.5||m==3.||m==4.)t-=(m==1.?.55:1.6)*smoothstep(.42,.95,Q.g+jig*.22)+.5*smoothstep(.0012,.004,Q.r);`;
