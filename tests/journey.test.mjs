import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from './rig.mjs';
import { createGame } from '../engine/3-run/game.js';
import { driver } from './drive.mjs';
import { accept, finish } from './quest.mjs';
import { nowOf } from '../engine/3-run/worldclock.js';
import { build } from '../engine/2-rules/content.js';
import { itinerary } from '../view/atlas.js';

function ready(data = DATA) {
  const g = createGame(data, {seed:5,meta:{gold:300}});
  accept(g); assert.equal(finish(g),'win'); g.command({cmd:'to_map'});
  return g;
}

test('모든 의뢰 보상 경로를 실제 명령과 전투 결과로 정산한다', () => {
  const found = new Set();
  for (const q of DATA.requests.requests.filter(q => q.loot)) {
    const g = ready(), G = g.state, m = G.meta;
    m.prog.villages[q.place].trust = 30;
    g.command({cmd:'debug',op:'rep',fame:100,infamy:50});
    g.command({cmd:'travel',to:q.place});
    accept(g,q.id);
    assert.equal(G.run?.mi,q.id);
    const end = q.ends.find(e => e.result === q.loot[0].result);
    if (end.on === 'survive') finish(g);
    else {
      g.command({cmd:'assign',at:nowOf(G.C,m.prog.clock),id:end.on === 'root' ? 'strike_root' : 'raid'});
      g.command({cmd:'next_slot'});
      if (end.on === 'root') g.command({cmd:'debug',op:'kill_enemies'});
      else for (const n of q.targets) g.command({cmd:'debug',op:'break_house',n,blame:true});
      driver(g).frames(5);
    }
    assert.equal(G.run.over?.result,end.result,q.id);
    const gift = q.loot[0];
    if (gift.type === 'relic') {
      assert.ok(m.relics.includes(gift.key)); found.add(gift.key);
    } else if (gift.type === 'equip') assert.ok(m.equip.includes(gift.key));
    else assert.ok(m.pieces.some(p => p.key === gift.key));
  }
  assert.deepEqual(found,new Set(Object.keys(DATA.relics.relics)));
});

test('길 위 선택은 표시된 시간과 일치하고 이동 재전송으로 중복 지급되지 않는다', () => {
  const seen = new Set();
  for (const to of ready().full().meta.lobby.open.slice(1)) {
    const g = ready(), L = g.full().meta.lobby, e = L.encounters[to], G = g.state;
    if (!e) continue;
    seen.add(e.id);
    const eta = itinerary(L,to,G.C.PROG.REQUESTS,G.C.PROG.SLOTS.length,e.span);
    const before = structuredClone(G.meta);
    g.command({cmd:'travel',to,stop:'invalid'}); assert.deepEqual(G.meta,before);
    g.command({cmd:'travel',to,stop:e.id});
    assert.equal(nowOf(G.C,G.meta.prog.clock),eta.arrival);
    assert.equal(G.meta.gold,before.gold-e.price);
    const after = structuredClone(G.meta);
    g.command({cmd:'travel',to,stop:e.id}); assert.deepEqual(G.meta,after);
  }
  assert.equal(seen.size,DATA.progress.travel.events.length);
});

test('데이터만으로 다른 이름의 의뢰를 추가하고 세이브 후 재도전해도 첫 보상은 한 번', () => {
  const data = structuredClone(DATA);
  const q = {...data.requests.requests.find(x=>x.id==='home'),id:'other',repeat:1,loot:[{type:'gem',key:'well',result:'done'}]};
  data.requests.requests.push(q);
  let g = ready(data);
  for (let i=0;i<2;i++) {
    accept(g,q.id); assert.equal(finish(g),'win'); assert.equal(g.state.run.over.gifts.length,1-i);
    g.command({cmd:'to_map'});
    g = createGame(data,{meta:g.takeSave()});
    assert.equal(g.state.meta.pieces.length,1);
  }
  q.loot[0].key = 'missing'; assert.throws(()=>build(data),/없는 보상/);
});

test('유물 보관함은 장착 한도와 독립적이고 다음 전투에 장착한 유물만 적용한다',()=>{
  const collection = Object.keys(DATA.relics.relics), relics = collection.slice(0,DATA.relics.slots);
  const g = createGame(DATA,{meta:{collection,relics}}), key = collection.at(-1);
  g.command({cmd:'toggle_relic',key}); assert.ok(!relics.includes(key));
  g.command({cmd:'toggle_relic',key:relics[0]}); g.command({cmd:'toggle_relic',key});
  assert.ok(relics.includes(key)); accept(g); assert.deepEqual(g.state.relics.list,relics);
  assert.equal(g.state.meta.collection.length,collection.length);
});

test('마을 전용 일정은 다른 마을에서 거절되고 해당 마을에서는 실제 효과를 낸다',()=>{
  for (const [place,request,action,stat] of [['oak','home','inn',null],['reed','reed_wolves','reed_watch','watch'],['bridge','bridge_wolves','forge','wall'],['mushroom','mushroom_boars','drill','folk']]) {
    const g=ready(), G=g.state, s=G.meta.prog;
    g.command({cmd:'travel',to:place}); accept(g,request);
    const at=nowOf(G.C,s.clock);
    g.command({cmd:'assign',at,id:action==='inn'?'forge':'inn'});
    assert.equal(s.plan.cells[at]?.wiz ?? null,null);
    g.command({cmd:'assign',at,id:action}); g.command({cmd:'next_slot'});
    if (stat) assert.ok(s.villages[place].grown[stat]>0);
    else assert.ok(g.full().screen.prog.attacks.length);
  }
});

test('처음부터는 확인한 경우에만 의뢰와 영구 진행을 함께 초기화한다', () => {
  const g = createGame(DATA, {seed:5,meta:{gold:300}});
  accept(g);
  g.command({cmd:'to_map'});
  g.command({cmd:'new_game'});
  assert.ok(g.full().meta.saved);
  assert.equal(g.state.meta.gold,300);
  g.command({cmd:'new_game',confirm:true});
  assert.deepEqual(g.takeRunSave(),{clear:true});
  assert.deepEqual(g.takeSave(),JSON.parse(JSON.stringify(createGame(DATA).state.meta)));
  g.command({cmd:'resume'});
  assert.equal(g.full().screen.name,'map');
  assert.ok(accept(g));
});
