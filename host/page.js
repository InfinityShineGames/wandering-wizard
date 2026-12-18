// host(1단계) — 같은 페이지 안의 엔진 진입점. 데이터 파일 읽기 · 판 밖 저장(localStorage) · 시계(60틱, 시간 배율) · 메시지 보내기.
// 2단계에서는 이 자리를 Rust 게임 프로그램(4-server)이 맡고, 통로가 웹소켓으로 바뀐다. 뷰는 그대로다.
import { createGame } from '../engine/3-run/game.js';
import { FILES } from '../engine/2-rules/content.js';
import { Clock } from '../engine/0-base/clock.js';
import { memoryLink } from './link.js';
import { createView3d } from './view3d.js';

const SAVE = 'wolfwiz-meta-v1';
const loadMeta = () => { try { return JSON.parse(localStorage.getItem(SAVE) || '{}') || {}; } catch (e) { return {}; } };
const saveMeta = (m) => { try { localStorage.setItem(SAVE, JSON.stringify(m)); } catch (e) { /* 저장소를 못 쓰는 곳 */ } };
const get = async (p) => { const r = await fetch(new URL(p, import.meta.url)); if (!r.ok) throw new Error(`${p} 읽기 실패 (${r.status})`); return r.json(); };
const q = new URLSearchParams(location.search);

async function boot() {
  const files = await Promise.all(FILES.map((f) => get(`../data/${f}.json`)));
  const data = Object.fromEntries(FILES.map((f, i) => [f, files[i]]));
  const seed = q.has('seed') ? +q.get('seed') >>> 0 : (Math.random() * 4294967296) >>> 0;
  const game = createGame(data, { seed, meta: loadMeta() });
  const { engineEnd, viewEnd } = memoryLink();
  const v3 = createView3d(data.world.materials);
  const clock = new Clock();
  let ctl = null, first = false, down = null, downMode = null, downArmed = -1, last = performance.now(), sinceTick = 0;
  const send = (m) => { engineEnd.send(m); if (m.t === 'full' && m.world) engineEnd.send(v3.surface(m.world.cells, true)); else if (m.cells) engineEnd.send(v3.surface(m.cells, m.cellsAll)); };
  const flush = (ticked) => {
    const ch = game.changed(); if (ch) send(ch);
    if ((game.running() && (ticked || sinceTick >= 6)) || game.hasEvents() || ch) { send(game.tickMsg()); sinceTick = 0; }
    const s = game.takeSave(); if (s) { saveMeta(s); const c2 = game.changed(); if (c2) send(c2); }
  };
  engineEnd.onMessage((m) => {
    if (m.t === 'control') { if (m.first) { first = true; down = m.down || m.aim; downMode = m.mode; downArmed = m.armed; } ctl = m; return; }
    if (m.t === 'command') { if (m.cmd === 'hello' || m.cmd === 'full') { send(game.full()); return; } game.command(m); flush(false); }
  });
  const frame = (now) => {
    requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; sinceTick++;
    game.realTime(dt); let ticked = false;
    if (game.running()) {
      game.control(ctl ? { ...ctl, first, down, downMode, downArmed } : null, dt); first = false; down = null;
      clock.scale = game.timeScale(); const t0 = clock.tick, n = clock.advance(dt);
      for (let i = 0; i < n; i++) game.tick();
      ticked = Math.floor((t0 + n) / 2) !== Math.floor(t0 / 2);
    }
    flush(ticked);
  };
  requestAnimationFrame((t) => { last = t; frame(t); });
  if (q.has('debug')) {
    const G = game.state;
    window.__dbg = {
      ready: true, eng: G,
      cmd(c) { game.command(c); flush(false); },
      paths() { const B = G.board; return { paths: Object.fromEntries(Object.entries(B.paths).map(([k, v]) => [k, { side: v.side, p: v.pieces.map((x) => x.key), sp: v.sps.map((s) => s[1]) }])), fire: B.mods.fire, zap: B.mods.zap, purse: G.score.purse }; },
      state() { const r = G.run; return { phase: r.phase, day: r.day, wave: r.wave, mode: r.mode, relics: [...G.relics.list], purse: G.score.purse, weak: r.weak, found: r.found, hand: !!G.board.hand, freeLeft: r.freeLeft }; },
    };
  }
  return viewEnd;
}
// 뷰는 window.__wwLink(통로의 뷰 쪽 끝을 주는 약속)만 안다.
window.__wwLink = boot();
