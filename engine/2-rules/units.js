// 개체 세우기 — 내용 데이터(enemies · allies)와 이번 판의 보정(G.unit: 마법사 최대 체력 · 마을 강화 · 밤의 적 체력 배율)으로 개체를 만든다.
import { PI } from '../0-base/math.js';
import { emit } from '../0-base/events.js';
import { addActor, collide } from '../1-world/actors.js';
import { WM } from '../1-world/grid.js';

export const PLAYER = 'wizard';
export const isEnemy = (e) => e.team === 'enemy';
/** kind 개체를 (x,z)에 세운다. hp가 없으면 가득. instant면 바로 다 자란 채로(나타나는 중이 아님) */
export function spawnUnit(G, kind, x, z, hp, instant) {
  const R = G.rand, U = G.unit, C = G.C;
  const base = { face: R.next() * PI * 2, think: R.next() * 0.3, r: 0.22, atkCd: 0, state: 'idle', tgt: null, path: null, pathT: 0, label: '', grow: instant ? 1 : 0,
    cornered: 0, calm: 0, wT: 0, wp: null, slow: 0, stun: 0, chg: 0, cool: 0, wind: 0 };
  let e;
  if (kind === PLAYER) e = addActor(G.A, kind, x, z, { ...base, team: 'player', maxhp: U.wizMaxHp, speed: 4, castT: 0, dest: null });
  else {
    const D = C.ENEMIES[kind] || C.ALLIES[kind], team = C.ENEMIES[kind] ? 'enemy' : 'ally', town = D.ai === 'villager';
    const o = { ...base, team, ai: D.ai, maxhp: D.hp * (town ? 1 + 0.15 * U.townLv : 1) * (team === 'enemy' ? U.enemyHpMul : 1),
      speed: (D.speed || 3) * (team === 'enemy' ? 0.92 + R.next() * 0.16 : 1), atk: D.atk || 10, r: D.r || 0.22, range: D.range || 0, gold: D.gold || 0, boss: !!D.boss, fixed: !!D.fixed };
    if (town) { o.courage = 0.1 + R.next() * 0.8; o.atk = 8 + R.next() * 6; o.walk = 1.1 + R.next() * 0.5; }
    e = addActor(G.A, kind, x, z, o);
  }
  e.hp = hp ?? e.maxhp;
  emit(G.E, 'spawn', { id: e.id, kind });
  return e;
}
/** 동료를 마법사 곁에 부른다 */
export function spawnAlly(G, kind) {
  const a = G.player || { x: WM / 2, z: WM / 2 }, R = G.rand, e = spawnUnit(G, kind, a.x + (R.next() - 0.5) * 1.5, a.z + (R.next() - 0.5) * 1.5);
  collide(G.grid, e); emit(G.E, 'summon', { id: e.id, x: e.x, z: e.z }); return e;
}
export function liveTownsfolk(G) { let n = 0; for (const e of G.A.list) if (!e.dead && e.ai === 'villager') n++; return n; }
