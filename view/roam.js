// 방랑 수첩. 메뉴는 세계 상태의 투영이고 수락·지급·시간 처리는 두 엔진이 검증한다.
import { landscape } from './landscape.js';

const esc = s => String(s ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const entries = obj => Object.entries(obj || {});
const join = list => list.filter(Boolean).map(esc).join(' · ');
const action = (op,id,name,note='',off=false) => `<button data-op="${op}" data-id="${esc(id)}" ${off?'disabled':''}><b>${esc(name)}</b>${note?`<small>${esc(note)}</small>`:''}</button>`;

export function roamBook({data:D, places, requests, actions, meta, clock, send, outing, travel}) {
  const $ = id => document.getElementById(id);
  const panel = $('roam'), body = $('roam-body');
  const lobby = () => meta().lobby;
  const state = () => lobby().roam || {};
  const active = () => !!(D && lobby().tut && !meta().saved);
  const node = () => D.nodes[state().node];
  const item = id => D.items[id]?.name || id;
  const items = counts => entries(counts).map(([id,n])=>item(id)+' ×'+n).join(', ');
  const affordable = counts => entries(counts).every(([id,n])=>(state().bag?.[id]||0)>=n);
  const latest = () => state().history?.at(-1) || '';
  let page = 'jobs', drop = '', wasNode, wasThreat, init = false;
  function completed(id,j) {
    return (state().done?.[id] || lobby().req.done[id]) && (!j.repeat || (j.until && state().facts?.[j.until]));
  }
  function available() {
    const L = lobby(), r = state();
    return entries(D.jobs).filter(([id,j])=>j.place===L.at && !r.jobs?.[id] &&
      !completed(id,j) && (!j.require || r.facts?.[j.require]) &&
      (!requests[id] || j.localAccess || L.here.includes(id)));
  }
  function status() {
    const r = state(), v = lobby().villages[lobby().at];
    return join([r.hp!=null && '체력 '+Math.ceil(r.hp),r.mana!=null && '마나 '+Math.floor(r.mana),
      v && '신뢰 '+v.trust, v && '예산 '+v.budget]);
  }
  function jobCard(id,j,current) {
    const L = lobby(), r = state(), a = r.jobs?.[id], place = j.turn || j.place;
    const count = j.count || 1;
    const progress = key => Math.max(0,(r.facts?.[key]||0)-(a?.base?.[key]||0));
    const events = [...(j.any || []), ...(j.event ? [j.event] : [])];
    const n = Math.max(0,...events.map(progress));
    const ready = (!j.event || progress(j.event)>=count) && (!j.any || j.any.some(k=>progress(k)>=count)) && affordable(j.need);
    const lines = entries(j.need).map(([key,qty])=>item(key)+' '+(r.bag?.[key]||0)+' / '+qty);
    if (events.length) lines.push('진행 '+Math.min(count,n)+' / '+count);
    const timing = current ? a.deadline + '일 밤까지' : j.days+'일간';
    let options = action('take',id,'수락');
    if (current) {
      options = drop===id ? action('drop',id,'포기 확정')+action('cancel','','돌아가기') :
        action('ask',id,'포기') + (place===L.at ? action('turn',id, ready?(j.need?'납품하기':'완료 보고'):'진행 중','',!ready) :
        action('travel',place,'지도 보기','',!L.open.includes(place)));
    }
    return `<article><small>${join([places[place]?.name,timing,j.reward+' 금화'])}</small><h3>${esc(j.name)}</h3>
      <p>${esc(j.desc)}</p><footer><strong>${join(lines)}</strong>${options}</footer></article>`;
  }
  function jobs() {
    const here = available(), mine = entries(state().jobs).filter(([id])=>D.jobs[id]);
    return `<h4>맡은 일 · ${mine.length}</h4>${mine.map(([id])=>jobCard(id,D.jobs[id],true)).join('') || '<p>아직 맡은 일이 없어요. 자유롭게 탐색해 보세요.</p>'}
      <h4>이곳의 부탁 · ${here.length}</h4>${here.map(([id,j])=>jobCard(id,j,false)).join('') || '<p>새로운 의뢰가 없어요. 다른 마을이나 샛길을 살펴보세요.</p>'}`;
  }
  function path(n) {
    const r = state(), L = lobby(), facts = r.facts || {};
    const exit = n.choices.some(c=>c.next==='return' && !c.place && !c.require && !c.unless && !c.once && !c.need && !c.cost && !c.span && !c.fight && !c.event);
    const line = (n.variants || []).filter(v=>facts[v.require] && (!v.unless || !facts[v.unless])).at(-1)?.text || n.text;
    return `<p class="roam-story">${esc(line)}</p><div class="roam-options">` + n.choices.map(c=>{
      if ((c.require && !facts[c.require]) || (c.unless && facts[c.unless]) ||
        (c.once && facts['choice:'+r.node+':'+c.id]) || (c.fight && facts['won:'+c.fight])) return '';
      const locked = c.place && !L.open.includes(c.place);
      const taken = c.offer && (r.jobs?.[c.offer]?'수락함':completed(c.offer,D.jobs[c.offer])?'완료함':'');
      const off = (taken && c.next===r.node) || locked || !affordable(c.need) || meta().gold < (c.cost||0);
      const info = [locked && '미개방',c.ambush?'기습':c.fight?'전투':'',c.span && c.span+'칸',c.cost && c.cost+' 금화',
        items(c.need),c.give && '+'+items(c.give),c.offer && (taken || '의뢰')].filter(Boolean).join(' · ');
      return action('choice',c.id,c.name,info,off);
    }).join('') + '</div>'+(exit?'':action('return','','탐색 마치기'));
  }
  function day() {
    const L = lobby(), v = L.villages[L.at];
    const list = actions.filter(a=> {
      const permission = D.outings?.[a.id];
      return permission==='*' || permission===L.at || (permission==='village' && v);
    });
    return `<div class="roam-options">${action('explore','','주변 탐색',D.nodes[D.starts[L.at]]?.name)}
      ${action('wait','','시간 보내기','1칸')}</div><h4>오늘 할 일</h4>` +
      list.map(a=>{
        const gate = /^trust\s*>=\s*(\d+)$/.exec(a.cond);
        const gold = a.cost?.gold || 0, budget = a.cost?.budget || 0;
        const why = gate && (v?.trust||0)<+gate[1] ? '신뢰 '+gate[1]+' 필요' : gold>meta().gold ? '금화 부족' :
          budget>(v?.budget||0) ? '예산 부족' : '';
        return `<article><small>${join([a.span+'칸',gold&&gold+' 금화',budget&&'예산 '+budget,why])}</small>
          <h3>${esc(a.name)}</h3><p>${esc(a.desc)}</p><footer>
          ${a.field?action('auto',a.id,'자동','',why):''}${action('outing',a.id,a.field?'현장으로':'진행','',why)}</footer></article>`;
      }).join('');
  }
  function bag() {
    const r = state(), L = lobby();
    const carry = entries(r.bag).filter(([,n])=>n>0);
    const sell = entries(D.items).filter(([,o])=>o.place===L.at && Number.isFinite(o.price));
    return '<h4>소지품</h4>' + (carry.map(([id,n])=>`<article><footer><b>${esc(item(id))}</b><strong>× ${n}</strong></footer></article>`).join('') || '<p>가방이 비었어요. 주변을 탐색하거나 상인에게서 재료를 구할 수 있어요.</p>') +
      (sell.length?'<h4>이곳에서 구입</h4>':'') + sell.map(([id,o])=>`<article><footer><strong>${esc(o.name)}</strong>
      ${action('buy',id,'구입',o.price+' 금화',meta().gold<o.price)}</footer></article>`).join('');
  }
  function draw() {
    const r = state(), L = lobby(), n = node(), threat = r.threat;
    const title = threat ? threat.name : n?.name || places[L.at].name;
    $('roam-title').textContent = title;
    $('roam-clock').textContent = clock(L.clock)+' · '+meta().gold+' 금화';
    $('roam-stats').textContent = status();
    $('roam-note').textContent = latest();
    $('roam-tabs').hidden = !!(n || threat);
    for (const b of $('roam-tabs').children) b.setAttribute('aria-pressed',b.dataset.page===page);
    $('roam-image').innerHTML = landscape(threat?.scene || n?.scene || D.nodes[D.starts[L.at]]?.scene || 'village');
    if (threat) {
      body.innerHTML = `<p class="roam-story">${esc(places[threat.place]?.name)}에 적 ${threat.enemies.length}마리가 다가옵니다. 직접 맞서거나 마을에 방어를 맡기세요.</p>
       <div class="roam-options">${action('defend','','직접 방어')}${action('delegate','','주민에게 맡기기')}</div>`;
    } else if (n) body.innerHTML = path(n);
    else if (page==='jobs') body.innerHTML = jobs();
    else if (page==='day') body.innerHTML = day();
    else if (page==='bag') body.innerHTML = bag();
    else body.innerHTML = '<h4>최근 여정</h4>' + ((r.history || []).slice().reverse().map(x=>'<article>'+esc(x)+'</article>').join('') || '<p>새로운 여정이 기다리고 있어요.</p>');
  }
  function open(which='jobs') {
    if (!active()) return;
    page=which; drop=''; draw(); body.scrollTop=0;
    if (!panel.open) panel.showModal();
  }
  function close() { if (panel.open) panel.close(); }
  function update(display) {
    const L = lobby(), r = state();
    const enabled = display && active() && !r.battle;
    $('letter').classList.toggle('free',enabled);
    $('free-actions').hidden=!enabled;
    if (!enabled) { close(); wasNode=wasThreat=null; if (!L.tut) init=false; return; }
    if (!L.roam && !init && $('title-screen').hidden) { init = true; send({cmd:'roam',op:'open'}); }
    const busy = !!(r.node || r.threat);
    const f = r.forecast;
    $('subject').textContent = r.threat?.name || node()?.name || (f ? f.day+'일 밤 · '+f.name+' '+f.count+'마리' : places[L.at].facility || '자유 여행');
    $('summary').textContent = D.story?.rules.filter(e=>r.facts?.['story:'+e.id] && e.places.includes(L.at)).sort((a,b)=>(r.storyAt?.[a.id]?.day||0)-(r.storyAt?.[b.id]?.day||0)||(r.storyAt?.[a.id]?.slot||0)-(r.storyAt?.[b.id]?.slot||0)).at(-1)?.line || places[L.at].rumor || '갈 곳과 오늘 할 일을 직접 정하세요.';
    $('schedule').textContent = status() || '명성 '+L.rep.fame+' · 악명 '+L.rep.infamy;
    $('category').textContent = r.threat?'습격 경보':r.node?'탐색 중':'자유 여정';
    $('expires').textContent = '맡은 일 '+entries(r.jobs).length+' · 새 의뢰 '+available().length;
    $('roam-go').textContent = r.threat?'방어 준비':r.node?'탐색 계속':'주변 탐색';
    $('roam-day').hidden = $('roam-bag').hidden = busy;
    $('primary').textContent = '의뢰 수첩';
    $('primary').hidden = busy;
    $('travb').hidden = busy;
    $('facility').hidden = busy || !L.offers;
    $('shopb').hidden ||= busy;
    $('loadb').hidden = busy;
    $('journal-open').hidden = busy;
    $('cycle').hidden=true;
    $('story-lead').textContent='';
    if (busy && $('title-screen').hidden && (r.node!==wasNode || r.threat?.name!==wasThreat || !panel.open)) open();
    else if (!busy && (wasNode || wasThreat)) close();
    else if (panel.open) draw();
    wasNode=r.node; wasThreat=r.threat?.name;
  }
  $('roam-close').onclick=close;
  $('roam-go').onclick=()=>state().node || state().threat ? open() : send({cmd:'roam',op:'explore'});
  $('roam-day').onclick=()=>open('day');
  $('roam-bag').onclick=()=>open('bag');
  panel.onclick=e=>{
    const b=e.target.closest('button');
    if (!b || b.disabled) return;
    const {page:next,op,id}=b.dataset;
    if (next) return open(next);
    if (!op) return;
    if (op==='ask' || op==='cancel') { drop=id; draw(); return; }
    if (op==='travel') { close(); travel(id); return; }
    if (op==='outing' || op==='auto') { close(); outing(actions.find(a=>a.id===id),op==='auto'); return; }
    if (['defend','delegate','return','explore'].includes(op)) close();
    drop='';
    send({cmd:'roam',op,id});
  };
  return {active,open,close,update};
}
