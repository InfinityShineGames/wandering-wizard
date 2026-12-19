// 조작 — 뷰가 보내는 조작 상태(control 메시지)를 걷기 · 시전 · 쿨타임 대기 · 대지 이어 쌓기 · 시간 배율로 바꾼다.
// 조작 상태: { aim: {x,z,k,wall}|null(가리킨 지점, 세계 좌표), mouse(마우스로 가리킴), press(누르는 중), first(지난번 이후 눌렀음),
//   down · downMode · downArmed: 누른 순간의 지점 · 방식 · 고른 마법(짧은 탭이 다음 처리 전에 끝나도 놓치지 않게), mode: 'cast'|'move', armed(고른 마법 — order의 번호, 없으면 -1), move: [x, y](키보드 방향), wait(대기를 누르는 중) }
// 「가만히 있으면 세계가 멈춘다」: 현실 시간으로 도는 부분(control)이 시간 배율(ts)을 정하고, host가 그만큼 틱을 민다.
import { S2 } from '../0-base/math.js';
import { enc, dec } from '../0-base/save.js';
import { emit } from '../0-base/events.js';
import { WM } from '../1-world/grid.js';
import { alive, los } from '../1-world/actors.js';
import { go } from '../1-world/path.js';
import { useSlot, endPress } from './spells.js';

const IDLE = { aim: null, mouse: false, press: false, first: false, down: null, mode: null, armed: -1, move: [0, 0], wait: false };
export function createControl() { return { ts: 0, moveT: 0, first: false, down: null, downMode: null, downArmed: -1, pressed: false, cur: { ...IDLE } }; }
export function resetControl(K) { K.ts = 0; K.first = false; K.down = null; K.pressed = false; K.cur = { ...IDLE }; }
export const timeScale = (K) => K.ts;
function pressAct(G, K, dt) {
  const c = K.cur, p = K.first ? (K.down || c.aim) : c.aim, pl = G.player, mode = K.first ? K.downMode : c.mode, armed = K.first ? K.downArmed : c.armed;
  if (!(c.press || K.first) || !p || !alive(pl)) return;
  if (mode === 'cast') { useSlot(G, p, K.first, armed); K.first = false; }
  else if (mode === 'move') {
    K.moveT -= dt;
    if (K.first || K.moveT <= 0) {
      const ok = !G.grid.blk[p.k] && p.x >= 0 && p.z >= 0 && p.x < WM && p.z < WM;
      if (ok) { pl.dest = { x: p.x, z: p.z }; pl.path = null; pl.pathT = 0; } else if (K.first) emit(G.E, 'notice', { id: 'cant_go' });
      K.moveT = 0.12; K.first = false; // 틀: 누르고 있으면 0.12초마다 목적지를 다시 잡는다(조작 장치의 주기)
    }
  }
}
/** 현실 시간 dt마다(시간이 멈춰도 돈다): 누름 · 시전 · 쿨타임 · 대기 · 시간 배율 */
export function control(G, ctl, dt) {
  const K = G.ctl, W = G.wiz, pl = G.player;
  if (ctl) {
    if (ctl.first) { K.first = true; K.down = ctl.down || ctl.aim; K.downMode = ctl.downMode || ctl.mode; K.downArmed = ctl.downArmed ?? ctl.armed; K.moveT = 0; W.castDone = false; }
    if (ctl.armed !== K.cur.armed) W.pend = null; // 다른 마법을 고르면 기다리던 시전은 버린다
    if (K.pressed && !ctl.press && !ctl.first) endPress(G);
    K.pressed = !!ctl.press; K.cur = { ...IDLE, ...ctl, first: false };
  }
  const c = K.cur;
  pressAct(G, K, dt); K.first = false;
  const key = !!(c.move && (c.move[0] || c.move[1])); if (key && pl) pl.dest = null;
  if (W.actionT > 0) W.actionT -= dt; if (W.castCd > 0) W.castCd -= dt;
  if (pl && pl.castT > 0) pl.castT -= Math.max(dt, 0.016); // 틀: 한 프레임(약 1/60초)보다 덜 줄지 않게
  if (W.pend && W.castCd <= 0) { const q = W.pend; W.pend = null; if (c.armed >= 0) useSlot(G, q, true, c.armed); }
  const flow = !alive(pl) || c.wait || W.actionT > 0 || key || (pl && pl.dest);
  const RC = G.C.RULES.control;
  K.ts += ((flow ? 1 : 0) - K.ts) * Math.min(1, dt * (flow ? RC.ts_up : RC.ts_down)); if (!flow && K.ts < RC.ts_stop) K.ts = 0;
}
/** 틱마다: 마법사 걷기(키보드 방향 · 누른 목적지)와 바라봄 */
export function stepPlayer(G, dt) {
  const pl = G.player, c = G.ctl.cur; if (!alive(pl)) return;
  let sx = c.move ? c.move[0] : 0, sy = c.move ? c.move[1] : 0; const L = Math.hypot(sx, sy);
  if (L > 0) { sx /= L; sy /= L; const wx = (sx - sy) * S2, wz = (-sx - sy) * S2; pl.dvx = wx * pl.speed; pl.dvz = wz * pl.speed; pl.mv = pl.speed; if (!c.mouse || c.armed < 0) pl.face = Math.atan2(wx, wz); }
  else if (pl.dest) {
    const dd = Math.hypot(pl.dest.x - pl.x, pl.dest.z - pl.z);
    if (dd < 0.12) pl.dest = null; // 틀(길 따라가기 장치): 0.12 m 안이면 닿음, 아래 몸 × 0.9 폭 보임 검사 · 0.6초는 길이 없을 때 포기하기까지
    else { go(G.path, G.grid, pl, pl.dest.x, pl.dest.z, pl.speed, dt); if (pl.path && !pl.path.length && !los(G.grid, pl.x, pl.z, pl.dest.x, pl.dest.z, pl.r * 0.9) && pl.pathT > 0.6) pl.dest = null; }
  }
  if (c.mouse && c.aim && c.armed >= 0 && pl.castT <= 0 && !pl.mv) pl.face = Math.atan2(c.aim.x - pl.x, c.aim.z - pl.z);
}
/** 저장: 조작 상태(시간 배율 · 누름 · 마지막 조작) — 복원한 판이 같은 조작에 같게 움직이게 */
export const saveControl = (K) => enc(K);
export const loadControl = (s) => dec(s);
