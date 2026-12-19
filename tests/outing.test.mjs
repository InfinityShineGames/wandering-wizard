import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../engine/3-run/game.js';
import { DATA } from './rig.mjs';

function free(data = DATA, at = 'oak') {
  const game = createGame(data, {seed:5,meta:{gold:20}});
  const s = game.state.meta.prog;
  s.tut = 1;
  s.at = at;
  game.command({cmd:'visit'});
  game.command({cmd:'roam',op:'open'});
  return game;
}

test('수첩이 비어 있어도 목책을 짓고 실패나 재전송은 시간과 예산을 더 쓰지 않는다',()=>{
  const game=free(), g=game.state, s=g.meta.prog, v=s.villages[s.at], budget=v.budget;
  const id='fortify', site=44+88*31;
  const send=k=>game.command({cmd:'outing',id,at:0,work:[{k}]});
  send(0);
  assert.equal(s.clock.slot,0);
  assert.equal(v.budget,budget);
  send(site); send(site);
  const action=g.C.PROG.ACTIONS[id];
  assert.equal(s.clock.slot,1);
  assert.equal(v.budget,budget-action.cost.budget);
  assert.equal(v.built.length,action.field.line.length);
  assert.equal(v.grown.wall,1);
  assert.equal(g.grid.hgt[site],action.field.line.height);
  assert.equal(s.req.active,null);
  assert.equal(g.run,null);
});

test('다른 지역 시설과 신뢰 조건을 검증하고 탐색·습격 중에는 자유 행동을 거절한다',()=>{
  const game=free(), g=game.state, s=g.meta.prog, v=s.villages[s.at];
  for (const id of ['watch','forge','scout','raid','strike_root']) game.command({cmd:'outing',id});
  assert.equal(g.meta.gold,20);
  assert.equal(s.clock.slot,0);
  for (const k of ['node','threat','battle']) {
    s.roam[k]=k==='node'?'trail':{};
    game.command({cmd:'outing',id:'rest'});
    delete s.roam[k];
    assert.equal(s.clock.slot,0);
  }
  v.trust=10;
  game.command({cmd:'outing',id:'watch'});
  assert.equal(v.grown.watch,1);
  assert.equal(s.clock.slot,1);
});

test('마을 밖에서도 새 이름의 행동을 데이터로 열고 장착 마법을 연습하고 쉴 수 있다',()=>{
  const data=structuredClone(DATA);
  const a=structuredClone(data.actions.actions.find(a=>a.id==='train_self'));
  a.id='training_new';
  data.actions.actions.push(a);
  data.requests.roam.outings[a.id]='*';
  const game=free(data,'school'), g=game.state, s=g.meta.prog;
  const spell=Object.values(g.meta.load.spells).find(Boolean);
  game.command({cmd:'outing',id:a.id,work:[{hits:a.field.order}]});
  assert.equal(g.meta.mastery[spell],2);
  assert.equal(g.board,null);
  s.roam.hp=20; s.roam.mana=1;
  game.command({cmd:'outing',id:'rest'});
  assert.equal(s.roam.hp,undefined);
  assert.equal(s.roam.mana,undefined);
  assert.equal(s.clock.slot,2);
});
