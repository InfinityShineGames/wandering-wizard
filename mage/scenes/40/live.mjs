// 글대로 1분마다 다시 고르는 사람의 사흘. 덩이 시간(40분 밭일, 30분 쉼)을 정해 주지 않는다
const pr=x=>Math.min(100,Math.max(0,x))**3/1e4,V=81,cyc=(K,r)=>{const u=(4e4*K*r/3)**.25,T=u/r;return{u,T,c:4*K/(3*T)}};
export const run=({d=200,q=.5,crew=1,days=3,bake=20,night=0,later=0,sleepK=0}={})=>{
 const H=1440*(.5+1.5*q),L0=6-4*q,s={t:360,p:0,th:20,hu:30,ti:5,sl:5,jar:0,has:0,cook:0,on:'',asleep:0};const seg=[];let nsw=0,trips=0,sleeps=[],nightwalk=0;
 for(let i=0;i<days*1440;i++){const h=(s.t%1440)/60,dark=h<6||h>19.5,left=Math.max(10,((22-h+24)%24)*60),l=L0+3*s.ti**2/1e4*.071*Math.min(left,960);
  const w=x=>Math.abs(s.p-x)/V,far=cyc(L0*(2*d/V+.5),.088),near=cyc(L0*.4,.088),C=[];const add=(n,ok,q0,D,go)=>{if(ok)C.push([n,q0/Math.max(.2,D),go])};
  const mv=x=>{const g=Math.sign(x-s.p)*Math.min(V,Math.abs(x-s.p));s.p+=g;return s.p===x};
  const useJ=s.jar>.3,wa=useJ?near:far;
  add('마심',pr(s.th)>wa.c,pr(s.th),(useJ?w(0):w(d))+.3,()=>{if(mv(useJ?0:d)){if(useJ)s.jar-=.4;s.th=Math.max(0,s.th-34*.6)}});
  const use=crew*.4/near.T,hm=s.jar/use,am=5/use,D=s.has?w(0):w(d)+d/V+1,g=(far.c-near.c)*crew*H*(Math.exp(-hm/H)-Math.exp(-am/H))-l*D;
  add('긷기',g>0&&(!later||hm<60||s.has),(far.c-near.c)*crew,D,()=>{if(!s.has){if(mv(d))s.has=1}else if(mv(0)){s.has=0;s.jar=5;trips++}});
  const e=cyc(L0*4,.082),left2=bake-s.cook;add('먹기',pr(s.hu)>e.c||s.cook>0,pr(s.hu),w(0)+left2+1,()=>{if(mv(0)){s.cook++;if(s.cook>=bake){s.cook=0;s.hu=Math.max(0,s.hu-55)}}});
  const k=cyc(L0*.7,.09);if(sleepK&&s.asleep)add('잠',s.sl>2,1e3,1,()=>{});else add('잠',pr(s.sl)>(s.asleep?0:k.c)*(sleepK||1),pr(s.sl)+pr(s.ti),w(0)+Math.max(1,s.sl/.21),()=>{if(mv(0))s.asleep=1});
  add('일',l<14&&!dark,.25,40,()=>{});add('쉼',true,1e-6+pr(s.ti)*.02,30,()=>{});
  C.sort((a,b)=>b[1]-a[1]);const n=C[0][0];if(n!=='잠'&&s.asleep)s.asleep=0;const was=s.p;C[0][2]();
  if(n!==s.on){seg.push([n,s.t,1]);nsw++;s.on=n}else seg.at(-1)[2]++;
  if(dark&&s.p!==was)nightwalk++;
  const z=s.asleep,mvd=s.p!==was||n==='일';s.th+=z?.036:.088;s.hu+=z?.044:.082;s.ti+=z?-.172:mvd?.071:-.05;s.sl+=z?-.21:(dark?.16:.09);for(const x of['th','hu','ti','sl'])s[x]=Math.min(100,Math.max(0,s[x]));if(s.jar>0&&crew>1)s.jar=Math.max(0,s.jar-(crew-1)*.4/110);s.t++}
 return{seg,nsw,trips,nightwalk,days}};
const day=(o)=>{const r=run(o),N={},M={};for(const[n,,m]of r.seg){N[n]=(N[n]??0)+1;M[n]=(M[n]??0)+m}const S=r.seg.filter(x=>x[0]==='잠').map(x=>x[2]);console.log(JSON.stringify(o),`하루 갈아탐 ${(r.nsw/r.days).toFixed(0)}번 · 긷기 ${(r.trips/r.days).toFixed(1)} · 밤에 걸은 분 ${(r.nightwalk/r.days).toFixed(0)} · 잠 ${(S.length/r.days).toFixed(1)}번 가장 긴 잠 ${Math.max(0,...S)}분 하루 ${((M['잠']??0)/r.days/60).toFixed(1)}시간`,Object.entries(N).map(([a,b])=>a+(b/r.days).toFixed(1)).join(' '))};
if(process.argv[2])console.log(run({d:+process.argv[2],crew:+(process.argv[3]??1)}).seg.filter(x=>x[1]<1800).map(([n,t,m])=>`${String(Math.floor(t/60)%24).padStart(2,'0')}:${String(t%60).padStart(2,'0')} ${n} ${m}`).join(' | '));
else{for(const d of[20,200,500])for(const crew of[1,4])day({d,crew});day({d:200,crew:4,later:1});day({d:200,crew:1,later:1});day({d:200,crew:1,bake:60});console.log('잠을 한 번 들면 끝까지로 쳐도(잠의 K에 드는 시간을 안 넣으면):');day({d:200,crew:1,later:1,sleepK:1})}
