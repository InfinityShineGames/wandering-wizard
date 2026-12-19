// 개체 세우기 — 내용 데이터(enemies · allies)와 이번 판의 보정(G.unit: 마법사 최대 체력 · 마을 사람 체력 배율 · 밤의 적 체력 배율)으로 개체를 만든다.
// 수치는 data/rules.json의 wizard · units. 개체 데이터에 칸이 없으면 units.missing의 값(0이 적혀 있으면 0).
import { PI } from '../0-base/math.js';
import { emit } from '../0-base/events.js';
import { addActor, collide } from '../1-world/actors.js';
import { WM } from '../1-world/grid.js';
import { roll } from './content.js';

export const PLAYER = 'wizard';
export const isEnemy = (e) => e.team === 'enemy'; // 짐승 쪽(늑대 · 멧돼지 · 굴) — 쓰러뜨리면 금화
// 관계(PROGRESSION.md §8 ③-2 B): 편을 코드에 박지 않고 「누가 누구를 위협으로 보나」를 세계마다 고른다(G.world.sides).
//   wild: 짐승이 마을을 친다(지키기 의뢰 · 원흉 치기) — 마법사 · 동료 · 마을 사람(ally)과 짐승(enemy)이 서로 위협.
//   raze: 마법사가 마을을 친다(부수기 의뢰) — 마을 사람과 경비(town)가 마법사와 동료를 위협으로 본다. 마을 사람과 경비는 같은 판단을 쓴다.
// 틀: 관계표는 판단의 모양이라 코드에 둔다. 사건이 관계를 바꾸는 것(내 집을 태웠다)은 확장(§9.3).
const SIDES = {
  wild: { player: ['enemy'], ally: ['enemy'], enemy: ['player', 'ally'] },
  raze: { player: ['town'], ally: ['town'], town: ['player', 'ally'] },
};
/** a가 b를 위협으로 보나 */
export function hostile(G, a, b) { const S = SIDES[(G.world && G.world.sides) || 'wild'], L = a && b && S[a.team]; return !!(L && L.includes(b.team)); }
/** 마법사에게 맞서는 쪽인가(마법 효과 · 반응 · 유물이 걸리는 대상) */
export const foe = (G, e) => hostile(G, { team: 'player' }, e);
/** 사람인가(쓰러뜨리면 악명 — 짐승 · 굴은 아님) */
export const isPerson = (e) => e.team === 'ally' || e.team === 'town';
/** kind 개체를 (x,z)에 세운다. hp가 없으면 가득. instant면 바로 다 자란 채로(나타나는 중이 아님) */
export function spawnUnit(G, kind, x, z, hp, instant, side) {
  const R = G.rand, U = G.unit, C = G.C, RU = C.RULES.units, RW = C.RULES.wizard;
  const base = { face: R.next() * PI * 2, think: R.next() * RU.think0, r: RW.r, atkCd: 0, state: 'idle', tgt: null, path: null, pathT: 0, label: '', grow: instant ? 1 : 0,
    cornered: 0, calm: 0, wT: 0, wp: null, slow: 0, stun: 0, chg: 0, cool: 0, wind: 0 };
  let e;
  if (kind === PLAYER) e = addActor(G.A, kind, x, z, { ...base, team: 'player', maxhp: U.wizMaxHp, speed: RW.speed, castT: 0, dest: null });
  else {
    const D = C.ENEMIES[kind] || C.ALLIES[kind], team = side || (C.ENEMIES[kind] ? 'enemy' : 'ally'), town = D.ai === 'villager', T = RU.townsfolk;
    const o = { ...base, team, ai: D.ai, maxhp: D.hp * (town ? U.townMul : 1) * (team === 'enemy' ? U.enemyHpMul : 1),
      speed: D.speed * (team === 'enemy' ? roll(R, RU.enemy_speed) : 1), atk: D.atk, r: D.r, range: D.range, gold: D.gold, boss: !!D.boss, fixed: !!D.fixed };
    if (town) { o.courage = roll(R, T.courage); o.atk = roll(R, T.atk); o.walk = roll(R, T.walk); }
    e = addActor(G.A, kind, x, z, o);
  }
  e.hp = hp ?? e.maxhp;
  emit(G.E, 'spawn', { id: e.id, kind });
  return e;
}
/** 동료를 마법사 곁에 부른다 */
export function spawnAlly(G, kind) {
  // 틀: 마법사가 없으면(시험) 세계 가운데. 흩는 폭은 data/rules.json units.summon_spread
  const S = G.C.RULES.units.summon_spread, a = G.player || { x: WM / 2, z: WM / 2 }, R = G.rand, e = spawnUnit(G, kind, a.x + (R.next() - 0.5) * S, a.z + (R.next() - 0.5) * S);
  collide(G.grid, e); emit(G.E, 'summon', { id: e.id, x: e.x, z: e.z }); return e;
}
export function liveTownsfolk(G) { let n = 0; for (const e of G.A.list) if (!e.dead && e.ai === 'villager' && e.team === 'ally') n++; return n; }
