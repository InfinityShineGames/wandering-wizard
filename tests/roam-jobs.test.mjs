// 자유 여정 의뢰의 실제 선택 경로와 보상을 검사한다.
// 시작 시점에 지역과 의뢰를 열고, 전투만 적 처치 명령으로 단축한다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from './rig.mjs';
import { createGame } from '../engine/3-run/game.js';

import { routes } from '../tools/roam-routes.mjs';

const { jobs, nodes } = DATA.requests.roam;
test('수첩에 있는 모든 의뢰에 완료 경로가 있다', () => {
  const covered = routes.flatMap(([,initial,,found=[]]) => [...initial,...found]);
  assert.deepEqual(covered.sort(),Object.keys(jobs).sort());
});

for (const [place,initial,path,found=[]] of routes) {
  const expected = [...initial,...found];
  test('자유 여정에서 완료 보고 · '+expected.map(id=>jobs[id].name).join(', '), () => {
    const g = createGame(DATA,{seed:4,meta:{gold:450}});
    const G = g.state, S = G.meta.prog;
    S.tut=1;
    S.at=place;
    for (const v of Object.values(S.villages)) v.trust=30;
    g.command({cmd:'debug',op:'rep',fame:95,infamy:50});
    g.command({cmd:'visit'});
    const send = (op,id) => g.command({cmd:'roam',op,id});
    for (const id of initial) send('take',id);
    const R = S.roam;
    assert.deepEqual(Object.keys(R.jobs).sort(),[...initial].sort());
    for (const step of path.split(' ')) {
      if (step.startsWith('travel:')) {
        const to = step.slice(7);
        g.command({cmd:'travel',to});
        assert.equal(S.at,to);
      } else if (step==='explore') {
        send('explore');
        assert.equal(R.node,DATA.requests.roam.starts[S.at]);
      } else {
        const action = nodes[R.node]?.choices.find(a=>a.id===step);
        assert.ok(action,R.node+' / '+step);
        const key='choice:'+R.node+':'+step;
        const previous=R.facts[key]||0;
        send('choice',step);
        assert.equal(R.facts[key],previous+1,key);
        if (action.fight) {
          assert.equal(R.battle.key,action.fight);
          g.command({cmd:'debug',op:'kill_enemies'});
          g.tick();
          assert.equal(R.facts['won:'+action.fight],1);
        }
      }
    }
    assert.equal(R.node,undefined);
    assert.deepEqual(Object.keys(R.jobs).sort(),[...expected].sort());
    const before=G.meta.gold;
    for (const id of expected) {
      send('turn',id);
      assert.equal(R.done[id],1,id);
      assert.equal(R.jobs[id],undefined,id);
    }
    assert.equal(G.meta.gold,before+expected.reduce((sum,id)=>sum+jobs[id].reward,0));
  });
}
