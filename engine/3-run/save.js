// 판 안 저장 — 저장 자리에서 엔진 데이터 전부를 모은다(docs/SAVE.md). 모듈마다 자기 데이터의 저장 · 복원 함수를 부르고, 여기서는 묶기만 한다.
//   저장의 모양: { v, engine, summary, state }. state의 안은 이 엔진만 읽는다.
import { saveRand, loadRand } from '../0-base/rand.js';
import { saveGrid, loadGrid } from '../1-world/grid.js';
import { saveActors, loadActors, actorRef } from '../1-world/actors.js';
import { saveMissiles, loadMissiles } from '../1-world/missiles.js';
import { savePath, loadPath } from '../1-world/path.js';
import { saveBoard, loadBoard } from '../2-rules/board.js';
import { saveRelics, loadRelics } from '../2-rules/relics.js';
import { saveScore, loadScore } from '../2-rules/score.js';
import { saveWiz, loadWiz } from '../2-rules/spells.js';
import { saveControl, loadControl } from '../2-rules/control.js';
import { saveLater, loadLater } from '../2-rules/status.js';
import { saveRun, loadRun } from './mission.js';
import { saveBlame, loadBlame } from '../2-rules/blame.js';

export const SAVE_V = 1;
export const SAVE_ENGINE = 'js';
/** 로비의 이어하기 버튼에 쓰는 요약 */
export const summaryOf = (run) => ({ mi: run.mi, name: run.M.name, day: run.day, days: run.M.days, mode: run.mode, phase: run.phase, wave: run.wave });
/** 저장할 값(판이 있을 때만 부른다) */
export function snapshot(G) {
  const ref = actorRef(G.A);
  return {
    v: SAVE_V, engine: SAVE_ENGINE, summary: summaryOf(G.run),
    state: {
      tick: G.tick, rand: saveRand(G.rand), world: { ...G.world }, runSerial: G.runSerial, wizDown: G.wizDown,
      grid: saveGrid(G.grid), actors: saveActors(G.A), missiles: saveMissiles(G.M, ref), path: savePath(G.path), player: G.player ? G.player.id : null,
      run: saveRun(G.run), board: saveBoard(G.board), relics: saveRelics(G.relics), score: saveScore(G.score), wiz: saveWiz(G.wiz), unit: { ...G.unit },
      ctl: saveControl(G.ctl), later: saveLater(G.later), timers: JSON.parse(JSON.stringify(G.timers)),
      blame: saveBlame(G.blame), prog: JSON.parse(JSON.stringify(G.meta.prog)), // 의뢰의 진행(세계 시계 · 마을 · 계획): 판 안 저장이 기준
    },
  };
}
// 새로 접속한 로비에는 저장된 마을의 지형과 주민만 가져온다. 전투 상태와 난수는 이어하기 때 복원한다.
export function previewVillage(G) {
  const s = G.saved?.state;
  if (s?.world?.kind !== 'village' || s.prog?.at !== G.meta.prog.at || !s.player) return;
  loadGrid(G.grid, s.grid);
  G.player = loadActors(G.A, s.actors)(s.player);
  G.world = { ...s.world }; G.unit = { ...s.unit };
  G.dirty.world = true;
}
/** 저장된 판을 엔진에 되살린다(로비에서만 부른다). 세계 · 판 · 화면을 통째로 다시 보내게 표시한다 */
export function restore(G, s) {
  const C = G.C;
  G.tick = s.tick; G.rand = loadRand(s.rand); G.world = { ...s.world }; G.runSerial = s.runSerial; G.wizDown = s.wizDown;
  loadGrid(G.grid, s.grid); const deref = loadActors(G.A, s.actors); loadMissiles(G.M, s.missiles, deref); loadPath(G.path, s.path); G.player = deref(s.player);
  G.run = loadRun(C, s.run); G.board = loadBoard(C, s.board, G.run.open); G.relics = loadRelics(s.relics); G.score = loadScore(s.score); G.wiz = loadWiz(s.wiz); G.unit = { ...s.unit };
  G.ctl = loadControl(s.ctl); G.later = loadLater(s.later); G.timers = JSON.parse(JSON.stringify(s.timers));
  G.blame = s.blame ? loadBlame(s.blame) : null;
  if (s.prog) G.meta.prog = JSON.parse(JSON.stringify(s.prog));
  G.inRun = true; G.userPause = false; G.departing = null; G.runDirty = false;
  G.dirty = { world: true, screen: true, board: true, meta: true };
}
/** 들어온 저장이 이 엔진의 것인가 */
export const validSave = (s) => !!(s && s.v === SAVE_V && s.engine === SAVE_ENGINE && s.state && s.summary);
