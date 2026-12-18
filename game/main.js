// 늑대 마을의 마법사 — engine. Content lists live in data.js.
import {createFrame,clearFrame,createFx,composite} from '../pixelfx/core/index.js';
import * as fxBoom from '../pixelfx/fx/explosions/small-explosion.js';
import * as fxZap from '../pixelfx/fx/lightning/zap-hit.js';
import * as fxPoof from '../pixelfx/fx/spawn/poof.js';
import {ICON,SPELLS,SPELL_MAX,ENEMIES,ALLIES,META,CHAPTERS,SKINS,REACTIONS,SPELL_STATUS,RELIC_SLOTS,RELICS,SHOP,RUNES,GEMS,BODY,SIDES,SIDE_NAME,SPECIAL,EQUIPS,START_EQUIP,ACTIVITIES} from './data.js';
import {applySkin,icon} from './skin.js';
// 장의 재질을 입힌다. ?skin=stone 처럼 주소로 다른 재질을 미리 볼 수 있다.
const skinOverride=new URLSearchParams(location.search).get('skin');
let skinNow='';
function useChapterSkin(ch){const id=skinOverride&&SKINS[skinOverride]?skinOverride:ch.skin;if(id===skinNow)return;skinNow=id;applySkin(SKINS[id]||SKINS.wood,id)}
useChapterSkin(CHAPTERS[0]);
{
const C=.5,G=88,WM=44,TP=32,S2=Math.SQRT1_2,PI=Math.PI,UP=new THREE.Vector3(0,1,0);
const $=id=>document.getElementById(id);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse=matchMedia('(pointer: coarse)').matches;
const R=Math.random,clamp=(v,a,b)=>v<a?a:v>b?b:v;
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ---------- renderer ---------- */
const view=$('view'),ov=$('ov'),og=ov.getContext('2d');
const DPR=Math.min(devicePixelRatio||1,coarse?1.75:2);
let pixelMode=true,pk=3,rt=null,VW=1,VH=1;
const renderer=new THREE.WebGLRenderer({canvas:view,antialias:false});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.BasicShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x26331d);
let W=1,H=1,zoom=1;
const cam=new THREE.OrthographicCamera(-10,10,10,-10,.1,200);
const camOff=new THREE.Vector3(18,22,18),camT=new THREE.Vector3(WM/2,0,WM/2),camBias=new THREE.Vector3();
const blitScene=new THREE.Scene(),blitCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),blitMat=new THREE.MeshBasicMaterial({toneMapped:false});blitScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),blitMat));
function resize(){W=innerWidth;H=innerHeight;renderer.setPixelRatio(DPR);renderer.setSize(W,H,false);ov.width=W*DPR;ov.height=H*DPR;
 const a=W/H,vh=(a<1?9.5:7)/zoom,dw=Math.round(W*DPR),dh=Math.round(H*DPR);let asp=a;VW=W;VH=H;
 if(pixelMode){pk=Math.max(2,Math.round(dh/(2*vh*32)));const w=Math.ceil(dw/pk),h=Math.ceil(dh/pk);
  if(!rt)rt=new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false});else rt.setSize(w,h);
  const rx=dw/(w*pk),ry=dh/(h*pk);rt.texture.repeat.set(rx,ry);rt.texture.offset.set(0,1-ry);blitMat.map=rt.texture;blitMat.needsUpdate=true;
  asp=w/h;VW=w*pk/DPR;VH=h*pk/DPR;pMat.size=3.2/DPR}else pMat.size=5.5*zoom*(a<1?1.2:1);
 const v=pixelMode?vh*(VH/H):vh;cam.left=-v*asp;cam.right=v*asp;cam.top=v;cam.bottom=-v;cam.updateProjectionMatrix()}
const hemi=new THREE.HemisphereLight(0xe2ebff,0x4a3b28,.62);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff0d4,.95);sun.castShadow=true;sun.shadow.mapSize.set(coarse?1024:2048,coarse?1024:2048);
Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,near:1,far:90});sun.shadow.bias=-.0008;sun.shadow.camera.updateProjectionMatrix();scene.add(sun,sun.target);
const fxLight=new THREE.PointLight(0xff8a3a,0,10,2),ballLight=new THREE.PointLight(0xff9a40,0,6,2);scene.add(fxLight,ballLight);

/* ---------- textures & materials ---------- */
function ctex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;return t}
const woodTex=ctex(16,16,g=>{const P=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};P('#5e3e22',0,0,16,16);P('#b98550',1,1,14,6);P('#9a6838',1,9,14,6);P('#c99560',1,1,14,1);P('#a8743f',1,9,14,1);P('#7d5430',9,2,1,4);P('#7d5430',4,10,1,4);P('#d8a66c',3,3,1,1);P('#b07a46',11,12,1,1)});
const stoneTex=ctex(16,16,g=>{const P=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};P('#3e3d3a',0,0,16,16);P('#8e8c85',1,1,14,14);P('#a8a69e',1,1,14,2);P('#b8b6ae',1,1,13,1);P('#74726c',1,12,14,3);P('#6a6863',13,3,2,9);P('#9c9a92',4,6,2,1);P('#7e7c76',9,9,1,1)});
const dotTex=ctex(32,32,g=>{const gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.7)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,32,32)});
const lam=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:c},o||{}));
const trunkMat=lam(0x6b4a2b),leafMats=[lam(0x3d7432),lam(0x4f8a3c),lam(0x2f6430)];
const HPV={1:1,2:2};

/* ---------- ground ---------- */
const gcv=document.createElement('canvas');gcv.width=gcv.height=WM*TP;const gg=gcv.getContext('2d');
const gtex=new THREE.CanvasTexture(gcv);gtex.magFilter=THREE.NearestFilter;gtex.minFilter=THREE.NearestMipmapNearestFilter;
const ground=new THREE.Mesh(new THREE.PlaneGeometry(WM,WM),lam(0xffffff,{map:gtex}));ground.rotation.x=-PI/2;ground.position.set(WM/2,0,WM/2);ground.receiveShadow=true;ground.material.depthWrite=false;ground.renderOrder=-2;scene.add(ground);
const outer=new THREE.Mesh(new THREE.PlaneGeometry(WM*5,WM*5),lam(0x2a3a20));outer.rotation.x=-PI/2;outer.position.set(WM/2,-.02,WM/2);outer.receiveShadow=true;outer.material.depthWrite=false;outer.renderOrder=-3;scene.add(outer);
const HOUSES=[[5,5,7,6,'e'],[13,4,5,5,'s'],[27,5,8,6,'w'],[34,14,5,5,'s'],[5,27,6,7,'e'],[28,28,7,6,'n'],[14,31,5,5,'n']];
const RUINS=[[15,15,18,15],[15,16,15,18],[27,16,29,16],[29,17,29,18],[9,15,11,15]];
const road=(x,z)=>Math.abs(x-22.5)<1.5||Math.abs(z-22.5)<1.5;
function paintGround(village=true){const rnd=mulberry(11),s=TP*C;
 for(let j=0;j<G;j++)for(let i=0;i<G;i++){const x=(i+.5)*C,z=(j+.5)*C;gg.fillStyle=road(x,z)?`hsl(36,${18+rnd()*6}%,${31+rnd()*5}%)`:`hsl(${88+rnd()*14},${30+rnd()*10}%,${27+rnd()*6}%)`;gg.fillRect(i*s,j*s,s,s)}
 for(const [x,y,w,h] of village?HOUSES:[]){const s2=TP*C;for(let j=2*y+1;j<2*(y+h)-1;j++)for(let i=2*x+1;i<2*(x+w)-1;i++){gg.fillStyle=`hsl(30,${30+rnd()*8}%,${30+rnd()*5}%)`;gg.fillRect(i*s2,j*s2,s2,s2);gg.fillStyle='rgba(0,0,0,.25)';gg.fillRect(i*s2,j*s2,s2,1)}}
 for(let k=0;k<300;k++){const x=rnd()*WM*TP,y=rnd()*WM*TP;if(road(x/TP,y/TP))continue;gg.fillStyle=rnd()<.5?'rgba(190,220,120,.35)':'rgba(240,230,160,.5)';gg.fillRect(x,y,2,2)}
 gg.strokeStyle='rgba(0,0,0,.06)';gg.lineWidth=1;gg.beginPath();for(let k=0;k<=G;k++){const p=k*TP*C+.5;gg.moveTo(p,0);gg.lineTo(p,WM*TP);gg.moveTo(0,p);gg.lineTo(WM*TP,p)}gg.stroke();gtex.needsUpdate=true}
const DEC=96,decTex=ctex(16,16,g=>{const B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.hypot(x-7.5,y-7.5)/8;if(d<1&&B[(y&3)*4+(x&3)]/16<1-d*d*1.1){g.fillStyle=`rgba(255,255,255,${d<.5?.85:.6})`;g.fillRect(x,y,1,1)}}});
const decMesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:decTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),DEC);decMesh.setColorAt(0,new THREE.Color());decMesh.count=0;decMesh.renderOrder=-1;decMesh.frustumCulled=false;scene.add(decMesh);let decHead=0;const ZERO_D=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<DEC;i++)decMesh.setMatrixAt(i,ZERO_D);
function decal(x,z,size,col){const i=decHead;decHead=(decHead+1)%DEC;mtx.makeRotationY(R()*PI*2);mtx.scale(new THREE.Vector3(size,1,size));mtx.setPosition(x,.012+i*.00005,z);decMesh.setMatrixAt(i,mtx);vcol.setHex(col);decMesh.setColorAt(i,vcol);decMesh.count=Math.max(decMesh.count,i+1);decMesh.instanceMatrix.needsUpdate=true;decMesh.instanceColor.needsUpdate=true}
function clearDecals(){for(let i=0;i<DEC;i++)decMesh.setMatrixAt(i,ZERO_D);decMesh.instanceMatrix.needsUpdate=true;decMesh.count=0;decHead=0}
function scorch(x,z,r,a){decal(x,z,r*1.7,a>.5?0x2a1a10:0x3a2818)}
function rubble(k,type){if(R()<.5)decal((k%G+.5)*C,(((k/G)|0)+.5)*C,.5+R()*.3,type===1?0x5a3a20:type===2?0x55534e:0x2a4020)}

/* ---------- voxel grid ---------- */
const hgt=new Uint8Array(G*G),vtype=new Uint8Array(G*G),topHp=new Uint8Array(G*G),blk=new Uint8Array(G*G),trees=new Array(G*G).fill(null),treeList=[],rising=new Map();
const MAXV=9000,vGeo=new THREE.BoxGeometry(C,C,C),vMesh={},instCell={};let voxDirty=true,voxPX=-99,voxPZ=-99;
for(const t of [1,2]){const m=new THREE.InstancedMesh(vGeo,lam(0xffffff,{map:t===1?woodTex:stoneTex}),MAXV);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.setColorAt(0,new THREE.Color(1,1,1));m.count=0;m.userData.vt=t;scene.add(m);vMesh[t]=m;instCell[t]=new Int32Array(MAXV)}
const mtx=new THREE.Matrix4(),vcol=new THREE.Color();
function shadeOf(k,l){const s=Math.sin(k*12.9898+l*78.233)*43758.5453;return .8+(s-Math.floor(s))*.24}
function setBlk(k){blk[k]=(hgt[k]>0||trees[k])?1:0}
function setCol(k,t,h){vtype[k]=t;hgt[k]=h;topHp[k]=HPV[t]||0;setBlk(k);voxDirty=true}
function rebuildVox(){const n={1:0,2:0},px=player?player.x:WM/2,pz=player?player.z:WM/2;voxPX=px;voxPZ=pz;
 for(let k=0;k<G*G;k++){const h=hgt[k];if(!h)continue;const t=vtype[k],cx=(k%G+.5)*C,cz=(((k/G)|0)+.5)*C,a=(cx+cz)-(px+pz),b=(cx-cz)-(px-pz);
  const hh=(a>.3&&a<5.5&&Math.abs(b)<2.6)?Math.min(h,1):h,rp=rising.get(k),yo=rp===undefined?0:-(1-rp)*h*C,m=vMesh[t];
  for(let l=0;l<hh;l++){const c=n[t];if(c>=MAXV)break;n[t]++;mtx.makeTranslation(cx,(l+.5)*C+yo,cz);m.setMatrixAt(c,mtx);const sh=shadeOf(k,l)*(l===h-1&&topHp[k]<HPV[t]?.6:1);vcol.setRGB(sh,sh,sh);m.setColorAt(c,vcol);instCell[t][c]=k}}
 for(const t of [1,2]){const m=vMesh[t];m.count=n[t];m.instanceMatrix.updateRange.count=n[t]*16;m.instanceMatrix.needsUpdate=true;if(m.instanceColor){m.instanceColor.updateRange.count=n[t]*3;m.instanceColor.needsUpdate=true}}voxDirty=false}
function dmgCol(k,n){let rem=0;const t=vtype[k];while(n>0&&hgt[k]>0){if(topHp[k]<=n){n-=topHp[k];hgt[k]--;topHp[k]=HPV[t];rem++}else{topHp[k]-=n;n=0}}
 if(rem||n===0)voxDirty=true;if(!hgt[k]){setBlk(k);if(rem)rubble(k,t)}
 if(rem){const cx=(k%G+.5)*C,cz=(((k/G)|0)+.5)*C;debris(cx,cz,t,Math.min(6,rem*2),hgt[k]*C)}return rem}
const treeGeo=(()=>{const parts=[[new THREE.CylinderGeometry(.1,.15,.7,6).translate(0,.35,0),0x6b4a2b],[new THREE.ConeGeometry(.6,1.1,7).translate(0,1.15,0),0x4a8a3c],[new THREE.ConeGeometry(.44,.85,7).rotateY(.7).translate(0,1.65,0),0x4f9440]],pos=[],nor=[],col=[],c=new THREE.Color();
 for(const [g0,hex] of parts){const g=g0.toNonIndexed(),P=g.attributes.position.array,N=g.attributes.normal.array;c.setHex(hex);for(let i=0;i<P.length;i++){pos.push(P[i]);nor.push(N[i])}for(let i=0;i<P.length/3;i++)col.push(c.r,c.g,c.b)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g})();
const treeMesh=new THREE.InstancedMesh(treeGeo,new THREE.MeshLambertMaterial({vertexColors:true}),200);treeMesh.castShadow=treeMesh.receiveShadow=true;treeMesh.frustumCulled=false;treeMesh.setColorAt(0,new THREE.Color());treeMesh.count=0;scene.add(treeMesh);
const TREE_TINT=[0xd8f0d0,0xffffff,0xb0d0a8],tv=new THREE.Vector3();
function addTree(k,hp){if(blk[k])return;const o={k,hp:hp||2,s:.8+R()*.35,cut:1,wob:0,rot:R()*6,tint:TREE_TINT[R()*3|0]};trees[k]=o;treeList.push(o);setBlk(k)}
function drawTrees(dt,px,pz){let i=0;for(const o of treeList){const cx=(o.k%G+.5)*C,cz=(((o.k/G)|0)+.5)*C,a=(cx+cz)-(px+pz),b=(cx-cz)-(px-pz),want=(a>.3&&a<5.5&&Math.abs(b)<2.6)?.3:1;o.cut+=(want-o.cut)*.2;let wx=cx;if(o.wob>0&&dt>0){o.wob-=dt;wx=cx+(R()-.5)*.3*o.wob}
 mtx.makeRotationY(o.rot);mtx.scale(tv.set(o.s,o.s*o.cut,o.s));mtx.setPosition(wx,0,cz);treeMesh.setMatrixAt(i,mtx);vcol.setHex(o.tint);treeMesh.setColorAt(i,vcol);i++}treeMesh.count=i;treeMesh.instanceMatrix.needsUpdate=true;treeMesh.instanceColor.needsUpdate=true}
function dmgTree(k,d){const o=trees[k];if(!o)return;o.hp-=d;const cx=(k%G+.5)*C,cz=(((k/G)|0)+.5)*C;
 if(o.hp<=0){trees[k]=null;treeList.splice(treeList.indexOf(o),1);setBlk(k);debris(cx,cz,3,10,1);dust(cx,cz,16,3);rubble(k,3);sfx('crack')}else{o.wob=.25;debris(cx,cz,3,3,1)}}
const kOf=(x,z)=>clamp(Math.floor(x/C),0,G-1)+clamp(Math.floor(z/C),0,G-1)*G;
function solidAt(x,z){const i=Math.floor(x/C),j=Math.floor(z/C);if(i<0||j<0||i>=G||j>=G)return 9;return blk[i+j*G]}
function buildWorld(village=true){const rnd=mulberry(5),res=new Uint8Array(G*G);
 for(const [x,y,w,h,door] of village?HOUSES:[]){const x0=2*x,x1=2*(x+w)-1,y0=2*y,y1=2*(y+h)-1,cx=x0+w,cy=y0+h;
  for(let j=y0-2;j<=y1+2;j++)for(let i=x0-2;i<=x1+2;i++)if(i>=0&&j>=0&&i<G&&j<G)res[i+j*G]=1;
  const gap=(i,j,side)=>(side==='e'&&i===x1||side==='w'&&i===x0)&&(j===cy-1||j===cy)||(side==='s'&&j===y1||side==='n'&&j===y0)&&(i===cx-1||i===cx);
  const back={e:'w',w:'e',n:'s',s:'n'}[door];
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){if(i>x0&&i<x1&&j>y0&&j<y1)continue;if(gap(i,j,door)||(w>=7&&gap(i,j,back)))continue;setCol(i+j*G,1,3)}}
 for(const [a0,b0,a1,b1] of RUINS)for(let j=2*b0;j<=2*b1+1;j++)for(let i=2*a0;i<=2*a1+1;i++){res[i+j*G]=1;const r=rnd();if(r>.12)setCol(i+j*G,2,1+(rnd()*3|0))}
 let n=0;for(let t=0;t<1200&&n<74;t++){const i=1+(rnd()*(WM-2)|0),j=1+(rnd()*(WM-2)|0);if(Math.abs(i-22)<=2||Math.abs(j-22)<=2)continue;const k=(2*i+(rnd()<.5?0:1))+(2*j+(rnd()<.5?0:1))*G;if(res[k]||blk[k])continue;
  const e=Math.max(Math.abs(i-22),Math.abs(j-22))/22;if(e<.3)continue;if(rnd()<.12+e*e*.9){addTree(k);n++}}}

/* ---------- particles ---------- */
const MAXP=1800,pPos=new Float32Array(MAXP*3),pCol=new Float32Array(MAXP*3),pVel=new Float32Array(MAXP*3),pBase=new Float32Array(MAXP*3),pLife=new Float32Array(MAXP),pMax=new Float32Array(MAXP),pGrav=new Float32Array(MAXP);let pHead=0;
for(let i=0;i<MAXP;i++)pPos[i*3+1]=-100;
const pGeo=new THREE.BufferGeometry();pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
const pMat=new THREE.PointsMaterial({size:12,map:dotTex,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:false});
const pts=new THREE.Points(pGeo,pMat);pts.frustumCulled=false;scene.add(pts);
function emit(x,y,z,vx,vy,vz,life,c,grav){const i=pHead;pHead=(pHead+1)%MAXP;const k=i*3;pPos[k]=x;pPos[k+1]=y;pPos[k+2]=z;pVel[k]=vx;pVel[k+1]=vy;pVel[k+2]=vz;pBase[k]=c[0];pBase[k+1]=c[1];pBase[k+2]=c[2];pLife[i]=pMax[i]=life;pGrav[i]=grav||0}
function burst(x,y,z,n,spd,up,life,cols,grav){for(let i=0;i<n;i++){const a=R()*PI*2,s=spd*(.3+R()*.7);emit(x,y,z,Math.cos(a)*s,up*(.3+R()),Math.sin(a)*s,life*(.6+R()*.6),cols[R()*cols.length|0],grav)}}
const PC={fire:[[1,.55,.15],[1,.8,.3],[1,.35,.05],[.9,.2,.05]],zap:[[.6,.95,1],[.9,1,1],[.3,.7,1]],dustW:[[.35,.25,.15],[.3,.22,.14]],dustS:[[.3,.3,.28],[.25,.25,.24]],leaf:[[.15,.35,.1],[.2,.4,.12]],magic:[[1,.9,.6],[.8,.7,1],[.6,1,.8]],blood:[[.55,.05,.03],[.4,.03,.02]]};
function dust(x,z,n,type){burst(x,.3,z,n,2,1.4,1,type===1?PC.dustW:type===3?PC.leaf:PC.dustS,1)}
function updParticles(dt){if(dt<=0)return;for(let i=0;i<MAXP;i++){if(pLife[i]<=0)continue;const k=i*3;pLife[i]-=dt;if(pLife[i]<=0){pPos[k+1]=-100;pCol[k]=pCol[k+1]=pCol[k+2]=0;continue}
 const f=pLife[i]/pMax[i],dr=Math.exp(-2*dt);pVel[k]*=dr;pVel[k+2]*=dr;pVel[k+1]-=pGrav[i]*dt;pPos[k]+=pVel[k]*dt;pPos[k+1]+=pVel[k+1]*dt;pPos[k+2]+=pVel[k+2]*dt;if(pPos[k+1]<.02){pPos[k+1]=.02;pVel[k+1]*=-.3}
 pCol[k]=pBase[k]*f;pCol[k+1]=pBase[k+1]*f;pCol[k+2]=pBase[k+2]*f}
 pGeo.attributes.position.needsUpdate=true;pGeo.attributes.color.needsUpdate=true}

/* ---------- debris ---------- */
const debGeo=new THREE.BoxGeometry(.16,.16,.16),debs=[],DEBC={1:[0xb07a46,0x8a5a30],2:[0xa8a69e,0x7e7c76],3:[0x3d7432,0x6b4a2b]};let debHead=0;
const debMesh=new THREE.InstancedMesh(debGeo,lam(0xffffff),260),ZERO=new THREE.Matrix4().makeScale(0,0,0);debMesh.castShadow=true;debMesh.frustumCulled=false;debMesh.setColorAt(0,new THREE.Color());scene.add(debMesh);
for(let i=0;i<260;i++){debs.push({x:0,y:-9,z:0,vx:0,vy:0,vz:0,life:0,s:1,rx:0,rz:0,ax:0,az:0,on:false});debMesh.setMatrixAt(i,ZERO)}
function debris(x,z,type,n,y0){for(let i=0;i<n;i++){const j=debHead,d=debs[j];debHead=(debHead+1)%debs.length;const cs=DEBC[type]||DEBC[2];vcol.setHex(cs[R()<.6?0:1]);debMesh.setColorAt(j,vcol);
 d.s=.6+R()*1.2;d.x=x+(R()-.5)*.4;d.y=(y0||0)+.2+R()*.5;d.z=z+(R()-.5)*.4;const a=R()*PI*2,s=1.2+R()*3.5;d.vx=Math.cos(a)*s;d.vz=Math.sin(a)*s;d.vy=2+R()*4.5;d.rx=(R()-.5)*14;d.rz=(R()-.5)*14;d.ax=d.az=0;d.life=4+R()*3;d.on=true}debMesh.instanceColor.needsUpdate=true}
const dq=new THREE.Quaternion(),de=new THREE.Euler(),dv=new THREE.Vector3(),ds=new THREE.Vector3();
function updDebris(dt){if(dt<=0)return;let any=false;for(let j=0;j<debs.length;j++){const d=debs[j];if(!d.on)continue;any=true;d.life-=dt;const h=.08*d.s;d.vy-=18*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;d.ax+=d.rx*dt;d.az+=d.rz*dt;
 const k=kOf(d.x,d.z),top=d.x>0&&d.z>0&&d.x<WM&&d.z<WM?hgt[k]*C:0,floor=Math.max(h,top+h);
 if(d.y<floor){if(top>0&&d.y<top-.15){d.vx*=-.4;d.vz*=-.4;d.y=Math.max(d.y,h)}else{d.y=floor;d.vy*=-.3;d.vx*=.55;d.vz*=.55;d.rx*=.5;d.rz*=.5}}
 if(d.life<=0){d.on=false;debMesh.setMatrixAt(j,ZERO);continue}
 const sc=d.s*(d.life<1?Math.max(.01,d.life):1);dq.setFromEuler(de.set(d.ax,0,d.az));mtx.compose(dv.set(d.x,d.y,d.z),dq,ds.set(sc,sc,sc));debMesh.setMatrixAt(j,mtx)}
 if(any)debMesh.instanceMatrix.needsUpdate=true}

/* ---------- pixelfx effects: drawn as pixel art by pixelfx, shown as sprites standing in the 3D scene ---------- */
const PPM=32,pfx=[];
function pixFx(mod,x,z,opts,y){if(pfx.length>=8)pfx.shift().kill();
 const [w,h]=mod.meta.size,[ox,oy]=mod.meta.origin,frame=createFrame(w,h,-ox,-oy),fx=createFx(mod,Object.assign({x:0,y:0,seed:(R()*1e6)|0},opts||{}));
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d'),img=cx.createImageData(w,h),tex=new THREE.CanvasTexture(cv);tex.magFilter=tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;
 const mat=new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}),sp=new THREE.Sprite(mat);sp.center.set(ox/w,1-oy/h);sp.scale.set(w/PPM,h/PPM,1);sp.position.set(x,y||.03,z);sp.renderOrder=5;scene.add(sp);
 const o={fx,acc:1,step(dt){fx.update(dt);this.acc+=dt;if(this.acc<1/30)return;this.acc=0;clearFrame(frame);fx.draw(frame);composite(frame,img.data,null);cx.putImageData(img,0,0);tex.needsUpdate=true},kill(){scene.remove(sp);tex.dispose();mat.dispose()}};
 o.step(1/60);pfx.push(o);return o}
function updPfx(dt){if(dt<=0)return;for(let i=pfx.length-1;i>=0;i--){const o=pfx[i];o.step(dt);if(o.fx.done()){o.kill();pfx.splice(i,1)}}}
const scrX=o=>o.x-o.z;
const POOF_W=['#1a1030','#3d2a6e','#6e54b8','#a890ee','#e0d4ff','#ffffff'],POOF_H=['#3a2408','#8a5a18','#d8a838','#f2d26a','#fff2b0','#ffffff'];

/* ---------- entities ---------- */
const ents=[];let player=null,kills=0,time=0;
function mesh(geo,mat,x,y,z){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);return m}
const TD=32,boxCache=new Map(),GOLD=['#3a2408','#6e4610','#a8741c','#d8a838','#f2d26a','#fff2b0'];
const hueTo=(h,t,a)=>{const d=((t-h+1.5)%1)-.5;return(h+d*a+1)%1};
function rampOf(hex,n=6){const c=new THREE.Color(hex),o={};c.getHSL(o);const r=[];for(let i=0;i<n;i++){const t=i/(n-1),h=t<.5?hueTo(o.h,.68,(.5-t)*.3):hueTo(o.h,.1,(t-.5)*.2);r.push('#'+new THREE.Color().setHSL(h,clamp(o.s*(.85+.3*t),0,1),clamp(o.l*(.45+1.1*t),.03,.93)).getHexString())}return r}
function ptex(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');for(let y=0;y<h;y++)for(let x=0;x<w;x++){const col=fn(x,y);if(col){g.fillStyle=col;g.fillRect(x,y,1,1)}}const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;return t}
const FACES=['px','nx','py','ny','pz','nz'];
/* light from the left (-x) and the front: shadows step down the ramp toward the bottom, the far faces a step darker */
function bnd(f,y,fh,n){if(f==='py')return n-2;if(f==='ny')return 1;let i=n-2-Math.floor(y/fh*2.6);if(f==='px'||f==='nz')i--;return clamp(i,1,n-1)}
const fzOf=(f,x,fw)=>f==='px'?x:fw-1-x; /* side faces: 0 is the front column */
function pbox(key,w,h,d,paint,oy){let b=boxCache.get(key);if(!b){const dims={px:[d,h],nx:[d,h],py:[w,d],ny:[w,d],pz:[w,h],nz:[w,h]};
 const sz=FACES.map(f=>[Math.max(1,Math.round(dims[f][0]*TD)),Math.max(1,Math.round(dims[f][1]*TD))]);let AW=0,AH=0;const ofs=sz.map(([fw,fh])=>{const o=AW;AW+=fw+1;AH=Math.max(AH,fh);return o});
 const c=document.createElement('canvas');c.width=AW;c.height=AH;const g2=c.getContext('2d');
 FACES.forEach((f,i)=>{const [fw,fh]=sz[i];for(let y=0;y<fh;y++)for(let x=0;x<fw;x++){const col=paint(f,x,y,fw,fh);if(col){g2.fillStyle=col;g2.fillRect(ofs[i]+x,y,1,1)}}});
 const tex=new THREE.CanvasTexture(c);tex.magFilter=tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;
 const geo=new THREE.BoxGeometry(w,h,d),uv=geo.attributes.uv;for(let i=0;i<6;i++){const [fw,fh]=sz[i];for(let v=0;v<4;v++){const q=i*4+v;uv.setXY(q,(ofs[i]+uv.getX(q)*fw)/AW,1-((1-uv.getY(q))*fh)/AH)}}uv.needsUpdate=true;geo.clearGroups();if(oy)geo.translate(0,oy,0);
 b={geo,mat:lam(0xffffff,{map:tex})};boxCache.set(key,b)}return b}
function part(e,b,x,y,z){const m=b.mat.clone();e.mats.push(m);const mesh=new THREE.Mesh(b.geo,m);mesh.position.set(x,y,z);return mesh}
function setFlash(e,v){if(e.fl===v)return;e.fl=v;for(const m of e.mats)m.emissive.setRGB(v,v*.15,v*.1)}
const SHIRTS=[0xc0392b,0x2e86c1,0xd4ac0d,0x27ae60,0x8e44ad,0xd35400,0x7f8c8d,0xd8d0bc],SKINS=[0xf1c9a5,0xd9a47c,0xa8754f],HAIRS=[0x2b1d14,0x6b4423,0xc9a35a,0x1a1a1a],WOLFC=[0x6f6a66,0x5d5853,0x8a847c,0x4e4a47,0x9a948b];
function humanMesh(e,D){const sh=D&&D.shirt||SHIRTS[R()*SHIRTS.length|0],sk=SKINS[R()*3|0],hr=D&&D.hair||HAIRS[R()*4|0],S=rampOf(sh),K=rampOf(sk),Hh=rampOf(hr),Pn=rampOf(0x3b3a4a),Bt=rampOf(0x4a2e1c),Wd=rampOf(0x8a6a44),k=`${sh}${sk}${hr}`;
 const leg=pbox('hl'+k,.13,.42,.15,(f,x,y,fw,fh)=>{if(f==='ny')return Bt[0];if(f==='py')return Pn[3];if(y>=fh-3)return Bt[y===fh-3?3:bnd(f,y-(fh-3),3,6)-1];const i=bnd(f,y,fh-3,6);return Pn[f==='pz'&&x===(fw>>1)?i-1:i]},-.21);
 const body=pbox('hb'+k,.4,.48,.25,(f,x,y,fw,fh)=>{const mid=(fw-1)/2;if(f==='py')return Math.abs(x-mid)<2&&y>1&&y<fh-2?K[3]:S[4];if(f==='ny')return S[1];
  if(y>=fh-3&&y<fh-1)return f==='pz'&&Math.abs(x-mid)<1?GOLD[4]:Bt[y===fh-3?3:2];const i=bnd(f,y,fh,6);
  if(f==='pz'){if(y<=1&&Math.abs(x-mid)<=1.6-y)return K[3];if(Math.abs(x-mid)<.6&&y>2&&y%3===0)return S[Math.min(5,i+2)]}
  if((f==='pz'||f==='nz')&&(x===2||x===fw-3)&&y>1)return S[i-1];return S[y===0?i-1:i]});
 const arm=pbox('ha'+k,.1,.42,.12,(f,x,y,fw,fh)=>{if(f==='ny'||y>=fh-3)return K[f==='ny'?2:bnd(f,y-(fh-3),3,6)];if(y===fh-4)return S[1];return S[bnd(f,y,fh-3,6)]},-.2);
 const head=pbox('hh'+k,.26,.26,.26,(f,x,y,fw,fh)=>{if(f==='py')return Hh[(x+y)%3?4:3];if(f==='nz')return Hh[y===fh-1?2:bnd(f,y,fh,6)];if(f==='ny')return K[1];
  if(f==='pz'){if(y<2)return Hh[y?3:4];if(y===3&&(x===2||x===5))return '#1a1420';if(y===2&&(x===2||x===5))return Hh[2];if(y===6&&(x===3||x===4))return K[1];if(y===4&&(x===1||x===6))return K[5];return K[y>4?3:4]}
  const fz=fzOf(f,x,fw);if(y<3||(fz>=fw-2&&y<6))return Hh[bnd(f,y,fh,6)];if(y===4&&fz===4)return K[2];return K[bnd(f,y,fh,6)+(fz===0?1:0)]});
 const tool=pbox('ht',.04,.04,.9,(f,x,y,fw,fh)=>Wd[(x+y)%5===0?2:3]);
 const g=new THREE.Group(),L=part(e,leg,-.1,.42,0),Rr=part(e,leg,.1,.42,0),AL=part(e,arm,-.26,.88,0),AR=part(e,arm,.26,.88,0),T=part(e,tool,0,-.38,.2);AR.add(T);
 g.add(L,Rr,part(e,body,0,.66,0),AL,AR,part(e,head,0,1.03,0));e.parts={L,R:Rr,AL,AR};return g}
function wolfMesh(e,D){const c=D&&D.color||WOLFC[R()*WOLFC.length|0],F=rampOf(c,7),DK=rampOf(new THREE.Color(c).multiplyScalar(.55).getHex(),7),k='w'+c,EYE='#ffd23a',st=(a,b)=>((a+(b*3)%5)%5<2?1:0);
 const body=pbox(k+'b',.32,.3,.78,(f,x,y,fw,fh)=>{if(f==='py'){const cx=Math.abs(x-(fw-1)/2);return F[(cx<1.6?3:5)-st(y,x)]}if(f==='ny')return F[5];
  if(f==='pz'||f==='nz')return F[clamp(bnd(f,y,fh,7)+(f==='pz'&&y>4?1:0)-st(x,y),1,6)];let i=bnd(f,y,fh,7);if(y>=fh-2)i=5;else if(y<2)i=3;return F[clamp(i-st(x,y),1,6)]});
 const head=pbox(k+'h',.26,.24,.3,(f,x,y,fw,fh)=>{if(f==='pz'){if(y===3&&(x===1||x===6))return EYE;if(y===2&&(x<=2&&x>=1||x>=5&&x<=6))return DK[2];return F[clamp(bnd(f,y,fh,7)+(y>5?1:0),1,6)]}
  if(f==='py')return F[(x+y)%3?4:3];if(f==='ny')return F[4];const fz=fzOf(f,x,fw);if((f==='px'||f==='nx')&&y===3&&fz===1)return EYE;if(fz===0&&y===2)return DK[2];return F[clamp(bnd(f,y,fh,7)-st(x,y),1,6)]});
 const snout=pbox(k+'s',.14,.12,.2,(f,x,y,fw,fh)=>{if(f==='pz'){if(y<=1&&x>=1&&x<=2)return '#141014';return y===fh-1?DK[1]:F[4]}if(f==='ny')return F[5];if(f==='py')return F[4];return y===fh-1?DK[1]:F[bnd(f,y,fh,7)]});
 const ear=pbox(k+'e',.07,.12,.05,(f,x,y,fw,fh)=>f==='pz'&&y>0?'#8a5560':DK[f==='py'?4:3]);
 const tail=pbox(k+'t',.08,.08,.38,(f,x,y,fw,fh)=>{const tip=f==='nz'||((f==='px'||f==='nx')&&fzOf(f,x,fw)>=fw-3)||((f==='py'||f==='ny')&&y>=fh-3);return tip?F[6]:F[clamp(bnd(f,y,fh,7)-st(x,y),1,6)]});
 const leg=pbox(k+'l',.09,.38,.09,(f,x,y,fw,fh)=>y>=fh-2||f==='ny'?DK[1]:F[clamp(bnd(f,y,fh-2,7)-1,1,6)],-.19);
 const g=new THREE.Group(),Tl=part(e,tail,0,.6,-.52);Tl.rotation.x=-.6;
 const legs=[[-.11,.28],[.11,.28],[-.11,-.28],[.11,-.28]].map(([x,z])=>part(e,leg,x,.4,z));
 g.add(part(e,body,0,.52,0),part(e,head,0,.64,.48),part(e,snout,0,.58,.68),part(e,ear,-.08,.8,.44),part(e,ear,.08,.8,.44),Tl,...legs);e.parts={legs,Tl};return g}
function wizardMesh(e){const Rb=rampOf(0x2f4fb5),Hh=rampOf(0x5b2a86),K=rampOf(0xf1c9a5),B=rampOf(0xd8d8e4),Wd=rampOf(0x8a6a44),G=GOLD;
 const low=pbox('wl',.5,.56,.42,(f,x,y,fw,fh)=>{if(f==='ny')return Rb[1];if(f==='py')return Rb[4];if(y>=fh-2)return G[y===fh-1?2:4];const i=bnd(f,y,fh,6);
  if(f==='pz'&&Math.abs(x-(fw-1)/2)<.6)return Rb[i-1];if((x*7+y*13)%29===0&&y>1&&y<fh-3)return G[4];if((f==='pz'||f==='nz')&&x%5===2)return Rb[i-1];return Rb[i]});
 const up=pbox('wu',.4,.38,.32,(f,x,y,fw,fh)=>{if(f==='py')return Rb[3];if(f!=='ny'&&y>=fh-2)return G[y===fh-2?4:3];if(f==='pz'&&y<3&&Math.abs(x-(fw-1)/2)<2.2-y*.7)return B[4];return Rb[bnd(f,y,fh,6)]});
 const sleeve=pbox('ws',.12,.36,.14,(f,x,y,fw,fh)=>{if(f==='ny'||y>=fh-2)return K[3];if(y===fh-3)return G[3];return Rb[bnd(f,y,fh-3,6)]},-.18);
 const head=pbox('wh',.26,.26,.26,(f,x,y,fw,fh)=>{if(f==='pz'){if(y===3&&(x===2||x===5))return '#1a1420';if(y===2&&x>=1&&x<=6&&x!==3&&x!==4)return B[5];if(y>=5)return B[(x+y)%2?3:4];if(y===4&&(x<2||x>5))return B[4];return K[y===4?3:4]}
  if(f==='py')return Hh[2];if(f==='nz')return B[bnd(f,y,fh,6)];if(f==='ny')return B[3];const fz=fzOf(f,x,fw);if(fz>=fw-3||(fz<=1&&y>=4))return B[bnd(f,y,fh,6)];return K[bnd(f,y,fh,6)]});
 const beard=pbox('wb',.16,.14,.06,(f,x,y,fw,fh)=>B[(x+y)%2?3:4-(y>2?1:0)]);
 const brim=pbox('wr',.46,.05,.46,(f,x,y)=>f==='py'?Hh[(x*3+y)%7===0?2:3]:Hh[1]);
 const h1=pbox('w1',.3,.2,.3,(f,x,y,fw,fh)=>f!=='py'&&f!=='ny'&&y>=fh-2?G[y===fh-2?4:3]:Hh[bnd(f,y,fh,6)]);
 const h2=pbox('w2',.2,.18,.2,(f,x,y,fw,fh)=>Hh[bnd(f,y,fh,6)]),h3=pbox('w3',.12,.16,.12,(f,x,y,fw,fh)=>y<1?G[4]:Hh[bnd(f,y,fh,6)]);
 const st=pbox('wst',.05,1.55,.05,(f,x,y,fw,fh)=>Wd[clamp(bnd(f,y,fh,6)-(y%6===0?1:0),1,5)]);
 const g=new THREE.Group(),low_=part(e,low,0,.28,0),H3=part(e,h3,0,1.69,-.05);H3.rotation.x=-.25;
 const staff=new THREE.Group();staff.position.set(.34,0,.1);const orbMat=new THREE.MeshBasicMaterial({color:0xffffff});staff.add(part(e,st,0,.78,0),mesh(new THREE.SphereGeometry(.09,8,6),orbMat,0,1.6,0));
 g.add(low_,part(e,up,0,.75,0),part(e,sleeve,-.26,.92,0),part(e,sleeve,.26,.92,.02),part(e,head,0,1.07,0),part(e,beard,0,.9,.15),part(e,brim,0,1.225,0),part(e,h1,0,1.35,0),part(e,h2,0,1.52,-.02),H3,staff);
 e.parts={staff,Rb:low_};e.orb=orbMat;return g}
function denMesh(e){const S=rampOf(0x5a5048,7),k='den',st=(a,b)=>((a*3+b)%5<1?1:0);
 const mound=pbox(k+'m',1.5,.7,1.3,(f,x,y,fw,fh)=>f==='py'?S[4-st(x,y)]:S[clamp(bnd(f,y,fh,7)-st(x,y),1,6)]);
 const top=pbox(k+'t',.9,.4,.8,(f,x,y,fw,fh)=>S[clamp(bnd(f,y,fh,7)-st(y,x)+1,1,6)]);
 const hole=pbox(k+'h',.6,.42,.08,()=>'#0b0806');
 const g=new THREE.Group();g.add(part(e,mound,0,.35,0),part(e,top,0,.85,-.1),part(e,hole,0,.3,.66));e.parts={};return g}
function boarMesh(e,D){const F=rampOf(0x6a4a34,7),DK=rampOf(0x3a2618,7),TK=rampOf(0xe8e0c8,6),k='boar',st=(a,b)=>((a*2+b)%4<1?1:0);
 const body=pbox(k+'b',.42,.38,.8,(f,x,y,fw,fh)=>{if(f==='py')return F[(Math.abs(x-(fw-1)/2)<2?3:4)-st(y,x)];if(f==='ny')return DK[3];return F[clamp(bnd(f,y,fh,7)-st(x,y)+(y<2?-1:0),1,6)]});
 const head=pbox(k+'h',.3,.3,.3,(f,x,y,fw,fh)=>{if(f==='pz'&&y===3&&(x===1||x===fw-2))return '#1a1010';return F[clamp(bnd(f,y,fh,7)-st(x,y),1,6)]});
 const snout=pbox(k+'s',.18,.14,.12,(f,x,y,fw,fh)=>f==='pz'?(y>=1&&y<=2&&(x===1||x===fw-2)?'#2a1410':'#c08870'):DK[4]);
 const tusk=pbox(k+'t',.04,.12,.04,(f,x,y)=>TK[y<1?5:3]);
 const leg=pbox(k+'l',.1,.3,.1,(f,x,y,fw,fh)=>y>=fh-2?'#2a1a10':DK[clamp(bnd(f,y,fh,7),1,6)],-.15);
 const tail=pbox(k+'tl',.04,.04,.16,()=>DK[3]);
 const g=new THREE.Group(),Tl=part(e,tail,0,.55,-.46);Tl.rotation.x=-.8;
 const legs=[[-.13,.26],[.13,.26],[-.13,-.26],[.13,-.26]].map(([x,z])=>part(e,leg,x,.3,z));
 g.add(part(e,body,0,.5,0),part(e,head,0,.5,.5),part(e,snout,0,.44,.7),part(e,tusk,-.08,.4,.66),part(e,tusk,.08,.4,.66),Tl,...legs);e.parts={legs,Tl};return g}
function spawn(kind,x,z,hp,instant){const e={kind,x,z,dvx:0,dvz:0,kvx:0,kvz:0,face:R()*PI*2,ang:0,r:.22,atkCd:0,think:R()*.3,state:'idle',tgt:null,path:null,pathT:0,dead:false,deadT:0,anim:R()*6,mv:0,flash:0,label:'',grow:instant?1:0,swing:0,lunge:0,cornered:0,calm:0,wT:0,wp:null,bs:.85,mats:[],fl:-1,slow:0,stun:0,chg:0,cool:0,wind:0};
 const D=ENEMIES[kind]||ALLIES[kind];
 if(kind==='wizard'){e.team='player';e.rig='wizard';e.maxhp=100+15*(meta.lv.hp||0);e.speed=4;e.bs=.9;e.m=wizardMesh(e);e.castT=0;e.dest=null;e.oh=1.6}
 else{e.team=ENEMIES[kind]?'enemy':'ally';e.ai=D.ai;e.rig=D.rig;e.maxhp=D.hp*(kind==='villager'?1+.15*(meta.lv.town||0):1)*(e.team==='enemy'&&run?run.hpMul:1);
  e.speed=(D.speed||3)*(e.team==='enemy'?.92+R()*.16:1);e.atk=D.atk||10;e.r=D.r||.22;e.bs=D.bs||.85;e.range=D.range||0;e.gold=D.gold||0;e.boss=!!D.boss;
  if(kind==='villager'){e.courage=.1+R()*.8;e.atk=8+R()*6;e.walk=1.1+R()*.5}
  e.fixed=!!D.fixed;e.m=D.rig==='human'?humanMesh(e,D):D.rig==='wolf'?wolfMesh(e,D):D.rig==='den'?denMesh(e):boarMesh(e,D);e.oh=(D.rig==='human'?1.25:.95)*e.bs/.85}
 e.hp=hp??e.maxhp;e.ang=e.face;e.m.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(e.m);ents.push(e);return e}
function collide(e){const i0=Math.floor((e.x-e.r)/C),i1=Math.floor((e.x+e.r)/C),j0=Math.floor((e.z-e.r)/C),j1=Math.floor((e.z+e.r)/C);
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){if(i<0||j<0||i>=G||j>=G||!blk[i+j*G])continue;const ax=i*C,az=j*C,cx=clamp(e.x,ax,ax+C),cz=clamp(e.z,az,az+C);const dx=e.x-cx,dz=e.z-cz,d2=dx*dx+dz*dz;
  if(d2<e.r*e.r){if(d2>1e-8){const d=Math.sqrt(d2);e.x+=dx/d*(e.r-d);e.z+=dz/d*(e.r-d)}else{const l=e.x-ax,r=ax+C-e.x,t=e.z-az,b=az+C-e.z,m=Math.min(l,r,t,b);if(m===l)e.x=ax-e.r;else if(m===r)e.x=ax+C+e.r;else if(m===t)e.z=az-e.r;else e.z=az+C+e.r}}}
 e.x=clamp(e.x,e.r,WM-e.r);e.z=clamp(e.z,e.r,WM-e.r)}
function los(x0,z0,x1,z1,r){const dx=x1-x0,dz=z1-z0,d=Math.hypot(dx,dz);if(d<1e-3)return true;const n=Math.ceil(d/.15),px=-dz/d*r,pz=dx/d*r;
 for(let k=1;k<=n;k++){const t=k/n,x=x0+dx*t,z=z0+dz*t;if(solidAt(x,z)||(r>0&&(solidAt(x+px,z+pz)||solidAt(x-px,z-pz))))return false}return true}

/* ---------- path finding ---------- */
class Heap{constructor(){this.k=[];this.v=[];this.lk=0}clear(){this.k.length=0;this.v.length=0}get size(){return this.k.length}
 push(k,v){const K=this.k,V=this.v;let i=K.length;K.push(k);V.push(v);while(i>0){const p=(i-1)>>1;if(K[p]<=k)break;K[i]=K[p];V[i]=V[p];i=p}K[i]=k;V[i]=v}
 pop(){const K=this.k,V=this.v,top=V[0];this.lk=K[0];const k=K.pop(),v=V.pop(),n=K.length;if(n){let i=0;for(;;){let l=2*i+1;if(l>=n)break;const r=l+1;if(r<n&&K[r]<K[l])l=r;if(K[l]>=k)break;K[i]=K[l];V[i]=V[l];i=l}K[i]=k;V[i]=v}return top}}
const DIRS=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
const hA=new Heap(),hD=new Heap(),gS=new Float32Array(G*G),came=new Int32Array(G*G),seen=new Uint32Array(G*G);let stamp=0;
function nb(c,f){const i=c%G,j=(c/G)|0;for(const [di,dj,w] of DIRS){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=G||nj>=G)continue;const n=ni+nj*G;if(blk[n])continue;if(di&&dj&&(blk[ni+j*G]||blk[i+nj*G]))continue;f(n,w)}}
function astar(sx,sz,tx,tz){const s=kOf(sx,sz),t=kOf(tx,tz);if(s===t)return[];if(blk[t])return null;stamp++;hA.clear();gS[s]=0;seen[s]=stamp;came[s]=-1;const ti=t%G,tj=(t/G)|0;
 const h=c=>{const dx=Math.abs(c%G-ti),dy=Math.abs(((c/G)|0)-tj);return Math.max(dx,dy)+.414*Math.min(dx,dy)};hA.push(h(s),s);let it=0;
 while(hA.size&&it++<3500){const c=hA.pop();if(c===t)break;if(hA.lk>gS[c]+h(c)+1e-4)continue;nb(c,(n,w)=>{const ng=gS[c]+w;if(seen[n]!==stamp||ng<gS[n]){seen[n]=stamp;gS[n]=ng;came[n]=c;hA.push(ng+h(n),n)}})}
 if(seen[t]!==stamp)return null;const out=[];for(let c=t;c!==s&&c>=0;c=came[c])out.push([(c%G+.5)*C,(((c/G)|0)+.5)*C]);return out.reverse()}
const dW=new Float32Array(G*G),flee=new Float32Array(G*G);let fleeT=0;
function relax(a){hD.clear();for(let k=0;k<G*G;k++)if(a[k]<1e8&&!blk[k])hD.push(a[k],k);while(hD.size){const c=hD.pop(),kc=hD.lk;if(kc>a[c])continue;nb(c,(n,w)=>{const v=kc+w;if(v<a[n]){a[n]=v;hD.push(v,n)}})}}
function buildFlee(){dW.fill(1e9);let any=false;for(const w of ents)if(w.team==='enemy'&&!w.dead){dW[kOf(w.x,w.z)]=0;any=true}if(!any)return;relax(dW);
 for(let k=0;k<G*G;k++)flee[k]=blk[k]?1e9:-1.4*Math.min(dW[k],48);relax(flee)}
function getWay(e,tx,tz){if(los(e.x,e.z,tx,tz,e.r*.9))return[tx,tz];
 if(!e.path||e.pathT<=0||Math.abs(e.pgx-tx)+Math.abs(e.pgz-tz)>1){e.path=astar(e.x,e.z,tx,tz)||[];e.pathT=.7;e.pgx=tx;e.pgz=tz}
 const p=e.path;while(p.length&&(Math.hypot(p[0][0]-e.x,p[0][1]-e.z)<.18||(p.length>1&&los(e.x,e.z,p[1][0],p[1][1],e.r*.9))))p.shift();return p.length?p[0]:[tx,tz]}
function moveTo(e,tx,tz,spd,dt){const dx=tx-e.x,dz=tz-e.z,d=Math.hypot(dx,dz);if(d<.03||dt<=0)return d;const s=Math.min(spd,d/dt);e.dvx=dx/d*s;e.dvz=dz/d*s;e.face=Math.atan2(dx,dz);e.mv=s;return d}
function go(e,tx,tz,spd,dt){const w=getWay(e,tx,tz);moveTo(e,w[0],w[1],spd,dt)}
function wander(e,dt,spd,rad){e.wT-=dt;if(!e.wp||e.wT<=0){e.wp=null;e.wT=1+R()*2;if(R()<.6)for(let t=0;t<6;t++){const tx=e.x+(R()*2-1)*rad,tz=e.z+(R()*2-1)*rad;if(!solidAt(tx,tz)&&los(e.x,e.z,tx,tz,e.r)){e.wp=[tx,tz];e.wT=4+R()*3;break}}}
 if(e.wp&&moveTo(e,e.wp[0],e.wp[1],spd,dt)<.15)e.wp=null}
const alive=e=>e&&!e.dead,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

/* ---------- AI ---------- */
const isEnemy=e=>e.team==='enemy',spd=e=>e.slow>0?.45:1;
function thinkHuman(e){let th=0,near=null,nd=1e9;
 for(const w of ents)if(isEnemy(w)&&!w.dead){const d=dist(w,e);if(d<7.5&&(d<2.5||los(e.x,e.z,w.x,w.z,0))){th++;if(d<nd){nd=d;near=w}}}
 if(!th){if(e.state==='flee'||e.state==='fight'){e.state='wary';e.calm=2.5}return}
 let al=0;for(const h of ents)if(h!==e&&h.team==='ally'&&!h.dead&&dist(h,e)<5)al+=h.ai==='villager'?1:1.5;if(alive(player)&&dist(player,e)<6)al+=1.5;
 const sc=e.courage+.12*al-.2*(th-1)+.55*(e.hp/e.maxhp-.8),thr=e.state==='fight'?.42:e.state==='flee'?.6:.5;
 e.tgt=near;if(e.cornered>0){e.state='fight';return}e.state=sc>thr?'fight':'flee'}
function bestFlee(k){let b=flee[k],bi=-1;nb(k,n=>{if(flee[n]<b-.001){b=flee[n];bi=n}});return bi}
function updHuman(e,dt){e.think-=dt;if(e.think<=0){e.think=.3+R()*.2;thinkHuman(e)}if(e.cornered>0)e.cornered-=dt;
 const t=alive(e.tgt)?e.tgt:null;e.label='';
 if(e.state==='fight'&&t){const d=dist(t,e),reach=e.r+t.r+.45;if(d>reach-.1)go(e,t.x,t.z,2.7,dt);else e.face=Math.atan2(t.x-e.x,t.z-e.z);
  if(d<reach&&e.atkCd<=0){e.atkCd=1+R()*.3;e.swing=.3;hurt(t,e.atk*(.8+R()*.4),e,(t.x-e.x)/d*2.5,(t.z-e.z)/d*2.5);sfx('hit')}e.label=e.cornered>0?'궁지':'반격'}
 else if(e.state==='flee'){let n=kOf(e.x,e.z);const n1=bestFlee(n);e.label='도망';
  if(n1>=0){n=n1;for(let s=0;s<3;s++){const m=bestFlee(n);if(m<0)break;n=m}go(e,(n%G+.5)*C,(((n/G)|0)+.5)*C,3,dt)}
  else if(t&&dist(t,e)<1.5){e.cornered=2.2;e.state='fight';e.think=.9}
  else if(t){const d=dist(t,e);moveTo(e,e.x+(e.x-t.x)/d,e.z+(e.z-t.z)/d,3,dt)}}
 else if(e.state==='wary'){e.calm-=dt;if(e.calm<=0)e.state='idle';wander(e,dt,e.walk*.6,2)}
 else{e.state='idle';wander(e,dt,e.walk,4)}}
function thinkWolf(e){if(e.state==='retreat')return;if(!e.boss&&e.hp<e.maxhp*.3&&!e.retreated){e.state='retreat';e.rT=3.5;e.retreated=true;return}
 let best=null,bs=1e9;for(const t of ents){if(t.dead||isEnemy(t)||(t.grow<1&&t!==player))continue;const d=dist(t,e);if(d>16)continue;if(d>6&&!los(e.x,e.z,t.x,t.z,0))continue;
  const s=d-(1-t.hp/t.maxhp)*3-(t===e.tgt?1.5:0)-(t.ai==='knight'&&d<4?3:0);if(s<bs){bs=s;best=t}}
 if(!best){let nd=1e9;for(const t of ents)if(!t.dead&&!isEnemy(t)){const d=dist(t,e);if(d<nd){nd=d;best=t}}}
 e.tgt=best;e.state=best?'hunt':'idle'}
function updWolf(e,dt){e.think-=dt;if(e.think<=0){e.think=.28+R()*.2;thinkWolf(e)}e.label='';
 if(e.state==='retreat'){e.rT-=dt;e.label='후퇴';let th=null,nd=1e9;for(const t of ents)if(!t.dead&&!isEnemy(t)){const d=dist(t,e);if(d<nd){nd=d;th=t}}
  if(th&&nd<9)moveTo(e,e.x+(e.x-th.x)/nd*2,e.z+(e.z-th.z)/nd*2,3.1*spd(e),dt);if(e.rT<=0){e.state='idle';e.think=0}return}
 const t=alive(e.tgt)?e.tgt:null;
 if(t){const d=dist(t,e),reach=e.r+t.r+.35;if(d>reach-.05)go(e,t.x,t.z,e.speed*spd(e),dt);else e.face=Math.atan2(t.x-e.x,t.z-e.z);
  if(d<reach&&e.atkCd<=0){e.atkCd=(.85+R()*.35)/spd(e);e.lunge=.25;hurt(t,e.atk*(.8+R()*.4),e,(t.x-e.x)/d*1.5,(t.z-e.z)/d*1.5);sfx('bite');burst(t.x,.7,t.z,5,1.5,1.5,.5,PC.blood,6)}}
 else wander(e,dt,1.5,4)}
function updBoar(e,dt){e.think-=dt;if(e.think<=0){e.think=.35;thinkWolf(e)}e.label='';if(e.cool>0)e.cool-=dt;
 if(e.stun>0){e.stun-=dt;e.label='기절';return}
 if(e.chg>0){e.chg-=dt;const v=6.5*spd(e),fx=e.x+e.cx*(e.r+.08),fz=e.z+e.cz*(e.r+.08);
  if(solidAt(fx,fz)){const k=kOf(fx,fz);if(trees[k])dmgTree(k,1);else if(hgt[k]){dmgCol(k,3);const s=kOf(fx-e.cz*C,fz+e.cx*C);if(hgt[s])dmgCol(s,2)}shake(.12);sfx('crack');e.chg=0;e.stun=.9;return}
  e.dvx=e.cx*v;e.dvz=e.cz*v;e.mv=v;e.face=Math.atan2(e.cx,e.cz);
  for(const t of ents)if(!t.dead&&!isEnemy(t)&&dist(t,e)<t.r+e.r+.15&&!e.hitSet.has(t)){e.hitSet.add(t);hurt(t,e.atk*1.6,e,e.cx*5,e.cz*5);sfx('bite')}return}
 const t=alive(e.tgt)?e.tgt:null;if(!t){wander(e,dt,1.2,4);return}
 const d=dist(t,e);
 if(d<6&&d>1.3&&e.cool<=0&&los(e.x,e.z,t.x,t.z,e.r*.8)){e.wind+=dt;e.face=Math.atan2(t.x-e.x,t.z-e.z);e.label='!';if(e.wind>.6){e.wind=0;e.cx=(t.x-e.x)/d;e.cz=(t.z-e.z)/d;e.chg=1.1;e.cool=3;e.hitSet=new Set()}return}
 e.wind=0;go(e,t.x,t.z,e.speed*spd(e),dt);if(d<e.r+t.r+.35&&e.atkCd<=0){e.atkCd=1.1;hurt(t,e.atk,e,(t.x-e.x)/d*2,(t.z-e.z)/d*2);sfx('bite')}}
function nearestEnemy(e,maxd){let b=null,bd=maxd;for(const w of ents)if(!w.dead&&isEnemy(w)){const d=dist(w,e);if(d<bd){bd=d;b=w}}return b}
function updArcher(e,dt){e.think-=dt;if(e.think<=0){e.think=.3;e.tgt=nearestEnemy(e,e.range+3)}e.label='';const t=alive(e.tgt)?e.tgt:null;
 if(!t){if(player&&dist(player,e)>3.5)go(e,player.x,player.z,e.speed,dt);else wander(e,dt,1,2);return}
 const d=dist(t,e);
 if(d<2.5){moveTo(e,e.x+(e.x-t.x)/d,e.z+(e.z-t.z)/d,e.speed,dt);return}
 if(d>e.range||!los(e.x,e.z,t.x,t.z,0)){go(e,t.x,t.z,e.speed,dt);return}
 e.face=Math.atan2(t.x-e.x,t.z-e.z);if(e.atkCd<=0){e.atkCd=1.2+R()*.3;e.swing=.3;shootArrow(e,t)}}
function updKnight(e,dt){e.think-=dt;if(e.think<=0){e.think=.3;e.tgt=nearestEnemy(e,10)}e.label='';const t=alive(e.tgt)?e.tgt:null;
 if(!t){if(player&&dist(player,e)>3)go(e,player.x,player.z,e.speed,dt);else wander(e,dt,1,2);return}
 const d=dist(t,e),reach=e.r+t.r+.5;if(d>reach-.1)go(e,t.x,t.z,e.speed,dt);else e.face=Math.atan2(t.x-e.x,t.z-e.z);
 if(d<reach&&e.atkCd<=0){e.atkCd=.9;e.swing=.3;hurt(t,e.atk*(.8+R()*.4),e,(t.x-e.x)/d*2.5,(t.z-e.z)/d*2.5);sfx('hit')}}
// 늑대 굴: 움직이지 않고, 둘레 늑대가 모자라면 새로 내보낸다
function updDen(e,dt){e.label='';e.spT-=dt;if(e.spT>0)return;e.spT=2.4;let n=0;for(const w of ents)if(!w.dead&&w.kind==='wolf')n++;if(n>=5+(run?run.M.lv:1))return;const a=R()*PI*2,w=spawn('wolf',e.x+Math.sin(a)*1.4,e.z+Math.cos(a)*1.4);collide(w)}
const AI={villager:(e,dt)=>updHuman(e,dt),melee:updWolf,charge:updBoar,archer:updArcher,knight:updKnight,den:updDen};
const arrows=[],arrowGeo=new THREE.BoxGeometry(.03,.03,.42),arrowMat=lam(0x8a6a44);
function shootArrow(e,t){const d=Math.max(.1,dist(t,e)),m=new THREE.Mesh(arrowGeo,arrowMat),a={x:e.x,z:e.z,y:1,ux:(t.x-e.x)/d,uz:(t.z-e.z)/d,left:e.range+2,atk:e.atk,src:e,m};m.rotation.y=Math.atan2(a.ux,a.uz);m.position.set(a.x,a.y,a.z);scene.add(m);arrows.push(a);sfx('hit')}
function updArrows(dt){for(let i=arrows.length-1;i>=0;i--){const a=arrows[i],st=16*dt;a.x+=a.ux*st;a.z+=a.uz*st;a.left-=st;a.m.position.set(a.x,a.y,a.z);const k=kOf(a.x,a.z);
 let done=a.left<=0||a.x<0||a.z<0||a.x>WM||a.z>WM||hgt[k]*C>a.y||!!trees[k];
 if(!done)for(const e of ents)if(!e.dead&&isEnemy(e)&&Math.hypot(e.x-a.x,e.z-a.z)<e.r+.12){hurt(e,a.atk*(.8+R()*.4),a.src,a.ux*1.5,a.uz*1.5);done=true;break}
 if(done){scene.remove(a.m);arrows.splice(i,1)}}}
// 마법 피해 계산: 원소 반응 → 유물(왼쪽 칸부터 더하기·곱하기) → 영구 강화(마력). info.kind가 있는 마법 피해만 이 길을 지난다.
function hurt(e,d,src,kx,kz,info){if(!alive(e)||e.grow<.5)return;let mul=1,blast=null;
 if(src&&src.team==='player'&&isEnemy(e)&&run){if(info){const r=calcHit(e,d,info);mul=r.d/Math.max(1e-6,d);d=r.d;blast=r.blast}d*=run.power}
 e.hp-=d;e.flash=.15;const kb=e.fixed?0:e.boss?.3:1;e.kvx+=(kx||0)*kb;e.kvz+=(kz||0)*kb;
 if(!(info&&info.tick&&d<1))floats.push({x:e.x,y:1.5,z:e.z,t:0,txt:Math.round(d),col:e===player?'#ff6a5c':isEnemy(e)?(mul>=2?'#ff9a4a':'#ffd27a'):'#ff9b8a',big:mul});
 if(info&&alive(e)){const S=SPELL_STATUS[info.status||info.kind],add=info.add||{};if((S&&S.burn)||add.burn){const B=(S&&S.burn)||SPELL_STATUS.fire.burn,st=e.st||(e.st={});st.burn=B.t;st.dps=B.dps}if(add.chill&&isEnemy(e))e.slow=Math.max(e.slow,2)}
 if(blast)doBlast(blast);
 if(e===player){lastHurt=0;shake(.18);sfx('hurt')}
 if(e.ai==='villager'&&src&&isEnemy(src)){e.think=0;e.tgt=src}
 if(isEnemy(e)&&src&&!isEnemy(src)&&dist(src,e)<6&&R()<.6)e.tgt=src;
 if(e.hp<=0)die(e)}
function die(e){e.dead=true;e.deadT=0;e.label='';e.hp=0;if(isEnemy(e)&&run){run.kills++;run.gold+=e.gold;run.purse+=e.gold;run.waveKills++}sfx('die');if(e===player)setTimeout(()=>endRun(false),1400)}


/* ---------- 원소 반응 · 유물 ---------- */
const SPELL_OF={fire:'fire',echo:'fire',burn:'fire',zap:'zap',overload:'zap',frost:'frost'};
// 유물은 유물 줄(run.relics)에 있고 모든 마법 피해에 왼쪽 칸부터 차례로 적용된다
const relicsFor=kind=>!run?[]:run.relics;
const hasFlag=(f,kind)=>relicsFor(kind).some(id=>RELICS[id].flag===f);
const ownedRelics=()=>!run?[]:run.relics;
const RELIC_ICON={};for(const [id,r] of Object.entries(RELICS))RELIC_ICON[id]=icon(r.art,{'#':r.col,h:'#fff8e0'});
function liveVillagers(){let n=0;for(const e of ents)if(!e.dead&&e.ai==='villager')n++;return n}
function calcHit(e,d,info){const st=e.st||(e.st={});let reaction=null;
 if(!info.tick&&!info.noReact)for(const X of REACTIONS){if(X.by!==info.kind)continue;if(X.on==='burn'?st.burn>0:X.on==='chill'?e.slow>0:false){reaction=X;break}}
 const c={kind:info.kind,tick:!!info.tick,burning:st.burn>0,chilled:e.slow>0,boss:!!e.boss,fullHp:e.hp>=e.maxhp-.01,reaction:reaction&&reaction.id,villagers:liveVillagers(),run};
 let v=d;
 if(reaction){floats.push({x:e.x,y:2.1,z:e.z,t:0,txt:reaction.name+'!',col:reaction.col,big:1.8});
  if(reaction.kind==='mult')v*=reaction.k;else if(reaction.kind==='vuln'){st.vuln=reaction.t;st.vulnK=reaction.k}
  if(reaction.consume){if(reaction.on==='burn')st.burn=0;else if(reaction.on==='chill')e.slow=0}}
 if(st.vuln>0)v*=st.vulnK||1;
 relicsFor(info.kind).forEach(id=>{const m=RELICS[id].mod&&RELICS[id].mod(c);if(!m)return;if(m.add)v+=m.add;if(m.mul)v*=m.mul;run.fired[id]=time;const k=relicKey(id);if(k)pulse(k,m.add?`+${Math.round(m.add)}`:`×${+m.mul.toFixed(2)}`,RELICS[id].col)});
 const blast=reaction&&reaction.kind==='blast'?{x:e.x,z:e.z,r:reaction.r,dmg:v*reaction.k,col:reaction.col,id:reaction.id,from:e}:null;
 return {d:v,blast}}
function doBlast(b){ring(b.x,b.z,parseInt(b.col.slice(1),16),.2,b.r,.35);burst(b.x,.8,b.z,34,5,3.5,.5,PC.zap,4);burst(b.x,.8,b.z,20,5,3.5,.5,PC.fire,3);shake(.25);sfx('boom');
 for(const w of ents)if(!w.dead&&isEnemy(w)&&w!==b.from&&Math.hypot(w.x-b.x,w.z-b.z)<b.r+w.r){const d=Math.max(.01,Math.hypot(w.x-b.x,w.z-b.z));hurt(w,b.dmg,player,(w.x-b.x)/d*3,(w.z-b.z)/d*3,{kind:b.id,noReact:true})}}
function stepStatus(dt){for(const e of ents){if(e.dead||!e.st)continue;const st=e.st;
  if(st.vuln>0)st.vuln-=dt;
  if(st.burn>0){st.burn-=dt;st.bt=(st.bt||0)-dt;if(R()<.35)emit(e.x+(R()-.5)*.3,.5+R()*.6,e.z+(R()-.5)*.3,(R()-.5)*.3,.8+R(),(R()-.5)*.3,.3+R()*.3,PC.fire[R()*4|0],-1);
   if(st.bt<=0){st.bt=.5;hurt(e,st.dps*.5,player,0,0,{kind:'burn',tick:true})}}}
 if(run&&run.later.length)for(let i=run.later.length-1;i>=0;i--){const L=run.later[i];L.t-=dt;if(L.t<=0){run.later.splice(i,1);L.fn()}}}


/* ---------- 판: 몸 회로 + 장비 회로 ---------- */
// 좌표: 몸 회로 왼쪽 위가 (0,0), 심장은 (H0,H0). 장비 칸은 몸 밖(음수나 BS 이상)에 놓인다.
// 마법은 심장 상하좌우 자리(slot)에 장착하고, 흐름은 그 자리에서 바깥쪽으로 나간다.
const BS=BODY.size,H0=(BS-1)/2,SIDE_KEYS=['n','e','s','w'];
const MOD0=()=>({mul:1,rMul:1,costMul:1,chainAdd:0,split:0,echo:0,add:{}});
const FDIRS=[[1,0],[0,1],[-1,0],[0,-1]],ARROW='▶▼◀▲';
const ck=(x,y)=>x+','+y;
function bodyOpen(lv){const s=new Set();for(let dy=-H0;dy<=H0;dy++)for(let dx=-H0;dx<=H0;dx++)if(Math.max(Math.abs(dx),Math.abs(dy))<=1||dx===0||dy===0)s.add(ck(H0+dx,H0+dy));
 BODY.OPEN_ORDER.slice(0,2*lv).forEach(([dx,dy])=>s.add(ck(H0+dx,H0+dy)));return s}
// 장비 칸 [d,o] → 판 좌표. d: 몸 가장자리에서 바깥으로, o: 심장 줄에서 옆으로
function eqXY(side,d,o){return side==='n'?[H0+o,-1-d]:side==='s'?[H0+o,BS+d]:side==='e'?[BS+d,H0+o]:[-1-d,H0+o]}
function buildBoard(){const cells=new Map();for(const k of bodyOpen(meta.lv.body||0)){const [x,y]=k.split(',').map(Number);cells.set(k,{x,y,kind:'body'})}
 cells.get(ck(H0,H0)).kind='heart';
 for(const s of SIDE_KEYS){const [dx,dy]=SIDES[s],c=cells.get(ck(H0+dx,H0+dy));c.kind='slot';c.side=s}
 for(const s of SIDE_KEYS){const id=run.equip[s];if(!id||!EQUIPS[id])continue;const E=EQUIPS[id];
  for(const [d,o] of E.cells){const [x,y]=eqXY(s,d,o);cells.set(ck(x,y),{x,y,kind:'equip',side:s,eq:id})}
  for(const [d,o,sp] of E.special||[]){const c=cells.get(ck(...eqXY(s,d,o)));if(c)c.sp=sp}}
 run.cells=cells;const V=[...cells.values()];run.bb={x0:Math.min(...V.map(c=>c.x)),y0:Math.min(...V.map(c=>c.y)),x1:Math.max(...V.map(c=>c.x)),y1:Math.max(...V.map(c=>c.y))};
 // 칸이 없어진 자리의 조각은 가방으로
 for(const q of [...run.grid])if(!fits(q,q.x,q.y,true)){run.grid.splice(run.grid.indexOf(q),1);run.bag.push(q)}}
const defOf=pc=>pc.type==='rune'?RUNES[pc.key]:GEMS[pc.key];
function shapeOf(pc){let c=defOf(pc).shape.map(([x,y])=>[x,y]);for(let r=0;r<(pc.rot||0);r++)c=c.map(([x,y])=>[-y,x]);const mx=Math.min(...c.map(v=>v[0])),my=Math.min(...c.map(v=>v[1]));return c.map(([x,y])=>[x-mx,y-my])}
const cellsOf=pc=>shapeOf(pc).map(([x,y])=>[x+pc.x,y+pc.y]);
const placeable=(x,y)=>{const c=run.cells.get(ck(x,y));return !!c&&(c.kind==='body'||c.kind==='equip')};
function fits(pc,x,y,self){for(const [cx,cy] of shapeOf(pc)){const X=cx+x,Y=cy+y;if(!placeable(X,Y))return false;for(const q of run.grid)if(q!==pc&&cellsOf(q).some(([a,b])=>a===X&&b===Y))return false}return true}
const pieceAt=(x,y)=>run.grid.find(q=>cellsOf(q).some(([a,b])=>a===x&&b===y));
// 조각의 나가는 칸: 화살표 방향으로 가장 끝에 있는 칸(같으면 위·왼쪽)
function outCell(q){const [dx,dy]=FDIRS[(q.rot||0)%4];let best=null,bs=-1e9;for(const c of cellsOf(q)){const s=(c[0]*dx+c[1]*dy)*100-(c[0]*Math.abs(dy)+c[1]*Math.abs(dx));if(s>bs){bs=s;best=c}}return best}
// 마법 자리에서 시작한 흐름: 지나간 조각과 선을 그릴 칸(끝은 멈춘 자리, 표시 1)
function flowTrace(side){const [dx,dy]=SIDES[side],pieces=[],pts=[[H0+dx,H0+dy]],seen=new Set();let ox=H0+dx,oy=H0+dy,dir=[dx,dy];
 for(let k=0;k<40;k++){const nx=ox+dir[0],ny=oy+dir[1],q=pieceAt(nx,ny);
  if(!q||seen.has(q)){pts.push([nx,ny,1]);break}
  seen.add(q);pieces.push(q);pts.push([nx,ny]);const o=outCell(q);if(o[0]!==nx||o[1]!==ny)pts.push(o);ox=o[0];oy=o[1];dir=FDIRS[(q.rot||0)%4]}
 return {pieces,pts}}
// 판이 바뀔 때마다: 마법마다 흐름 → 고침 값, ★칸, 최대 마나
function boardSync(){run.mods={};run.paths={};
 for(const s of SIDE_KEYS){const id=run.slots[s];if(!id)continue;const m=MOD0(),{pieces}=flowTrace(s),kind=SPELLS[id].kind,sps=[];
  for(const q of pieces){const D=defOf(q);if(D.apply)D.apply(m,q.lv,kind);for(const [x,y] of cellsOf(q)){const c=run.cells.get(ck(x,y));if(c&&c.sp){SPECIAL[c.sp].apply(m,kind);sps.push([q,c.sp])}}}
  run.mods[id]=m;run.paths[id]={side:s,pieces,sps}}
 const gl={maxManaAdd:0};for(const g of run.grid){const D=defOf(g);if(D.global)D.global(gl,g.lv)}
 const was=run.maxMana;run.maxMana=run.baseMaxMana+gl.maxManaAdd;if(run.maxMana>was)mana+=run.maxMana-was;mana=Math.min(mana,run.maxMana);
 if(armed>=run.order.length)armed=-1;renderBar();if(run.phase==='fight')renderBuildHud()}
function spellP(id){const P=SPELLS[id].stats(run.spells[id]||1),m=(run.mods&&run.mods[id])||MOD0();
 return {...P,dmg:P.dmg!=null?P.dmg*m.mul:P.dmg,r:P.r!=null?P.r*m.rMul:P.r,breakR:P.breakR!=null?P.breakR*m.rMul:P.breakR,chain:P.chain!=null?P.chain+m.chainAdd:P.chain,split:m.split,echoP:m.echo,add:m.add}}
function spellCost(id){const m=(run.mods&&run.mods[id])||MOD0();return Math.max(1,Math.round(SPELLS[id].cost*m.costMul))}
let uidN=1;
const pcName=pc=>defOf(pc).name,pcCol=pc=>defOf(pc).col,pricePc=pc=>defOf(pc).price;
const PC_ICON={};for(const [k,g] of [...Object.entries(RUNES),...Object.entries(GEMS)])PC_ICON[k]=icon(g.art,{'#':g.col,h:'#fff8e0'});
function shapeMini(sh,col){const w=Math.max(...sh.map(v=>v[0]))+1,h=Math.max(...sh.map(v=>v[1]))+1;let s=`<i class="mini" style="grid-template-columns:repeat(${w},8px)">`;for(let y=0;y<h;y++)for(let x=0;x<w;x++)s+=`<i style="${sh.some(v=>v[0]===x&&v[1]===y)?'background:'+col:''}"></i>`;return s+'</i>'}
function modText(m){const s=[];if(m.mul!==1)s.push(`피해 ×${m.mul.toFixed(2)}`);if(m.rMul!==1)s.push(`범위 ×${m.rMul.toFixed(2)}`);if(m.costMul!==1)s.push(`마나 ×${m.costMul.toFixed(2)}`);if(m.chainAdd)s.push(`번개 옮김 +${m.chainAdd}`);if(m.split>1)s.push(`${m.split}개로 나뉨`);if(m.echo)s.push(`메아리 ${Math.round(m.echo*100)}%`);if(m.add.burn)s.push('맞으면 불탐');if(m.add.chill)s.push('맞으면 느려짐');return s.length?s.join(' · '):'강화 없음'}
// 상점에 나오는 조각: 룬과 젬. 가진 것은 합치기(max까지)
function haveOf(t,k){return run.grid.find(q=>q.type===t&&q.key===k)||(run.hand&&run.hand.type===t&&run.hand.key===k?run.hand:null)||run.bag.find(q=>q.type===t&&q.key===k)}
function pieceOffers(n,onlyRunes){const pool=[];for(const [t,L] of [['rune',RUNES],['gem',GEMS]]){if(onlyRunes&&t==='gem')continue;for(const k of Object.keys(L)){const h=haveOf(t,k);if(!h||h.lv<L[k].max)pool.push({type:t,key:k})}}
 for(let k=pool.length-1;k>0;k--){const j=R()*(k+1)|0;[pool[k],pool[j]]=[pool[j],pool[k]]}return pool.slice(0,n).map(o=>({...o,price:onlyRunes?0:defOf(o).price}))}
function offerHtml(o,i){if(o.sold)return `<div class="offer sold"></div>`;
 if(o.type==='bagged'){const q=o.pc;return `<button class="offer" data-o="${i}" ${run.hand?'disabled':''}><i class="ri" style="background-image:url(${PC_ICON[q.key]})"></i><b style="--c:${pcCol(q)}">${pcName(q)}${q.lv>1?' '+q.lv:''}</b>${shapeMini(shapeOf(q),pcCol(q))}<span>가방에 든 조각</span><em>꺼내기</em></button>`}
 const D=defOf(o),have=haveOf(o.type,o.key),poor=run.purse<o.price,busy=!!run.hand&&!have,lock=run.freeLeft===0&&o.price===0;
 return `<button class="offer" data-o="${i}" ${poor||busy||lock?'disabled':''}><i class="ri" style="background-image:url(${PC_ICON[o.key]})"></i><b style="--c:${D.col}">${D.name}</b><small class="kind">${o.type==='rune'?'룬 · 마법 강화':'젬 · 수치 강화'}</small>${shapeMini(D.shape,D.col)}<span>${have?`${D.name} ${have.lv+1}단계로 합친다`:D.desc}</span><em>${o.price?o.price+' 금화':'무료'}</em></button>`}
function takeOffer(o){if(o.type==='bagged'){if(run.hand)return;run.bag.splice(run.bag.indexOf(o.pc),1);run.hand=o.pc;o.sold=true;return}
 if(run.purse<o.price||(o.price===0&&run.freeLeft===0))return;const have=haveOf(o.type,o.key);
 if(have){have.lv++;floats.push({x:player.x,y:2,z:player.z,t:0,txt:'합치기!',col:'#ffd27a',big:1.5});boardSync()}
 else{if(run.hand)return;run.hand={uid:uidN++,type:o.type,key:o.key,lv:1,x:0,y:0,rot:0}}
 run.purse-=o.price;if(o.price===0&&run.freeLeft>0)run.freeLeft--;o.sold=true;sfx('summon')}
// 상점·준비 화면의 판
// 판 칸 크기: 너비와 높이 둘 다에 맞춘다(가로 화면은 오른쪽 칸 안, 세로 화면은 화면 높이의 40% 안)
function boardCell(){const W=run.bb.x1-run.bb.x0+1,H=run.bb.y1-run.bb.y0+1,land=innerWidth>innerHeight&&innerHeight<=540,avail=land?310:Math.min(innerWidth,560)-56,availH=land?innerHeight-250:innerHeight*.4;return clamp(Math.min(Math.floor(avail/W),Math.floor(availH/H))-3,18,44)}
function renderBoard(){const {x0,y0,x1,y1}=run.bb,W=x1-x0+1,sel=run.grid.find(q=>q.uid===run.selP),selS=run.selS,linked=new Set(),order=new Map();
 if(selS&&run.slots[selS])flowTrace(selS).pieces.forEach((q,i)=>{linked.add(q);order.set(q,i+1)});
 let h='';for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const c=run.cells.get(ck(x,y));
  if(!c){h+=`<i class="bx" data-x="${x}" data-y="${y}"></i>`;continue}
  if(c.kind==='heart'){h+=`<i class="bc heart" data-x="${x}" data-y="${y}"><svg viewBox="0 0 24 24">${ICON.heart}</svg></i>`;continue}
  if(c.kind==='slot'){const id=run.slots[c.side],S=id&&SPELLS[id];h+=`<button class="bc bslot${S?' on':''}${selS===c.side?' sel':''}" data-x="${x}" data-y="${y}" data-side="${c.side}" ${S?`style="--c:${S.col}"`:''} aria-label="${SIDE_NAME[c.side]} 마법 자리${S?': '+S.name:''}">${S?`<svg viewBox="0 0 24 24" style="fill:${S.col}">${S.icon}</svg>`:''}</button>`;continue}
  const q=pieceAt(x,y),eqc=c.kind==='equip'?EQUIPS[c.eq].col:null,sp=c.sp?`<i class="sp" style="color:${SPECIAL[c.sp].col}">★</i>`:'';
  if(!q){h+=`<button class="bc${eqc?' eq':''}" data-x="${x}" data-y="${y}" ${eqc?`style="--e:${eqc}"`:''}>${sp}</button>`;continue}
  const col=pcCol(q),anchor=cellsOf(q).sort((a,b)=>a[1]-b[1]||a[0]-b[0])[0],isA=anchor[0]===x&&anchor[1]===y,oc=outCell(q),isO=oc[0]===x&&oc[1]===y;
  const same=(a,b)=>{const p=pieceAt(a,b);return p===q},edges=`${same(x,y-1)?'t':''}${same(x+1,y)?'r':''}${same(x,y+1)?'b':''}${same(x-1,y)?'l':''}`;
  h+=`<button class="bc on${eqc?' eq':''}${q===sel?' sel':''}${linked.has(q)?' link':''}" data-x="${x}" data-y="${y}" data-e="${edges}" style="--c:${col}${eqc?';--e:'+eqc:''}">${isA?`<i class="ri" style="background-image:url(${PC_ICON[q.key]})"></i>`:''}${sp}${isA&&q.lv>1?`<small>${q.lv}</small>`:''}${isO?`<i class="ar">${ARROW[(q.rot||0)%4]}</i>`:''}${isA&&order.has(q)?`<em class="ord">${order.get(q)}</em>`:''}</button>`}
 const box=$('sbook');box.style.setProperty('--cell',boardCell()+'px');box.style.gridTemplateColumns=`repeat(${W},var(--cell))`;box.innerHTML=h;drawFlowSvg(box,sel,selS);
 const hand=run.hand;$('shand').innerHTML=hand?`<span>손에 든 것</span>${shapeMini(shapeOf(hand),pcCol(hand))}<b>${pcName(hand)} ${ARROW[(hand.rot||0)%4]}</b>`:'';
 $('sinfo').innerHTML=boardInfo(hand,sel,selS);
 const it=hand||sel;$('brot').disabled=!it;$('blift').disabled=!sel||!!hand;$('bsell').disabled=!it;
 $('bsell').textContent=it?`팔기 +${Math.floor(pricePc(it)/2)}`:'팔기';
 $('broll').hidden=run.shopKind!=='wave';$('broll').textContent=`새로고침 ${run.rerollCost}`;$('broll').disabled=run.purse<run.rerollCost||!!hand;$('snext').disabled=!!hand}
function pathText(id){const P=run.paths[id];if(!P)return '';const parts=P.pieces.map(q=>{const sp=P.sps.filter(s=>s[0]===q).map(s=>SPECIAL[s[1]].name);return pcName(q)+(sp.length?`(★${sp.join('·')})`:'')});return parts.length?'→ '+parts.join(' → '):'(이어진 조각 없음)'}
function boardInfo(hand,sel,selS){if(hand)return '빈칸을 누르면 놓여요. 돌리기로 화살표 방향을 바꿔요. 흐름은 조각을 지나 화살표 쪽으로 나가요';
 if(selS){const id=run.slots[selS];if(!id)return `${SIDE_NAME[selS]} 마법 자리는 비어 있어요. 마법은 메인화면 장착에서 바꿔요`;return `<b style="color:${SPELLS[id].col}">${SPELLS[id].name} ${run.spells[id]}단계</b> ${pathText(id)} · 마나 ${spellCost(id)} · ${modText(run.mods[id])}`}
 if(sel){const D=defOf(sel),who=Object.keys(run.paths).filter(id=>run.paths[id].pieces.includes(sel)).map(id=>SPELLS[id].name);return `<b style="color:${D.col}">${D.name}${sel.lv>1?' '+sel.lv+'단계':''}</b> ${D.desc}${who.length?' · 받는 마법: '+who.join(', '):' · 아직 흐름에 안 걸렸어요'}`}
 return '마법 자리를 누르면 그 마법의 흐름이 보여요. 조각을 누르면 고를 수 있어요. ★칸에 놓인 조각이 흐름에 걸리면 ★ 효과도 더해져요'}
function boardClick(b){
 if(b.dataset.side){run.selS=run.selS===b.dataset.side?null:b.dataset.side;run.selP=0;return}
 if(b.dataset.x!=null){const x=+b.dataset.x,y=+b.dataset.y;
  if(run.hand){if(fits(run.hand,x,y)){run.hand.x=x;run.hand.y=y;run.grid.push(run.hand);run.selP=run.hand.uid;run.hand=null;boardSync();sfx('thud')}else toast('그 자리에는 안 들어가요');return}
  const q=pieceAt(x,y);run.selP=q&&q.uid!==run.selP?q.uid:0;run.selS=null;return}
 const sel=run.grid.find(q=>q.uid===run.selP);
 if(b.id==='brot'){const it=run.hand||sel;if(!it)return;const old=it.rot||0;it.rot=(old+1)%4;if(!run.hand&&!fits(it,it.x,it.y)){it.rot=old;toast('돌리면 자리가 모자라요')}else if(!run.hand)boardSync();return}
 if(b.id==='blift'){if(!sel)return;run.grid.splice(run.grid.indexOf(sel),1);run.hand=sel;run.selP=0;boardSync();return}
 if(b.id==='bsell'){const it=run.hand||sel;if(!it)return;run.purse+=Math.floor(pricePc(it)/2)*it.lv;if(run.hand)run.hand=null;else{run.grid.splice(run.grid.indexOf(sel),1);run.selP=0;boardSync()}return}
 if(b.id==='broll'){run.purse-=run.rerollCost;run.rerollCost+=SHOP.rerollStep;run.offers=pieceOffers(SHOP.offers);return}}

/* ---------- 흐름 선 · 싸움 중 빌드 판과 발동 이펙트 ---------- */
function drawFlowSvg(box,sel,selS){const cell=(x,y)=>box.querySelector(`[data-x="${x}"][data-y="${y}"]`);
 const ctr=(x,y,px,py)=>{const c=cell(x,y);if(c)return [c.offsetLeft+c.offsetWidth/2,c.offsetTop+c.offsetHeight/2];const p=cell(px,py);const w=p.offsetWidth;return [p.offsetLeft+w/2+(x-px)*w*.55,p.offsetTop+w/2+(y-py)*w*.55]};
 let s=`<svg class="fsvg" width="${box.scrollWidth}" height="${box.scrollHeight}">`;
 for(const side of SIDE_KEYS){const id=run.slots[side];if(!id)continue;const {pieces,pts}=flowTrace(side),hot=selS===side||(sel&&pieces.includes(sel)),col=SPELLS[id].col;
  const P=pts.map((p,i)=>ctr(p[0],p[1],(pts[i-1]||p)[0],(pts[i-1]||p)[1]));
  s+=`<polyline points="${P.map(p=>p.join(',')).join(' ')}" stroke="${col}" stroke-width="${hot?5:3}" opacity="${hot?.95:.55}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
  const [ax,ay]=P[P.length-1],[bx,by]=P[P.length-2]||P[0],a=Math.atan2(ay-by,ax-bx),k=hot?9:7;
  s+=`<polygon points="${ax+Math.cos(a)*k},${ay+Math.sin(a)*k} ${ax+Math.cos(a+2.4)*k},${ay+Math.sin(a+2.4)*k} ${ax+Math.cos(a-2.4)*k},${ay+Math.sin(a-2.4)*k}" fill="${col}" opacity="${hot?1:.6}"/>`;
  for(const p of P.slice(1,-1))s+=`<circle cx="${p[0]}" cy="${p[1]}" r="${hot?4:3}" fill="${col}" opacity="${hot?1:.6}"/>`}
 box.insertAdjacentHTML('beforeend',s+'</svg>')}
// 싸움 중: 체력 창 아래 작은 판(몸+장비, 흐름 선)과 유물 줄
function renderBuildHud(){const el=$('buildhud');if(!run||!run.cells){el.innerHTML='';el.hidden=true;return}
 const {x0,y0,x1,y1}=run.bb,W=x1-x0+1,H=y1-y0+1,MC=Math.max(8,Math.min(13,Math.floor(132/Math.max(W,H)))),MG=1,MP=4;
 let h=`<div class="mg" style="grid-template-columns:repeat(${W},${MC}px);grid-auto-rows:${MC}px;gap:${MG}px;padding:${MP}px">`;
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const c=run.cells.get(ck(x,y));
  if(!c){h+='<i class="mc no"></i>';continue}
  if(c.kind==='heart'){h+='<i class="mc hr"></i>';continue}
  if(c.kind==='slot'){const id=run.slots[c.side];h+=id?`<i class="mc rn" data-k="s${c.side}" style="--c:${SPELLS[id].col}"></i>`:'<i class="mc"></i>';continue}
  const q=pieceAt(x,y);h+=q?`<i class="mc on" data-k="p${q.uid}" style="--c:${pcCol(q)}"></i>`:`<i class="mc${c.kind==='equip'?' eq':''}${c.sp?' st':''}"></i>`}
 h+='</div>';
 const C=(x,y)=>[MP+(x-x0)*(MC+MG)+MC/2,MP+(y-y0)*(MC+MG)+MC/2];let s=`<svg class="msvg" width="${MP*2+W*MC+(W-1)*MG}" height="${MP*2+H*MC+(H-1)*MG}">`;
 for(const side of SIDE_KEYS){const id=run.slots[side];if(!id)continue;const {pts}=flowTrace(side);const P=pts.map((p,i)=>{const q=pts[i-1]||p;return p[2]?C(q[0]+(p[0]-q[0])*.55,q[1]+(p[1]-q[1])*.55):C(p[0],p[1])});
  s+=`<polyline class="fl" data-k="f${side}" pathLength="100" points="${P.map(p=>p.join(',')).join(' ')}" stroke="${SPELLS[id].col}" fill="none" stroke-linejoin="round"/>`}
 h+=s+'</svg>';
 if(run.relics.length)h+=`<div class="rr">${run.relics.map(id=>`<button class="rs" data-k="r${id}" aria-label="${RELICS[id].name}"><i class="ri" style="background-image:url(${RELIC_ICON[id]})"></i></button>`).join('')}</div>`;
 el.className='bh grid';el.hidden=false;el.innerHTML=h}
const lastPulse={};
// 칸을 번쩍이고 그 위에 짧은 글(+12, ×2 …)을 띄운다
function pulse(k,txt,col,delay){const now=performance.now();if(lastPulse[k]&&now-lastPulse[k]<110&&!delay)return;lastPulse[k]=now;
 const go=()=>{const box=$('buildhud'),els=box.querySelectorAll(`[data-k="${k}"]`);if(!els.length)return;
  els.forEach(e=>{e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')});
  if(txt){const e=els[els.length-1],r=e.getBoundingClientRect(),b=box.getBoundingClientRect(),s=document.createElement('span');s.className='pl';s.textContent=txt;s.style.color=col||'#ffd27a';
   s.style.left=(r.left-b.left+r.width/2)+'px';s.style.top=(r.top-b.top-4)+'px';box.appendChild(s);setTimeout(()=>s.remove(),850)}};
 delay?setTimeout(go,delay):go()}
const relicKey=id=>'r'+id;
// 마법을 쓸 때: 마법 자리부터 흐름을 따라 조각을 차례로 번쩍인다. 룬·젬은 tag, ★칸은 그 효과 글
function castPulse(id){if(!run||!run.paths[id])return;const P=run.paths[id];pulse('s'+P.side,null,null);
 const fl=$('buildhud').querySelector(`[data-k="f${P.side}"]`);if(fl){fl.classList.remove('go');void fl.getBoundingClientRect();fl.classList.add('go')}
 let i=0;for(const q of P.pieces){const D=defOf(q);pulse('p'+q.uid,D.tag?D.tag(q.lv):'',D.col,90*(++i));for(const s of P.sps)if(s[0]===q)pulse('p'+q.uid,'★'+SPECIAL[s[1]].tag,SPECIAL[s[1]].col,90*(++i))}}

/* ---------- spells ---------- */
let armed=-1,locked=false,mana=100,castCd=0,lastHurt=9,actionT=0;
const balls=[],bolts=[],rings=[],floats=[];
const ballGeo=new THREE.SphereGeometry(.2,12,10),ballMat=new THREE.MeshBasicMaterial({color:0xffc060});
const cylGeo=new THREE.CylinderGeometry(1,1,1,5,1,true),ringGeo=new THREE.RingGeometry(.8,1,44);
const curId=()=>run&&armed>=0?run.order[armed]:null;
function spend(c){if(mana<c){toast('마나가 모자라요');return false}mana-=c;return true}
function castFire(tx,tz,P){const p=player,dx=tx-p.x,dz=tz-p.z,d=Math.max(.5,Math.hypot(dx,dz)),ux=dx/d,uz=dz/d;
 const m=new THREE.Mesh(ballGeo,ballMat);const b={x:p.x+ux*.35,z:p.z+uz*.35,y:1.3,ux,uz,len:Math.min(d,17),trav:0,m,P};m.position.set(b.x,b.y,b.z);scene.add(m);balls.push(b);sfx('cast')}
function ballHit(b){const k=kOf(b.x,b.z);if(b.x<0||b.z<0||b.x>WM||b.z>WM)return true;if(trees[k]&&b.y<2)return true;return hgt[k]*C>b.y-.08}
function updBalls(dt){if(dt>0)for(let i=balls.length-1;i>=0;i--){const b=balls[i],st=15*dt;let hit=false;
  for(let s=0,n=Math.max(1,Math.ceil(st/.2));s<n&&!hit;s++){const q=st/n;b.x+=b.ux*q;b.z+=b.uz*q;b.trav+=q;b.y=1.3-.95*Math.min(1,b.trav/b.len);
   hit=b.trav>=b.len||ballHit(b);if(!hit)for(const e of ents)if(e!==player&&!e.dead&&e.grow>=1&&Math.hypot(e.x-b.x,e.z-b.z)<e.r+.22){hit=true;break}}
  b.m.position.set(b.x,b.y,b.z);for(let k=0;k<3;k++)emit(b.x+(R()-.5)*.15,b.y+(R()-.5)*.15,b.z+(R()-.5)*.15,(R()-.5)*.6,.5+R(),(R()-.5)*.6,.35+R()*.3,PC.fire[R()*4|0],-1);
  if(hit){scene.remove(b.m);balls.splice(i,1);const back=ballHit(b)?.12:0;explode(b.x-b.ux*back,b.z-b.uz*back,b.y,b.P)}}
 const lb=balls[balls.length-1];if(lb){ballLight.position.set(lb.x,lb.y,lb.z);ballLight.intensity=1.6}else ballLight.intensity=0}
function explode(x,z,y,P){const RR=P.r;fxLight.color.setHex(0xff8a3a);fxLight.position.set(x,1.4,z);fxLight.intensity=4;
 pixFx(fxBoom,x,z,{size:1,stone:'#6b5a44'});burst(x,Math.max(.4,y||.6),z,24,6,4,.6,PC.fire,3);scorch(x,z,1.6,.55);shake(.38);sfx('boom');
 for(const e of ents){if(e.dead)continue;const d=Math.hypot(e.x-x,e.z-z);if(d<RR+e.r){const f=1-Math.min(1,d/RR)*.6,ux=d>.01?(e.x-x)/d:R()-.5,uz=d>.01?(e.z-z)/d:R()-.5;hurt(e,P.dmg*f*(e===player?.35:1),player,ux*6*f,uz*6*f,e===player?null:{kind:P.echo?'echo':'fire',status:'fire',add:P.add})}}
 if(run&&!P.echo){run.mason=0;if((P.echoP||0)>0&&R()<P.echoP)run.later.push({t:.3,fn:()=>explode(x,z,y,{...P,dmg:P.dmg*.5,echo:true})})}
 const i0=Math.floor((x-RR)/C),i1=Math.floor((x+RR)/C),j0=Math.floor((z-RR)/C),j1=Math.floor((z+RR)/C);
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){if(i<0||j<0||i>=G||j>=G)continue;const k=i+j*G;if(!blk[k])continue;const cx=clamp(x,i*C,i*C+C),cz=clamp(z,j*C,j*C+C),d=Math.hypot(cx-x,cz-z);if(d>=RR)continue;
  if(trees[k])dmgTree(k,d<RR*.55?2:1);else dmgCol(k,Math.round((1-d/RR)*6.5))}
 if(voxDirty)sfx('crack')}
function bolt(a,b,segs,jit,w){const g=new THREE.Group(),core=new THREE.MeshBasicMaterial({color:0xf4fdff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}),glow=new THREE.MeshBasicMaterial({color:0x4fc8ff,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false});
 const ps=[a.clone()];for(let s=1;s<segs;s++){const p=a.clone().lerp(b,s/segs);p.x+=(R()*2-1)*jit;p.y+=(R()*2-1)*jit*.4;p.z+=(R()*2-1)*jit;ps.push(p)}ps.push(b.clone());
 for(let s=0;s<ps.length-1;s++){const p=ps[s],q=ps[s+1],d=q.clone().sub(p),L=d.length();d.normalize();for(const [mt,r] of [[core,w],[glow,w*3.2]]){const m=new THREE.Mesh(cylGeo,mt);m.position.copy(p).add(q).multiplyScalar(.5);m.scale.set(r,L,r);m.quaternion.setFromUnitVectors(UP,d);g.add(m)}}
 scene.add(g);bolts.push({g,core,glow,t:0,life:.32})}
function castZap(x,z,P){let pri=null,pd=1.6;for(const e of ents)if(e!==player&&!e.dead&&e.grow>=1){const d=Math.hypot(e.x-x,e.z-z);if(d<pd){pd=d;pri=e}}
 const V=(a,y)=>new THREE.Vector3(a.x,y,a.z);fxLight.color.setHex(0x8fe6ff);flashT=.18;sfx('zap');
 if(pri){const hits=[pri];let lastE=pri;for(let k=0;k<P.chain;k++){let nx=null,nd=4.5;for(const w of ents)if(isEnemy(w)&&!w.dead&&!hits.includes(w)){const d=dist(w,lastE);if(d<nd){nd=d;nx=w}}if(!nx)break;hits.push(nx);lastE=nx}
  bolt(new THREE.Vector3(pri.x+(R()-.5)*2,14,pri.z+(R()-.5)*2),V(pri,.8),9,.55,.05);
  hits.forEach((h,i)=>{if(i>0)bolt(V(hits[i-1],.8),V(h,.8),6,.3,.035);const src=i?hits[i-1]:player;pixFx(fxZap,h.x,h.z,{flip:scrX(src)>scrX(h)},.7);const d=Math.max(.01,dist(h,player));hurt(h,P.dmg*(hasFlag('noFalloff','zap')?1:Math.pow(.75,i)),player,(h.x-player.x)/d*1.5,(h.z-player.z)/d*1.5,{kind:'zap',add:P.add});burst(h.x,.8,h.z,22,4,3,.5,PC.zap,4)});fxLight.position.set(pri.x,1.6,pri.z)}
 else{bolt(new THREE.Vector3(x+(R()-.5)*2,14,z+(R()-.5)*2),new THREE.Vector3(x,hgt[kOf(x,z)]*C,z),9,.55,.05);burst(x,.2,z,30,4,3,.5,PC.zap,4);scorch(x,z,.7,.5);pixFx(fxZap,x,z,{},.15);fxLight.position.set(x,1.2,z);
  for(const e of ents)if(!e.dead&&Math.hypot(e.x-x,e.z-z)<.8+e.r)hurt(e,e===player?12:30,player,0,0,e===player?null:{kind:'zap'})}
 fxLight.intensity=4.5}
function ring(x,z,col,r0,r1,life,y){const mat=new THREE.MeshBasicMaterial({color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});const m=new THREE.Mesh(ringGeo,mat);m.rotation.x=-PI/2;m.position.set(x,y||.05,z);scene.add(m);rings.push({m,mat,t:0,life,r0,r1})}
function occupied(k){const ax=(k%G)*C,az=((k/G)|0)*C;for(const e of ents){if(e.dead)continue;const cx=clamp(e.x,ax,ax+C),cz=clamp(e.z,az,az+C);if(Math.hypot(e.x-cx,e.z-cz)<e.r)return true}return false}
function castFrost(x,z,P){ring(x,z,0x9be8ff,.2,P.r,.45);ring(x,z,0xe8fbff,.1,P.r*.7,.3);burst(x,.4,z,60,5,2.5,.9,[[.6,.9,1],[.85,.97,1],[.4,.7,1]],2);fxLight.color.setHex(0x9be8ff);fxLight.position.set(x,1,z);fxLight.intensity=3;sfx('zap');
 for(const e of ents)if(!e.dead&&isEnemy(e)&&Math.hypot(e.x-x,e.z-z)<P.r+e.r){hurt(e,P.dmg,player,0,0,{kind:'frost',add:P.add});if(alive(e))e.slow=Math.max(e.slow,P.slow)}}
function spawnAlly(kind){const a=player||{x:WM/2,z:WM/2},e=spawn(kind,a.x+(R()-.5)*1.5,a.z+(R()-.5)*1.5);collide(e);pixFx(fxPoof,e.x,e.z,{palette:POOF_H});sfx('summon');return e}
let earthMode=null,earthLast=null,castDone=false,pend=null;const earthDone=new Set();
function earthAt(x,z,P){const k=kOf(x,z);if(x<0||z<0||x>=WM||z>=WM||earthDone.has(k))return 0;
 if(earthMode==='raise'){if(blk[k]||occupied(k))return 0;if(mana<3){toast('마나가 모자라요');return -1}mana-=3;earthDone.add(k);setCol(k,2,3);rising.set(k,0);dust((k%G+.5)*C,(((k/G)|0)+.5)*C,6,2);if(run&&ownedRelics().includes('mason'))run.mason++;return 1}
 let did=0;earthDone.add(k);const B=P.breakR,i0=Math.floor((x-B)/C),i1=Math.floor((x+B)/C),j0=Math.floor((z-B)/C),j1=Math.floor((z+B)/C);
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){if(i<0||j<0||i>=G||j>=G)continue;const n=i+j*G,cx=(i+.5)*C,cz=(j+.5)*C;if(Math.hypot(cx-x,cz-z)>B+.05||!blk[n])continue;
  if(mana<2){toast('마나가 모자라요');return -1}mana-=2;did=1;if(trees[n])dmgTree(n,9);else{dmgCol(n,99);burst(cx,.2,cz,5,2,4,.6,[[.9,.7,.4]],5)}}
 return did}
function useSlot(p,first){if(!p||!alive(player)||armed<0||!run)return;const id=curId(),s=SPELLS[id],P=spellP(id),cost=spellCost(id);
 const d=Math.hypot(p.x-player.x,p.z-player.z);
 if(s.kind==='earth'){if(first){earthMode=p.wall?'break':'raise';earthLast=null;earthDone.clear()}if(d>12){if(first)toast('너무 멀어요');return}
  const from=earthLast||p,L=Math.hypot(p.x-from.x,p.z-from.z),n=Math.max(1,Math.ceil(L/.2));let any=0;
  for(let t=1;t<=n;t++){const r=earthAt(from.x+(p.x-from.x)*t/n,from.z+(p.z-from.z)*t/n,P);if(r<0)break;any|=r}
  earthLast={x:p.x,z:p.z};if(any){castDone=true;actionT=Math.max(actionT,.35);player.castT=.2;sfx(earthMode==='raise'?'thud':'crack')}return}
 if(castCd>0){if(first)pend=p;return}
 if(s.kind==='fire'){if(!spend(cost))return;const n=P.split||1;if(n>1){const a0=Math.atan2(p.x-player.x,p.z-player.z),L=Math.max(2,d);for(let k=0;k<n;k++){const a=a0+(k-(n-1)/2)*.28;castFire(player.x+Math.sin(a)*L,player.z+Math.cos(a)*L,{...P,dmg:P.dmg*.7})}}else castFire(p.x,p.z,P)}
 else{if(d>14){if(first)toast('너무 멀어요');return}if(!spend(cost))return;if(s.kind==='zap')castZap(p.x,p.z,P);else castFrost(p.x,p.z,P)}
 castCd=s.cd;actionT=.6;castDone=true;castPulse(id);player.face=Math.atan2(p.x-player.x,p.z-player.z);player.castT=.25}

/* ---------- input ---------- */
const keys={},aim={sx:0,sy:0,ok:false,mouse:false,until:0},touches=new Map();
let press=false,pressMode=null,pressFirst=false,curP=null,waitHeld=false,pinch=null,moveT=0;
addEventListener('keydown',e=>{if(e.code==='Space'){waitHeld=true;$('wait').classList.add('on');e.preventDefault();return}if(e.repeat)return;keys[e.code]=true;
 const n='12345'.indexOf(e.key);if(n>=0&&e.key.length===1)tapSlot(n);if(e.code==='Escape'){if(armed>=0){armed=-1;locked=false;updBar()}else openHelp()}if(/Arrow/.test(e.code))e.preventDefault()});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='Space'){waitHeld=false;$('wait').classList.remove('on')}});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;press=false;waitHeld=false;$('wait').classList.remove('on')});
view.addEventListener('contextmenu',e=>e.preventDefault());
const pdist=()=>{const a=[...touches.values()];return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)};
view.addEventListener('pointerdown',e=>{audioOn();if(e.pointerType==='touch'){touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size>=2){press=false;pinch={d:pdist(),z:zoom};return}}
 view.setPointerCapture(e.pointerId);press=e.pointerId;pressFirst=true;aim.sx=e.clientX;aim.sy=e.clientY;aim.ok=true;aim.mouse=e.pointerType==='mouse';
 pressMode=(e.pointerType==='mouse'&&e.button===2)||armed<0?'move':'cast';moveT=0;castDone=false;
 if(!paused){curP=pick(aim.sx,aim.sy);pressAct(0)}});
view.addEventListener('pointermove',e=>{if(touches.has(e.pointerId)){touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinch&&touches.size>=2){setZoom(pinch.z*pdist()/pinch.d);return}}
 if(e.pointerType==='mouse'){aim.mouse=true;aim.ok=true;aim.sx=e.clientX;aim.sy=e.clientY}else if(press===e.pointerId){aim.sx=e.clientX;aim.sy=e.clientY}});
const endPress=e=>{touches.delete(e.pointerId);if(touches.size<2)pinch=null;if(press===e.pointerId){press=false;if(pressMode==='cast'&&!locked&&castDone){armed=-1;updBar()}earthMode=null;pressMode=null;if(e.pointerType!=='mouse')aim.until=performance.now()+400}};
view.addEventListener('pointerup',endPress);view.addEventListener('pointercancel',endPress);
view.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&press===false)aim.ok=false});
view.addEventListener('wheel',e=>{e.preventDefault();setZoom(zoom*(e.deltaY<0?1.1:1/1.1))},{passive:false});
const wEl=$('wait');
wEl.addEventListener('pointerdown',e=>{e.preventDefault();audioOn();wEl.setPointerCapture(e.pointerId);waitHeld=true;wEl.classList.add('on')});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])wEl.addEventListener(ev,()=>{waitHeld=false;wEl.classList.remove('on')});
wEl.addEventListener('contextmenu',e=>e.preventDefault());
function setZoom(z){zoom=clamp(z,.55,1.9);resize()}
$('zin').onclick=()=>setZoom(zoom*1.15);$('zout').onclick=()=>setZoom(zoom/1.15);

/* ---------- picking ---------- */
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),plane=new THREE.Plane(UP,0),hitV=new THREE.Vector3();
function visH(k){const o=trees[k];if(o)return 2*o.s*o.cut;const h=hgt[k];if(!h)return 0;const cx=(k%G+.5)*C,cz=(((k/G)|0)+.5)*C,a=(cx+cz)-(voxPX+voxPZ),b=(cx-cz)-(voxPX-voxPZ);return((a>.3&&a<5.5&&Math.abs(b)<2.6)?Math.min(h,1):h)*C}
function pick(sx,sy){ndc.set(sx/VW*2-1,-(sy/VH)*2+1);ray.setFromCamera(ndc,cam);const o=ray.ray.origin,d=ray.ray.direction;if(d.y>-1e-4)return null;
 const t0=Math.max(0,(2.4-o.y)/d.y),t1=-o.y/d.y,st=.05/(Math.hypot(d.x,d.z)||1e-6);
 for(let t=t0;t<t1;t+=st){const x=o.x+d.x*t,z=o.z+d.z*t;if(x<0||z<0||x>=WM||z>=WM)continue;const k=kOf(x,z),h=visH(k);if(h>0&&o.y+d.y*t<=h){const ax=(k%G)*C,az=((k/G)|0)*C;return{x:clamp(x,ax+.01,ax+C-.01),z:clamp(z,az+.01,az+C-.01),k,wall:true}}}
 const x=o.x+d.x*t1,z=o.z+d.z*t1;return{x,z,k:kOf(x,z),wall:false}}
const flatMat=c=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.75,depthWrite:false});
const curRing=new THREE.Mesh(new THREE.RingGeometry(.9,1,48),flatMat(0xffffff));curRing.rotation.x=-PI/2;
const destMark=new THREE.Mesh(new THREE.RingGeometry(.16,.24,28),flatMat(0xffffff));destMark.rotation.x=-PI/2;
const bxg=new THREE.BoxGeometry(C+.03,1,C+.03);bxg.translate(0,.5,0);
const curBox=new THREE.LineSegments(new THREE.EdgesGeometry(bxg),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.9}));
const curTile=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(C-.03,C-.03).rotateX(-PI/2)),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.9}));
scene.add(curRing,curBox,curTile,destMark);
function updCursor(){curRing.visible=curBox.visible=curTile.visible=false;destMark.visible=!!(player&&player.dest);if(destMark.visible){destMark.position.set(player.dest.x,.04,player.dest.z);destMark.rotation.z+=.03}
 const p=curP;if(!p||!alive(player)||!run)return;const ci=p.k%G,cj=(p.k/G)|0,id=curId();
 if(!id){if(aim.mouse&&!press){curRing.visible=true;curRing.position.set(p.x,.04,p.z);curRing.scale.setScalar(.22);curRing.material.color.setHex(0xffffff)}return}
 const s=SPELLS[id],P=s.stats(run.spells[id]);
 if(s.kind==='fire'||s.kind==='frost'){curRing.visible=true;curRing.position.set(p.x,.04,p.z);curRing.scale.setScalar(P.r);curRing.material.color.setHex(s.hex)}
 else if(s.kind==='zap'){curRing.visible=true;curRing.position.set(p.x,.04,p.z);curRing.scale.setScalar(.7);curRing.material.color.setHex(s.hex)}
 else if(p.wall||earthMode==='break'){curRing.visible=true;curRing.position.set(p.x,.04,p.z);curRing.scale.setScalar(P.breakR);curRing.material.color.setHex(0xff8a6a);if(p.wall){curBox.visible=true;curBox.position.set((ci+.5)*C,0,(cj+.5)*C);curBox.scale.y=Math.max(.05,trees[p.k]?2:hgt[p.k]*C);curBox.material.color.setHex(0xff8a6a)}}
 else{curTile.visible=true;curTile.position.set((ci+.5)*C,.04,(cj+.5)*C);curTile.material.color.setHex(s.hex)}}

/* ---------- HUD ---------- */
const barEl=$('bar');
function renderBar(){if(!run){barEl.innerHTML='';return}barEl.innerHTML=run.order.map((id,i)=>{const s=SPELLS[id],l=run.spells[id];return `<button data-i="${i}" style="color:${s.col}" aria-label="${s.name}"><em></em><b>${i+1}</b><small>${spellCost(id)}</small><svg viewBox="0 0 24 24">${s.icon}</svg><span>${s.name}${l>1?' '+l:''}</span></button>`}).join('');hudCache='';updBar()}
barEl.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b){e.preventDefault();audioOn();tapSlot(+b.dataset.i)}});
function tapSlot(i){if(!run||i>=run.order.length)return;pend=null;if(armed!==i){armed=i;locked=false}else if(!locked)locked=true;else{armed=-1;locked=false}updBar()}
function updBar(){[...barEl.children].forEach((b,k)=>{b.classList.toggle('sel',k===armed);b.classList.toggle('lock',k===armed&&locked)});if(player)player.orb.color.setHex(armed>=0&&run?SPELLS[run.order[armed]].hex:0xffffff)}
let toastT=0,toastTxt='';const tEl=$('toast');
function toast(t){if(t===toastTxt&&toastT>0)return;toastTxt=t;tEl.textContent=t;tEl.classList.add('show');toastT=1.6}
let hudCache='';
function updHud(dt){if(toastT>0){toastT-=dt;if(toastT<=0)tEl.classList.remove('show')}
 $('tint').style.opacity=paused||!run?0:(1-ts)*.6;$('frz').classList.toggle('show',!paused&&!!run&&ts<.08);$('hud').classList.toggle('off',!run);if(!run||!player)return;
 const hp=Math.max(0,player.hp);$('hpb').style.width=hp/player.maxhp*100+'%';$('mpb').style.width=mana/run.maxMana*100+'%';
 let nv=0,ne=0;for(const e of ents)if(!e.dead){if(e.ai==='villager')nv++;else if(isEnemy(e))ne++}ne+=run.queue.length;
 const key=`${Math.ceil(hp)}|${mana|0}|${nv}|${ne}|${run.purse}|${run.wave}|${run.mode}|${ownedRelics().join()}`;
 if(key!==hudCache){hudCache=key;$('hpt').textContent='체력 '+Math.ceil(hp);$('mpt').textContent='마나 '+(mana|0);
  $('cnt').innerHTML=run.mode==='offense'?`늑대 굴 · 남은 적 <b>${ne}</b> · 금화 <b>${run.purse}</b>`:`${run.M.name} · <b>${run.day}/${run.M.days}</b>일 밤 · 웨이브 <b>${Math.max(1,Math.min(run.wave+1,run.night.waves.length))}/${run.night.waves.length}</b> · 마을 <b>${nv}</b> · 남은 적 <b>${ne}</b> · 금화 <b>${run.purse}</b>`;
  [...barEl.children].forEach((b,k)=>b.classList.toggle('poor',mana<spellCost(run.order[k])))}}

/* ---------- audio ---------- */
let AC=null,muted=false,nbuf=null;const lastS={};
function audioOn(){try{if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();nbuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1}if(AC.state==='suspended')AC.resume()}catch(e){}}
function env(g,t,a,dur){g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(.001,t+dur)}
function noise(t,dur,type,f,a,f2){const s=AC.createBufferSource();s.buffer=nbuf;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+dur);const g=AC.createGain();env(g,t,a,dur);s.connect(fl).connect(g).connect(AC.destination);s.start(t);s.stop(t+dur)}
function tone(t,dur,type,f,f2,a){const o=AC.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);const g=AC.createGain();env(g,t,a,dur);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+dur)}
function sfx(k){if(!AC||muted||AC.state!=='running')return;const t=AC.currentTime;if(lastS[k]&&t-lastS[k]<.05)return;lastS[k]=t;
 switch(k){case'boom':noise(t,.8,'lowpass',900,.9,90);tone(t,.4,'sine',110,40,.5);break;case'zap':noise(t,.3,'highpass',1800,.45);tone(t,.22,'square',1100,90,.12);break;
  case'thud':tone(t,.2,'sine',140,45,.4);noise(t,.15,'lowpass',500,.2);break;case'crack':noise(t,.22,'bandpass',700,.45,200);break;case'cast':tone(t,.18,'sine',380,900,.12);break;
  case'bite':noise(t,.09,'bandpass',1400,.35);break;case'hit':noise(t,.07,'bandpass',600,.3);break;case'hurt':tone(t,.18,'square',220,90,.12);break;
  case'die':tone(t,.35,'triangle',300,80,.15);break;case'summon':tone(t,.25,'sine',660,0,.12);tone(t+.1,.35,'sine',990,0,.1);break}}
$('pixb').onclick=()=>{pixelMode=!pixelMode;$('pixb').classList.toggle('on',pixelMode);renderer.shadowMap.type=pixelMode?THREE.BasicShadowMap:THREE.PCFSoftShadowMap;scene.traverse(o=>{if(o.material)for(const m of [].concat(o.material))m.needsUpdate=true});for(const m of boxCache.values())m.mat.needsUpdate=true;resize()};
$('snd').onclick=()=>{audioOn();muted=!muted;$('snd').classList.toggle('on',!muted);$('snd').textContent=muted?'소리 끔':'소리'};

/* ---------- fullscreen, overlays ---------- */
function fullscreen(){const d=document,el=d.documentElement;try{if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d)}else{const f=el.requestFullscreen||el.webkitRequestFullscreen;if(!f)throw 0;const r=f.call(el);if(r&&r.catch)r.catch(()=>toast('여기서는 전체 화면을 쓸 수 없어요'))}}catch(e){toast('여기서는 전체 화면을 쓸 수 없어요')}}
$('fs').onclick=fullscreen;$('fs2').onclick=fullscreen;
/* ---------- screens, stages, saves ---------- */
let paused=true,run=null;
const SAVE='wolfwiz-meta-v1';
// 판 밖 저장: gold, lv(강화), unl(해금), done(끝낸 의뢰 수), equip(가진 장비), load(장착: 마법 4방향 · 동료 · 장비 4방향)
function loadMeta(){let m={};try{m=JSON.parse(localStorage.getItem(SAVE)||'{}')||{}}catch(e){}m=Object.assign({gold:0,lv:{},unl:{},done:0,equip:[...START_EQUIP],load:null},m);
 if(!m.load)m.load={spells:{n:null,e:null,s:null,w:'fire'},ally:null,equip:{n:null,e:null,s:null,w:START_EQUIP[0]}};return m}
let meta=loadMeta();
function saveMeta(){try{localStorage.setItem(SAVE,JSON.stringify(meta))}catch(e){}}
const show=(id,on)=>$(id).classList.toggle('hide',!on);
const OVLS=['pick','shopw','over','shop','sett','dayend','load','found'];
const hideAll=()=>{for(const o of OVLS)show(o,false)};
function openHelp(){paused=true;show('intro',true)}
$('help').onclick=openHelp;$('help2').onclick=openHelp;
$('go').onclick=()=>{audioOn();show('intro',false);if(run&&run.phase==='fight')paused=false};
$('rebuild').onclick=()=>{show('intro',false);toMap()};
const MISSIONS=()=>CHAPTERS[0].missions;
let selM=0;
function toMap(){paused=true;run=null;armed=-1;renderBar();renderBuildHud();hideAll();selM=Math.min(meta.done||0,MISSIONS().length-1);lobbyWorld();show('map',true);renderMap()}
/* ---------- 메인화면: 초원을 가로지르는 달구지 (방랑 마법사 POC를 블록으로 옮김) ---------- */
// 흙길은 z=LZ를 따라 x 방향으로 뻗고, 달구지는 -x 쪽(화면 왼쪽 위)으로 천천히 걷는다. 카메라가 따라간다.
// 초원은 PER m마다 똑같이 되풀이되게 깔고, 달구지가 X0보다 앞으로 가면 달구지·카메라·동물을 PER만큼 뒤로 옮겨 끝없이 걷는 것처럼 보이게 한다.
// 「의뢰 수락」을 누르면 카메라는 멈추고 말이 흙먼지를 날리며 달려 나간 뒤 첫날 밤이 시작된다.
const LZ=22,PER=16,X0=15,lobbyProps=[];
const lob={x:30,anchor:30,dir:-1,walk:0,speed:0,wake:0,wakeT:0,zT:0,rush:null,cart:null,horse:null,animals:[],grass:null,leaves:null,t:0};
// 바닥: 칸 색은 (i mod 2·PER, j)로 정해서 PER m마다 같은 무늬가 되게
function lobbyGround(){const s=TP*C,P2=PER*2;for(let j=0;j<G;j++)for(let i=0;i<G;i++){const ii=i%P2,r=mulberry(ii*131+j*7+3)(),r2=mulberry(ii*17+j*977+5)(),z=(j+.5)*C,dz=Math.abs(z-LZ-.25);
  const rd=dz<.95+.15*Math.sin(ii*.7),edge=dz<1.3;gg.fillStyle=rd?`hsl(34,${30+r*8}%,${50+r*8}%)`:edge?`hsl(70,${34+r*8}%,${36+r*6}%)`:`hsl(${80+r*16},${42+r*12}%,${36+r*8}%)`;gg.fillRect(i*s,j*s,s,s);
  if(!rd&&r2<.06){gg.fillStyle=r2<.02?'#f4f0d8':r2<.04?'#b89ae8':'#ffe07a';gg.fillRect(i*s+s*.3,j*s+s*.3,s*.4,s*.4)}
  if(rd&&r2<.12){gg.fillStyle='rgba(120,80,40,.35)';gg.fillRect(i*s,j*s+s*.4,s,s*.2)}}gtex.needsUpdate=true}
function lobbyBox(w,h,d,col,x,y,z,o){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),o?new THREE.MeshBasicMaterial(Object.assign({color:col},o)):lam(col));m.userData.own=true;m.position.set(x,y,z);m.castShadow=!o;scene.add(m);lobbyProps.push(m);return m}
// 한 조각(PER m) 안의 나무·바위 자리. x는 0~PER, z는 길에서의 거리(음수는 북쪽)
const TILE_TREES=[[2.2,-4.2],[6.8,-6.5],[11.5,-3.6],[13.8,-8.2],[4.5,4.4],[9.6,5.6],[14.6,3.4],[1.2,8],[8.2,-11],[12,9.5]];
const TILE_ROCKS=[[3.6,-2.3,1],[10.4,2.6,1],[15.2,-2.8,2],[7.4,7.2,1]];
function lobbyDecor(){for(let c=0;c*PER<WM+PER;c++){const ox=c*PER;
  // 나무 크기·색·방향도 조각 안 자리로 정해서, 되풀이된 나무가 똑같이 보이게(끝없이 걷기의 이음매가 안 보이게)
  TILE_TREES.forEach(([x,dz],ti)=>{const X=ox+x,Z=LZ+dz;if(X<0||X>=WM||Z<0||Z>=WM)return;const k=kOf(X,Z);addTree(k);const o=trees[k];if(o){const r=mulberry(ti*97+11);o.s=.85+r()*.4;o.tint=TREE_TINT[(r()*3)|0];o.rot=r()*6}})
  for(const [x,dz,h] of TILE_ROCKS){const X=ox+x,Z=LZ+dz;if(X>=0&&X<WM)setCol(kOf(X,Z),2,h)}}
 // 풀: 가는 잎 블록을 한 조각에 흩뿌리고 PER마다 되풀이. 매 프레임 바람에 기울인다
 const rnd=mulberry(29),base=[];for(let k=0;k<170;k++){const x=rnd()*PER,dz=(rnd()-.5)*20;if(Math.abs(dz)<1.4)continue;for(let b=0;b<3;b++)base.push([x+(b-1)*.06,dz+(b-1)*.03,.14+rnd()*.18,rnd()*6.28,rnd()<.45])}
 const pos=[];for(let c=0;c*PER<WM+PER;c++)for(const b of base){const X=c*PER+b[0];if(X<WM)pos.push([X,LZ+b[1],b[2],b[3],b[4]])}
 const geo=new THREE.BoxGeometry(.07,1,.07);geo.translate(0,.5,0);const mk=(col,list)=>{const m=new THREE.InstancedMesh(geo,lam(col),list.length);m.userData.own=true;m.userData.list=list;scene.add(m);lobbyProps.push(m);return m};
 lob.grass=[mk(0xf4e48a,pos.filter(p=>p[4])),mk(0x8fbf3a,pos.filter(p=>!p[4]))];
 // 날리는 잎
 const lg=new THREE.BoxGeometry(.1,.025,.06),lm=new THREE.InstancedMesh(lg,new THREE.MeshBasicMaterial({color:0xf2e07a}),28);lm.userData.own=true;scene.add(lm);lobbyProps.push(lm);lob.leaves=lm}
const LT=new THREE.Object3D();
function lobbyWind(){const t=lob.t;for(const m of lob.grass){m.userData.list.forEach(([x,z,h,p],i)=>{const w=t*2.7-x*.8+z*.35,d=Math.sin(w)*.35+Math.sin(w*1.7+p)*.12;LT.position.set(x,0,z);LT.rotation.set(d*.6,p,d);LT.scale.set(1,h,1);LT.updateMatrix();m.setMatrixAt(i,LT.matrix)});m.instanceMatrix.needsUpdate=true}
 for(let i=0;i<28;i++){const a=lob.anchor,x=a+10-((i*3.77+t*1.6+Math.sin(t+i))%22),z=LZ-9+((i*9.07+t*.5)%18),y=.6+((i*1.3+Math.sin(i+t*2)*.4)%2.4);LT.position.set(x,y,z);LT.rotation.set(i+t*2,i*.7,Math.cos(i*9+t*3));LT.scale.set(1,1,1);LT.updateMatrix();lob.leaves.setMatrixAt(i,LT.matrix)}lob.leaves.instanceMatrix.needsUpdate=true}
/* 동물: 토끼(크림·꿀색) · 다람쥐 · 새(파랑·참새). 달구지가 가까이 오면 달아나고, 멀리 지나가면 앞쪽에 새로 나타난다 */
const ANIMALS=[['rabbit',0xf0e0c0],['rabbit',0xd8a050],['bird',0x5577ac],['bird',0xae724c],['squirrel',0xa0552a],['rabbit',0xd8a050],['bird',0x5577ac]];
function animalMesh(kind,col){const g=new THREE.Group(),dk=new THREE.Color(col).multiplyScalar(.7).getHex(),add=(w,h,d,c,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),lam(c));m.position.set(x,y,z);m.castShadow=true;g.add(m);return m};
 if(kind==='rabbit'){add(.2,.16,.28,col,0,.12,0);add(.14,.14,.14,col,0,.24,.15);const e1=add(.04,.14,.03,col,-.04,.38,.13),e2=add(.04,.14,.03,col,.04,.38,.13);add(.06,.06,.06,0xffffff,0,.15,-.15);g.userData.ears=[e1,e2]}
 else if(kind==='squirrel'){add(.12,.12,.2,col,0,.1,0);add(.1,.1,.1,col,0,.2,.12);const tl=add(.09,.26,.07,dk,0,.22,-.13);tl.rotation.x=-.3}
 else{add(.1,.09,.18,col,0,.1,0);add(.08,.08,.08,col,0,.16,.1);add(.03,.02,.06,0xe8b040,0,.15,.16);const w=[-1,1].map(s=>{const p=new THREE.Group();p.position.set(s*.05,.13,0);const m=new THREE.Mesh(new THREE.BoxGeometry(.18,.02,.11),lam(dk));m.position.x=s*.09;m.castShadow=true;p.add(m);g.add(p);return p});g.userData.wings=w}
 g.traverse(o=>{if(o.isMesh)o.geometry.userData.own=true});return g}
function placeAnimal(a,ahead){const side=R()<.5?-1:1;a.x=(ahead??lob.x-8-R()*10);a.z=LZ+side*(1.6+R()*2.6);a.side=side;a.t=null;a.gone=false;a.y=0;a.m.visible=true;a.m.scale.setScalar(1);a.m.rotation.y=R()*6.28}
function lobbyAnimals(){lob.animals=ANIMALS.map(([k,c],i)=>{const m=animalMesh(k,c);scene.add(m);lobbyProps.push(m);const a={kind:k,m,range:2.4+R()*1.6};placeAnimal(a,lob.x-3-i*2.6-R()*2);return a})}
function updAnimals(dt){const t=lob.t;for(const a of lob.animals){const m=a.m;
  if(a.gone||a.x>lob.anchor+9){if(a.x>lob.anchor+9||a.gone&&t-a.t>4)placeAnimal(a);continue}
  const near=Math.hypot(lob.x-a.x,LZ-a.z);if(a.t===null&&near<a.range)a.t=t;
  if(a.t===null){// 가만히: 토끼는 귀를 쫑긋, 새는 쪼고, 다람쥐는 꼬리를 흔든다
   if(a.kind==='bird')m.rotation.x=.25*Math.max(0,Math.sin(t*3.9+a.x))**5;if(a.kind==='rabbit')a.m.userData.ears.forEach((e,i)=>e.rotation.x=.25*Math.sin(t*5+i+a.x)**8);
   m.position.set(a.x,0,a.z);continue}
  const u=t-a.t;
  if(a.kind==='bird'){const fl=Math.sin(u*37);a.m.userData.wings.forEach((w,i)=>w.rotation.z=(i?-1:1)*(.2+fl*.9));m.rotation.set(-.35,a.side>0?0:PI,0);m.position.set(a.x-u*1.6,1.6*u+.6*u*u,a.z+a.side*u*1.4);if(u>2.6)a.gone=true}
  else{const step=a.kind==='squirrel'?.29:.4,hop=Math.max(0,u-.1)/step,n=Math.floor(hop),f=hop-n,air=Math.sin(PI*f),move=n+f;
   const dx=-move*.35,dz=a.side*move*(a.kind==='squirrel'?.5:.42);m.position.set(a.x+dx,air*(a.kind==='squirrel'?.18:.28),a.z+dz);m.rotation.set(-air*.3,Math.atan2(-.35,a.side*.42),0);
   m.scale.set(1+.15*air,1-.1*air,1);if(u>(a.kind==='squirrel'?1.5:2.4)){const k=Math.max(.01,1-(u-(a.kind==='squirrel'?1.5:2.4))*3);m.scale.setScalar(k);if(k<=.02)a.gone=true}}}}
function lobbyWorld(){clearWorld();lobbyGround();lobbyDecor();lobbyAnimals();
 player=spawn('wizard',lob.x,LZ,null,true);player.sleep=true;hatPose(true);player.parts.staff.visible=false;
 lob.cart=cartMesh();lob.horse=horseMesh();scene.add(lob.cart,lob.horse);lobbyProps.push(lob.cart,lob.horse);
 lob.x=lob.anchor=30;lob.dir=-1;lob.walk=0;lob.wake=0;lob.rush=null;$('lbtitle').classList.remove('off');$('map').classList.remove('rush');placeCart(0);
 if(lob.zoom==null)lob.zoom=zoom;setZoom(1.5);rebuildVox();lobbyBias();camT.set(lob.anchor+camBias.x,0,LZ+camBias.z);cam.position.copy(camT).add(camOff);cam.lookAt(camT)}
// 카메라는 달구지보다 조금 앞(왼쪽 위)을 보고, 세로 화면은 아래 UI만큼 달구지가 위에 오게
function lobbyBias(){const portrait=innerWidth<innerHeight;camBias.set(portrait?-.6:-1.2,0,portrait?.4:-.4)}
function clearLobby(){for(const m of lobbyProps){scene.remove(m);m.traverse(o=>{if(o.isMesh&&(m.userData.own||o.geometry.userData.own)){o.geometry.dispose()}})}lobbyProps.length=0;lob.cart=lob.horse=null;lob.animals=[];lob.grass=null;lob.leaves=null}
// 끝없이 걷기: 달구지가 X0보다 앞으로 가면 모두 PER만큼 뒤로(초원이 같은 무늬라 티가 나지 않는다)
function lobbyWrap(){if(lob.rush||lob.x>X0)return;lob.x+=PER;lob.anchor+=PER;camT.x+=PER;for(const a of lob.animals)a.x+=PER;for(const f of floats)if(f.lob)f.x+=PER}
function cartMesh(){const e={mats:[]},Wd=rampOf(0x8a6a44,7),DK=rampOf(0x3a2618,7),st=(a,b)=>((a*2+b)%5<1?1:0);
 const bed=pbox('cb',.9,.14,1.5,(f,x,y)=>Wd[3-st(x,y)]),side=pbox('cs',.06,.24,1.5,(f,x,y,fw,fh)=>Wd[clamp(bnd(f,y,fh,7)-st(y,x),1,6)]),end=pbox('ce',.9,.24,.06,(f,x,y,fw,fh)=>Wd[clamp(bnd(f,y,fh,7),1,6)]);
 const shaft=pbox('cf',.04,.04,1.1,()=>Wd[2]);
 const g=new THREE.Group(),wheels=[];g.add(part(e,bed,0,.58,0),part(e,side,-.45,.72,0),part(e,side,.45,.72,0),part(e,end,0,.72,-.72),part(e,end,0,.72,.72),part(e,shaft,-.3,.55,1.25),part(e,shaft,.3,.55,1.25));
 // 바퀴: 테(작은 블록 14개를 둥글게) · 바퀴살 넷 · 가운데 통. 축은 짐칸의 x 방향
 const rim=new THREE.BoxGeometry(.08,.08,.13),spk=new THREE.BoxGeometry(.04,.46,.04),hub=new THREE.BoxGeometry(.1,.1,.1),rimM=lam(0x4a2e18),spkM=lam(0x7a5530),hubM=lam(0x2a1a10);
 for(const [x,z] of [[-.5,.35],[.5,.35]]){const w=new THREE.Group();w.position.set(x,.29,z);
  for(let k=0;k<14;k++){const a=k/14*PI*2,m=new THREE.Mesh(rim,rimM);m.position.set(0,Math.sin(a)*.25,Math.cos(a)*.25);m.rotation.x=-a;w.add(m)}
  for(let k=0;k<2;k++){const m=new THREE.Mesh(spk,spkM);m.rotation.x=k*PI/2;w.add(m)}w.add(new THREE.Mesh(hub,hubM));g.add(w);wheels.push(w)}
 g.userData.wheels=wheels;g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function horseMesh(){const e={mats:[]},F=rampOf(0x7a4a2a,7),DK=rampOf(0x2a1a10,7),st=(a,b)=>((a*2+b)%4<1?1:0);
 const body=pbox('hb',.34,.36,.9,(f,x,y,fw,fh)=>f==='ny'?DK[3]:F[clamp(bnd(f,y,fh,7)-st(x,y),1,6)]);
 const neck=pbox('hn',.18,.42,.2,(f,x,y,fw,fh)=>f==='nz'&&x>=1&&x<fw-1?DK[3]:F[clamp(bnd(f,y,fh,7),1,6)]);
 const head=pbox('hh',.16,.18,.38,(f,x,y,fw,fh)=>f==='pz'?F[2]:(f==='px'||f==='nx')&&y===fh-2&&x===fw-4?'#0b0806':F[clamp(bnd(f,y,fh,7),1,6)]);
 const leg=pbox('hl',.09,.46,.09,(f,x,y,fw,fh)=>y>=fh-2?'#1a1008':F[clamp(bnd(f,y,fh,7)-1,1,6)],-.23);
 const tail=pbox('ht',.06,.06,.3,()=>DK[3]),mane=pbox('hm',.06,.3,.16,()=>DK[2]);
 const g=new THREE.Group(),legs=[[-.11,.32],[.11,.32],[-.11,-.32],[.11,-.32]].map(([x,z])=>part(e,leg,x,.48,z)),Nk=part(e,neck,0,.82,.42),Tl=part(e,tail,0,.68,-.5);
 Nk.rotation.x=.45;Tl.rotation.x=-1;const Hd=part(e,head,0,1.04,.62);Hd.rotation.x=.25;g.add(part(e,body,0,.66,0),Nk,Hd,part(e,mane,0,.95,.36),Tl,...legs);g.userData={legs,Tl,Hd};g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
// 자는 자세: 모자를 얼굴에 덮는다(모자 조각 넷을 얼굴 앞으로 옮김). 깨면 원래대로
const HAT_IDX=[6,7,8,9];
function hatPose(sleep){const ch=player.m.children;if(!ch[9])return;const P=sleep?[[0,1.07,.2,1.57],[0,1.07,.32,1.57],[0,1.07,.47,1.57],[0,1.07,.6,1.3]]:[[0,1.225,0,0],[0,1.35,0,0],[0,1.52,-.02,0],[0,1.69,-.05,-.25]];
 HAT_IDX.forEach((ix,k)=>{const m=ch[ix],p=P[k];m.position.set(p[0],p[1],p[2]);m.rotation.x=p[3]})}
// 달구지 · 말 · 자는 마법사의 자리와 자세. 카메라 기준(player.x)은 lob.anchor라서, 달려 나갈 때는 카메라가 남는다
function placeCart(dt){const d=lob.dir,cx=lob.x,cz=LZ+.2;lob.cart.position.set(cx,0,cz);lob.cart.rotation.y=d>0?PI/2:-PI/2;
 lob.horse.position.set(cx+d*1.75,0,cz);lob.horse.rotation.y=d>0?PI/2:-PI/2;
 const sw=Math.sin(lob.walk*(lob.rush?5:9))*Math.min(1,lob.speed?1:0),L=lob.horse.userData.legs,big=lob.rush?1.3:.7;L[0].rotation.x=L[3].rotation.x=sw*big;L[1].rotation.x=L[2].rotation.x=-sw*big;
 lob.horse.userData.Tl.rotation.y=Math.sin(lob.t*2.5)*.4;lob.horse.userData.Hd.rotation.x=.25+Math.sin(lob.walk*9)*.08;lob.horse.position.y=lob.rush?Math.abs(Math.sin(lob.walk*5))*.12:0;
 for(const w of lob.cart.userData.wheels)w.rotation.x=lob.walk*d*-3.5;lob.cart.position.y=Math.abs(Math.sin(lob.walk*7))*.02;
 // 마법사: 짐칸에 등을 대고 눕는다(머리는 짐칸 뒤쪽). wake(0~1)만큼 일어나 앉는다
 const up=lob.wake,back=new THREE.Vector3(-d,0,0),yUp=new THREE.Vector3(0,1,0),yv=back.clone().multiplyScalar(Math.cos(up*PI/2)).add(yUp.clone().multiplyScalar(Math.sin(up*PI/2))).normalize();
 const zv=yUp.clone().multiplyScalar(Math.cos(up*PI/2)).add(new THREE.Vector3(d,0,0).multiplyScalar(Math.sin(up*PI/2))).normalize(),xv=new THREE.Vector3().crossVectors(yv,zv);
 player.x=lob.anchor;player.z=cz;const m=player.m;m.position.set(cx+d*.75*(1-up)-d*.1,.65+.21*(1-up)+lob.cart.position.y,cz);m.setRotationFromMatrix(new THREE.Matrix4().makeBasis(xv,yv,zv));m.scale.setScalar(player.bs)}
function updLobby(dt){if(run||!lob.cart||!player)return;lob.t+=dt;
 if(lob.rush){lob.rush.t+=dt;const k=Math.min(1,lob.rush.t/.85),ramp=k*k*(3-2*k),v=1.1+7*ramp;lob.x+=lob.dir*v*dt;lob.walk+=dt*(1+2*ramp);lob.speed=1;
  if(R()<dt*30){const rear=R()<.6,px=lob.x+(rear?.9:-1.7)*-lob.dir;for(let i=0;i<2;i++)emit(px+(R()-.5)*.4,.15,LZ+.2+(R()-.5)*.6,(R()-.5)*.6-lob.dir*.4,.5+R()*.6,(R()-.5)*.5,.6+R()*.3,PC.dustW[R()*2|0],-.6)}
  if(lob.rush.t>1.9){const n=lob.rush.n;lob.rush=null;startRun(n);return}}
 else{const v=1.1;lob.x+=lob.dir*v*dt;lob.walk+=dt;lob.speed=1;lob.anchor=lob.x}
 lobbyWrap();
 const want=!$('load').classList.contains('hide')?1:0;if(want!==lob.wakeT){lob.wakeT=want;hatPose(!want)}lob.wake+=(want-lob.wake)*Math.min(1,dt*8);
 placeCart(dt);updAnimals(dt);lobbyWind();updParticles(dt);
 if(!want&&!lob.rush){lob.zT-=dt;if(lob.zT<=0){lob.zT=1.1;floats.push({x:lob.x+lob.dir*-.4,y:1.25,z:LZ+.2,t:0,txt:'z',col:'#e8e2ff',big:1,lob:1})}}
 for(let i=floats.length-1;i>=0;i--){const f=floats[i];if(f.lob){f.t+=dt*.55;f.x+=lob.dir*1.1*dt*.6;if(f.t>.9)floats.splice(i,1)}}}
// 메인화면에서 자는 마법사를 누르면 깨어나 장착 창이 열린다
const wakeTap=e=>{if(run||lob.rush||(e.target!==$('map')&&e.target!==view)||!player||!$('load').classList.contains('hide'))return;pv.set(player.m.position.x,1,player.m.position.z).project(cam);const sx=(pv.x+1)/2*VW,sy=(1-pv.y)/2*VH;
 if(Math.hypot(e.clientX-sx,e.clientY-sy)<70){audioOn();sfx('cast');renderLoad();show('load',true)}};
$('map').addEventListener('pointerup',wakeTap);view.addEventListener('pointerup',wakeTap);
const PI_=(v)=>`<i class="pi" style="--i:var(--i-${v})"></i>`;
function canBuy(){for(const u of META){const l=meta.lv[u.id]||0;if(l<u.max&&meta.gold>=u.cost(l))return true}
 for(const s of [...Object.entries(SPELLS),...Object.entries(ALLIES)])if(s[1].unlock&&!meta.unl[s[0]]&&meta.gold>=s[1].unlock)return true;return false}
function renderMap(){const ch=CHAPTERS[0],MS=MISSIONS();useChapterSkin(ch);const top=Math.min(MS.length-1,meta.done||0);if(selM>top)selM=top;
 $('mgold').textContent=meta.gold;$('chap').innerHTML=`1장 · ${ch.name}<small>의뢰 ${Math.min(meta.done||0,MS.length)}/${MS.length}</small>`;$('shopdot').classList.toggle('on',canBuy());
 $('stages').innerHTML=MS.map((M,i)=>{const ok=i<=top,done=i<(meta.done||0);
  return `<button data-n="${i}" ${ok?'':'disabled'} class="mis${done?' done':''}${i===selM?' sel':''}" aria-label="의뢰 ${M.name}${done?' 끝냄':ok?'':' 잠김'}">${ok?`<b>${M.name}</b><small>${M.days}일 · 보상 ${M.reward}</small>`:PI_('lock')}${done?PI_('check'):''}</button>`}).join('');
 updPlay();centerSel(false)}
function updPlay(){const M=MISSIONS()[selM];$('playn').textContent=`${M.name} · ${M.days}일`}
function centerSel(smooth){const b=$('stages').querySelector('.sel');if(b)b.scrollIntoView({inline:'center',block:'nearest',behavior:smooth?'smooth':'auto'})}
$('stages').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;audioOn();selM=+b.dataset.n;
 for(const x of $('stages').children)x.classList.toggle('sel',x===b);updPlay();centerSel(true);sfx('cast')});
// 의뢰 수락: 달구지가 마을 쪽으로 조금 더 들어간 뒤 밤이 시작된다
$('playb').onclick=()=>{audioOn();if(lob.rush)return;if(!lob.cart){startRun(selM);return}sfx('summon');lob.rush={t:0,n:selM};$('lbtitle').classList.add('off');$('map').classList.add('rush')};
// 설정 창: 판 안에서 열면 세계를 멈추고, 닫으면 싸우던 중일 때만 다시 흐르게 한다
function openSett(){updSett();$('s-runrow').hidden=!run;if(run)paused=true;show('sett',true)}
function closeSett(){show('sett',false);if(run&&run.phase==='fight')paused=false}
$('setb').onclick=openSett;$('setb2').onclick=openSett;$('settx').onclick=closeSett;
$('s-help').onclick=()=>{show('sett',false);openHelp()};$('s-home').onclick=()=>{show('sett',false);toMap()};
function updSett(){$('s-snd').textContent=muted?'소리 끔':'소리 켬';$('s-snd').classList.toggle('on',!muted);$('s-pix').textContent=pixelMode?'픽셀 켬':'픽셀 끔';$('s-pix').classList.toggle('on',pixelMode)}
$('s-snd').onclick=()=>{$('snd').click();updSett()};$('s-pix').onclick=()=>{$('pixb').click();updSett()};$('s-fs').onclick=()=>fullscreen();
$('shopb').onclick=()=>{renderShop();show('shop',true)};$('shopx').onclick=()=>{show('shop',false);renderMap()};
function unlockRow(id,name,desc,cost){const has=meta.unl[id];return `<div class="row2"><div><b>${name}</b><small>${desc}${has?'':' — 해금하면 장착할 수 있다'}</small></div><button data-unl="${id}" data-c="${cost}" ${has||meta.gold<cost?'disabled':''}>${has?'해금됨':cost+' 금화'}</button></div>`}
function renderShop(){$('sgold').textContent=meta.gold;const rows=['<h3>영구 강화</h3>'];
 for(const u of META){const l=meta.lv[u.id]||0,max=l>=u.max,c=u.cost(l);rows.push(`<div class="row2"><div><b>${u.name} <span class="lv">${l}/${u.max}</span></b><small>${u.desc}</small></div><button data-up="${u.id}" ${max||meta.gold<c?'disabled':''}>${max?'최대':c+' 금화'}</button></div>`)}
 rows.push('<h3>마법 해금</h3>');for(const [id,s] of Object.entries(SPELLS))if(s.unlock)rows.push(unlockRow(id,s.name,s.desc,s.unlock));
 rows.push('<h3>동료 해금</h3>');for(const [id,a] of Object.entries(ALLIES))if(a.unlock)rows.push(unlockRow(id,a.name,a.desc,a.unlock));
 $('shoplist').innerHTML=rows.join('')}
$('shoplist').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.up){const u=META.find(x=>x.id===b.dataset.up),l=meta.lv[u.id]||0,c=u.cost(l);if(meta.gold>=c&&l<u.max){meta.gold-=c;meta.lv[u.id]=l+1}}
 else{const c=+b.dataset.c;if(meta.gold>=c){meta.gold-=c;meta.unl[b.dataset.unl]=true}}saveMeta();sfx('summon');renderShop()});

/* ---------- 장착: 마법(심장 상하좌우, 최대 3) · 동료(1) · 장비(네 쪽) ---------- */
const MAX_SPELLS=3;
const knownSpells=()=>Object.keys(SPELLS).filter(id=>!SPELLS[id].unlock||meta.unl[id]);
const knownAllies=()=>Object.keys(ALLIES).filter(id=>ALLIES[id].unlock&&meta.unl[id]);
function renderLoad(){const L=meta.load,sp=s=>{const id=L.spells[s],S=id&&SPELLS[id];return `<button class="ls ls-${s}${S?' on':''}" data-ls="${s}" ${S?`style="--c:${S.col}"`:''}>${S?`<svg viewBox="0 0 24 24" style="fill:${S.col}">${S.icon}</svg><b>${S.name}</b>`:`<small>${SIDE_NAME[s]}</small><b>빈 자리</b>`}</button>`};
 const n=SIDE_KEYS.filter(s=>L.spells[s]).length;
 $('lspells').innerHTML=`<div class="cross">${sp('n')}${sp('w')}<i class="lh"><svg viewBox="0 0 24 24">${ICON.heart}</svg></i>${sp('e')}${sp('s')}</div><p class="lnote">마법 ${n}/${MAX_SPELLS} · 자리를 누르면 마법이 바뀌어요. 흐름은 그 자리에서 바깥쪽으로 나가요</p>`;
 const al=L.ally?ALLIES[L.ally]:null;$('lally').innerHTML=`<button data-la="1"><b>${al?al.name:'없음'}</b><small>${al?al.desc:knownAllies().length?'누르면 바뀌어요':'강화에서 해금하면 고를 수 있어요'}</small></button>`;
 $('lequip').innerHTML=SIDE_KEYS.map(s=>{const id=L.equip[s],E=id&&EQUIPS[id],own=meta.equip.filter(k=>EQUIPS[k]&&EQUIPS[k].side===s).length;
  return `<button data-le="${s}" ${own?'':'disabled'}><small>${SIDE_NAME[s]}</small><b ${E?`style="color:${E.col}"`:''}>${E?E.name:own?'없음':'가진 장비 없음'}</b>${E?equipMini(id):''}</button>`}).join('');
 $('lpreview').innerHTML=boardPreview()}
function equipMini(id){const E=EQUIPS[id],xs=E.cells.map(c=>c[0]),ys=E.cells.map(c=>c[1]),w=Math.max(...xs)-Math.min(...xs)+1,h=Math.max(...ys)-Math.min(...ys)+1;
 let s=`<i class="mini" style="grid-template-columns:repeat(${w},8px)">`;for(let o=Math.min(...ys);o<=Math.max(...ys);o++)for(let d=Math.min(...xs);d<=Math.max(...xs);d++){const c=E.cells.some(v=>v[0]===d&&v[1]===o),st=(E.special||[]).some(v=>v[0]===d&&v[1]===o);s+=`<i style="${c?'background:'+(st?'#ffd27a':E.col):''}"></i>`}return s+'</i>'}
// 장착 화면 아래 작은 판 미리보기(빈 판)
function boardPreview(){const saved=run;run={equip:meta.load.equip,slots:meta.load.spells,grid:[],bag:[],relics:[],paths:{},cells:null};buildBoard();
 const {x0,y0,x1,y1}=run.bb,W=x1-x0+1,MC=14;let h=`<div class="mg" style="grid-template-columns:repeat(${W},${MC}px);grid-auto-rows:${MC}px;gap:1px;padding:4px">`;
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const c=run.cells.get(ck(x,y));if(!c){h+='<i class="mc no"></i>';continue}
  if(c.kind==='heart')h+='<i class="mc hr"></i>';else if(c.kind==='slot'){const id=run.slots[c.side];h+=id?`<i class="mc rn" style="--c:${SPELLS[id].col}"></i>`:'<i class="mc"></i>'}else h+=`<i class="mc${c.kind==='equip'?' eq':''}${c.sp?' st':''}"></i>`}
 run=saved;return h+'</div>'}
$('loadb').onclick=()=>{audioOn();renderLoad();show('load',true)};$('loadx').onclick=()=>{show('load',false);renderMap()};
$('load').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const L=meta.load;
 if(b.dataset.ls){const s=b.dataset.ls,used=new Set(SIDE_KEYS.filter(k=>k!==s).map(k=>L.spells[k]).filter(Boolean)),n=used.size;
  const opts=[null,...knownSpells().filter(id=>!used.has(id))].filter(o=>o||n>0);const cand=n>=MAX_SPELLS?[null]:opts;
  const i=cand.indexOf(L.spells[s]);L.spells[s]=cand[(i+1)%cand.length];if(!SIDE_KEYS.some(k=>L.spells[k]))L.spells[s]=knownSpells()[0]}
 else if(b.dataset.la){const o=[null,...knownAllies()],i=o.indexOf(L.ally);L.ally=o[(i+1)%o.length]}
 else if(b.dataset.le){const s=b.dataset.le,o=[null,...meta.equip.filter(k=>EQUIPS[k]&&EQUIPS[k].side===s)],i=o.indexOf(L.equip[s]);L.equip[s]=o[(i+1)%o.length]}
 else return;saveMeta();sfx('cast');renderLoad()});

/* ---------- 런 = 의뢰 하나: 밤(디펜스) → 결과(유물 · 미리보기 · 활동) → 낮 활동 → 준비 → 다음 밤 ---------- */
function startRun(mi){const M=MISSIONS()[mi],L=meta.load;if(lob.zoom!=null){setZoom(lob.zoom);lob.zoom=null}
 run={mi,M,day:1,night:null,mode:'defense',wave:-1,phase:'fight',queue:[],spawnT:0,slots:{},spells:{},order:[],equip:{...L.equip},ally:L.ally&&meta.unl[L.ally]?{kind:L.ally,lv:1}:null,
  maxMana:100+15*(meta.lv.mana||0),regen:1+.12*(meta.lv.regen||0),power:1+.08*(meta.lv.power||0),hpMul:1,hpK:1,hp:null,
  grid:[],hand:null,bag:[],selP:0,selS:null,mods:{},paths:{},relics:[],purse:0,waveKills:0,mason:0,fired:{},later:[],offers:null,rerollCost:SHOP.rerollBase,sel:-1,
  gold:0,kills:0,cards:[],villagers:M.villagers,weak:false,relicBonus:0,found:[],freeLeft:-1,shopKind:'wave'};
 for(const s of SIDE_KEYS){const id=L.spells[s];if(id&&SPELLS[id]&&(!SPELLS[id].unlock||meta.unl[id])&&!run.spells[id]){run.slots[s]=id;run.spells[id]=1;run.order.push(id)}}
 if(!run.order.length){run.slots.w='fire';run.spells.fire=1;run.order.push('fire')}
 run.baseMaxMana=run.maxMana;buildBoard();boardSync();startNight()}
function startNight(){run.night=CHAPTERS[0].night(run.M,run.day,run.weak);run.weak=false;run.mode='defense';run.wave=-1;run.queue=[];run.hpMul=run.night.hpMul;
 camBias.set(0,0,0);newWorld('village');mana=run.maxMana;renderBar();hideAll();show('map',false);renderBuildHud();paused=false;run.phase='fight';
 toast(`${run.day}일째 밤${run.night.boss?' · 우두머리가 온다':''}`);setTimeout(()=>{if(run&&run.wave<0)startWave(0)},900)}
const SIDE={n:'북',e:'동',s:'남',w:'서'};
function startWave(i){run.wave=i;run.phase='fight';run.waveKills=0;const w=run.night.waves[i],q=[];for(const [type,cnt] of w.list)for(let k=0;k<cnt;k++)q.push(type);
 for(let k=q.length-1;k>0;k--){const j=R()*(k+1)|0;[q[k],q[j]]=[q[j],q[k]]}run.queue=q.map(t=>[t,w.from]);run.spawnT=.5;toast(`웨이브 ${i+1} · ${SIDE[w.from]}쪽 숲에서 온다`)}
function edgeSpot(side){for(let t=0;t<60;t++){const u=2+R()*(WM-4),v=.6+R()*1.8,[x,z]=side==='n'?[u,v]:side==='s'?[u,WM-v]:side==='w'?[v,u]:[WM-v,u];if(!solidAt(x,z))return[x,z]}return[WM/2,1]}
function stepWave(dt){if(!run||run.phase!=='fight')return;
 if(run.mode==='offense'){if(!ents.some(e=>!e.dead&&isEnemy(e)))offenseWon();return}
 if(run.wave<0)return;
 if(run.queue.length){run.spawnT-=dt;if(run.spawnT<=0){run.spawnT=.45+R()*.3;const [type,side]=run.queue.shift(),[x,z]=edgeSpot(side),e=spawn(type,x,z);collide(e);if(e.boss)toast(`우두머리 등장: ${ENEMIES[type].name}`)}}
 else if(!ents.some(e=>!e.dead&&isEnemy(e))){if(run.wave+1>=run.night.waves.length)nightEnd();else offerPick();return}
 if(!ents.some(e=>!e.dead&&e.ai==='villager'))endRun(false)}
// 웨이브 사이 상점: 룬과 젬을 이번 판 금화로 사서 판에 끼운다
function offerPick(){run.phase='shop';paused=true;press=false;
 let bonus=SHOP.waveBonus;for(const id of run.relics){const f=RELICS[id].onWaveEnd;if(f){const g=f(run);if(g){bonus+=g;floats.push({x:player.x,y:2,z:player.z,t:0,txt:`+${g} 이자`,col:'#f2d26a',big:1.4})}}}
 run.purse+=bonus;run.rerollCost=SHOP.rerollBase;run.shopKind='wave';run.freeLeft=-1;run.offers=pieceOffers(SHOP.offers);
 $('swt').textContent=`웨이브 ${run.wave+1} 막아냄`;$('snext').textContent='다음 웨이브';openBoard()}
function openBoard(){run.selP=0;run.selS=null;renderShopW();show('shopw',true);sfx('summon')}
function renderShopW(){$('spurse').textContent=run.purse;const bag=run.bag.map(pc=>({type:'bagged',pc}));
 const kind=run.shopKind;$('soffh').textContent=kind==='research'?'연구: 룬 하나를 고르세요':kind==='prep'?'준비':'룬 · 젬';
 const offs=[...(run.offers||[]),...bag];run.view=offs;$('soffR').innerHTML=offs.length?offs.map((o,i)=>offerHtml(o,i)).join(''):'<p class="sinfo">판을 고친 뒤 밤을 맞으세요</p>';
 renderBoard()}
$('shopw').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||!run||run.phase!=='shop')return;
 if(b.dataset.o){takeOffer(run.view[+b.dataset.o]);renderShopW();return}
 if(b.id==='snext'){if(run.hand)return;show('shopw',false);hudCache='';
  if(run.shopKind==='wave'){paused=false;run.phase='fight';renderBuildHud();startWave(run.wave+1)}else{run.day++;startNight()}return}
 boardClick(b);renderShopW()});
// 밤을 지켜냄 → 결과 화면. 마지막 날이면 의뢰 끝
function nightEnd(){run.hp=player.hp;run.villagers=liveVillagers();if(run.day>=run.M.days){endRun(true);return}
 run.phase='dayend';paused=true;press=false;run.relOffer=relicChoices(3+run.relicBonus);run.relicBonus=0;run.relPick=null;run.sel=-1;
 $('dayh').textContent=`${run.day}일째 밤을 지켜냈다`;renderDayEnd();show('dayend',true);sfx('summon')}
function relicChoices(n){const owned=new Set(run.relics),pool=Object.keys(RELICS).filter(id=>!owned.has(id));for(let k=pool.length-1;k>0;k--){const j=R()*(k+1)|0;[pool[k],pool[j]]=[pool[j],pool[k]]}return pool.slice(0,n).map(id=>({id}))}
function nightPreview(){const nt=CHAPTERS[0].night(run.M,run.day+1,false),tot={};for(const w of nt.waves)for(const [t,c] of w.list)tot[t]=(tot[t]||0)+c;
 return `<b>${run.day+1}일째 밤</b> · 웨이브 ${nt.waves.length} · ${Object.entries(tot).map(([t,c])=>`${ENEMIES[t].name} ${c}`).join(' · ')}${nt.boss?' · <span class="boss">우두머리</span>':''}${run.day+1===run.M.days?' · 마지막 밤':''}`}
function renderDayEnd(){$('dpurse').textContent=run.purse;const full=run.relics.length>=RELIC_SLOTS,picked=run.relOffer.some(o=>o.taken);
 $('drel').innerHTML=run.relOffer.map((o,i)=>{const Rl=RELICS[o.id];if(o.taken)return '<div class="offer sold"></div>';return `<button class="offer${run.relPick===i?' on':''}" data-r="${i}" ${picked?'disabled':''}><i class="ri" style="background-image:url(${RELIC_ICON[o.id]})"></i><b style="--c:${Rl.col}">${Rl.name}</b><span>${Rl.desc}</span><em>${run.relPick===i?'바꿀 칸을 누르세요':full?'칸과 바꾸기':'받기'}</em></button>`}).join('');
 let sl='';for(let i=0;i<RELIC_SLOTS;i++){const id=run.relics[i];sl+=id?`<button class="slot${i===run.sel?' sel':''}" data-s="${i}" aria-label="${RELICS[id].name}"><i class="ri" style="background-image:url(${RELIC_ICON[id]})"></i><small>${i+1}</small></button>`:`<div class="slot empty"><small>${i+1}</small></div>`}
 $('dslots').innerHTML=sl;const sel=run.sel>=0?RELICS[run.relics[run.sel]]:null;
 $('dinfo').innerHTML=run.relPick!=null?'바꿀 유물 칸을 누르세요':sel?`<b style="color:${sel.col}">${sel.name}</b> ${sel.desc}`:'유물은 왼쪽 칸부터 차례로 계산돼요. 누르면 순서를 바꾸거나 팔 수 있어요';
 $('dleft').disabled=!(run.sel>0);$('dright').disabled=!(run.sel>=0&&run.sel<run.relics.length-1);$('dsell').disabled=!sel;$('dsell').textContent=sel?`팔기 +${Math.floor(sel.price/2)}`:'팔기';
 $('dnext').innerHTML=nightPreview();
 $('dact').innerHTML=ACTIVITIES.map(a=>`<button data-a="${a.id}"><b>${a.name}</b><span>${a.desc}</span></button>`).join('')}
function giveRelic(id,slot){if(slot!=null){const old=run.relics[slot];run.relics[slot]=id;const f=RELICS[old].onRemove;if(f)f(api)}else run.relics.push(id);const f=RELICS[id].onAcquire;if(f)f(api)}
$('dayend').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||!run||run.phase!=='dayend')return;
 if(b.dataset.r){const i=+b.dataset.r,o=run.relOffer[i];if(run.relics.length<RELIC_SLOTS){giveRelic(o.id);o.taken=true;sfx('summon')}else run.relPick=run.relPick===i?null:i}
 else if(b.dataset.s){const i=+b.dataset.s;if(run.relPick!=null){const o=run.relOffer[run.relPick];giveRelic(o.id,i);o.taken=true;run.relPick=null;sfx('summon')}else run.sel=run.sel===i?-1:i}
 else if(b.id==='dleft'||b.id==='dright'){const i=run.sel,j=i+(b.id==='dleft'?-1:1);[run.relics[i],run.relics[j]]=[run.relics[j],run.relics[i]];run.sel=j}
 else if(b.id==='dsell'){const id=run.relics[run.sel];run.purse+=Math.floor(RELICS[id].price/2);run.relics.splice(run.sel,1);const f=RELICS[id].onRemove;if(f)f(api);run.sel=-1}
 else if(b.dataset.a){show('dayend',false);doActivity(b.dataset.a);return}
 renderDayEnd()});
function doActivity(a){run.act=a;
 if(a==='offense'){startOffense();return}
 if(a==='research'){run.shopKind='research';run.freeLeft=1;run.offers=pieceOffers(3,true);run.phase='shop';$('swt').textContent=`${run.day}일째 낮 · 연구`;$('snext').textContent='밤을 맞는다';openBoard();return}
 if(a==='training'){const cs=[];for(const id of run.order){const l=run.spells[id];if(l<SPELL_MAX)cs.push({title:`${SPELLS[id].name} ${l+1}단계`,desc:upDesc(id,l),col:SPELLS[id].col,icon:SPELLS[id].icon,apply:()=>{run.spells[id]=l+1}})}
  if(run.ally){const A=ALLIES[run.ally.kind];cs.push({title:`${A.name} ${run.ally.lv+1}단계`,desc:'동료 체력과 공격 +25%',col:'#f2dcae',icon:ICON.person,apply:()=>{run.ally.lv++}})}
  if(!cs.length)cs.push({title:'마나 단련',desc:'최대 마나 +20',col:'#7ab0ff',icon:ICON.drop,apply:()=>{run.baseMaxMana+=20;boardSync()}});
  run.cards=cs;run.phase='pick';$('pickt').textContent='무엇을 훈련할까요';$('cards').innerHTML=cs.map((c,i)=>`<button data-c="${i}" style="--c:${c.col}"><svg viewBox="0 0 24 24">${c.icon}</svg><b>${c.title}</b><span>${c.desc}</span></button>`).join('');show('pick',true);return}
 if(a==='rest'){run.hp=null;run.villagers=run.M.villagers;toast('체력을 모두 회복했고 마을 사람이 돌아왔어요');prep()}}
function upDesc(id,lv){const a=SPELLS[id].stats(lv),b=SPELLS[id].stats(lv+1);
 if(id==='fire')return `피해 ${Math.round(a.dmg)} → ${Math.round(b.dmg)}, 폭발 반지름 ${a.r.toFixed(1)} → ${b.r.toFixed(1)} m`;
 if(id==='zap')return `피해 ${Math.round(a.dmg)} → ${Math.round(b.dmg)}, 옮겨 가는 수 ${a.chain} → ${b.chain}`;
 if(id==='frost')return `피해 ${Math.round(a.dmg)} → ${Math.round(b.dmg)}, 느려지는 시간 ${a.slow} → ${b.slow}초`;
 return `부수는 반지름 ${a.breakR.toFixed(2)} → ${b.breakR.toFixed(2)} m`}
$('cards').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!run||run.phase!=='pick')return;run.cards[+b.dataset.c].apply();show('pick',false);renderBar();prep()});
// 낮의 끝: 판을 고치고 밤을 맞는다
function prep(){run.shopKind='prep';run.freeLeft=-1;run.offers=[];run.phase='shop';$('swt').textContent=`${run.day}일째 낮 · 준비`;$('snext').textContent='밤을 맞는다';openBoard()}
// 오펜스: 늑대 굴로 쳐들어가는 짧은 싸움. 굴과 둘레 늑대를 다 쓰러뜨리면 이긴다
function startOffense(){run.mode='offense';run.wave=-1;run.queue=[];run.hpMul=run.night.hpMul;camBias.set(0,0,0);newWorld('den');mana=run.maxMana;renderBar();renderBuildHud();run.phase='fight';paused=false;toast('늑대 굴을 쳐라')}
function offenseWon(){run.phase='shop';paused=true;run.hp=player.hp;run.weak=true;run.relicBonus=1;
 const msg=['다음 밤 무리 -30%','다음 유물 후보 +1'];const eq=R()<.6||!meta.equip.some(k=>k!==START_EQUIP[0])?dropEquip():null;
 if(eq){showFound(eq,msg)}else{toast('늑대 굴을 무너뜨렸다 · '+msg.join(' · '));prep()}}
function dropEquip(){const pool=Object.keys(EQUIPS).filter(k=>!meta.equip.includes(k));if(!pool.length){run.purse+=10;return null}const id=pool[R()*pool.length|0];meta.equip.push(id);saveMeta();run.found.push(id);return id}
function showFound(id,msg){const E=EQUIPS[id];$('fh').textContent='새 장비를 얻었다';$('ftxt').innerHTML=`<b style="color:${E.col}">${E.name}</b> · ${SIDE_NAME[E.side]}에 붙는 회로 ${equipMini(id)}<br><small>${(E.special||[]).map(s=>'★ '+SPECIAL[s[2]].desc).join('<br>')}</small>${msg?`<br><small>${msg.join(' · ')}</small>`:''}`;
 run.foundId=id;$('fon').hidden=false;show('found',true);sfx('summon')}
$('fon').onclick=()=>{const id=run.foundId,E=EQUIPS[id];run.equip[E.side]=id;meta.load.equip[E.side]=id;saveMeta();buildBoard();boardSync();show('found',false);
 if(run.bag.length)toast('빠진 조각은 가방에 들어갔어요');if(run.phase==='over')return;prep()};
$('foff').onclick=()=>{show('found',false);if(run.phase==='over')return;prep()};
function renderRelicsHud(){renderBuildHud()}
$('buildhud').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b||!run)return;const k=b.dataset.k;if(k[0]==='r'){const R_=RELICS[k.slice(1)];toast(`${R_.name}: ${R_.desc}`)}else if(k[0]==='p'){const q=run.grid.find(q=>'p'+q.uid===k);if(q)toast(pcName(q))}else if(k[0]==='s'){const id=run.slots[k.slice(1)];if(id)toast(SPELLS[id].name+' '+pathText(id))}});
const api={scaleWizardHp(k){if(!run)return;run.hpK*=k;if(player){player.maxhp=Math.round(player.maxhp*k);player.hp=Math.min(player.hp,player.maxhp)}},spawnAlly(kind){spawnAlly(kind)},
 addMaxMana(v){run.baseMaxMana+=v;boardSync()},addWizardHp(v){player.maxhp+=v;player.hp=player.maxhp},healVillagers(){for(const e of ents)if(!e.dead&&e.ai==='villager')e.hp=e.maxhp},repairWalls(){rebuildHouses()}};
function rebuildHouses(){for(const [x,y,w,h,door] of HOUSES){const x0=2*x,x1=2*(x+w)-1,y0=2*y,y1=2*(y+h)-1,cx=x0+w,cy=y0+h,back={e:'w',w:'e',n:'s',s:'n'}[door];
 const gap=(i,j,side)=>(side==='e'&&i===x1||side==='w'&&i===x0)&&(j===cy-1||j===cy)||(side==='s'&&j===y1||side==='n'&&j===y0)&&(i===cx-1||i===cx);
 for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){if(i>x0&&i<x1&&j>y0&&j<y1)continue;if(gap(i,j,door)||(w>=7&&gap(i,j,back)))continue;const k=i+j*G;if(trees[k]||occupied(k))continue;if(hgt[k]<3||vtype[k]!==1){setCol(k,1,3);rising.set(k,0)}}}sfx('thud')}
function endRun(win){if(!run||run.phase==='win'||run.phase==='lose')return;run.phase=win?'win':'lose';paused=true;hideAll();
 const reward=run.gold+(win?run.M.reward:0);meta.gold+=reward;if(win)meta.done=Math.max(meta.done||0,run.mi+1);saveMeta();
 const eq=win?dropEquip():null;
 $('overh').textContent=win?`${run.M.name} 의뢰 완료`:alive(player)?'마을 사람이 모두 쓰러졌다':'마법사가 쓰러졌다';
 $('overtxt').innerHTML=`${run.day}/${run.M.days}일 · 쓰러뜨린 적 ${run.kills} · 얻은 금화 ${reward}${win?` (의뢰 보상 ${run.M.reward} 포함)`:''}${eq?`<br>우두머리가 남긴 장비: <b style="color:${EQUIPS[eq].col}">${EQUIPS[eq].name}</b> (장착에서 낄 수 있어요)`:''}`;
 $('again').textContent=win&&run.mi+1<MISSIONS().length?'다음 의뢰':'다시 도전';show('over',true);sfx(win?'summon':'die')}
$('again').onclick=()=>{const n=run.phase==='win'&&run.mi+1<MISSIONS().length?run.mi+1:run.mi;startRun(n)};
$('tomap').onclick=()=>toMap();
if(location.search.includes('debug'))window.__dbg={cam,get run(){return run},get meta(){return meta},offerPick,nightEnd,offenseWon,doActivity,endRun,ents,api,castZap,castFire,castFrost,hurt,get player(){return player},floats,boardSync,buildBoard,castPulse,pulse,renderBuildHud,renderShopW,renderer,treeMesh,treeList,flowTrace,startRun,spawn:(k,x,z)=>spawn(k,x,z,null,true)};

/* ---------- world setup ---------- */
function clearWorld(){clearLobby();for(const a of arrows)scene.remove(a.m);arrows.length=0;for(const o of pfx)o.kill();pfx.length=0;hgt.fill(0);vtype.fill(0);topHp.fill(0);treeList.length=0;trees.fill(null);blk.fill(0);rising.clear();voxDirty=true;
 for(const e of ents)scene.remove(e.m);ents.length=0;for(const b of balls)scene.remove(b.m);balls.length=0;for(const b of bolts){scene.remove(b.g);b.core.dispose();b.glow.dispose()}bolts.length=0;for(const r of rings){scene.remove(r.m);r.mat.dispose()}rings.length=0;floats.length=0;
 for(let j=0;j<debs.length;j++){debs[j].on=false;debMesh.setMatrixAt(j,ZERO)}debMesh.instanceMatrix.needsUpdate=true;clearDecals();pLife.fill(0);for(let i=0;i<MAXP;i++){pPos[i*3+1]=-100;pCol[i*3]=pCol[i*3+1]=pCol[i*3+2]=0}player=null;armed=-1;locked=false}
// 밤(village)은 의뢰 마을, 오펜스(den)는 집 없는 숲에 늑대 굴. 마법사 체력은 런 동안 이어진다
function newWorld(kind){clearWorld();paintGround(kind!=='den');buildWorld(kind!=='den');const den=kind==='den';player=spawn('wizard',22.5,den?36:22.5,null,true);
 player.maxhp=Math.round(player.maxhp*(run.hpK||1));player.hp=Math.min(run.hp??player.maxhp,player.maxhp);
 if(den){const d=spawn('den',22.5,8,null,true);d.spT=1;for(let k=0;k<3;k++){const w=spawn('wolf',20+R()*5,10+R()*2);collide(w)}}
 else{let c=0;for(let t=0;t<400&&c<run.villagers;t++){const x=17+R()*11,z=17+R()*11;if(solidAt(x,z))continue;const e=spawn('villager',x,z,null,true);collide(e);c++}}
 if(run.ally){const a=spawnAlly(run.ally.kind),k=1+.25*(run.ally.lv-1);a.maxhp*=k;a.hp=a.maxhp;a.atk*=k}
 updBar();rebuildVox();cam.position.copy(camT.set(player.x,0,player.z)).add(camOff);cam.lookAt(camT)}
function snap(){return{v:3,meta}}

/* ---------- loop ---------- */
let shakeT=0,shakeA=0,flashT=0,last=performance.now(),ts=0;
function shake(a){if(reduced)return;shakeA=Math.max(shakeA,a);shakeT=.3}
function lerpAng(a,b,t){const d=((b-a+PI*3)%(PI*2))-PI;return a+d*t}
function pressAct(dt){if(press===false||!curP||!alive(player))return;if(pressMode==='cast'){useSlot(curP,pressFirst);pressFirst=false}
 else if(pressMode==='move'){moveT-=dt;if(pressFirst||moveT<=0){const k=curP.k,ok=!blk[k]&&curP.x>=0&&curP.z>=0&&curP.x<WM&&curP.z<WM;if(ok){player.dest={x:curP.x,z:curP.z};player.path=null;player.pathT=0}else if(pressFirst)toast('거기로는 못 가요');moveT=.12;pressFirst=false}}}
function input(dt){const showAim=aim.ok&&(aim.mouse||press!==false||performance.now()<aim.until);curP=showAim?pick(aim.sx,aim.sy):null;pressAct(dt);
 const key=(keys.KeyD||keys.ArrowRight||keys.KeyA||keys.ArrowLeft||keys.KeyW||keys.ArrowUp||keys.KeyS||keys.ArrowDown);if(key&&player)player.dest=null;
 if(actionT>0)actionT-=dt;if(castCd>0)castCd-=dt;
 if(pend&&castCd<=0){const q=pend;pend=null;if(armed>=0){useSlot(q,true);if(castDone&&!locked&&press===false){armed=-1;updBar()}}}
 const flow=!alive(player)||waitHeld||actionT>0||key||(player&&player.dest);
 ts+=((flow?1:0)-ts)*Math.min(1,dt*(flow?14:10));if(!flow&&ts<.01)ts=0}
function step(dt){if(dt<=0)return;time+=dt;mana=Math.min(run?run.maxMana:100,mana+13*dt*(run?run.regen:1));lastHurt+=dt;
 if(alive(player)&&lastHurt>4)player.hp=Math.min(player.maxhp,player.hp+2*dt);
 for(const e of ents){e.dvx=e.dvz=0;e.mv=0;if(e.atkCd>0)e.atkCd-=dt;if(e.pathT>0)e.pathT-=dt;if(e.slow>0)e.slow-=dt}
 stepStatus(dt);
 if(alive(player)){let sx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),sy=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);const L=Math.hypot(sx,sy);
  if(L>0){sx/=L;sy/=L;const wx=(sx-sy)*S2,wz=(-sx-sy)*S2;player.dvx=wx*player.speed;player.dvz=wz*player.speed;player.mv=player.speed;if(!aim.mouse||armed<0)player.face=Math.atan2(wx,wz)}
  else if(player.dest){const dd=Math.hypot(player.dest.x-player.x,player.dest.z-player.z);if(dd<.12)player.dest=null;else{go(player,player.dest.x,player.dest.z,player.speed,dt);if(player.path&&!player.path.length&&!los(player.x,player.z,player.dest.x,player.dest.z,player.r*.9)&&player.pathT>.6)player.dest=null}}}
 if(alive(player)&&aim.mouse&&curP&&armed>=0&&player.castT<=0&&!player.mv)player.face=Math.atan2(curP.x-player.x,curP.z-player.z);
 fleeT-=dt;if(fleeT<=0){fleeT=.8;if(ents.some(e=>!e.dead&&e.state==='flee'))buildFlee()}
 for(const e of ents){if(e.dead||e.grow<1)continue;const f=AI[e.ai];if(f)f(e,dt)}
 const live=ents.filter(e=>!e.dead);
 for(let a=0;a<live.length;a++)for(let b=a+1;b<live.length;b++){const p=live[a],q=live[b],dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz),m=p.r+q.r;if(d<m&&d>1e-4){const o=(m-d)/2,ux=dx/d,uz=dz/d,wp=p.fixed?0:p===player?.3:1,wq=q.fixed?0:q===player?.3:1;p.x-=ux*o*wp;p.z-=uz*o*wp;q.x+=ux*o*wq;q.z+=uz*o*wq}}
 const kd=Math.exp(-7*dt);
 for(const e of ents){if(e.dead){e.deadT+=dt;continue}e.x+=(e.dvx+e.kvx)*dt;e.z+=(e.dvz+e.kvz)*dt;e.kvx*=kd;e.kvz*=kd;collide(e);if(e.grow<1)e.grow=Math.min(1,e.grow+dt*2.4)}
 for(let i=ents.length-1;i>=0;i--){const e=ents[i];if(e.dead&&e.deadT>7.5&&e!==player){pixFx(fxPoof,e.x,e.z);scene.remove(e.m);ents.splice(i,1)}}
 for(const [k,p] of rising){const np=p+dt*5;if(np>=1)rising.delete(k);else rising.set(k,np);voxDirty=true}
 updBalls(dt);updArrows(dt);stepWave(dt)}
function animate(dt){
 for(const e of ents){const m=e.m;e.anim+=dt*(2+e.mv*3.2);m.position.set(e.x,0,e.z);
  if(e.dead){const f=Math.min(1,e.deadT*4);m.rotation.z=f*PI/2*(e.rig==='human'||e.rig==='wizard'?-1:1);if(e.deadT>6)m.position.y=-(e.deadT-6)*.6;setFlash(e,0);continue}
  if(dt>0)e.ang=lerpAng(e.ang,e.face,Math.min(1,dt*12));m.rotation.y=e.ang;
  const g=e.grow,s=g<1?(1+2.2*Math.pow(g-1,3)+1.2*Math.pow(g-1,2)):1;m.scale.setScalar(Math.max(.01,s*e.bs));
  if(e.flash>0)e.flash-=dt;setFlash(e,e.flash>0?.75:0);
  const sw=Math.sin(e.anim)*Math.min(1,e.mv/1.5);
  if(e.rig==='human'){const P=e.parts;P.L.rotation.x=sw*.7;P.R.rotation.x=-sw*.7;P.AL.rotation.x=-sw*.6;if(e.swing>0){e.swing-=dt;P.AR.rotation.x=-2.3*Math.sin((e.swing/.3)*PI)}else P.AR.rotation.x=sw*.6}
  else if(e.rig==='wolf'||e.rig==='boar'){const P=e.parts;P.legs[0].rotation.x=P.legs[3].rotation.x=sw*.8;P.legs[1].rotation.x=P.legs[2].rotation.x=-sw*.8;P.Tl.rotation.y=Math.sin(e.anim*1.5)*.4;
   if(e.lunge>0){e.lunge-=dt;const f=Math.sin((e.lunge/.25)*PI)*.35;m.position.x+=Math.sin(e.ang)*f;m.position.z+=Math.cos(e.ang)*f}}
  else if(e.rig==='den'){}
  else{e.parts.Rb.position.y=.51+Math.abs(sw)*.03;if(e.castT>0){e.castT-=Math.max(dt,.016);e.parts.staff.rotation.x=-Math.sin(Math.max(0,e.castT)/.25*PI)*.7}else e.parts.staff.rotation.x=0}}
 const px=player?player.x:WM/2,pz=player?player.z:WM/2;
 drawTrees(dt,px,pz);
 if(voxDirty||Math.abs(px-voxPX)+Math.abs(pz-voxPZ)>.5)rebuildVox();
 for(let i=bolts.length-1;i>=0;i--){const b=bolts[i];b.t+=dt;const f=1-b.t/b.life;b.core.opacity=f*(dt>0&&R()<.25?.3:1);b.glow.opacity=.5*f;if(b.t>=b.life){scene.remove(b.g);b.core.dispose();b.glow.dispose();bolts.splice(i,1)}}
 for(let i=rings.length-1;i>=0;i--){const r=rings[i];r.t+=dt;const f=r.t/r.life;r.m.scale.setScalar(r.r0+(r.r1-r.r0)*Math.sqrt(f));r.mat.opacity=1-f;if(f>=1){scene.remove(r.m);r.mat.dispose();rings.splice(i,1)}}
 for(let i=floats.length-1;i>=0;i--){floats[i].t+=dt;if(floats[i].t>.9)floats.splice(i,1)}
 fxLight.intensity*=Math.exp(-7*dt);if(flashT>0){flashT-=dt;hemi.intensity=.62+flashT*6}else hemi.intensity=.62;
 updDebris(dt);updParticles(dt);updPfx(dt);updCursor()}
const pv=new THREE.Vector3();
function drawOverlay(){og.setTransform(DPR,0,0,DPR,0,0);og.clearRect(0,0,W,H);og.textAlign='center';og.lineJoin='round';
 for(const e of ents){if(e.dead||e===player||e.grow<1)continue;pv.set(e.x,e.oh,e.z).project(cam);const sx=(pv.x+1)/2*VW,sy=(1-pv.y)/2*VH;if(sx<-30||sy<-30||sx>W+30||sy>H+30)continue;
  if(e.hp<e.maxhp){og.fillStyle='rgba(0,0,0,.6)';og.fillRect(sx-15,sy-3,30,5);og.fillStyle=isEnemy(e)?(e.boss?'#ff6a4d':'#e2d9cc'):'#79e06a';og.fillRect(sx-14,sy-2,28*Math.max(0,e.hp/e.maxhp),3)}
  if(e.label){og.font='15px "Do Hyeon",sans-serif';og.strokeStyle='rgba(0,0,0,.75)';og.lineWidth=3;og.strokeText(e.label,sx,sy-8);og.fillStyle=e.label==='도망'?'#ffd84a':e.label==='후퇴'?'#cfc8bd':'#ff6a4d';og.fillText(e.label,sx,sy-8)}}
 for(const f of floats){const bs=f.big>1.2?Math.min(2.2,1+(f.big-1)*.45):1;og.font=`700 ${Math.round(16*bs)}px Galmuri11,"Do Hyeon",sans-serif`;pv.set(f.x,f.y+f.t*1.2,f.z).project(cam);const sx=(pv.x+1)/2*VW,sy=(1-pv.y)/2*VH;og.globalAlpha=Math.max(0,1-f.t/.9);og.strokeStyle='rgba(0,0,0,.8)';og.lineWidth=3;og.strokeText(f.txt,sx,sy);og.fillStyle=f.col;og.fillText(f.txt,sx,sy)}
 og.globalAlpha=1;
}
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;
 let sdt=0;if(!paused){input(dt);sdt=dt*ts;step(sdt)}animate(sdt);updLobby(dt);updHud(dt);
 if(player){camT.x+=(player.x+camBias.x-camT.x)*Math.min(1,dt*6);camT.z+=(player.z+camBias.z-camT.z)*Math.min(1,dt*6)}
 cam.position.copy(camT).add(camOff);if(shakeT>0&&sdt>0){shakeT-=sdt;const a=shakeA*shakeT/.3;cam.position.x+=(R()-.5)*a;cam.position.y+=(R()-.5)*a;cam.position.z+=(R()-.5)*a}else if(shakeT<=0)shakeA=0;cam.lookAt(camT);
 sun.position.set(camT.x-12,24,camT.z+5);sun.target.position.copy(camT);
 if(pixelMode&&rt){renderer.setRenderTarget(rt);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(blitScene,blitCam)}else renderer.render(scene,cam);drawOverlay()}

addEventListener('resize',()=>{resize();if(!run&&player){lobbyBias();centerSel(false)}if(run&&run.phase==='shop'&&!$('shopw').classList.contains('hide'))renderShopW()});resize();
const hot=window.claude&&window.claude.hot;
try{hot&&hot.snapshot&&hot.snapshot(snap)}catch(e){}
function boot(d){if(d&&d.v===3&&d.meta&&((d.meta.done||0)>(meta.done||0)||d.meta.gold>meta.gold))meta=Object.assign(meta,d.meta);
 toMap();requestAnimationFrame(t=>{last=t;frame(t)})}
if(hot&&hot.ready)hot.ready(boot);else boot((hot&&hot.data)||{});
}
