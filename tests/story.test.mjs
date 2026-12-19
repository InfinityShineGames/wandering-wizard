import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { journal, aftermath } from '../view/story.js';
import { createGame } from '../engine/3-run/game.js';
import { nowOf } from '../engine/3-run/worldclock.js';
import { DATA } from './rig.mjs';
import { accept, finish } from './quest.mjs';
import { driver } from './drive.mjs';

const story = JSON.parse(readFileSync(new URL('../data/story.json', import.meta.url)));
const quests = DATA.requests.requests;
test('도입부와 수첩은 실제 장소와 의뢰를 참조하고 모든 성공 결과에 후일담이 있다', () => {
  assert.ok(DATA.places.places.some(p => p.id === story.origin && p.facility));
  assert.equal(story.chapters[0].request, quests.find(q => q.tutorial).id);
  assert.equal(new Set(story.chapters.map(c => c.request)).size,story.chapters.length);
  for (const c of story.chapters) assert.ok(quests.some(q => q.id === c.request));
  for (const q of quests) {
    assert.ok(story.quests[q.id].lead);
    for (const e of q.ends) assert.ok(story.quests[q.id][e.result]);
    for (const r of ['failed','abandoned']) assert.equal(aftermath(story,q.id,r,{}),story[r]);
  }
});

test('첫 의뢰부터 마지막 장까지 명성 주입 없이 이동·수락·정산하고 저장을 다시 읽는다', () => {
  const g = createGame(DATA,{seed:5});
  g.command({cmd:'new_game',confirm:true});
  const G = g.state, S = G.meta.prog;
  function complete(id) {
    const q = quests.find(q => q.id === id);
    if (S.at !== q.place) g.command({cmd:'travel',to:q.place});
    assert.equal(accept(g,id)?.mi,id,JSON.stringify([id,S.at,S.rep,S.req.incoming]));
    if (q.ends.some(e => e.on === 'root')) {
      g.command({cmd:'assign',at:nowOf(G.C,S.clock),id:'strike_root'});
      g.command({cmd:'next_slot'});
      g.command({cmd:'debug',op:'kill_enemies'});
      driver(g).frames(5);
    } else finish(g);
    assert.equal(G.run.phase,'win',id);
    const line = aftermath(story,id,G.run.over.result,S.req.done);
    g.command({cmd:'to_map'});
    return line;
  }
  let last;
  for (const c of story.chapters) {
    assert.equal(journal(story,S.req.done).next,c);
    if (c.request === 'frost_king' && S.rep.fame < 60) complete('storm_trial');
    last = complete(c.request);
  }
  assert.ok(last.includes(story.ending));
  const restored = createGame(DATA,{meta:g.takeSave()});
  assert.equal(journal(story,restored.full().meta.lobby.req.done).next,undefined);
});
