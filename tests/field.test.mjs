import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stepAI } from '../engine/2-rules/ai.js';
import { spawnUnit } from '../engine/2-rules/units.js';
import { DATA, rig } from './rig.mjs';
import { createGame } from '../engine/3-run/game.js';
import { accept } from './quest.mjs';
import { blocked, dmgCol, cx, cz } from '../engine/1-world/grid.js';

const site = 44+88*31;
function begin(trust, data = DATA) {
  const g = createGame(data,{seed:5});
  const q = data.requests.requests.find(q=>q.tutorial);
  g.command({cmd:'visit'});
  const v = g.state.meta.prog.villages[q.place];
  v.trust = trust;
  accept(g,q.id);
  for (const id of q.opens) g.command({cmd:'assign',at:0,id});
  return {g,v,G:g.state};
}
function night(g) {
  for(let n=0;n<6 && g.state.run.phase==='plan';n++) g.command({cmd:'next_slot',prepare:true});
}
test('현장 작업 취소·재전송은 시간을 쓰지 않고, 확정한 목책은 밤의 파괴 가능한 지형이다',()=>{
  const {g,G,v} = begin(0);
  const step = k=>g.command({cmd:'next_slot',prepare:true,at:0,work:[{hits:[0,2,1]},{k}]});
  const spell = G.board.order[0], before=G.meta.mastery[spell] || 0;
  step(0);
  assert.equal(G.meta.prog.clock.slot,0);
  assert.equal(G.meta.mastery[spell] || 0,before);
  step(site); step(site);
  assert.equal(G.meta.prog.clock.slot,1);
  assert.equal(v.built.length,7);
  assert.equal(G.meta.mastery[spell],before+2);
  night(g);
  assert.equal(G.run.phase,'fight');
  for(let i=-3;i<=3;i++) assert.ok(blocked(G.grid,site+i));
  dmgCol(G.grid,G.E,site,1000);
  assert.ok(!blocked(G.grid,site));
});
test('데이터에 새 이름·길이를 넣으면 세로 배치되고 자동 활동은 기본 숙련만 준다',()=>{
  const d=structuredClone(DATA), a=structuredClone(d.actions.actions.find(a=>a.id==='fortify'));
  a.id='test_line'; a.field.line.length=3;
  d.actions.actions.push(a);
  d.requests.requests.find(q=>q.tutorial).opens=['train_self',a.id];
  const {g,G,v}=begin(0,d);
  const spell=G.board.order[0], before=G.meta.mastery[spell] || 0;
  g.command({cmd:'next_slot',work:[{},{k:site,vertical:true}]});
  assert.equal(G.meta.mastery[spell],before+1);
  assert.deepEqual(v.built.map(x=>x[0]),[site-88,site,site+88]);
});
test('신뢰 경계에서 전투 전 배치가 열리고 잘못된 묶음은 일부도 적용되지 않는다',()=>{
  for(const trust of [DATA.actions.deployTrust-1,DATA.actions.deployTrust]){
    const {g,G}=begin(trust);
    night(g);
    if(trust<DATA.actions.deployTrust){assert.equal(G.run.phase,'fight');continue;}
    assert.equal(G.run.phase,'deploy');
    const [a,b]=G.A.list.filter(a=>a.kind===G.C.TOWNSFOLK);
    const xy=[a.x,a.z], k=44+88*36;
    g.command({cmd:'deploy',moves:[{id:a.id,k},{id:b.id,k}]});
    assert.deepEqual([a.x,a.z],xy);
    assert.equal(G.run.phase,'deploy');
    g.command({cmd:'deploy',moves:[{id:a.id,k}]});
    assert.equal(G.run.phase,'fight');
    assert.deepEqual([a.x,a.z],[cx(k),cz(k)]);
  }
});

test('주민 지시와 이동을 함께 검증하고 배치하지 않은 주민에게도 지시한다',()=>{
  const {g,G}=begin(DATA.actions.deployTrust);
  night(g);
  const [a,b]=G.A.list.filter(a=>a.kind===G.C.TOWNSFOLK);
  const start=[a.x,a.z], moves=[{id:a.id,k:44+88*36}];
  for (const orders of [[{id:b.id,order:'missing'}],[{id:G.player.id,order:'assault'}],[{id:b.id,order:'evade'},{id:b.id,order:'assault'}]]) {
    g.command({cmd:'deploy',moves,orders});
    assert.equal(G.run.phase,'deploy');
    assert.deepEqual([a.x,a.z],start);
    assert.equal(b.directive,undefined);
  }
  g.command({cmd:'deploy',moves,orders:[{id:b.id,order:'evade'}]});
  assert.equal(b.directive,'evade');
  assert.equal(a.directive,undefined);
});

test('같은 적을 보고 공격 우선은 싸우고 도망 우선은 피한다',()=>{
  const G=rig();
  const a=spawnUnit(G,'villager',12,12,null,true), b=spawnUnit(G,'villager',12,13,null,true);
  spawnUnit(G,'wolf',15,12,null,true);
  a.think=b.think=0;
  a.directive='assault'; b.directive='evade';
  stepAI(G,1/60);
  assert.equal(a.state,'fight');
  assert.equal(b.state,'flee');
  assert.ok(a.dvx>0 && b.dvx<0);
});

test('밀집 대형은 첫 생존자에게 집결하며 그가 쓰러지면 다음 주민을 따른다',()=>{
  const G=rig();
  const [a,b,c]=[10,18,14].map(x=>spawnUnit(G,'villager',x,12,null,true));
  for(const e of [a,b,c]) e.directive='rally';
  stepAI(G,1/60);
  assert.ok(c.dvx<0);
  a.dead=true;
  stepAI(G,1/60);
  assert.ok(c.dvx>0);
});
