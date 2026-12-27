// 세계의 값을 그림으로 옮기는 도구. 무엇이 있는지는 정하지 않는다. 엔진이 준 값(열림, 개수, 밟힌 정도, 안 쓴 날)만큼 그린다
const traces=E=>{const T={};
// 문: 조각들을 경첩 축으로 돌린다. k 0 닫힘 ~ 1 열림. hinge 경첩 자리 [x,z], side 여는 방향
T.door=(P,hinge,side=1)=>{const O=P.map(o=>({o,p:[...o.p],q:[...o.q]}));let v=0;return{get k(){return v},set(k){if(Math.abs(k-v)<.004)return;v=k;const q=qy(side*k*1.75);for(const{o,p,q:q0}of O){if(o.v||o.fell||o.gone)continue;const d=qrot(q,[p[0]-hinge[0],0,p[2]-hinge[1]]);o.p=[hinge[0]+d[0],p[1],hinge[1]+d[2]];o.q=qmul(q,q0)}}}};
// 더미: 남은 개수만큼만 쌓인다. at(i)가 i번째 자리 {x,y,z,a}를 준다. 아래부터 차고 위부터 빈다
T.heap=(list,at,mk)=>{const own=[];return{get n(){return own.length},set(n){n=Math.max(0,Math.round(n));while(own.length>n){const o=own.pop(),i=list.indexOf(o);if(i>=0)list.splice(i,1)}while(own.length<n){const o={s:1,...mk?.(own.length),...at(own.length)};own.push(o);list.push(o)}}}};
// 장작 쌓기 자리: 한 줄에 w개, 줄마다 반 칸 어긋난다. a는 장작이 향하는 쪽
T.stack=(x,y,z,a,w=7,r=.095)=>i=>{const row=i/w|0,c=i%w,u=(c-(w-1)/2)*r*2.05+(row&1)*r*.9;return{x:x+Math.cos(a)*u,y:y+r+row*r*1.76,z:z-Math.sin(a)*u,a:a+((i*7)%5-2)*.03,s:.92+((i*13)%7)*.025}};
// 안 쓴 자리: k 0 쓰는 중 ~ 1 오래 버려짐. 자리가 정해진 풀을 k만큼만 내보인다
T.weeds=(list,x,z,r,n=26)=>{const own=[];for(let i=0;i<n;i++){const a=i*2.4,d=r*Math.sqrt((i+.5)/n),h=(Math.sin(i*91.7)*43758.5)%1;own.push({x:x+Math.cos(a)*d+h*.12,z:z+Math.sin(a)*d-h*.12,s:.7+Math.abs(h)*.5,a:h*6.28,w:.12,t:h*.4,off:1});own[i].y=E.h(own[i].x,own[i].z);list.push(own[i])}return{set(k){own.forEach((o,i)=>{o.off=(i*.618)%1>=k})}}};
// 밟기: 걸음마다 부른다. 여러 번 다닌 자리에만 길이 난다
T.step=(x,z,kg=65)=>E.wear.add(x,z,kg/65*.016,.30);
return T};
