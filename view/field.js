// 전투 카메라 위에 조작점만 얹는다. 판정과 보상은 엔진에서 다시 계산한다.
export function fieldPanel({size:N,unit,actors,solid,town,orders,send,restore,sound}) {
  const $ = id => document.getElementById('field'+(id ? '-'+id : ''));
  const panel=$(''), map=$('map'), marks=$('marks');
  let jobs=[], work=[], index=0, at, outing, deploying=false, people=[], moves, selected, hits, vertical, center;
  const directives = new Map();
  const select = $('order');
  select.add(new Option('자율 판단',''));
  for (const o of orders) select.add(new Option(o.name,o.id));
  const give = a => select.value ? directives.set(a.id,select.value) : directives.delete(a.id);
  select.onchange = () => { give(people[selected]); draw(); };
  $('all').onclick = () => { people.forEach(give); draw(); };
  const point = k => [k%N, Math.floor(k/N)];
  const locate = a => Math.floor(a.x/unit)+N*Math.floor(a.z/unit);
  const near = (k,x,z) => Math.abs((k%N+.5)*unit-x)<1 && Math.abs((Math.floor(k/N)+.5)*unit-z)<1;
  const live = () => actors().filter(a=>!a.dead);
  const current = () => jobs[index]?.field;
  const inside = k => k>=0 && k<N*N;
  function pieces(k,line,turned) {
    return Array.from({length:line.length},(_,i)=>k+(i-Math.floor(line.length/2))*(turned?N:1));
  }
  function goodPost(k,id) {
    const [x,z]=point(k);
    if(x<1 || x>=N-1 || z<1 || z>=N-1) return false;
    for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) if(solid(k+i+j*N)) return false;
    return !live().some(a=>a.id!==id && near(k,a.x,a.z)) &&
      ![...moves].some(([other,t])=>other!==id && near(k,(t%N+.5)*unit,(Math.floor(t/N)+.5)*unit));
  }
  function put(el,k) {
    const [x,z]=point(k);
    el.style.left=(x+.5)*100/N+'%'; el.style.top=(z+.5)*100/N+'%';
    marks.append(el);
  }
  function dot(k,cls) {
    const d=document.createElement('i'); d.className=cls; put(d,k);
  }
  function trace(points) {
    if(points.length<2) return;
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 '+N+' '+N);
    const path=document.createElementNS(svg.namespaceURI,'polyline');
    path.setAttribute('points',points.map(k=>point(k).map(v=>v+.5).join(',')).join(' '));
    path.setAttribute('fill','none'); path.setAttribute('stroke','#ffcb54'); path.setAttribute('stroke-width','.8');
    svg.append(path);marks.append(svg);
  }
  function draw(message) {
    const f=current(), line=f?.line, person=people[selected];
    const status=$('status'), ok=$('ok');
    marks.replaceChildren();
    for(const a of live()) dot(moves.get(a.id) ?? locate(a),a.wiz?'wiz':a.id===person?.id?'active':'');
    for(const id of ['prev','person','next']) $(id).hidden=!deploying;
    $('orders').hidden=!deploying;
    $('rotate').hidden=!line || line.length<2;
    $('cancel').hidden=deploying; $('auto').hidden=deploying;
    $('undo').disabled=deploying?!moves.size:line?center==null:!hits.length;
    ok.disabled=false;
    if(deploying) {
      $('turn').textContent='방어전 준비  ·  시간 정지';
      $('name').textContent='주민 배치';
      select.value=directives.get(person.id) || '';
      $('hint').textContent=orders.find(o=>o.id===select.value)?.hint || '주민을 골라 빈 곳을 누르세요. 행동은 각자 정할 수 있어요.';
      $('person').textContent='주민 '+(selected+1)+' / '+people.length;
      status.textContent=message || '배치 '+moves.size+'명  ·  행동 지정 '+directives.size+'명';
      ok.textContent=moves.size || directives.size?'배치 확정':'그대로 시작';
      return;
    }
    $('turn').textContent='현장 활동  ·  '+(index+1)+' / '+jobs.length;
    $('name').textContent=jobs[index].name;
    $('hint').textContent=f.prompt || '원하는 곳을 누르고 방향을 정하세요. 건물과 사람은 피해야 해요.';
    const reserved=new Set();
    work.forEach((v,i)=>{
      if(v.k==null) return;
      for(const k of pieces(v.k,jobs[i].field.line,v.vertical)){ dot(k,'build pending');reserved.add(k); }
    });
    if(line) {
      const cells=center==null?[]:pieces(center,line,vertical);
      const valid=cells.length && cells.every(k=>inside(k) && (vertical || Math.floor(k/N)===Math.floor(center/N)) &&
        !reserved.has(k) && !solid(k) && !live().some(a=>near(k,a.x,a.z)));
      for(const k of cells) if(inside(k) && (vertical || Math.floor(k/N)===Math.floor(center/N))) dot(k,valid?'build':'build bad');
      status.textContent=center==null?'길이 '+line.length*unit+'m  ·  높이 '+line.height*unit+'m':valid?'설치 가능  ·  '+(vertical?'세로':'가로'):'겹치거나 지도 밖이에요. 다른 자리를 고르세요.';
      ok.textContent='배치 확정'; ok.disabled=!valid;
    } else {
      const keys=f.marks.map(([x,z])=>x+N*z);
      const player=live().find(a=>a.wiz);
      trace([...(f.cast && player?[locate(player)]:[]),...hits.map(i=>keys[i])]);
      f.marks.forEach((m,i)=>{
        const b=document.createElement('button'); b.textContent=m[2]; b.classList.toggle('hit',hits.includes(i));
        b.onclick=()=>{
          if(f.order[hits.length]!==i){ hits=[];sound('thud');draw('다시 시도해 보세요.');return; }
          hits.push(i); sound(f.cast?'cast':'summon');draw();
        };
        b.disabled=hits.length===f.order.length;
        put(b,keys[i]);
      });
      ok.disabled=hits.length!==f.order.length;
      status.textContent=message || (ok.disabled?hits.length+' / '+f.order.length:'성공')+'  ·  '+f.gain;
      ok.textContent=index+1===jobs.length?'일정 완료':'다음 활동';
    }
  }
  function reset() { hits=[];vertical=false;center=null;draw(); }
  function close() { if(panel.open){panel.close();restore();} }
  function submit() {
    close();
    if(deploying)send({cmd:'deploy',orders:[...directives].map(([id,order])=>({id,order})),moves:[...moves].map(([id,k])=>({id,k}))});
    else if(outing)send({cmd:'outing',id:outing,at,work});
    else send({cmd:'next_slot',at,prepare:true,work});
  }
  function advance(value) {
    work[index]=value;
    do {index++;} while(index<jobs.length && !current());
    if(index>=jobs.length) submit(); else reset();
  }
  function start(list,slot,auto=false,action=null) {
    outing=action;
    $('cancel').textContent=outing?'돌아가기':'계획으로';
    deploying=false;jobs=list;at=slot;work=[];people=[];moves=new Map();
    index=list.findIndex(a=>a.field);
    if(auto || index<0){submit();return;}
    panel.showModal();reset();
  }
  function deploy() {
    if(panel.open)close();
    directives.clear(); deploying=true;jobs=[];moves=new Map();selected=0;
    people=live().filter(a=>a.kind===town);
    if(!people.length){submit();return;}
    panel.showModal();reset();
  }
  map.onclick=e=>{
    if(e.target.closest('button'))return;
    const rect=map.getBoundingClientRect();
    const x=Math.floor((e.clientX-rect.left)*N/rect.width),z=Math.floor((e.clientY-rect.top)*N/rect.height);
    if(x<0 || z<0 || x>=N || z>=N)return;
    const k=x+N*z;
    if(deploying){
      const nearest=people.findIndex(a=>{
        const [i,j]=point(moves.get(a.id)??locate(a));
        return Math.hypot(i-x,j-z)<2;
      });
      if(nearest>=0){selected=nearest;draw();return;}
      const id=people[selected].id;
      if(!goodPost(k,id)){draw('주변에 빈 공간이 더 필요해요.');return;}
      moves.set(id,k);sound('thud');draw();
    }else if(current()?.line){center=k;draw();}
  };
  $('rotate').onclick=()=>{vertical=!vertical;draw();};
  $('undo').onclick=()=>{if(deploying)moves.delete(people[selected].id);else if(current()?.line)center=null;else hits.pop();draw();};
  $('prev').onclick=()=>{selected=(selected+people.length-1)%people.length;draw();};
  $('next').onclick=$('person').onclick=()=>{selected=(selected+1)%people.length;draw();};
  $('auto').onclick=()=>advance({});
  $('ok').onclick=()=>{if(deploying)submit();else advance(current().line?{k:center,vertical}:{hits});};
  $('cancel').onclick=close;
  panel.oncancel=e=>{e.preventDefault();if(!deploying)close();};
  return {start,deploy,close, get open(){return panel.open;},
    camera(cam,w,h){
      const r=map.getBoundingClientRect(), scale=N*unit/r.width, mid=N*unit/2;
      cam.left=-mid-r.left*scale; cam.right=cam.left+w*scale;
      cam.top=mid+r.top*scale;cam.bottom=cam.top-h*scale;
      cam.position.set(mid,60,mid);cam.rotation.set(-Math.PI/2,0,0);
      cam.updateProjectionMatrix();cam.updateMatrixWorld();
    }};
}
