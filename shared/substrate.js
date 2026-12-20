// Numerical assumptions, independent of observations. Coordinates start at zero.
export const seed='e0c767cac4e8dcaeff837f9855ff451e1366ba9c7b03a8d983424ef32b071891';
export const W=3,H=4,N=W*H,ids='abcdefghijkl',branchLimit=3;
const random=()=>{let s=parseInt(seed.slice(0,8),16)>>>0;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296}};
const rng=random();
function permute(xs){
 const a=[...xs];
 for(let i=a.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
const series=f=>permute(Array.from({length:N},(_,i)=>f(i)));
const phase=series(i=>i*360/N),delay=series(i=>2**(i%4)),rate=series(i=>16*2**(i%4)),capacity=series(i=>[64,128][i]||0);
export const catalog=Object.freeze([...ids].map((id,i)=>Object.freeze({id,phase:phase[i],delay:delay[i],rate:rate[i],charge:capacity[i]})));
export const blank='.'.repeat(N);
export const slot=u=>ids.indexOf(u);
export function lattice(width,height){
 let all=ids.slice(0,width*height);
 return Object.freeze(Object.fromEntries([...all].map((u,i)=>{
  const x=i%width,y=Math.floor(i/width);
  return [u,[...all].filter((v,j)=>Math.abs(x-j%width)+Math.abs(y-Math.floor(j/width))===1).join('')+(y+1===height?'*':'')]
 })))
}
export const neighbors=lattice(W,H);
export function machine(board){
 if(board.length!==N||[...board].some(v=>v!=='.'&&!ids.includes(v)))throw Error('잘못된 배치');
 return Object.fromEntries([...ids].flatMap((u,i)=>board[i]==='.'?[]:[[u,catalog[slot(board[i])]]]))
}
export function verify(hw,c){
 if(typeof c.sources!=='string'||new Set(c.sources).size!==c.sources.length||[...c.sources].some(k=>!hw[k]?.charge))throw Error('공급원 오류');
 for(let [u,seq] of Object.entries(c.links)){
  if(u.length!==1||!hw[u]||typeof seq!=='string'||seq.length>branchLimit||new Set(seq).size!==seq.length||[...seq].some(v=>!neighbors[u].includes(v)||(v!=='*'&&!hw[v])))throw Error('연결 오류');
 }
}
export function compile(hw,c){
 verify(hw,c);
 const origins=[...c.sources].sort(),used=[...origins],ends=[],rails=[],stops=[];
 for(let i=0;i<used.length;i++){
  const u=used[i],out=c.links[u]||'';
  if(!out)stops.push(u);
  for(const v of out){
   if(v==='*'){ends.push(u);continue}
   if(!used.includes(v))used.push(v);
   rails.push([u,v])
  }
 }
 const edges=[...rails.map(([a,b])=>[used.indexOf(a),used.indexOf(b)]),...ends.map(u=>[used.indexOf(u),used.length])];
 const nodes=used.map(u=>{
  const {phase,delay,rate,charge}=hw[u];
  return {phase,delay,rate,charge:origins.includes(u)?charge:0}
 });
 return {nodes,edges,origins,used,ends,rails,stops,cost:edges.length+stops.length}
}
