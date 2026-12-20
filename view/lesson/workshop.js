import { rack } from '../../shared/rack.js';
import { ids, slot, neighbors } from '../../shared/substrate.js';
import { solve, preview, routeOf, validBoard } from '../../shared/weave.js';
import { prepareField, paintField } from './scenery.js';

const sides=['n','e','s','w'];
const colors=['#b8defd','#ffe597','#ffac62','#a2f4c7','#ffa4b0','#c7e28d','#ff9785','#ab9cf1','#84e9ff','#8fe9ce','#98bbff','#cea5fa'];
const glyphs=['〰','✧','☀','◈','✦','◒','◇','◑','❄','≋','☽','✶'];
const empty=()=>({sources:'',links:{}});
const key=(w,id)=>JSON.stringify([w.board,w.routes[id]?.sources,Object.entries(w.routes[id]?.links||{}).sort()]);
const arrow={1:'→','-1':'←',3:'↓','-3':'↑'};

export function openWorkshop({meta,board,data,equip,wizard,reduced,sound,send}) {
  const dialog=document.getElementById('workshop');
  if(dialog.open) return;
  const {kit,nodes,spells}=data;
  const name=k=>nodes[slot(k)]?.name;
  const gear={...meta.load.equip}, order=sides.map(s=>meta.load.spells[s]).filter(Boolean);
  const w=structuredClone(meta.weave||{board:spells.fire.circuit.board,routes:{}});
  if(!meta.weave) for(const id of meta.known.spells) {
    const c=spells[id].circuit;
    if(c) w.routes[id]={sources:c.sources,links:c.links};
  }
  const tested=Object.fromEntries(Object.keys(w.routes).map(id=>[id,key(w,id)]));
  let id='fire', tab='board', tool='', wire='', note='', frame, pending=false, busy=false;
  const old=meta.lesson?.circuit?.sources;
  const [a,b,c,d]=old==='h'?'hkgj':'gjhk';
  const steps=[[c,'해샘을 빈칸에 놓아 보렴.','c'],[d,'해샘 아래에 바람깃을 놓자.','j'],
    [a,'달샘을 눌러 첫 흐름을 열자.'],[b,'노을눈으로 이어 줘.'],['*','발현을 눌러 첫 줄을 마치자.'],
    [c,'이번엔 해샘을 눌러 보렴.'],[d,'바람깃으로 이어 줘.'],['*','두 흐름을 같은 곳에서 만나게 하자.']];
  let guide=!w.routes.fire && old && w.board[slot(a)]==='k' && w.board[slot(b)]==='g' &&
    w.board[slot(c)]==='.' && w.board[slot(d)]==='.' && !/[cj]/.test(w.board) ? 0 : -1;

  const q=s=>dialog.querySelector(s);
  const part=u=>w.board[slot(u)];
  const path=()=>w.routes[id]||empty();
  const circuit=()=>routeOf(w,id);
  const calc=k=>solve(routeOf(w,k),nodes);
  const available=()=>rack(kit,gear,meta,board);
  function issue() {
    const {open,parts}=available();
    if(!validBoard(w.board,open)||[...w.board].some(v=>v!=='.'&&!parts.includes(v))) return '장비를 다시 끼거나 사용할 수 없는 룬을 빼세요.';
    if(wire) return '아래쪽 칸에서 발현까지 이으세요.';
    for(const k of Object.keys(w.routes)) {
      const s=calc(k);
      if(!s||s.hot!==spells[k].hot) return spells[k].name+'의 경로를 다시 확인하세요.';
      if(tested[k]!==key(w,k)) return '시험 시전이 필요해요 · '+spells[k].name;
    }
    if(!Object.keys(w.routes).length||!order.length) return '사용할 마법을 하나 이상 고르세요.';
    if(order.length>meta.maxSpells) return '장비 탭에서 마법을 '+meta.maxSpells+'개까지 고르세요.';
    return '';
  }
  function put(u,k) {
    const was=w.board;
    const parts=[...was].map(v=>v===k?'.':v);
    parts[slot(u)]=k;
    w.board=parts.join('');
    // 쓰지 않는 빈칸을 채워도 다른 주문의 검증은 유지한다.
    for(const [s,r] of Object.entries(w.routes)) if(tested[s]===key({...w,board:was},s) &&
      Object.keys(r.links).every(x=>was[slot(x)]===part(x))) tested[s]=key(w,s);
    tool='';
  }
  function connect(u) {
    const r=path();
    if(u!=='*' && (!name(part(u))||r.links[u])) return false;
    if(!wire) {
      if(!nodes[slot(part(u))]?.charge) return false;
      r.sources+=u;
    } else {
      if(!neighbors[wire].includes(u)) return false;
      r.links[wire]=u;
    }
    w.routes[id]=r;
    wire=u==='*'?'':u;
    return true;
  }
  function tap(u) {
    const step=id==='fire'&&steps[guide];
    if(step&&step[0]!==u) return;
    if((step?.[2]||tool)&&u!=='*') put(u,step?.[2]||tool);
    else if(!connect(u)) {note=wire?'비어 있지 않은 이웃 칸을 고르세요.':'샘에서 시작하세요. 다시 그리려면 경로 지우기를 누르세요.';return;}
    if(step) guide++;
    sound('cast');
  }
  function render() {
    const {open,body,parts}=available(), s=calc(id), r=path();
    const guideOn=guide>=0 && id==='fire', step=guideOn&&steps[guide];
    const valid=s && s.hot===spells[id].hot && !wire;
    const error=issue();
    const tipStep=step?guide<2?'빛나는 칸에 룬을 놓으세요.':'누르거나 드래그해서 이으세요.':null;
    const bad=v=>!open.includes(v)||!parts.includes(part(v));
    const labels={pulse:'공기탄',fire:'화염구',gear:'장비 · 마법서'};
    let content='';
    if(tab==='gear') {
      content='<section class="w-gear"><h3>장비 교체</h3>'+sides.map((u,i)=>{
        const owned=meta.equip.filter(k=>equip[k]?.side===u), k=gear[u], spec=kit.gear[k];
        return '<button data-side="'+u+'" '+(!owned.length?'disabled':'')+'><b>'+['북','동','남','서'][i]+' · '+(equip[k]?.name||'빈 자리')+'</b><small>'+(spec?'+'+spec[0].length+'칸 · '+[...spec[1]].map(name).join(' · '):owned.length?'눌러서 장착':'보유 장비 없음')+'</small></button>';
      }).join('')+'</section><section class="w-book"><h3>전투 마법 '+order.length+' / '+meta.maxSpells+'</h3>'+
      Object.keys(spells).filter(k=>spells[k].circuit?w.routes[k]:meta.known.spells.includes(k)).map(k=>'<button data-book="'+k+'" aria-pressed="'+order.includes(k)+'">'+(order.includes(k)?(order.indexOf(k)+1)+' · ':'')+spells[k].name+'</button>').join('')+
      '<p>장비의 금빛 칸과 몸의 푸른 칸에 같은 방식으로 룬을 놓을 수 있어요. 마법마다 지나는 길은 달라요.</p></section>';
    } else {
      const row=Math.floor(Math.min(...[...open].map(slot),...[...ids].filter(u=>part(u)!=='.').map(slot))/3);
      const cells=[...ids.slice(row*3)];
      const hot=u=>step?step[0]===u:wire?neighbors[wire].includes(u)&&(u==='*'||(name(part(u))&&!r.links[u])):false;
      content='<section class="w-left"><div class="w-tools"><small>몸 <em>◆ 장비</em></small><button data-act="reset">경로 지우기</button></div><div class="w-grid">'+cells.map(u=>{
        const k=part(u), n=slot(k), v=r.links[u], ghost=step?.[0]===u&&step[2];
        if(!open.includes(u)&&k==='.') return '<i></i>';
        return '<button data-u="'+u+'" style="--ink:'+(colors[n]||'#a1adc6')+'" class="'+[!body.includes(u)?'gear':'',k!=='.'&&bad(u)?'bad':'',hot(u)?'next':'',wire===u||v?'lit':''].join(' ')+'">'+
        '<span>'+(glyphs[n]||'＋')+'</span>'+(name(k)|| (ghost?name(ghost):'빈칸'))+(v?'<i data-dir="'+(v==='*'?3:slot(v)-slot(u))+'">'+(v==='*'?'↓':arrow[slot(v)-slot(u)])+'</i>':'')+'</button>';
      }).join('')+'<button data-u="*" class="'+(hot('*')?'next':'')+'">✧　발현'+(r.sources&&!wire?' · '+r.sources.length+'줄':'')+'</button></div></section>';
      const tip=step?step[1]:wire?'밝은 칸으로 이어 주세요.':tool?tool==='.'?'뺄 룬을 누르세요.':'놓을 칸을 누르세요 · '+name(tool):
        s?(s.hot?'흐름이 만나 열이 생겼어요.':'불이 붙지 않고 곧게 날아가요.'):
        '룬을 놓고 샘부터 발현까지 차례로 누르세요.';
      const testedNow=valid&&tested[id]===key(w,id);
      const help=note||(testedNow?'명중! '+spells[id].name+' 저장 준비 완료':tip);
      content+='<section class="w-right">'+(guideOn||s?'<canvas width="488" height="234"></canvas>':'')+
      '<div aria-live="polite"><strong>'+(step?(guide+1)+'/8　':'')+help+'</strong>'+
      (s?'<small>10 m · 마나 '+s.cost+' · 기본 피해 '+s.dmg+(s.hot?' · 반경 '+s.r.toFixed(2)+' m':' · 단일')+'</small>':'')+'</div>'+
      (guideOn?'<button data-act="manual">자유 편집</button>':'<div class="w-parts">'+[...parts,'.'].map(k=>'<button data-part="'+k+'" aria-pressed="'+(tool===k)+'" style="color:'+(colors[slot(k)]||'#f6a99f')+'">'+(name(k)||'빼기')+'</button>').join('')+'</div>')+
      '</section>';
    }
    dialog.innerHTML='<header><b>마법 공방</b><nav>'+Object.entries(labels).map(([k,v])=>'<button data-tab="'+k+'" aria-pressed="'+((tab==='gear'?tab:id)===k)+'">'+v+'</button>').join('')+'</nav><button aria-label="닫기" data-act="close">×</button></header>'+
      '<div class="w-work">'+content+'</div><footer><small>'+(pending?'기록 중…':tipStep||error||'배치와 경로를 함께 저장합니다.')+'</small>'+
      (tab==='board'?'<button data-act="try" '+(!s||wire||step?'disabled':'')+'>시험 시전</button>':'')+
      '<button data-act="save" '+(error||pending||step?'disabled':'')+'>저장 · 장착</button></footer>';
    if(q('canvas')) paintField(q('canvas'),preview(circuit(),nodes),0);
  }
  function test() {
    const s=calc(id), result=preview(circuit(),nodes), canvas=q('canvas');
    const start=performance.now(), end=Math.min(result.frames.length-1,(result.landings[0]?.t??60)+2);
    busy=true; sound('cast');
    function draw(now) {
      const t=reduced?end:Math.min(end,Math.floor((now-start)/37));
      paintField(canvas,result,Math.max(0,t));
      if(t<end) {frame=requestAnimationFrame(draw);return;}
      busy=false;
      if(s.hot===spells[id].hot) {
        tested[id]=key(w,id);
        if(!order.includes(id)&&order.length<meta.maxSpells) order.push(id);
        sound('thud');
      } else note=s.hot?'불이 붙었어요. 공기탄은 한 줄로 시도하세요.':'불이 붙지 않았어요. 두 샘의 힘을 합쳐 보세요.';
      render();paintField(q('canvas'),result,end);
    }
    frame=requestAnimationFrame(draw);
  }
  // 셀을 하나씩 누르거나, 샘을 잡고 이웃 칸을 따라 발현까지 긋는다.
  // 그리는 중 셀을 다시 그려도 포인터는 dialog에 남긴다.
  let drag=null;
  dialog.onpointerdown=e=>{
    const u=e.target.closest('[data-u]')?.dataset.u;
    if(!u||busy||pending||e.button!==0||!e.isPrimary)return;
    drag={u,last:u,started:false};
    dialog.setPointerCapture(e.pointerId);
  };
  dialog.onpointermove=e=>{
    if(!drag||!e.isPrimary||tool)return;
    const u=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-u]')?.dataset.u;
    if(!u||u===drag.last)return;
    if(!drag.started) {
      const step=id==='fire'&&steps[guide];
      if(step?.[2]||(!wire&&!nodes[slot(part(drag.u))]?.charge))return;
      if(drag.u!==wire)tap(drag.u);
      drag.started=true;
    }
    if(wire)tap(u);
    drag.last=u;
    render();
  };
  dialog.onpointerup=e=>{
    if(!drag||!e.isPrimary)return;
    if(!drag.started){note='';tap(drag.u);render();}
    drag=null;
  };
  dialog.onpointercancel=()=>{drag=null;};
  dialog.onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn||btn.disabled||pending) return;
    const {tab:k,u,part:p,act,side,book}=btn.dataset;
    if(act==='close') return dialog.close();
    if(busy) return;
    note='';
    if(k) {
      if(wire){note='먼저 발현까지 잇거나 경로를 지우세요.';}
      else {tab=k==='gear'?k:'board'; if(tab==='board')id=k;tool='';}
    }
    if(side) {
      const options=[null,...meta.equip.filter(k=>equip[k]?.side===side)];
      gear[side]=options[(options.indexOf(gear[side])+1)%options.length];
    }
    if(book) {
      if(order.includes(book))order.splice(order.indexOf(book),1);
      else if(order.length<meta.maxSpells)order.push(book);
    }
    if(act==='manual')guide=-1;
    if(act==='reset') {
      delete w.routes[id];wire=tool='';
      if(guide>=0&&id==='fire') guide=part(c)==='c'?(part(d)==='j'?2:1):0;
      if(order.includes(id))order.splice(order.indexOf(id),1);
    }
    if(p) {
      if(wire)note='발현까지 잇거나 경로를 지운 뒤 룬을 바꾸세요.';
      else {tool=tool===p?'':p; guide=-1;}
    }
    if(u)tap(u);
    if(act==='try')return test();
    if(act==='save'&&!issue()) {
      pending=true;
      send({cmd:'weave',weave:w,gear,order});
    }
    render();
  };
  dialog.onclose=()=>{cancelAnimationFrame(frame);dialog.onclick=dialog.onpointerdown=dialog.onpointermove=dialog.onpointerup=dialog.onpointercancel=null;};
  prepareField(wizard);
  render();dialog.showModal();
  return m=>{
    if(!pending||!dialog.open)return;
    pending=false;
    if(m.weave?.board===w.board && Object.keys(m.weave.routes).length===Object.keys(w.routes).length &&
       Object.keys(w.routes).every(k=>key(m.weave,k)===key(w,k)) &&
       sides.every((s,i)=>m.load.equip[s]===gear[s]&&m.load.spells[s]===(order[i]??null))) dialog.close();
    else {note='저장하지 못했어요. 장비와 경로를 확인하세요.';render();}
  };
}
