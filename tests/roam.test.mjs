import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from './rig.mjs';
import { createGame } from '../engine/3-run/game.js';
import { accept, finish } from './quest.mjs';

function ready(data=DATA) {
  const g = createGame(data,{seed:5});
  g.command({cmd:'visit'});
  accept(g);
  assert.equal(finish(g),'win');
  g.command({cmd:'to_map'});
  g.command({cmd:'roam',op:'open'});
  return g;
}
const send = (g,op,id) => g.command({cmd:'roam',op,id});
function pick(g,...choices) {
  for (const id of choices) send(g,'choice',id);
}

test('튜토리얼 뒤 복수 의뢰를 맡고, 구조한 약초상의 수집품은 한 번만 지급한다',()=>{
  const g=ready(), s=g.state.meta.prog, r=s.roam;
  send(g,'take','home');
  send(g,'take','rescue');
  send(g,'take','moonflower');
  assert.deepEqual(Object.keys(r.jobs).sort(),['home','rescue']);
  assert.equal(g.state.run,null);
  send(g,'explore');
  pick(g,'wagon','lift','promise','walk','escort');
  assert.deepEqual(Object.keys(r.jobs).sort(),['escort','home','moonflower','rescue']);
  assert.equal(r.node,undefined);
  send(g,'turn','rescue');
  send(g,'explore');
  pick(g,'meadow','pick','back');
  send(g,'turn','moonflower');
  assert.equal(r.bag.moonflower,3);
  assert.ok(r.jobs.moonflower);
  send(g,'explore');
  pick(g,'meadow','pick','back');
  const before=g.state.meta.gold;
  send(g,'turn','moonflower');
  send(g,'turn','moonflower');
  send(g,'take','moonflower');
  assert.equal(r.bag.moonflower,1);
  assert.equal(r.done.moonflower,1);
  assert.equal(g.state.meta.gold,before+DATA.requests.roam.jobs.moonflower.reward);
  assert.equal(r.jobs.moonflower,undefined);
  assert.ok(r.jobs.home);
});

test('샛길과 저장 복원, 마을 간 이동 중에도 수첩을 유지하고 미발견·외부 선택은 거부한다',()=>{
  const g=ready();
  send(g,'take','rescue');
  send(g,'explore');
  const s=g.state.meta.prog, before=structuredClone(s);
  pick(g,'challenge','shortcut','pick');
  g.command({cmd:'travel',to:'reed'});
  assert.deepEqual(s,before);
  pick(g,'meadow');
  const save=g.takeSave();
  const h=createGame(DATA,{seed:5,meta:save});
  h.command({cmd:'visit'});
  const t=h.state.meta.prog;
  assert.equal(t.roam.node,'meadow');
  pick(h,'market');
  assert.equal(t.at,'market');
  assert.equal(t.roam.node,undefined);
  assert.ok(t.roam.jobs.rescue);
  const gold=h.state.meta.gold;
  send(h,'buy','moonflower');
  assert.equal(h.state.meta.gold,gold-DATA.requests.roam.items.moonflower.price);
  h.command({cmd:'travel',to:'reed'});
  assert.equal(t.at,'reed');
  assert.ok(t.roam.jobs.rescue);
  assert.equal(t.roam.facts['visit:market'],1);
  assert.equal(t.roam.facts['visit:reed'],1);
  send(h,'drop','rescue');
  assert.equal(t.roam.jobs.rescue,undefined);
});

test('의뢰 없이 굴에 침투하고 후퇴하면 적의 체력이 남고 처치한 보스는 되살아나지 않는다',()=>{
  const g=ready(), s=g.state.meta.prog, r=s.roam;
  send(g,'explore');
  pick(g,'trail','sneak','enter','challenge');
  assert.equal(g.state.run.phase,'fight');
  assert.deepEqual(r.jobs,{});
  const boss=g.state.A.list.find(a=>a.boss);
  boss.hp -= 7;
  const hp=boss.hp;
  g.command({cmd:'retreat'});
  assert.equal(r.node,'den');
  assert.equal(r.facts['boss:oak'],undefined);
  pick(g,'enter','challenge');
  assert.equal(g.state.A.list.find(a=>a.boss).hp,hp);
  g.command({cmd:'debug',op:'kill_enemies'});
  g.tick();
  assert.equal(g.state.run,null);
  assert.equal(r.facts['boss:oak'],1);
  assert.equal(r.node,'oakQuiet');
  pick(g,'back');
  send(g,'take','home');
  send(g,'turn','home');
  assert.equal(s.req.done.home,1);
  assert.equal(r.done.home,1);
  send(g,'explore');
  pick(g,'shortcut','enter','challenge');
  assert.equal(g.state.run,null);
  assert.equal(r.node,'den');
});

test('데이터로 더한 단기 의뢰는 다른 장기 의뢰를 남겨 두고 기한 경과 시 실패한다',()=>{
  const data=structuredClone(DATA);
  data.requests.roam.jobs.short={name:'하루 약속',place:'oak',event:'escort',days:1,reward:10};
  const g=ready(data), s=g.state.meta.prog, r=s.roam;
  send(g,'take','short');
  send(g,'take','rescue');
  send(g,'explore');
  pick(g,'meadow','pick','pick','pick','back');
  assert.equal(r.jobs.short,undefined);
  assert.ok(r.jobs.rescue);
  assert.ok(r.history.some(x=>x.includes('하루 약속 · 기한 만료')));
  assert.equal(r.done.short,undefined);
});

test('다른 마을에 배달할 물품은 한 번만 받고 지정한 장소에서만 납품한다',()=>{
  const g=ready(), s=g.state.meta.prog, r=s.roam;
  g.command({cmd:'travel',to:'bridge'});
  send(g,'take','dispatch');
  send(g,'explore');
  pick(g,'letter','letter','back');
  assert.equal(r.bag.letter,1);
  send(g,'turn','dispatch');
  assert.equal(r.bag.letter,1);
  assert.ok(r.jobs.dispatch);
  g.command({cmd:'travel',to:'school'});
  send(g,'turn','dispatch');
  assert.equal(r.bag.letter,0);
  assert.equal(r.done.dispatch,1);
});

test('이미 한 번 보상받은 사실만으로 반복 의뢰를 다시 정산할 수 없다',()=>{
  const data=structuredClone(DATA);
  data.requests.roam.jobs.ferry={name:'왕복',place:'oak',event:'visit:reed',repeat:true,days:5,reward:3};
  const g=ready(data), r=g.state.meta.prog.roam;
  function trip() {
    send(g,'explore');
    pick(g,'reed');
    g.command({cmd:'travel',to:'oak'});
  }
  trip();
  send(g,'take','ferry');
  send(g,'turn','ferry');
  assert.equal(r.done.ferry,1);
  send(g,'take','ferry');
  send(g,'turn','ferry');
  assert.equal(r.done.ferry,1);
  assert.equal(r.jobs.ferry.base['visit:reed'],1);
  trip();
  send(g,'turn','ferry');
  assert.equal(r.done.ferry,2);
});
