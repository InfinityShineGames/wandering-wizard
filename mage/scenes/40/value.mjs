// MIND 판 4의 5-3을 글대로 짠 것. 장면마다 넣어 본다. node scenes/40/value.mjs
const pr=x=>Math.min(100,Math.max(0,x))**3/1e4,V=81;
const cyc=(K,r)=>{const u=(4e4*K*r/3)**.25,T=u/r;return{u,T,c:4*K/(3*T)}};
const H=q=>1440*(.5+1.5*q),L0=q=>6-4*q; // 반나절~이틀, 귀찮음 2~6
const lam=(q,tired,left)=>L0(q)+3*tired*tired/1e4*.071*left;
const f=(x,n=1)=>x.toFixed(n);
console.log('0 식이 맞나(1분씩 다 해 본 것과):');for(const[K,r]of[[2,.088],[25,.088],[50,.082]]){let b=[1e9];for(let T=5;T<1500;T++){let s=K;for(let t=0;t<T;t++)s+=pr(r*(t+.5));if(s/T<b[0])b=[s/T,T*r]}const c=cyc(K,r);console.log(`  K${K} 셈 u${f(c.u)} c${f(c.c,3)} / 다 해 봄 u${f(b[1])} c${f(b[0],3)}`)}
console.log('1 목마른 아침 (q .5, 지침 5, 남은 900분)');for(const d of[3,50,500,2000]){const l=lam(.5,5,900),K=l*(2*d/V+.5),c=cyc(K,.088);console.log(`  ${d}m K${f(K)} 언제 ${f(c.u)} 몇분마다 ${f(c.T,0)} 분마다 ${f(c.c,3)}`)}
console.log('2 움직이는 값: 지침과 잠까지 남은 분');for(const[h,t,left]of[[6,0,960],[10,25,720],[14,45,480],[18,60,240],[20,70,120],[21.5,80,30]])console.log(`  ${h}시 지침${t} 분마다 ${f(lam(.5,t,left))}`);
console.log('3 잠을 필요 하나로(글대로): 침대까지 10m');for(const q of[.2,.8]){const K=L0(q)*(20/V+.5),c=cyc(K,.0625+.03);console.log(`  부지런${q} K${f(K)} 졸림 ${f(c.u)}에 눕는다. ${f(c.T/60)}시간마다`)}
console.log('  굽기 20분을 앉아 기다리는 값: 움직임이 없으면 0. 먹기 K = 움직인 2분뿐');for(const mv of[2,12]){const c=cyc(4*mv,.082);console.log(`   움직인 ${mv}분: 허기 ${f(c.u)}에, ${f(c.T/60)}시간마다`)}
console.log('4 집 짓기 사흘(움직임 하루 480분). 밤마다 추위 x 여덟 시간');for(const q of[.2,.5,.9])for(const x of[40,60,80]){const dc=pr(x)*480/1440,h=H(q),l=lam(q,30,480);const gain=dc*h*Math.exp(-3*1440/h),cost=l*1440;console.log(`  부지런${q} 추위${x}: 얻음 ${f(gain,0)} 드는 것 ${f(cost,0)} ${gain>cost?'짓는다':'안 짓는다'}`)}
console.log('5 먼 앞날: 씨 뿌리고 60일 / 겨울 쌀 30일 / 장작 이레. 무게');for(const q of[.2,.5,1])console.log(`  부지런${q}`,[7,30,60].map(d=>`${d}일 ${Math.exp(-d*1440/H(q)).toExponential(1)}`).join(' '),'굶어 죽는 겨울의 값',f(100*H(q)*Math.exp(-30*1440/H(q)),3));
console.log('6 마른 샘: 아흔아홉 번 됐던 100m 샘, 200m 개울. 몇 번 허탕 치면 바꾸나');for(const[a,b]of[[10,200],[100,200],[150,200]]){let n=0;const K=d=>4*(2*d/V+.5);while(K(a)+(1-(100)/(101+n))*K(b)<K(b)/*개울 믿음 1*/&&n<1e5)n++;console.log(`  샘 ${a}m 개울 ${b}m: ${n}번`)}
console.log('7 끝나는 때가 있는 두 일. 「잃는 것/남은 때 ÷ 걸리는 분」과 두 차례를 다 그려 본 것');{let bad=0,N=0,lost=0,best=0,ex;let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<20000;i++){const m=()=>({L:10**(2+3*R()),S:2+28*R(),D:.5+12*R()});const a=m(),b=m();if(a.D>a.S||b.D>b.S)continue;const v=(x,y)=>(x.D<=x.S?0:x.L)+(x.D+y.D<=y.S?0:y.L);const pa=a.L/a.S/a.D,pb=b.L/b.S/b.D;const got=pa>pb?v(a,b):v(b,a),opt=Math.min(v(a,b),v(b,a));N++;lost+=got;best+=opt;if(got>opt*1.001+1e-9){bad++;if(!ex||(got-opt)>ex[0]&&a.D<11)ex=[got-opt,a,b]}}console.log(`  ${N}쌍 가운데 ${bad}쌍(${f(100*bad/N)}%)에서 더 잃는 차례. 잃은 것 ${f(lost/best,2)}배`);
 const kid={L:155000,S:10,D:9},roof={L:50000,S:10,D:2};console.log('  아이(남은 10분, 9분 걸림) 급함',f(kid.L/kid.S/kid.D,0),'지붕 불(10분, 2분)',f(roof.L/roof.S/roof.D,0),'→ 지붕 먼저. 아이까지 11분, 늦음')}
console.log('8 물독 채우기: 남은 물이 있는데 언제 다시 길으러 가나(50m, 식구 4, 5L)');{const l=lam(.5,10,600),far=cyc(l*(100/V+.5),.088),near=cyc(l*.4,.088),use=4*.3/near.T;for(const have of[4.5,4,3,2,1,0]){const hm=have/use,am=5/use,h=H(.5);const g=(far.c-near.c)*4*h*(Math.exp(-hm/h)-Math.exp(-am/h)),K=l*(100/V+2);console.log(`  ${have}L 남음(${f(hm,0)}분치): 얻음 ${f(g,0)} 드는 것 ${f(K,0)} ${g>K?'간다':'안 간다'} · 한 시간 미루면 잃는 것 ${hm>60?0:f((far.c-near.c)*4*(60-hm),0)}`)}}
console.log('9 위험: 백에 하나로 빠져 죽는 강, 돌아갈 만한 분');for(const q of[.1,.5,.9])console.log(`  부지런${q}: ${f(.01*100*H(q)/lam(q,20,600),0)}분`);
console.log('10 앓는 사람(다침 60 이 사흘 낫는 동안)과 물: 남이 할 일');{for(const near of[.05,.3,.9]){const k=near*pr(50),D=2*300/V+3;console.log(`  가까움${near}: 이웃 목마름 50, 300m 왕복. 급함 ${f(k/D,2)} / 내 목마름 20 은 ${f(pr(20)/1.2,2)}, 내 허기 25 는 ${f(pr(25)/22,2)}`)}}
console.log('11 굶주림 100이면 죽음과 같은 값: 배고픔 95인 채 사는 하루',f(pr(95),0),'죽은 뒤 100. 5시간 뒤 먹는다고 믿으면 산다');
console.log('12 추운 새벽 불씨: 덮는 값');for(const n of[20,200,2000])for(const q of[.2,.8]){const l=lam(q,2,900),loss=l*(2*n/V+3)*Math.exp(-480/H(q));console.log(`  이웃${n}m 부지런${q}: 잃음 ${f(loss)} 드는 것 ${f(lam(q,60,20)*.5)}`)}
