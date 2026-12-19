import test from 'node:test';
import assert from 'node:assert/strict';
import { hurt } from '../engine/2-rules/hit.js';
import { createGame } from '../engine/3-run/game.js';
import { DATA } from './rig.mjs';

function journey() {
  const game = createGame(DATA, { seed:5 }), S = game.state.meta.prog;
  S.at = 'oak'; S.tut = 1;
  game.command({cmd:'visit'});
  game.command({cmd:'roam',op:'open'});
  return game;
}

function choose(game, ...ids) {
  for (const id of ids) game.command({cmd:'roam',op:'choice',id});
}

test('탐색에서 굴에 침투하고 후퇴하면 지형과 적의 부상, 마법사의 체력과 마나가 이어진다', () => {
  const game = journey(), G = game.state, spec = DATA.requests.roam.encounters.oakBoss;
  game.command({cmd:'roam',op:'explore'});
  choose(game,'trail','watch','den','enter','ambush');
  assert.equal(G.run.phase,'fight');
  assert.equal(G.meta.prog.req.active,null);
  assert.equal(G.world.kind,'den');
  assert.deepEqual([G.player.x,G.player.z],spec.entry);
  const wall = spec.ruins[0], cell = 2 * (wall.a0 + 88 * wall.b0);
  assert.equal(G.grid.hgt[cell],wall.height);
  const boss = G.A.list.find(a => a.boss);
  assert.ok(boss.slow > 0 && boss.atkCd > 0);
  assert.equal(boss.maxhp,spec.enemies[0].hp);
  hurt(G,boss,15,G.player);
  hurt(G,G.player,9,boss);
  G.wiz.mana -= 30;
  const {hp} = G.player, {mana} = G.wiz;
  game.command({cmd:'retreat'});
  assert.equal(G.run,null);
  assert.equal(G.saved,null);
  assert.equal(G.meta.prog.roam.node,spec.retreat);
  assert.ok(boss.hp < boss.maxhp);
  choose(game,'enter','challenge');
  assert.equal(G.grid.hgt[cell],wall.height);
  assert.equal(G.player.hp,hp);
  assert.equal(G.wiz.mana,mana);
  const wounded = G.A.list.find(a => a.boss);
  assert.equal(wounded.hp,boss.hp);
  assert.equal(wounded.maxhp,boss.maxhp);
  assert.equal(wounded.slow,0);

  game.command({cmd:'to_map'});
  assert.ok(G.saved);
  game.command({cmd:'resume'});
  assert.equal(G.A.list.find(a => a.boss).hp,boss.hp);
  assert.equal(G.grid.hgt[cell],wall.height);
  const gold = G.meta.gold;
  game.command({cmd:'debug',op:'kill_enemies'});
  const loot = G.score.gold;
  game.tick();
  assert.equal(G.run,null);
  assert.equal(G.saved,null);
  assert.equal(G.meta.gold,gold+loot);
  const R = G.meta.prog.roam;
  assert.equal(R.node,spec.win);
  assert.equal(R.battle,undefined);
  assert.equal(R.wounds.oakBoss,undefined);
  assert.equal(R.facts[spec.event],1);
  assert.equal(R.facts['kill:'+boss.kind],1);
});

test('숲에서 쓰러져도 전투 저장을 닫고 살아남은 적을 기록한다', () => {
  const game = journey(), G = game.state;
  game.command({cmd:'roam',op:'explore'});
  choose(game,'trail','ambush');
  const enemies = G.A.list.filter(a => a.team === 'enemy');
  assert.equal(enemies.length,DATA.requests.roam.encounters.oakPack.enemies.length);
  hurt(G,G.player,G.player.hp,enemies[0]);
  game.tick();
  game.realTime(5);
  const R = G.meta.prog.roam;
  assert.equal(G.run,null);
  assert.equal(G.saved,null);
  assert.equal(R.hp,1);
  assert.equal(R.node,undefined);
  assert.equal(R.wounds.oakPack.length,enemies.length);
  assert.equal(R.facts['won:oakPack'],undefined);
});

test('습격 방어는 기존 마을에서 주민 배치를 먼저 하고 사상자를 한 번만 기록한다', () => {
  const game = journey(), G = game.state, S = G.meta.prog, v = S.villages.oak;
  const seq = G.world.seq, before = v.damage.folk || 0;
  v.trust = G.C.PROG.DEPLOY_TRUST;
  S.roam.threat = {...DATA.requests.roam.raids.find(q => q.place === 'oak')};
  game.command({cmd:'roam',op:'defend'});
  assert.equal(G.run.phase,'deploy');
  assert.equal(G.world.seq,seq);
  assert.equal(G.A.list.some(a => a.team === 'enemy'),false);
  game.command({cmd:'deploy',moves:[]});
  assert.equal(G.run.phase,'fight');
  const villager = G.A.list.find(a => a.ai === 'villager');
  hurt(G,villager,villager.hp,G.A.list.find(a => a.team === 'enemy'));
  game.command({cmd:'debug',op:'kill_enemies'});
  game.tick();
  assert.equal(v.damage.folk,before+1);
  assert.equal(S.roam.facts['guard:oak'],1);
  assert.equal(S.roam.threat,undefined);
  assert.equal(G.world.seq,seq);
  assert.equal(G.run,null);
});
