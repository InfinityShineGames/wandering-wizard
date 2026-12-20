import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solve } from '../shared/weave.js';
import { DATA, rig } from './rig.mjs';
import { createGame } from '../engine/3-run/game.js';
import { useSlot, impact } from '../engine/2-rules/spells.js';
import { spawnUnit } from '../engine/2-rules/units.js';
import { stepBalls } from '../engine/1-world/missiles.js';
import { exercise, trace, trial } from '../view/lesson/course.js';

const lesson = DATA.spells.lesson;
for (const [source, lens] of ['gj', 'hk']) {
  test('마탑 첫 수업 · 빈칸에서 출발해 한 발 명중, 저장 후 첫 전투 장착 · ' + source, () => {
    const g = createGame(DATA);
    g.command({cmd:'new_game',confirm:true,training:true});
    const moves = [];
    for (const [key, selected] of [[source,false],[lens,false],[source,false],[lens,true],[lens,false],['*',true]]) {
      assert.ok(exercise(moves,selected,false)[0].includes(key));
      if (moves.length < 2 || selected) moves.push(key);
    }
    const circuit = trace(moves);
    assert.ok(trial(circuit).hit);
    const result = trial(circuit).result;
    assert.equal(result.landings.length, 1);
    assert.equal(result.landings[0].burn, 0);
    assert.equal(Math.round(100 * result.landings[0].v ** 2), solve(circuit).dmg);
    for (let n=0;n<4;n++) {
      const circuit = trace(moves.slice(0,n));
      assert.equal(trial(circuit).hit,false);
      g.command({cmd:'inscribe',circuit});
      g.command({cmd:'accept',id:'tut_oak'});
      assert.equal(g.state.run,null);
      assert.equal(g.full().meta.lesson.stage,'tower');
    }
    const resume = meta => createGame(DATA,{meta:structuredClone(meta)});
    const again = resume(g.state.meta);
    again.command({cmd:'inscribe',circuit});
    again.command({cmd:'inscribe',circuit:trace(['g','j',true,true])});
    const learned = resume(again.state.meta);
    assert.deepEqual(learned.full().meta.lesson.circuit,circuit);
    assert.ok(learned.full().meta.books[lesson.spell]);
    learned.command({cmd:'accept',id:'tut_oak'});
    assert.equal(learned.state.board.slots[lesson.side],lesson.spell);
    assert.ok(!learned.state.board.order.includes('fire'));
  });
}
test('공기탄은 첫 접촉에서 사라지며 주변 대상과 지형에 폭발을 일으키지 않는다', () => {
  const G = rig({slots:{n:lesson.spell}}), R = G.C.RULES;
  const first = spawnUnit(G,'wolf',25,22,500,true);
  const behind = spawnUnit(G,'wolf',26,22,500,true);
  const mana = G.wiz.mana;
  useSlot(G,{x:32,z:22},true,0);
  assert.equal(mana-G.wiz.mana,solve(DATA.spells.spells[lesson.spell].circuit).cost);
  assert.ok(G.M.balls[0].P.direct);
  stepBalls(G.M,G.grid,G.A,G.player,1,R.missiles.ball,R.world.trees.height,(...args)=>impact(G,...args));
  assert.equal(G.M.balls.length,0);
  assert.equal(first.hp,485);
  assert.ok(!first.st?.burn);
  assert.equal(behind.hp,500);
});
test('기존 여정은 수업을 강제하지 않는다',()=>{
  const g=createGame(DATA,{meta:{gold:56}});
  g.command({cmd:'accept',id:'tut_oak'});
  assert.ok(g.state.run);
  assert.ok(!g.state.board.order.includes(lesson.spell));
});

const pulse={sources:'g',links:{g:'j',j:'*'}};
const second={sources:'h',links:{h:'k',k:'*'}};
const fire={sources:'gh',links:{...pulse.links,...second.links}};
const board='......kc.gj.';
const gear={n:null,e:null,s:null,w:'oakstaff'};
function range(id,route,x,layout=board) {
  const G=rig({slots:{n:id}});
  G.board.weave={board:layout,routes:{[id]:route}};
  const first=spawnUnit(G,'wolf',x,22,500,true);
  const next=spawnUnit(G,'wolf',x,22.85,500,true);
  const before=G.wiz.mana;
  useSlot(G,{x:32,z:22},true,0);
  const b=G.M.balls[0], R=G.C.RULES;
  assert.ok(b);
  const {pace,wait}=b;
  stepBalls(G.M,G.grid,G.A,G.player,2,R.missiles.ball,R.world.trees.height,(...args)=>impact(G,...args));
  assert.equal(G.M.balls.length,0);
  return {hit:500-first.hp,other:500-next.hp,rad:b.P.r,cost:before-G.wiz.mana,pace,wait};
}
test('같은 공기탄, 같은 배치에서 경로만 바꾸면 실제 속도와 체력 감소량이 달라진다',()=>{
  const a=range('pulse',pulse,27), b=range('pulse',second,27);
  assert.deepEqual([a.hit,b.hit],[15,59]);
  assert.notEqual(a.pace,b.pace);
  assert.equal(a.other+b.other,0);
  assert.equal(a.cost,b.cost);
});
test('같은 화염구도 접촉 거리와 장비 룬이 발화와 반경을 바꾼다',()=>{
  const close=range('fire',fire,23.6), far=range('fire',fire,27);
  const staff=range('fire',fire,27,board.replace('j','d'));
  assert.ok(close.hit>0 && !close.other && !close.rad);
  assert.ok(far.other>0 && staff.other>0);
  assert.notEqual(far.rad,staff.rad);
  assert.notEqual(far.hit,staff.hit);
  assert.notEqual(far.wait,staff.wait);
  assert.equal(far.cost,2*range('pulse',pulse,27).cost);
});
test('몸과 장비에 두 식을 공유하고, 잘못된 장비·중복·순환·위조 결과·전투 중 교체를 거부한다',()=>{
  const game=createGame(DATA);
  game.command({cmd:'new_game',confirm:true,training:true});
  game.command({cmd:'inscribe',circuit:trace(['g','j','j','*'])});
  game.command({cmd:'accept',id:'tut_oak'});
  const order=['pulse','fire'];
  const apply=(board,route=fire,equip=gear)=>game.command({cmd:'weave',order,gear:equip,weave:{board,routes:{pulse,fire:route}}});
  const before=structuredClone(game.state.meta);
  for(const [s,p,e] of [[board,pulse],[board,{...fire,links:{...fire.links,j:'g'}}],
    [board,{...fire,sources:'ggh'}],[board.replace('j','d'),fire,{...gear,w:null}],
    [board,fire,{...gear,w:'emberstaff'}],[board.replace('j','g')],['a.....kc.gj.']]){
    apply(s,p,e);
    assert.deepEqual(game.state.meta,before);
    assert.deepEqual(game.state.board.order,['pulse']);
  }
  const layout='......k.c'+'g.j', route={sources:'ig',links:{...pulse.links,i:'l',l:'*'}};
  apply(layout,route,{...gear,w:null});
  assert.deepEqual(game.state.meta,before);
  apply(layout,{...route,dmg:99999,cost:0});
  assert.deepEqual(game.state.meta.weave.routes.fire,route);
  assert.equal(game.full().board.stats.fire.dmg,solve({...route,board:layout}).dmg);
  assert.deepEqual(game.state.board.order,order);
  const loaded=createGame(DATA,{meta:structuredClone(game.state.meta),run:structuredClone(game.takeRunSave().save)});
  loaded.command({cmd:'resume'});
  assert.deepEqual(loaded.state.board.weave,game.state.meta.weave);
  for(let i=0;i<4;i++)game.command({cmd:'next_slot'});
  assert.equal(game.state.run.phase,'fight');
  apply(board);
  assert.equal(game.state.board.weave.board,layout);
});
