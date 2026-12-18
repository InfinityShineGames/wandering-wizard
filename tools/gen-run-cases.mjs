// 기대값 뽑기 — JS 엔진(engine/3-run/game.js의 입구)을 씨앗과 입력 줄로 돌려, 엔진이 뷰에 보내는 메시지 줄(full · changed · tick)과
// 저장할 판 밖 값(save)을 남긴다. Rust 3-run(crates/3-run/tests/run_cases.rs)이 같은 입력에서 같은 메시지를 내는지 본다.
//   node tools/gen-run-cases.mjs ["까닭"] [--dump <파일>]
// 뽑는 것: crates/3-run/tests/run_cases.json — 장면마다 { name, seed, meta, steps, out: [{ i, step, tick, t, h, ev? }] }
//   steps: { cmd } 메뉴 명령(hello · full이면 full 메시지) | { ctl } 조작 상태(다음 ctl까지 이어짐) | { frames: n } 현실 1/60초 n번
//   out: 메시지마다 차례 i · 낸 입력 step · 엔진 틱 · 종류 t · 정규 JSON의 FNV-1a 64 지문 h · (tick 메시지면) 사건 종류 목록 ev
// 미는 차례는 host/page.js와 같다: 프레임마다 realTime → (흐르면) control({ ...ctl, first, down, downMode, downArmed }) → 시간 배율만큼 틱
//   → flush(changed → (흐르며 두 틱이 넘었거나 · 6프레임 · 사건 · changed가 있으면) tick → save가 있으면 save와 changed). 뷰 조각(view3d 겉면)은 뺀다.
// 정규 JSON: 링크처럼 JSON으로 한 번 복사한 뒤, 키를 정렬하고 수는 f64 비트(16진)로 적는다 — Rust 시험도 같은 규칙으로 지문을 만든다.
// 기대값 파일은 시험 중에 자동으로 고치지 않는다. JS 쪽 규칙이 바뀌어 다시 뽑을 때만 이 도구를 돌리고, 까닭을 "_why"와 커밋 메시지에 적는다.
import { readFileSync, writeFileSync } from 'node:fs';
import { createGame } from '../engine/3-run/game.js';
import { FILES } from '../engine/2-rules/content.js';
import { Clock } from '../engine/0-base/clock.js';

const root = new URL('../', import.meta.url);
const args = process.argv.slice(2);
const dumpAt = args.indexOf('--dump'), dump = dumpAt >= 0 ? args[dumpAt + 1] : null;
const WHY = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--dump') || '처음 만듦(2026-12-18) — Rust 3-run이 JS engine/3-run(main ec44362)과 같은 메시지를 내는지 비교';
const data = Object.fromEntries(FILES.map((f) => [f, JSON.parse(readFileSync(new URL(`data/${f}.json`, root), 'utf8'))]));

const bits = (x) => { const d = new DataView(new ArrayBuffer(8)); d.setFloat64(0, Object.is(x, -0) ? 0 : x); return d.getBigUint64(0).toString(16).padStart(16, '0'); };
/** 정규 JSON 글자(키 정렬, 수는 비트) */
function canon(v) {
  if (v === null) return 'null';
  if (typeof v === 'number') return bits(v);
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'string') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
}
/** FNV-1a 64(UTF-8 바이트) */
function fnv(s) {
  let h = 0xcbf29ce484222325n; const M = (1n << 64n) - 1n;
  for (const b of Buffer.from(s, 'utf8')) { h ^= BigInt(b); h = (h * 0x100000001b3n) & M; }
  return h.toString(16).padStart(16, '0');
}

/** 장면 하나를 돌리는 손잡이: 입력을 하나씩 바로 실행하며 적어 둔다(장면 스크립트가 엔진 상태를 보고 다음 입력을 고른다 — Rust는 적힌 입력 줄을 그대로 다시 민다) */
function runner(seed, meta) {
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

// ── 장면 ──
const N = 88, CELL = 0.5;
const aim = (x, z, wall = false) => ({ x, z, k: Math.min(N - 1, Math.max(0, Math.floor(x / CELL))) + Math.min(N - 1, Math.max(0, Math.floor(z / CELL))) * N, wall });
const IDLE = { t: 'control', aim: null, mouse: true, press: false, first: false, mode: null, armed: -1, move: [0, 0], wait: false };
const WAIT = { ...IDLE, wait: true };
const cmd = (c) => ({ cmd: { t: 'command', ...c } });
const dbg = (c) => cmd({ cmd: 'debug', ...c });
const frames = (n, c = WAIT) => [{ ctl: c }, { frames: n }];
// 고른 마법 번호(장착 차례 n → e → s → w): 서리 0 · 번개 1 · 대지 2 · 화염 3
const FROST = 0, ZAP = 1, EARTH = 2, FIRE = 3;
/** 시전 한 번: 누르고 다음 프레임에 뗀다 */
const cast = (armed, x, z, wall = false) => [{ ctl: { ...WAIT, aim: aim(x, z, wall), press: true, first: true, down: aim(x, z, wall), mode: 'cast', armed } }, { frames: 1 }, { ctl: { ...WAIT, aim: aim(x, z, wall), armed } }, { frames: 70 }];
/** 대지 끌기: a에서 눌러 b까지 끌고 뗀다 */
const drag = (ax, az, bx, bz, wall = false) => {
  const out = [{ ctl: { ...WAIT, aim: aim(ax, az, wall), press: true, first: true, down: aim(ax, az, wall), mode: 'cast', armed: EARTH } }, { frames: 1 }];
  for (let s = 1; s <= 6; s++) { const x = ax + (bx - ax) * s / 6, z = az + (bz - az) * s / 6; out.push({ ctl: { ...WAIT, aim: aim(x, z, wall), press: true, mode: 'cast', armed: EARTH } }, { frames: 2 }); }
  out.push({ ctl: { ...WAIT, aim: aim(bx, bz, wall), armed: EARTH } }, { frames: 10 });
  return out;
};
const walk = (mx, my, n) => [{ ctl: { ...IDLE, move: [mx, my] } }, { frames: n }];
const moveTo = (x, z) => [{ ctl: { ...IDLE, aim: aim(x, z), press: true, first: true, down: aim(x, z), mode: 'move', armed: -1 } }, { frames: 1 }, { ctl: IDLE }, { frames: 50 }];
/** 웨이브를 끝낸다: 2초마다 나온 적을 쓰러뜨리며 줄이 빌 때까지 흐르게 한다(마을 사람이 다 쓰러지지 않게) */
const clearWave = (n = 360) => { const out = []; for (let t = 0; t < n; t += 120) out.push(...frames(120), dbg({ op: 'kill_enemies' })); out.push(...frames(30)); return out; };

const META = { gold: 900, lv: {}, unl: { zap: true, frost: true, earth: true }, done: 0, equip: ['oakstaff', 'stormglove'],
  load: { spells: { n: 'frost', e: 'zap', s: 'earth', w: 'fire' }, ally: null, equip: { n: null, e: 'stormglove', s: null, w: 'oakstaff' } } };

/** 긴 장면: 의뢰 하나를 처음부터 끝까지(+ 실패 · 판 밖 · 동료) */
function long(R) {
  const { G, run } = R;
  const ph = () => (G.run ? G.run.phase : 'map');
  /** 밤을 끝까지: 싸움이면 2초마다 나온 적을 쓰러뜨리고, 웨이브 상점이면 하나 사서 넘긴다 */
  const clearNight = (buy = false) => {
    for (let k = 0; k < 60 && ['fight', 'shop'].includes(ph()) && !(ph() === 'shop' && G.run.shopKind !== 'wave'); k++) {
      if (ph() === 'fight') run(frames(120), dbg({ op: 'kill_enemies' }), frames(20));
      else { if (buy) run(cmd({ cmd: 'offer', i: 0 }), dbg({ op: 'hand_to_bag' })); run(cmd({ cmd: 'shop_next' })); }
    }
  };
  run(cmd({ cmd: 'hello' }), cmd({ cmd: 'depart', mission: 0 }), cmd({ cmd: 'start' }));
  // 첫날 밤: 첫 웨이브까지(시간이 멈춰 있어도 0.9초)
  run(frames(70, IDLE), cmd({ cmd: 'pause', on: true }), frames(5), cmd({ cmd: 'pause', on: false }));
  run(walk(1, 0, 30), walk(0, -1, 20), moveTo(24, 21));
  run(cast(FIRE, 34, 23), cast(ZAP, 34.5, 22), cast(FROST, 22, 34), drag(19, 19, 21, 18), cast(EARTH, 20, 18.75, true));
  for (let k = 0; k < 10 && ph() === 'fight'; k++) run(frames(120), dbg({ op: 'kill_enemies' }), frames(20));
  // 웨이브 상점: 사기 · 놓기 · 돌리기 · 새로고침 · 합치기
  run(dbg({ op: 'purse', v: 60 }),
    cmd({ cmd: 'offer', i: 0 }), cmd({ cmd: 'board_rotate' }), cmd({ cmd: 'board_place', x: 0, y: 2 }), cmd({ cmd: 'board_place', x: 1, y: 0 }),
    cmd({ cmd: 'board_place', x: 3, y: 1 }), dbg({ op: 'hand_to_bag' }),
    cmd({ cmd: 'reroll' }), cmd({ cmd: 'reroll' }), cmd({ cmd: 'offer', i: 1 }), cmd({ cmd: 'offer', i: 4 }),
    dbg({ op: 'shop', purse: 40, offers: [{ type: 'gem', key: 'power', price: 4 }, { type: 'gem', key: 'power', price: 4 }, { type: 'rune', key: 'split', price: 8 }, { type: 'rune', key: 'echo', price: 7 }] }),
    cmd({ cmd: 'offer', i: 0 }), cmd({ cmd: 'board_place', x: 0, y: 2 }), cmd({ cmd: 'offer', i: 1 }),
    cmd({ cmd: 'offer', i: 2 }), cmd({ cmd: 'board_rotate' }), cmd({ cmd: 'board_rotate' }), cmd({ cmd: 'board_place', x: -2, y: 2 }),
    cmd({ cmd: 'offer', i: 3 }), cmd({ cmd: 'board_place', x: 1, y: 3 }), cmd({ cmd: 'board_place', x: 3, y: 3 }),
    cmd({ cmd: 'board_lift', uid: 1 }), cmd({ cmd: 'board_place', x: 0, y: 2 }), cmd({ cmd: 'board_sell', uid: 999 }), dbg({ op: 'hand_to_bag' }),
    cmd({ cmd: 'shop_next' }));
  // 둘째 웨이브: 조작으로 싸우고(나뉜 화염구 · 메아리), 과부하 · 증기 · 초전도
  run(frames(60), cast(FIRE, 22, 35), cast(ZAP, 22, 10), dbg({ op: 'kill_enemies' }), frames(30),
    dbg({ op: 'spawn', kind: 'wolf', x: 33, z: 25.5, hp: 400, burn: 3 }), dbg({ op: 'spawn', kind: 'wolf', x: 33.9, z: 25.5, hp: 400 }), cast(ZAP, 33, 25.5), dbg({ op: 'kill_enemies' }), frames(30),
    dbg({ op: 'spawn', kind: 'wolf', x: 12, z: 24.5, hp: 400, slow: 3 }), cast(FIRE, 12, 24.5), dbg({ op: 'kill_enemies' }), frames(30),
    dbg({ op: 'spawn', kind: 'wolf', x: 24.5, z: 11, hp: 400, slow: 3 }), cast(ZAP, 24.5, 11), frames(60), cast(FROST, 24.5, 11), cast(FIRE, 24.5, 11),
    dbg({ op: 'kill_enemies' }), frames(30));
  clearNight();
  // 결과: 유물 받기, 활동: 오펜스(굴)
  run(cmd({ cmd: 'full' }), cmd({ cmd: 'relic_take', i: 0 }), cmd({ cmd: 'relic_take', i: 1 }), cmd({ cmd: 'relic_swap', i: 0, j: 0 }), cmd({ cmd: 'activity', id: 'offense' }));
  run(frames(150), cast(FIRE, 22.5, 12), cast(ZAP, 22, 10), frames(100), dbg({ op: 'kill_enemies' }), frames(10));
  if (ph() === 'found') run(cmd({ cmd: 'found_wear' }));
  run(cmd({ cmd: 'shop_next' }));
  // 둘째 밤(약해진 밤) → 유물 바꾸기 · 팔기, 연구
  run(frames(70, IDLE)); clearNight(true);
  run(cmd({ cmd: 'relic_take', i: 2 }), cmd({ cmd: 'relic_swap', i: 0, j: 1 }), cmd({ cmd: 'relic_sell', i: 0 }), cmd({ cmd: 'relic_take', i: 0 }),
    cmd({ cmd: 'activity', id: 'research' }), cmd({ cmd: 'offer', i: 0 }), cmd({ cmd: 'offer', i: 1 }), cmd({ cmd: 'board_place', x: 4, y: 2 }), dbg({ op: 'hand_to_bag' }),
    cmd({ cmd: 'offer', i: 3 }), dbg({ op: 'hand_to_bag' }), cmd({ cmd: 'shop_next' }));
  // 셋째 밤(웨이브 셋) → 훈련
  run(frames(70, IDLE)); clearNight(true);
  run(cmd({ cmd: 'relic_take', i: 1 }), cmd({ cmd: 'activity', id: 'training' }), cmd({ cmd: 'train', i: 0 }), cmd({ cmd: 'shop_next' }));
  // 넷째 밤 → 휴식
  run(frames(70, IDLE)); clearNight();
  run(cmd({ cmd: 'relic_take', i: 0 }), cmd({ cmd: 'activity', id: 'rest' }), cmd({ cmd: 'shop_next' }));
  // 마지막 밤(우두머리) → 의뢰 완료
  run(frames(70, IDLE)); clearNight();
  if (ph() === 'dayend') { run(cmd({ cmd: 'activity', id: 'rest' }), cmd({ cmd: 'shop_next' }), frames(70, IDLE)); clearNight(); }
  run(cmd({ cmd: 'full' }));
  // 다음 의뢰 → 마법사가 쓰러져 실패
  run(cmd({ cmd: 'again' }), frames(70, IDLE), dbg({ op: 'spawn_near', kind: 'alpha', n: 4, hp: 2000 }));
  for (let k = 0; k < 10 && ph() === 'fight'; k++) run(frames(120));
  run(cmd({ cmd: 'full' }), cmd({ cmd: 'to_map' }));
  // 판 밖: 강화 · 해금 · 장착
  run(cmd({ cmd: 'meta_upgrade', id: 'hp' }), cmd({ cmd: 'meta_upgrade', id: 'body' }), cmd({ cmd: 'meta_unlock', id: 'knight' }), cmd({ cmd: 'meta_unlock', id: 'archer' }),
    cmd({ cmd: 'load_spell', side: 's' }), cmd({ cmd: 'load_spell', side: 'n' }), cmd({ cmd: 'load_ally' }), cmd({ cmd: 'load_equip', side: 'w' }), cmd({ cmd: 'load_equip', side: 'e' }),
    cmd({ cmd: 'full' }));
  // 동료(궁수)를 데리고 다시: 궁수 · 기사 · 멧돼지 판단과 화살
  run(cmd({ cmd: 'start', mission: 1 }), frames(70, IDLE), dbg({ op: 'spawn_near', kind: 'boar', n: 2 }), dbg({ op: 'spawn', kind: 'knight', x: 21, z: 22 }), frames(400));
}

/** 반응 장면: 과부하(폭발) · 초전도(취약) · 증기, 메아리 룬 화염구, 오펜스 → 장비 얻기 · 끼기 */
function reactions(R) {
  const { G, run } = R;
  const K = dbg({ op: 'kill_enemies' });
  run(cmd({ cmd: 'start', mission: 0 }), frames(70, IDLE),
    dbg({ op: 'place', type: 'gem', key: 'power', x: 0, y: 2, rot: 2 }), dbg({ op: 'place', type: 'rune', key: 'echo', x: -2, y: 2, rot: 2, lv: 2 }), cmd({ cmd: 'full' }),
    dbg({ op: 'spawn', kind: 'wolf', x: 25, z: 26, hp: 500, burn: 3 }), dbg({ op: 'spawn', kind: 'wolf', x: 25.9, z: 26, hp: 500 }), cast(ZAP, 25, 26), K, frames(60),
    dbg({ op: 'spawn', kind: 'wolf', x: 25, z: 19.5, hp: 500, slow: 4 }), cast(ZAP, 25, 19.5), frames(30), cast(FIRE, 25, 19.5), frames(30), K, frames(60),
    dbg({ op: 'spawn', kind: 'wolf', x: 19, z: 25, hp: 300, collide: true }), dbg({ op: 'spawn', kind: 'boar', x: 18.5, z: 26, hp: 300 }),
    cast(FIRE, 19, 25.2), cast(FIRE, 18.8, 25.6), cast(FIRE, 19.2, 25), frames(60), K, frames(30));
  run(dbg({ op: 'night_end' }), cmd({ cmd: 'relic_take', i: 0 }), cmd({ cmd: 'activity', id: 'offense' }), frames(200), cast(FIRE, 22.5, 12), K, frames(10));
  if (G.run.phase === 'found') run(cmd({ cmd: 'found_wear' }));
  run(cmd({ cmd: 'full' }), cmd({ cmd: 'shop_next' }), frames(70, IDLE), frames(120), dbg({ op: 'final_night' }), cmd({ cmd: 'full' }));
}

const META2 = { gold: 0, unl: { zap: true, frost: true, earth: true }, equip: ['oakstaff'],
  load: { spells: { n: 'frost', e: 'zap', s: 'earth', w: 'fire' }, ally: null, equip: { n: null, e: null, s: null, w: 'oakstaff' } } };

const SCENES = [{ name: 'long', seed: 11, meta: META, script: long }, { name: 'reactions', seed: 7, meta: META2, script: reactions }];
const result = { _why: `${WHY} — node ${process.versions.node}`, scenes: [] };
const dumps = [];
for (const sc of SCENES) {
  const R = runner(sc.seed, sc.meta); sc.script(R);
  result.scenes.push({ name: sc.name, seed: sc.seed, meta: sc.meta, steps: R.steps, ticks: R.G.tick, out: R.out });
  dumps.push(...R.lines.map((l) => `${sc.name} ${l}`));
  const ev = {}; for (const o of R.out) for (const t of o.ev || []) ev[t] = (ev[t] || 0) + 1;
  console.log(`${sc.name}: 입력 ${R.steps.length}, 메시지 ${R.out.length}, 틱 ${R.G.tick}`, JSON.stringify(ev));
}
const file = new URL('crates/3-run/tests/run_cases.json', root);
const body = JSON.stringify(result).replace('{"_why"', '{\n"_why"').replace(',"scenes":', ',\n"scenes":');
writeFileSync(file, body + '\n');
if (dump) writeFileSync(dump, dumps.join('\n') + '\n');
