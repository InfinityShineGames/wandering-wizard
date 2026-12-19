import { test } from 'node:test';
import assert from 'node:assert/strict';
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
    assert.equal(Math.round(100 * result.landings[0].v ** 2), g.state.C.SPELLS[lesson.spell].stats(1).dmg);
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
    assert.ok(learned.state.board.order.includes('fire'));
  });
}
test('공기탄은 첫 접촉에서 사라지며 주변 대상과 지형에 폭발을 일으키지 않는다', () => {
  const G = rig({slots:{n:lesson.spell}}), R = G.C.RULES;
  const first = spawnUnit(G,'wolf',25,22,500,true);
  const behind = spawnUnit(G,'wolf',26,22,500,true);
  const mana = G.wiz.mana;
  useSlot(G,{x:32,z:22},true,0);
  assert.equal(mana-G.wiz.mana,G.C.SPELLS[lesson.spell].cost);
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
