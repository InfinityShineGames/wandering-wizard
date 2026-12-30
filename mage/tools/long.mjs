// 진짜 땅을 몇 시간 살려 세계가 서지 않는지 본다. 세계 안의 십 분마다 저장하고, 서면 까닭과 저장 자리를 찍는다
//   node tools/long.mjs <땅|모두> <시간> [--sec 165]   앞에 살리던 것이 있으면 그 저장에서 잇는다. 선 것은 엔진이 바뀌어야 이어진다
//                                                      --sec 이만큼(초) 돌다가 저장하고 선다(8). 다시 부르면 잇는다. 「모두」는 땅마다 그만큼이다
//   node tools/long.mjs <땅|모두> <시간> --new          처음부터 다시. 섰던 땅은 섰던 때를 넘긴 뒤에만 된다
//                                      --at <분>       그때나 그 앞의 저장에서 잇는다: 까닭이 마지막 저장보다 앞에 있을 때
//   node tools/long.mjs see <땅>                        사람마다 한 줄: 고른 수 · 막힘 · 먹고 마신 수 · 잔 시간 · 되풀이 · 까닭과 안 된 몸짓
//   node tools/long.mjs put <파일>                      딴 기계에서 살린 기록을 이 폴더의 것에 더한다
// 처음부터 한 엔진으로 끝까지 간 것만 run/long/<엔진 지문>.json 에 적는다. 87번 검토부터 네 땅 두 시간의 기록이 없으면 pulse.mjs start 가 안 띄운다
// 저장은 run/long/<땅>/ 에 있고, 딴 도구는 'long/brook' 이나 'long/brook@130'(분)으로 연다(village.mjs 의 pick)
// 하루가 넘는 것은 village.mjs 의 일이다. 저기는 굶주림과 헛돎에서도 서고, 여기는 세계가 못 가는 것만 본다
// 끝난 값: 0 끝까지 감 · 3 섬 · 4 막힘 · 8 때가 다 되어 저장하고 섬
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build } from '../engine/3-run/build.js';
import { LAND_NAMES, load } from '../engine/0-land/load.js';
import { chose, engine, put, slot, slotsOf, unzip } from './village.mjs';
import { BOX, file, lacks } from './longs.mjs';
import { keyOf } from './whyread.mjs';
const own = !!process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)),
  read = (f, no) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : no),
  /* 이만큼(분)마다 저장한다 */ STEP = 10,
  MOST = 24;
// 커밋 안 한 엔진은 커밋의 지문을 못 쓴다
const mark = () => (execFileSync('git', ['status', '--porcelain', '--', 'engine'], { cwd: fileURLToPath(new URL('../', import.meta.url)), encoding: 'utf8' }).split('\n').some((l) => l && !/\.test\.js$|\.md$/.test(l)) ? '커밋 안 함 ' + engine() : keyOf('HEAD')),
  add = (key, more) => put(file(key), JSON.stringify({ ...read(file(key), {}), ...more }, null, 1) + '\n'),
  up = (o, k, v = 1) => (o[k] = (o[k] ?? 0) + v),
  hm = (min) => `${Math.floor(min / 60)}시간 ${min % 60}분`;
// 사람 하나에게서 세는 것. 저장에 함께 둔다: 이어 돌려도 이어서 센다
const blank = () => ({ 고름: 0, 막힘: 0, 먹음: 0, 마심: 0, 잠: 0, 헛걸음: 0, 몸짓: 0, 까닭: {}, 안됨: {}, same: ['', 0], most: ['', 0] });
const line = (name, r) => `  ${name} 고름 ${r.고름} · 쉬기 말고 한 몸짓 ${r.몸짓 ?? '?'} · 막힘 ${r.막힘} · 헛걸음 ${r.헛걸음} · 먹음 ${r.먹음} · 마심 ${r.마심} · 잠 ${r.잠.toFixed(1)}시간 · 되풀이 ${r.most[1]}번(${r.most[0]})${r.end ? ` · 끝 ${r.end}` : ''}`;
/* 몸짓의 이름: 무엇을 어디에. 한 뼘 안쪽은 같은 데다 */ const deed = ({ act }) => {
  const p = act.to?.p ?? act.what?.p ?? act.at ?? act.path?.at(-1);
  return [act.how ?? act.pose ?? act.do, act.what?.like?.kind ?? act.what?.kind ?? '', Array.isArray(p) ? p.map((v) => Math.round(v * 5) / 5).join(',') : ''].filter(Boolean).join(' ');
};
const watch = (w, W, faces) => {
  for (const b of w.bench.own.bodies.read.all()) {
    const h = w.bench.minds.get(b.k),
      r = (W.who[faces?.[b.face]?.name ?? b.face] ??= blank()),
      { receive, judge } = h;
    h.receive = (v) => {
      if (!v.floor) for (const f of v.felt ?? []) if (f.what === 'blocked') r.막힘++;
      for (const d of v.did ?? []) {
        const name = deed(d);
        if (d.do === 'gulp' && !d.no && d.sec > 2) d.act.what?.p ? r.마심++ : r.먹음++;
        if (d.do === 'go' && !d.cut && d.moved < 0.05) r.헛걸음++;
        if (d.act.do !== 'rest') r.몸짓 = (r.몸짓 ?? 0) + 1;
        if (d.no) up(r.안됨, d.act.how ?? d.act.pose ?? d.do);
        r.same = r.same[0] === name ? [name, r.same[1] + 1] : [name, 1];
        if (r.same[1] > r.most[1]) r.most = r.same;
      }
      return receive(v);
    };
    h.judge = () => {
      const a = judge();
      if (chose(a, h.save().doing) !== null) (r.고름++, up(r.까닭, a.why));
      return a;
    };
  }
};
const no = (why) => {
  console.error('막힘: ' + why);
  process.exit(4);
};
const one = (name, hours, { sec, fresh, back }) => {
  const born = Date.now(),
    dir = path.join(BOX, name),
    SF = path.join(dir, 'state.json'),
    key = mark(),
    END = hours * 60;
  let S = read(SF, null);
  if (fresh && S?.trouble) no(`${name}은 ${hm(S.trouble.t)}에 섰다(${S.trouble.why}). 저장에서 이어 거기를 넘긴 뒤에 처음부터 돌린다`);
  if (S?.trouble?.key === key && back === null) no(`${name}: 엔진이 그대로다. ${S.trouble.why}`);
  if (fresh || !S) {
    fs.rmSync(dir, { recursive: true, force: true });
    S = { land: name, seed: 1, eras: [], trouble: null };
  }
  const from = slotsOf(dir).filter((x) => back === null || x <= back).at(-1) ?? 0,
    had = from ? unzip(dir, from) : null,
    land = load(name),
    w = build(land, { strict: true, slots: 1, ...(had ? { saved: had.w } : {}) }),
    W = had?.watch ?? { who: {}, ms: 0 },
    bodies = () => w.bench.own.bodies.read.all(),
    who = (b) => land.known.faces?.[b.face]?.name ?? b.face,
    /* 어느 엔진이 어디서부터 살렸나 */ keep = () => put(SF, JSON.stringify(S, null, 1) + '\n');
  for (const x of slotsOf(dir)) if (x > from) fs.unlinkSync(path.join(dir, slot(x)));
  S.eras = S.eras.filter(([t]) => t < from || (t === 0 && from));
  if (S.eras.at(-1)?.[1] !== key) S.eras.push([from, key]);
  keep();
  watch(w, W, land.known.faces);
  let t = from,
    slow = 0;
  const write = () => put(path.join(dir, slot(t)), zlib.gzipSync(JSON.stringify({ w: w.save(), watch: W, engine: key }), { level: 1 }));
  if (!from) write();
  while (t < END) {
    const c = Date.now();
    /* 십 분이 덜 찼어도 때가 다 되면 거기까지를 저장한다. 바쁜 땅은 십 분을 사는 데 명령 하나의 삼 분을 넘긴다 */ if (t > from && (c - born + slow * 1.3) / 1000 > sec) {
      if (t % STEP) write();
      console.log(`${name} ${hm(t)}까지. 때가 다 됐다. 다시 부르면 잇는다`);
      return 8;
    }
    const cpu = process.cpuUsage().user;
    try {
      w.run(60);
    } catch (e) {
      const why = String(e.stack).split('\n').slice(0, 5).join('\n').replace(/file:\S*\/engine\//g, '');
      S.trouble = { t: t + 1, sec: w.bench.own.time.read.now(), why, key, slot: path.join(dir, slot(slotsOf(dir).at(-1))) };
      keep();
      console.log(`${name} 섰다. ${hm(t)} 뒤 일 분 안, 세계의 시각 ${S.trouble.sec}초\n${why}\n  바로 앞의 저장 ${S.trouble.slot}\n  고친 뒤 같은 줄을 다시 부르면 거기서 잇는다`);
      return 3;
    }
    W.ms += (process.cpuUsage().user - cpu) / 1000;
    for (const b of bodies()) if (b.asleep) W.who[who(b)].잠 += 1 / 60;
    t++;
    slow = Math.max(slow * 0.8, Date.now() - c);
    for (const b of bodies()) W.who[who(b)].end = `${b.alive ? '' : '숨짐 '}배${Math.round(b.g.hunger)} 물${Math.round(b.g.thirst)} 지침${Math.round(b.g.tired)}`;
    if (t % STEP === 0 || t === END) {
      write();
      /* 때가 다 돼 저장했던 토막은 쓸 데가 없다 */ for (const x of slotsOf(dir)) if (x % STEP && x < t) fs.unlinkSync(path.join(dir, slot(x)));
    }
    if (S.trouble && t >= S.trouble.t) {
      console.log(`${name} ${hm(S.trouble.t)}에 섰던 데를 넘겼다`);
      S.trouble = null;
      keep();
    }
  }
  const L = Object.values(W.who),
    most = L.map((r) => r.most).sort((a, b) => b[1] - a[1])[0],
    sum = (k) => L.reduce((n, r) => n + r[k], 0),
    rec = { hours: t / 60, 사람: L.length, 숨짐: L.filter((r) => r.end?.startsWith('숨짐')).length, 몸짓: sum('몸짓'), 먹음: sum('먹음'), 마심: sum('마심'), 잠: +sum('잠').toFixed(1), 되풀이: most, '1분 ms': +(W.ms / t).toFixed(1) };
  console.log(`${name} ${hm(t)}을 서지 않고 갔다. 한 분에 ${rec['1분 ms']}ms\n${Object.entries(W.who).map(([n, r]) => line(n, r)).join('\n')}`);
  if (S.eras.length > 1) console.log(`  엔진이 ${S.eras.length}번 바뀌며 이은 것이라 적지 않는다. 처음부터: --new`);
  else if (!/^[0-9a-f]+$/.test(key)) console.log('  커밋 안 한 엔진이라 적지 않는다');
  else (add(key, { [name]: rec }), console.log(`  적었다: ${file(key)}`));
  return 0;
};
if (own) {
  const A = process.argv.slice(2),
    take = (k) => ((i) => (i < 0 ? null : +A.splice(i, 2)[1]))(A.indexOf(k)),
    sec = take('--sec'),
    back = take('--at'),
    fresh = A.includes('--new'),
    [name, hours] = A.filter((x) => x !== '--new');
  if (name === 'put') {
    const key = path.basename(hours, '.json'),
      more = read(hours, null);
    if (!more || !/^[0-9a-f]{10}$/.test(key) || !Object.entries(more).every(([n, r]) => LAND_NAMES.includes(n) && r.hours > 0)) no('기록의 이름은 엔진 지문이고 속은 땅마다의 줄이다');
    add(key, more);
    console.log(`더했다: ${Object.keys(more).join(' · ')}. HEAD에 모자란 땅: ${lacks('HEAD').join(' · ') || '없음'}`);
  } else if (name === 'see') {
    const dir = path.join(BOX, hours),
      t = slotsOf(dir).at(-1);
    if (t === undefined) no('저장이 없다');
    for (const [n, r] of Object.entries(unzip(dir, t).watch.who)) console.log(`${line(n, r)}\n    까닭 ${JSON.stringify(r.까닭)}${Object.keys(r.안됨).length ? ` 안됨 ${JSON.stringify(r.안됨)}` : ''}`);
  } else if (!(+hours > 0) || (name !== '모두' && !LAND_NAMES.includes(name)) || Number.isNaN(sec) || Number.isNaN(back)) no(`node tools/long.mjs <${LAND_NAMES.join('|')}|모두> <시간>`);
  else if (+hours > MOST) no(`${MOST}시간까지다. 더 오래는 tools/village.mjs`);
  else if (name === '모두') {
    /* 땅마다 딴 프로세스다: 하나가 서거나 기억이 차도 나머지는 간다 */ const out = LAND_NAMES.map((n) => spawnSync(process.execPath, [fileURLToPath(import.meta.url), n, ...process.argv.slice(3)], { stdio: 'inherit' }).status ?? 3);
    process.exit(out.find((c) => c === 3) ?? Math.max(...out));
  } else process.exit(one(name, +hours, { sec: sec ?? Infinity, fresh, back }));
}
