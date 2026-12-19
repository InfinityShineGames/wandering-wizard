import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { journal, aftermath } from '../view/story.js';
import { createGame } from '../engine/3-run/game.js';
import { DATA } from './rig.mjs';
import { accept, finish } from './quest.mjs';

const story = JSON.parse(readFileSync(new URL('../data/story.json', import.meta.url)));
const spec = DATA.requests.roam.story;
test('도입과 예전 의뢰 후일담은 유지하되 다음 장이나 전역 결말을 지정하지 않는다', () => {
  assert.ok(DATA.places.places.some(p => p.id === story.origin && p.facility));
  assert.equal(story.chapters,undefined);
  assert.equal(story.ending,undefined);
  for (const q of DATA.requests.requests) {
    assert.ok(story.quests[q.id].lead);
    for (const e of q.ends) assert.equal(aftermath(story,q.id,e.result),story.quests[q.id][e.result]);
    for (const r of ['failed','abandoned']) assert.equal(aftermath(story,q.id,r),story[r]);
  }
});

function free(at='oak',day=3) {
  const g=createGame(DATA,{seed:5,meta:{gold:150}}), S=g.state.meta.prog;
  S.tut=1; S.at=at; S.clock={day,slot:0};
  g.command({cmd:'visit'});
  const act=(op,id)=>g.command({cmd:'roam',op,id});
  act('open');
  const r=S.roam;
  return {g,S,r,act,choice(...ids){
    for(const id of ids) {
      const mark='choice:'+r.node+':'+id, old=r.facts[mark]||0;
      act('choice',id);
      assert.equal(r.facts[mark],old+1,mark);
      if (g.state.run) { g.command({cmd:'debug',op:'kill_enemies'}); g.tick(); }
    }
  }, travel(to){
    if(r.threat) act('delegate');
    g.command({cmd:'travel',to}); assert.equal(S.at,to);
  }, explore(){ if(r.threat)act('delegate'); act('explore'); assert.ok(r.node); }};
}
const known=(w,k)=>!!w.r.facts['story:'+k];
const forecast=w=>w.g.full().meta.lobby.roam.forecast;

test('실제 첫 의뢰 종료 후 자유 여정을 열면 독립적인 네 초기 단서가 같이 나타난다',()=>{
  const g=createGame(DATA,{seed:5});
  g.command({cmd:'new_game',confirm:true});
  assert.ok(accept(g,'tut_oak'));
  finish(g); assert.equal(g.state.run.phase,'win');
  g.command({cmd:'to_map'});
  g.command({cmd:'roam',op:'open'});
  const L=g.full().meta.lobby;
  assert.equal(journal(spec,L).count,4);
  assert.deepEqual(journal(spec,L).signals.map(x=>x.id),['missing_cart','reed_signal','forge_order','supply_notice']);
  assert.equal(Object.keys(L.roam.jobs).length,0);
});

for(const order of [['bridge','school','mushroom'],['mushroom','bridge','school']]) {
  test('명성·의뢰 없이 단서 순서를 바꿔 북쪽 수레길을 발견 · '+order.join(' → '),()=>{
    const w=free();
    assert.equal(w.S.rep.fame,0);
    assert.ok(!w.S.places.open.frost);
    for(const at of order){
      w.travel(at); w.explore();
      if(at==='bridge') w.choice('askBell','back');
      if(at==='school') w.choice('study','back');
      if(at==='mushroom') w.choice('nest','manifest','back');
    }
    assert.ok(known(w,'north_route'));
    assert.ok(w.S.places.open.fog && w.S.places.open.frost);
    assert.equal(w.S.rep.fame,0);
    assert.deepEqual(w.r.jobs,{});
    w.travel('frost'); w.act('take','frost_king');
    assert.ok(w.r.jobs.frost_king);
    const restored=createGame(DATA,{meta:w.g.takeSave()});
    assert.deepEqual(restored.state.meta.prog.roam.storyAt,w.r.storyAt);
    assert.ok(restored.state.meta.prog.places.open.frost);
    assert.ok(journal(spec,restored.full().meta.lobby).groups.find(c=>c.id==='frost').signals.some(e=>e.id==='north_route'));
  });
}

test('시간이 흐르면 플레이어가 없어도 소식이 발생하며 구조 이후에는 새로 늦었다는 기록을 만들지 않는다',()=>{
  const late=free('market',4);
  for(let i=0;i<4;i++)late.act('wait');
  assert.ok(known(late,'late_cart'));
  assert.equal(late.r.storyAt.late_cart.day,5);
  for(let i=0;i<16;i++)late.act('wait');
  assert.ok(known(late,'late_signal') && late.S.places.open.fog);
  const recovered=free('oak',3);
  recovered.explore(); recovered.choice('wagon','lift','escort');
  recovered.travel('market');
  for(let i=0;i<12;i++)recovered.act('wait');
  assert.ok(known(recovered,'rescued'));
  assert.ok(!known(recovered,'late_cart'));
});

test('참나무의 탐색 결과를 갈대 파수대에 건네야 다음 습격의 실제 병력이 줄어든다',()=>{
  const w=free();
  w.explore(); w.choice('trail','watch','back');
  w.travel('reed');
  const base=forecast(w).count;
  assert.ok(known(w,'road_map') && !known(w,'road_warning'));
  w.explore(); w.choice('warn','back');
  assert.ok(known(w,'road_warning'));
  assert.equal(forecast(w).count,base-1);
  for(let i=0;i<16&&!w.r.threat;i++)w.act('wait');
  assert.equal(w.r.threat.enemies.length,base-1);
});

test('안개 곡물 거래의 결과가 실제 습격 병력을 늘리고, 시장에서 보급을 회복하면 되돌린다',()=>{
  const w=free('bridge');
  w.explore(); w.choice('askBell','back');
  w.travel('fog');
  const normal=forecast(w).count;
  w.explore(); w.choice('shadow','raid','break','back');
  assert.ok(known(w,'granary'));
  assert.equal(forecast(w).count,normal+1);
  w.travel('market');
  w.explore(); w.choice('ration','back');
  assert.ok(known(w,'ration'));
  w.travel('fog');
  assert.equal(forecast(w).count,normal);
});

test('늑대왕의 종이 멎어도 다른 미해결 클러스터는 끝나지 않는다',()=>{
  const w=free('bridge');
  w.explore(); w.choice('askBell','back');
  w.travel('school'); w.explore(); w.choice('study','back');
  w.travel('mushroom'); w.explore(); w.choice('nest','manifest','back');
  w.travel('frost'); w.explore(); w.choice('climb','king','back');
  assert.ok(known(w,'king'));
  assert.ok(!known(w,'rescued') && !known(w,'ration'));
  w.travel('oak'); w.explore(); w.choice('wagon','lift','escort');
  assert.ok(known(w,'rescued') && known(w,'king'));
  assert.equal(w.r.facts['story:king'],1);
});

test('기존 자유 여정 저장을 열면 과거 사실은 보존하고 현재 시각에서 소식을 재구성한다',()=>{
  const w=free();
  w.explore(); w.choice('trail','watch','back');
  const meta=w.g.takeSave();
  delete meta.prog.roam.storyAt;
  for (const key of Object.keys(meta.prog.roam.facts)) if(key.startsWith('story:')) delete meta.prog.roam.facts[key];
  const restored=createGame(DATA,{meta});
  assert.equal(restored.state.meta.prog.roam.facts.route,1);
  assert.equal(restored.state.meta.prog.roam.facts['story:road_map'],1);
  const at=structuredClone(restored.state.meta.prog.roam.storyAt);
  restored.command({cmd:'roam',op:'open'});
  assert.deepEqual(restored.state.meta.prog.roam.storyAt,at);
});

test('봉화의 답신은 시계 2칸 뒤에만 도착하고 대기 중 저장·복원되어도 같은 시각에 열린다',()=>{
  const w=free('bridge');
  w.explore(); w.choice('askBell','back');
  w.travel('fog'); w.explore(); w.choice('boss','answer');
  assert.ok(known(w,'beacon_lit'));
  assert.ok(!known(w,'relay') && !w.S.places.open.frost);
  const at=w.r.storyAt.beacon_lit;
  const restored=createGame(DATA,{meta:w.g.takeSave()});
  const S=restored.state.meta.prog;
  const act=op=>restored.command({cmd:'roam',op});
  for(let i=0;i<2;i++){
    if(S.roam.threat) act('delegate');
    act('wait');
    assert.equal(!!S.roam.facts['story:relay'],i===1);
  }
  const t=S.roam.storyAt.relay;
  assert.equal((t.day-at.day)*4+t.slot-at.slot,2);
  assert.ok(S.places.open.frost);
});

test('납품한 약재가 하루 뒤 도착해야 버섯 마을 치료소와 방어 변화가 생긴다',()=>{
  const w=free();
  w.explore(); w.choice('wagon','lift','promise','escort'); w.explore(); w.choice('meadow','pick','pick','back');
  if(w.r.threat) w.act('delegate');
  w.act('turn','moonflower');
  assert.ok(known(w,'medicine') && !known(w,'medicine_arrived'));
  w.travel('mushroom');
  while(!known(w,'medicine_arrived')){
    if(w.r.threat)w.act('delegate');
    w.act('wait');
  }
  const d=w.r.storyAt.medicine, a=w.r.storyAt.medicine_arrived;
  assert.equal((a.day-d.day)*4+a.slot-d.slot,4);
  const count=forecast(w)?.count;
  w.explore(); w.choice('aid','back');
  assert.ok(known(w,'aid'));
  assert.equal(forecast(w).count,count-1);
});
