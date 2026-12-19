import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from './rig.mjs';
import { createGame } from '../engine/3-run/game.js';
import { refresh } from '../engine/3-run/progress.js';

function world(){
  const g=createGame(DATA,{seed:8});
  const s=g.state.meta.prog;
  s.tut=1; s.clock={day:3,slot:2};
  refresh(g.state.C,s);
  g.command({cmd:'visit'});
  g.command({cmd:'roam',op:'open'});
  return {g,s,r:s.roam,act:(op,id)=>g.command({cmd:'roam',op,id})};
}
test('이동에 걸친 밤에도 출발지의 피해와 하루 예산을 계산하고 수첩을 보존한다',()=>{
  const {g,s,r,act}=world();
  act('take','rescue');
  s.villages.oak.budget=0;
  g.command({cmd:'travel',to:'market'});
  assert.equal(s.at,'market');
  assert.ok(s.villages.oak.damage.folk>0);
  assert.ok(r.jobs.rescue);
  assert.ok(!r.threat);
  assert.equal(s.villages.oak.budget,0);
  act("wait");
  assert.equal(s.villages.oak.budget,20);
  assert.equal(r.facts['visit:market'],1);
});
test('습격을 맡기면 한 번만 처리하고 전투 여부를 고르기 전에는 이동과 일정을 막는다',()=>{
  const {g,s,r,act}=world();
  act('wait');
  assert.equal(r.threat.place,'oak');
  const before=structuredClone(s);
  g.command({cmd:'travel',to:'market'});
  g.command({cmd:'outing',id:'rest'});
  act('explore');act('wait');
  assert.deepEqual(s,before);
  act('delegate');
  assert.ok(!r.threat);
  const after=structuredClone(s);
  act('delegate');
  assert.deepEqual(s,after);
});
test('현지 습격의 날짜·병력·소멸은 지역별 탐색 기록을 따른다',()=>{
  const {g,r,act}=world();
  const next=()=>g.full().meta.lobby.roam.forecast;
  assert.equal(next().day,3);
  r.facts['delay:oak']=1;
  assert.equal(next().day,4);
  act('wait');
  assert.ok(!r.threat);
  r.facts['ambush:oak']=1;
  assert.equal(next().count,1);
  r.facts['boss:oak']=1;
  assert.equal(next(),null);
  for(let i=0;i<15;i++)act('wait');
  assert.ok(!r.threat);
  assert.ok(r.history.length>0);
});
