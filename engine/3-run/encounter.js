// 자유 여정의 한 전투. 일정이나 의뢰를 수락하지 않고 장착·격자·AI·저장을 그대로 쓴다.
import { round } from '../0-base/math.js';
import { emit } from '../0-base/events.js';
import { collide } from '../1-world/actors.js';
import { isEnemy, liveTownsfolk, spawnUnit } from '../2-rules/units.js';
import { addGold } from './meta.js';
import { startRun, toMap } from './mission.js';
import { newWorld, setPhase } from './night.js';
import { encounterEnd } from './roam.js';
import { hurtVillage } from './villages.js';

export function beginEncounter(G, spec) {
  const S = G.meta.prog, R = S.roam, C = G.C, q = C.PROG.REQUESTS[spec.id];
  if (!q || G.run || G.saved || !spec.enemies?.length || spec.enemies.some(e => !C.ENEMIES[e.kind])) return;
  const v = S.villages[S.at], villagers = spec.defense
    ? Math.max(1, C.PROG.FOLK + (v?.grown.folk || 0) - (v?.damage.folk || 0)) : 0;
  R.battle = spec;
  startRun(G, { id:q.id, name:spec.name, lv:q.power, days:1, villagers, boar:false, reward:0, goal:q.goal });
  G.run.mode = spec.defense ? 'defense' : 'offense';
  G.run.hp = R.hp == null ? null : Math.max(1,R.hp);
  G.run.before = villagers;
  newWorld(G, spec.defense ? 'village' : 'den', false, spec.defense ? null : spec);
  if (R.mana != null) G.wiz.mana = Math.max(0, Math.min(R.mana, G.wiz.maxMana));
  G.dirty.meta = G.saveDirty = true;
  if (spec.defense && v && v.trust >= C.PROG.DEPLOY_TRUST) setPhase(G, 'deploy');
  else launchEncounter(G);
}

// 주민의 출발 지점을 정한 뒤에만 적을 세운다.
export function launchEncounter(G) {
  const spec = G.meta.prog.roam.battle;
  for (const enemy of spec.enemies) {
    const a = spawnUnit(G, enemy.kind, enemy.x, enemy.z, enemy.hp, true);
    a.maxhp = Math.max(a.hp, enemy.maxhp ?? enemy.hp ?? a.maxhp);
    if (enemy.boss) a.boss = true;
    if (spec.ambush) a.slow = a.atkCd = spec.advantage ?? G.C.RULES.night.first_wave;
    collide(G.grid,a);
  }
  setPhase(G,'fight');
}

export function retreat(G) {
  if (G.run && ['fight','deploy'].includes(G.run.phase) && G.meta.prog.roam?.battle && !G.player.dead) finishEncounter(G,'retreat');
}

export function finishEncounter(G,result) {
  const S = G.meta.prog, R = S.roam;
  const survivors = G.run.phase === 'deploy' ? R.battle.enemies :
    G.A.list.filter(a => isEnemy(a) && !a.dead).map(a => ({
      kind:a.kind, x:round(a.x), z:round(a.z), hp:round(a.hp), maxhp:round(a.maxhp), boss:!!a.boss
    }));
  // 동시 처치도 위협은 사라졌다. 빈 생존자 목록으로 재입장하지 않는다.
  if (!survivors.length) result = 'win';
  R.hp = Math.max(1,round(G.player.hp));
  R.mana = round(G.wiz.mana);
  if (R.battle.defense) {
    const lost = G.run.before - liveTownsfolk(G);
    if (lost > 0) hurtVillage(S.villages,S.at,'folk',lost);
  }
  addGold(G.meta,G.score.gold);
  toMap(G);
  G.saved = null; G.runDirty = false; G.savedOut = 'clear';
  G.dirty.meta = G.saveDirty = true;
  emit(G.E,'run_end',{win:result === 'win'});
  encounterEnd(G,result,survivors);
}
