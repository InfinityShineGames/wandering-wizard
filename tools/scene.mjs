// 장면 시험 — scenes/<이름>.json을 엔진만으로 돌려 사건 목록을 기대값과 비교한다(docs/ARCHITECTURE.md 1-6 · 6절).
//   node tools/scene.mjs <이름>                       돌려서 비교(다르면 처음 갈린 자리를 보이고 실패)
//   node tools/scene.mjs --all                         scenes/의 모든 장면
//   node tools/scene.mjs <이름> --show                 사건 목록을 보인다(비교 안 함)
//   node tools/scene.mjs <이름> --write --why "까닭"    기대값을 만든다/고친다. 까닭 한 줄이 장면 파일 맨 위(why)에 남는다
// 기대값은 시험 중에 자동으로 고치지 않는다 — 의도한 변경일 때만 --write로, 까닭과 함께.
//
// 장면 파일: { why, desc, seed, meta(시작 판 밖 값), start: [명령…](틱 전에), inputs: [{tick, control | command | observe}…],
//   until(이 틱까지), record(기록할 사건 종류, 없으면 전부), expect(기대 사건 목록) }
//   control은 그 틱부터 다음 control까지 이어진다. observe: 'full.<경로>'(엔진이 뷰에 보내는 full 메시지의 값) 또는 'state.<경로>'(엔진 안 — 시험용).
// 엔진은 host와 같은 차례로 민다: 현실 1/60초마다 realTime → (흐르면) control → 시간 배율만큼 틱.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { createGame } from '../engine/3-run/game.js';
import { Clock } from '../engine/0-base/clock.js';

const root = resolve(dirname(new URL(import.meta.url).pathname), '..');
const loadData = () => Object.fromEntries(readdirSync(join(root, 'data')).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), JSON.parse(readFileSync(join(root, 'data', f), 'utf8'))]));
const r3 = (v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v);
const tidy = (o) => (Array.isArray(o) ? o.map(tidy) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, tidy(v)])) : r3(o));
const get = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);

export function runScene(sc, data = loadData()) {
  const g = createGame(data, { seed: sc.seed ?? 1, meta: JSON.parse(JSON.stringify(sc.meta || {})) });
  const out = [], rec = sc.record ? new Set(sc.record) : null;
  const take = () => { for (const e of g.takeEvents()) if (!rec || rec.has(e.t)) out.push(tidy(e)); };
  for (const c of sc.start || []) g.command(c);
  take();
  const inputs = [...(sc.inputs || [])].sort((a, b) => a.tick - b.tick); let next = 0, ctl = null, first = false, down = null, downMode = null, downArmed = -1;
  const clock = new Clock(), until = sc.until ?? 60, G = g.state; let frames = 0;
  const maxFrames = until * 4 + 600;
  while (frames++ < maxFrames) {
    while (next < inputs.length && inputs[next].tick <= G.tick) {
      const L = inputs[next++];
      if (L.command) { g.command(L.command); take(); }
      if (L.control) { ctl = L.control; if (ctl.first) { first = true; down = ctl.down || ctl.aim; downMode = ctl.mode; downArmed = ctl.armed; } }
      if (L.observe) { const [src, ...p] = L.observe.split('.'), base = src === 'full' ? g.full() : G; out.push({ t: 'observe', tick: G.tick, what: L.observe, value: tidy(JSON.parse(JSON.stringify(get(base, p.join('.')) ?? null))) }); }
    }
    if (G.tick >= until && next >= inputs.length) break;
    g.realTime(1 / 60);
    if (g.running()) { g.control(ctl ? { ...ctl, first, down, downMode, downArmed } : null, 1 / 60); first = false; down = null; clock.scale = g.timeScale(); const n = clock.advance(1 / 60); for (let i = 0; i < n; i++) g.tick(); }
    take();
  }
  return { events: out, tick: G.tick, frames };
}

function firstDiff(a, b) { const n = Math.max(a.length, b.length); for (let i = 0; i < n; i++) if (JSON.stringify(a[i]) !== JSON.stringify(b[i])) return i; return -1; }
function main(argv) {
  const args = argv.slice(2), flag = (f) => args.includes(f), names = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--why');
  const dir = join(root, 'scenes'), list = flag('--all') ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : names;
  if (!list.length) { console.error('쓰는 법: node tools/scene.mjs <이름> [--show | --write --why "까닭"] | --all'); process.exit(2); }
  const data = loadData(); let bad = 0;
  for (const name of list) {
    const file = join(dir, `${name}.json`), sc = JSON.parse(readFileSync(file, 'utf8')), r = runScene(sc, data);
    if (flag('--show')) { console.log(`# ${name} — 틱 ${r.tick}, 사건 ${r.events.length}`); for (const e of r.events) console.log(JSON.stringify(e)); continue; }
    if (flag('--write')) {
      const why = args[args.indexOf('--why') + 1]; if (!flag('--why') || !why) { console.error('--write에는 --why "까닭 한 줄"이 있어야 한다'); process.exit(2); }
      const { why: _w, expect: _e, ...rest } = sc; writeFileSync(file, JSON.stringify({ why, ...rest, expect: r.events }, null, 1) + '\n');
      console.log(`기대값을 썼다: scenes/${name}.json (사건 ${r.events.length}) — ${why}`); continue;
    }
    if (!sc.expect) { console.error(`✗ ${name}: 기대값이 없음 — --write --why "…"로 만든다`); bad++; continue; }
    const i = firstDiff(sc.expect, r.events);
    if (i < 0) console.log(`✓ ${name} (사건 ${r.events.length}, 틱 ${r.tick})`);
    else { bad++; console.error(`✗ ${name}: ${i}번째 사건부터 다름\n  기대: ${JSON.stringify(sc.expect[i])}\n  실제: ${JSON.stringify(r.events[i])}`); }
  }
  if (bad) process.exit(1);
}
if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) main(process.argv);
