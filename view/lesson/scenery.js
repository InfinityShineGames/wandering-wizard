const $=id=>document.getElementById(id),sin=Math.sin,cos=Math.cos,pi=Math.PI;
let seed=123;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function context(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
// Orthographic sprite pass over the game's textured Three.js model. No GPU requirement.
function renderSprite(wizardMesh,yaw,tilt){
 let g=context(180,230),model=wizardMesh({mats:[]});model.rotation.order='XYZ';model.rotation.y=yaw;model.rotation.x=tilt;model.updateMatrixWorld(true);
 let faces=[];model.traverse(m=>{if(!m.isMesh)return;
 let {position,uv}=m.geometry.attributes,tex=m.material.map?.image;
 for(let j=0;j<position.count;j+=4){
 let pt=[0,1,2,3].map(i=>{let p=new THREE.Vector3().fromBufferAttribute(position,j+i).applyMatrix4(m.matrixWorld);return [86+p.x*108,210-p.y*108,p.z]});
 let [a,d,b,c]=pt,u=d[0]-a[0],v=d[1]-a[1],x=b[0]-a[0],y=b[1]-a[1];
 if(u*y-v*x<0.01&&position.count>4)continue;
 let sx=tex?Math.round(uv.getX(j)*tex.width):0,sw=tex?Math.round((uv.getX(j+1)-uv.getX(j))*tex.width):0,sh=tex?Math.round((uv.getY(j)-uv.getY(j+2))*tex.height):0;
 faces.push({z:pt.reduce((s,p)=>s+p[2],0),draw(){g.save();g.setTransform(u,v,x,y,a[0],a[1]);g.imageSmoothingEnabled=false;if(tex)g.drawImage(tex,sx,0,sw,sh,-.009,-.009,1.018,1.018);else{g.fillStyle='#8ffbff';g.fillRect(0,0,1,1)}g.restore()}})
 }});faces.sort((a,b)=>a.z-b.z).forEach(f=>f.draw());return g.canvas
}
let mage;
const W=488,H=234,ground=182,Y=143,X=91,end=424,unit=(end-X)/10;
function rect(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function oval(g,c,x,y,w,h=w){h=Math.round(h);for(let i=-h;i<=h;i++){let t=w*Math.sqrt(1-i*i/(h*h||1));rect(g,c,x-t,y+i,t*2+1,1)}}
function glow(g,x,y,r,c){let t=g.createRadialGradient(x,y,0,x,y,r);t.addColorStop(0,c);t.addColorStop(1,c.slice(0,7)+'00');rect(g,t,x-r,y-r,2*r,2*r)}
let bg=context(W,H);
function pine(g,x,y,h,c,lit){
 rect(g,c,x-h*.02,y-h,h*.04,h);
 for(let i=0;i<7;i++)for(let k=0;k<h*.27;k+=2){
  let w=k*(.28+.09*i)*(.76+rnd()*.35),a=y-h+i*h*.109+k;
  rect(g,c,x-w,a,w*2+1,3);if(lit&&rnd()<.65)rect(g,lit,x-w,a,w*.44,2)
 }
}
export function prepareField(wizardMesh){
 if (mage) return;
 mage=renderSprite(wizardMesh,.88,.12);
 const g=bg;
 let grad=g.createLinearGradient(0,0,0,165);['#111637','#243468','#665799','#ed9396'].forEach((c,i)=>grad.addColorStop(i/3,c));rect(g,grad,0,0,W,H);
 for(let i=0;i<340;i++){let x=rnd()*W,y=rnd()*114;rect(g,rnd()<.4?'#c6d4ff':'#8fa2d1',x,y,1,1);if(i%21==0){rect(g,'#a1d2ff',x-1,y,3,1);rect(g,'#afdbff',x,y-2,1,5)}}
 glow(g,320,49,74,'#91a8ffa0');oval(g,'#b4ccff',320,49,23);oval(g,'#fff5d2',320,48,21);
 for(let i=0;i<18;i++)oval(g,'#e8dece',316+rnd()*15,39+rnd()*19,1+rnd()*3);
 for(let i=0;i<18;i++){let x=rnd()*W,y=35+60*rnd();for(let j=0;j<14;j++)rect(g,'#bd93d233',x+rnd()*49,y+rnd()*6,18*rnd()+6,1+rnd()*2)}
 for(let z=0;z<3;z++){let r=0;for(let x=0;x<W;x++){r=.86*r+4*rnd()-2;let y=100+z*22+17*cos(x*.034+z)+10*sin(x*.073+z*.9)+r;rect(g,['#48457c','#353460','#222c54'][z],x,y,1,H-y);if(z>0&&rnd()<.3)pine(g,x,y+2,6+rnd()*24,'#253058')}}
 for(let i=0;i<8;i++){
  let x=107+i*12,y=80+rnd()*34,w=9+12*rnd();rect(g,'#26294d',x,y,w,70);rect(g,'#353566',x,y,w*.6,67);
  for(let k=0;k<w*1.6;k++)rect(g,'#242949',x+w/2-k*.4,y-w*1.6+k,k*.8,2);
  for(let k=0;k<6;k++)rect(g,rnd()>.5?'#ffc97e':'#151e3e',x+3+rnd()*(w-7),y+6+rnd()*40,2,3)
 }
 for(let i=0;i<70;i++){let x=rnd()*W;pine(g,x,172,28+rnd()*37,'#142042','#1d3054')}
 for(let x of [12,46,75,112,370,385,410,473,493])pine(g,x,178,73+rnd()*110,'#0c1533','#152750');
 for(let i=0;i<30;i++){let x=rnd()*W;oval(g,'#162b47',x,175,14,7+rnd()*6)}
 for(let y=179;y<H;y+=8){for(let x=rnd()*-45;x<W;x+=42){rect(g,'#12172a',x,y,43,8);rect(g,y<200?'#394263':'#252f50',x+1,y,40,7);rect(g,'#656486',x+2,y,38,1);for(let k=0;k<4;k++)rect(g,'#11193170',x+38*rnd(),y+2+rnd()*3,rnd()*7,2)}}
 for(let i=0;i<500;i++){let x=rnd()*W,y=170+rnd()*12;rect(g,rnd()>.5?'#2b505d':'#1d3e59',x,y,2,2+rnd()*6)}
 for(let x of [18,467]){
  rect(g,'#283053',x-8,125,16,60);rect(g,'#515377',x-8,125,5,60);for(let j=0;j<5;j++)rect(g,'#10192f',x-8,130+12*j,16,1);
  rect(g,'#2d2743',x-11,120,22,9);rect(g,'#a27d6e',x-10,120,20,2);
  glow(g,x,112,35,'#ff7c3266');oval(g,'#ff9829',x,113,6,7);oval(g,'#fff69a',x,115,4,5)
 }
 for(let i=0;i<215;i++){let x=rnd()*W,y=212+rnd()*34;rect(g,'#101b32',x,y,6,31);rect(g,'#1d3751',x,y,2,9);if(i%7==0)rect(g,'#806bd9',x,y-2,3,3)}
 oval(g,'#101026',54,189,28,5);oval(g,'#2a355c',54,190,26,4);
 g.imageSmoothingEnabled=false;g.drawImage(mage,14,98,81,98);
 for(let x of [412,434])for(let i=0;i<42;i++)rect(g,'#88533f',x+(x<420?1:-1)*(42-i)*.23,148+i,5,2);
 for(let [r,c] of [[23,'#271826'],[21,'#aa6038'],[18,'#ffda87'],[14,'#a33135'],[10,'#ffeab5'],[6,'#d34138'],[2,'#fff7bf']])oval(g,c,end,Y,r*.78,r);
 for(let i=0;i<=10;i++)rect(g,'#aab5d7',X+unit*i,201,1,i%5?3:6)
}

function arc(g,x,y,r,col,st=0,fin=6.29){g.strokeStyle=col;g.lineWidth=1.25;g.beginPath();g.arc(x,y,r,st,fin);g.stroke()}
export function paintField(canvas,result,t){
 const g=canvas.getContext('2d'),f=result.frames[t];g.drawImage(bg.canvas,0,0);
 for(let x of [18,467]){glow(g,x,108,25+sin(t+x)*4,'#ff994885');for(let k=0;k<6;k++)rect(g,'#ffcb6a',x+4*sin(k*26+t/4),110-((5*k+t)*2%19),2,3)}
 glow(g,78,116,11+2*sin(t),'#6ccaff99');
 for(let i=0;i<50;i++){let x=(i*53+t*.3)%W,y=151+20*cos(i*12+t*.045);rect(g,i%2?'#f4d073':'#87d3ff',x,y,1,1)}
 for(let p of f.clouds){
  const x=X+unit*p.x,y=Y,r=unit*.55*p.r,hot=p.burn>0,cold=p.h<10,col=hot?'#ff7623':cold?'#53e2ff':'#ce8bff';
  if(x<-120||x>W+120)continue;
  oval(g,'#12122980',x,191,r,3);
  glow(g,x,182,r*1.7,col+'60');
  for(let i=1;i<=8;i++){let pt=result.frames[t-i]?.clouds.find(q=>q.born==p.born);if(pt&&Math.abs(p.v)>.03){
    let px=X+unit*pt.x;for(let j=0;j<5;j++){let n=i*11+j;rect(g,col+'97',px+5*sin(n*t),y+r*.6*sin(n*12.1+t*.63)-i*.55,9-i,2+i%3)}
  }}
  glow(g,x,y,r*2.45,col+'b0');glow(g,x,y,r*1.2,col+'ff');
  if(p.k>.1){g.globalAlpha=Math.min(1,p.k/9);arc(g,x,y,r,'#a3efff');arc(g,x,y,r+2,'#4eabff',t*.13,t*.13+3.9);g.globalAlpha=1}
  let size=Math.min(1,Math.sqrt((p.h+100*p.v*p.v)/24));
  for(let j=0;j<86;j++){let a=j*2.39996+t*.18,d=Math.sqrt(j/86)*r*.94,px=x+cos(a)*d,py=y+sin(a)*d;
   let c=hot?(j<25?'#fff7bb':j<59?'#ffca3e':'#ff5a20'):(j<17?'#edffff':col);
   rect(g,c,px,py,Math.max(1,r*.18*size),Math.max(1,r*.21*size))}
  if(hot)for(let i=0;i<24;i++){let a=(i*13+t*3)%20;rect(g,i%2?'#ff8330':'#ffdb51',x-r*.8+sin(i+t*.12)*r*.5-a*.8,y+cos(i*19)*r*.65-a*.35,5-a*.18,3)}
 }
 if(f.b){let x=X+unit*f.b.x;glow(g,x,Y,14,'#ff396fdd');oval(g,'#ff557a',x,Y,5);oval(g,'#fff1ee',x,Y,3);rect(g,'#ff6375',x-Math.sign(f.b.v)*5,Y,Math.sign(-f.b.v)*12,2)}
 for(let p of [...result.landings,...result.contacts]){
  let age=t-p.t;if(age<0||age>6)continue;let x=X+unit*Math.min(10,p.x);
  glow(g,x,Y,44-age*3,'#ffbf6499');for(let j=0;j<26;j++)rect(g,j%2?'#fffcbd':'#ffa64b',x+sin(j*14)*(7+5*age),Y+cos(j*14)*(9+4*age),4-age*.35,3)
 }
}
