// 엔진 하나를 host와 같은 차례로 미는 손잡이 — 기대값 도구(gen-run-cases · gen-variant-cases)와 시험이 함께 쓴다.
// 미는 차례는 host/page.js와 같다: 프레임마다 realTime → (흐르면) control({ ...ctl, first, down, downMode, downArmed }) → 시간 배율만큼 틱
//   → flush(changed → (흐르며 두 틱이 넘었거나 · 6프레임 · 사건 · changed가 있으면) tick → save가 있으면 save와 changed). 뷰 조각(view3d 겉면)은 뺀다.
// 정규 JSON: 링크처럼 JSON으로 한 번 복사한 뒤, 키를 정렬하고 수는 f64 비트(16진)로 적는다 — Rust 시험(crates/3-run/tests/replay)도 같은 규칙으로 지문을 만든다.
import { readFileSync } from 'node:fs';
import { createGame } from '../engine/3-run/game.js';
import { FILES } from '../engine/2-rules/content.js';
import { Clock } from '../engine/0-base/clock.js';

/** 레포의 data/*.json(content.js의 FILES 차례) */
export function loadFiles(root) { return Object.fromEntries(FILES.map((f) => [f, JSON.parse(readFileSync(new URL(`data/${f}.json`, root), 'utf8'))])); }
const bits = (x) => { const d = new DataView(new ArrayBuffer(8)); d.setFloat64(0, Object.is(x, -0) ? 0 : x); return d.getBigUint64(0).toString(16).padStart(16, '0'); };
/** 정규 JSON 글자(키 정렬, 수는 비트) */
export function canon(v) {
  if (v === null) return 'null';
  if (typeof v === 'number') return bits(v);
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'string') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
}
/** FNV-1a 64(UTF-8 바이트) */
export function fnv(s) {
  let h = 0xcbf29ce484222325n; const M = (1n << 64n) - 1n;
  for (const b of Buffer.from(s, 'utf8')) { h ^= BigInt(b); h = (h * 0x100000001b3n) & M; }
  return h.toString(16).padStart(16, '0');
}

/** 장면 하나를 돌리는 손잡이: 입력을 하나씩 바로 실행하며 적어 둔다(장면 스크립트가 엔진 상태를 보고 다음 입력을 고른다 — Rust는 적힌 입력 줄을 그대로 다시 민다) */
export function runner(data, seed, meta) {
  const g = createGame(data, { seed, meta: JSON.parse(JSON.stringify(meta)) });
  const clock = new Clock(), out = [], lines = [], steps = [];
  let ctl = null, first = false, down = null, downMode = null, downArmed = -1, sinceTick = 0;
  const send = (m) => {
    const copy = JSON.parse(JSON.stringify(m)), c = canon(copy);
    const o = { i: out.length, step: steps.length - 1, tick: g.state.tick, t: copy.t, h: fnv(c) };
    if (copy.t === 'tick') o.ev = copy.events.map((e) => e.t);
    out.push(o); lines.push(`${o.i} s${o.step} k${o.tick} ${o.t} ${c}`);
  };
  const flush = (ticked) => {
    const ch = g.changed(); if (ch) send(ch);
    if ((g.running() && (ticked || sinceTick >= 6)) || g.hasEvents() || ch) { send(g.tickMsg()); sinceTick = 0; }
    const s = g.takeSave(); if (s) { send({ t: 'save', meta: s }); const c2 = g.changed(); if (c2) send(c2); }
  };
  const exec = (st) => {
    steps.push(st);
    if (st.cmd) { if (st.cmd.cmd === 'hello' || st.cmd.cmd === 'full') send(g.full()); else { g.command(st.cmd); flush(false); } }
    if (st.ctl) { ctl = st.ctl; if (ctl.first) { first = true; down = ctl.down || ctl.aim; downMode = ctl.mode; downArmed = ctl.armed; } }
    for (let f = 0; f < (st.frames || 0); f++) {
      const dt = 1 / 60; sinceTick++;
      g.realTime(dt); let ticked = false;
      if (g.running()) {
        g.control(ctl ? { ...ctl, first, down, downMode, downArmed } : null, dt); first = false; down = null;
        clock.scale = g.timeScale(); const t0 = clock.tick, n = clock.advance(dt);
        for (let i = 0; i < n; i++) g.tick();
        ticked = Math.floor((t0 + n) / 2) !== Math.floor(t0 / 2);
      }
      flush(ticked);
    }
  };
  /** 입력 목록(배열이 섞여도 됨)을 차례로 */
  const run = (...list) => { for (const x of list.flat(Infinity)) exec(x); };
  return { g, G: g.state, run, out, lines, steps };
}

export const N = 88, CELL = 0.5;
export const aim = (x, z, wall = false) => ({ x, z, k: Math.min(N - 1, Math.max(0, Math.floor(x / CELL))) + Math.min(N - 1, Math.max(0, Math.floor(z / CELL))) * N, wall });
export const IDLE = { t: 'control', aim: null, mouse: true, press: false, first: false, mode: null, armed: -1, move: [0, 0], wait: false };
export const WAIT = { ...IDLE, wait: true };
export const cmd = (c) => ({ cmd: { t: 'command', ...c } });
export const dbg = (c) => cmd({ cmd: 'debug', ...c });
export const frames = (n, c = WAIT) => [{ ctl: c }, { frames: n }];
// 고른 마법 번호(장착 차례 n → e → s → w): 서리 0 · 번개 1 · 대지 2 · 화염 3
export const FROST = 0, ZAP = 1, EARTH = 2, FIRE = 3;
/** 시전 한 번: 누르고 다음 프레임에 뗀다 */
export const cast = (armed, x, z, wall = false) => [{ ctl: { ...WAIT, aim: aim(x, z, wall), press: true, first: true, down: aim(x, z, wall), mode: 'cast', armed } }, { frames: 1 }, { ctl: { ...WAIT, aim: aim(x, z, wall), armed } }, { frames: 70 }];
/** 대지 끌기: a에서 눌러 b까지 끌고 뗀다 */
export const drag = (ax, az, bx, bz, wall = false) => {
  const out = [{ ctl: { ...WAIT, aim: aim(ax, az, wall), press: true, first: true, down: aim(ax, az, wall), mode: 'cast', armed: EARTH } }, { frames: 1 }];
  for (let s = 1; s <= 6; s++) { const x = ax + (bx - ax) * s / 6, z = az + (bz - az) * s / 6; out.push({ ctl: { ...WAIT, aim: aim(x, z, wall), press: true, mode: 'cast', armed: EARTH } }, { frames: 2 }); }
  out.push({ ctl: { ...WAIT, aim: aim(bx, bz, wall), armed: EARTH } }, { frames: 10 });
  return out;
};
export const walk = (mx, my, n) => [{ ctl: { ...IDLE, move: [mx, my] } }, { frames: n }];
export const moveTo = (x, z) => [{ ctl: { ...IDLE, aim: aim(x, z), press: true, first: true, down: aim(x, z), mode: 'move', armed: -1 } }, { frames: 1 }, { ctl: IDLE }, { frames: 50 }];
/** 웨이브를 끝낸다: 2초마다 나온 적을 쓰러뜨리며 줄이 빌 때까지 흐르게 한다(마을 사람이 다 쓰러지지 않게) */
export const clearWave = (n = 360) => { const out = []; for (let t = 0; t < n; t += 120) out.push(...frames(120), dbg({ op: 'kill_enemies' })); out.push(...frames(30)); return out; };
