// 마을을 하루 넘게 돌리는 길은 이것 하나다(사용자 지시 2026-12-27, 새 엔진에 이음 2026-12-28 20:18). 세계 안의 한 시간마다 세계 전체를 저장하고, 탈이 나면 그 자리에서 선다
//   node tools/village.mjs run   <땅> <씨> <날>                 저장에서 이어 돌린다. 탈이 났던 마을은 탈 나기 이틀 앞 저장에서 이어, 그때를 하루 넘겨야 풀린다
//                                                              --at 18.9 까닭이 더 앞에 있으면 그 까닭이 생기기 앞 저장에서(뒤로 미루지는 못한다)
//                                                              --sec 165 이만큼(초) 돌다가 저장하고 선다(8). 다시 부르면 거기서 잇는다. 명령 하나가 3분까지인 데서 쓴다
//                                                              날마다 낮 한 시간은 저장에서 이은 세계를 나란히 살려 글자까지 같은지 잰다
//   node tools/village.mjs kind  <땅> <씨> <날> 엔진|땅 "근거"  탈이 어느 쪽 잘못인지 먼저 가른다. 다른 땅에 놓아도 틀리면 엔진, 그 땅의 자료만 고치면 풀리면 땅
//   node tools/village.mjs ok    <땅> <씨> <날> "까닭"          탈이 아니라 세계에 없어서 그런 것이면 까닭을 적고 지나간다
//   node tools/village.mjs final <땅> <씨> <날>                 처음부터 끝까지 한 번. 끝까지 무사히 간 마을만, 짧은 시험이 지금 엔진으로 모두 통과한 뒤에만
//                                                              끊기면 같은 엔진일 때만 거기서 잇는다. 엔진이 그사이 바뀌었으면 처음부터 다시다
//   node tools/village.mjs see   <땅> <씨> <날> [분]            그때의 저장을 열어 사람마다 한 줄로 본다
// 엔진을 고치지 않고 다시 돌리지 못하고, 탈이 난 채로 처음부터 돌리지 못한다. <땅>은 땅의 이름이나 { known, truth } 를 적은 .json 파일이다
// 끝난 값: 0 끝까지 감 · 3 탈 · 4 막힘 · 8 때가 다 되어 저장하고 섬 · 9 검토가 밀림 · 10 딴 데서 이 마을을 이어받음. 여러 창에서 나란히 돌리는 법은 docs/VILLAGE.md
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { gate, late, main } from './pulse.mjs';
const root = path.resolve(fileURLToPath(new URL('..', import.meta.url))),
  BASE = process.env.VILLAGE ?? path.join(root, 'run'),
  src = path.join(root, 'engine'),
  HOUR = 60,
  DAY = 1440,
  /* 이만큼(분)씩 끊어 살린다. 때가 다 되면 그 사이에서도 저장하고 선다 */ BIT = 10,
  /* 굶주림과 목마름을 이만큼부터 센다. 93부터 몸이 앓는다(2-law/live) */ BAD = 85,
  /* 한 시간에 같은 일을 이만큼 거듭 고르거나 이만큼 거듭 안 되면 헛돎이다. 잠정 */ SPIN = 60,
  /* 하루에 같은 데를 이만큼 묶고 풀거나(옛 도구의 수), 같은 것을 같은 데서 이만큼 들었다 놓으면 되풀이다. 뒤의 것은 잠정 */ TIES = 15,
  LIFTS = 60;
const md5 = (L) => {
  const h = createHash('md5');
  for (const x of L) h.update(x);
  return h.digest('hex').slice(0, 12);
};
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(path.join(d, f.name)) : [path.join(d, f.name)]));
const marks = (F) => md5(F.sort().flatMap((f) => [path.relative(src, f), fs.readFileSync(f)]));
// 도는 데 드는 것만: 시험과 글은 뺀다. 글만 고치고 엔진을 고쳤다고 할 수 없게
const runs = () => walk(src).filter((f) => !/^test\//.test(path.relative(src, f)) && !f.endsWith('.md'));
// 지금 엔진의 지문. 땅을 말하면 그 땅의 자료만 함께 센다: 딴 땅을 고친 것은 이 마을을 고친 것이 아니다
export const engine = (land) => {
  const own = (f) => /^0-land\/([^/]+)\//.exec(path.relative(src, f))?.[1];
  return !land ? marks(runs()) : md5([marks(runs().filter((f) => !own(f) || own(f) === land)), ...(land.endsWith('.json') ? [fs.readFileSync(land)] : [])]);
};
// 짧은 시험 파일마다 지금의 지문: 엔진과 시험이 함께 쓰는 것과 그 시험. 하나라도 바뀌면 다시 통과해야 한다
export const proofs = () => {
  const T = walk(path.join(src, 'test')),
    is = (f) => f.endsWith('.test.js'),
    E = engine(),
    kit = marks(T.filter((f) => !is(f)));
  return Object.fromEntries(T.filter(is).map((f) => [path.basename(f, '.test.js'), md5([E, kit, fs.readFileSync(f)])]));
};
export const TESTS = path.join(BASE, 'tests.json');
export const base = BASE;
export const read = (f, no) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : no);
/* 쓰다 끊겨도 반만 적힌 것이 남지 않게 한다 */ export const put = (f, s) => {
  const part = `${f}.${process.pid}-${process.hrtime.bigint()}.part`;
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(part, s);
  fs.renameSync(part, f);
};
// 아직 지금 엔진으로 통과하지 않은 짧은 시험
export const unproved = () => {
  const had = read(TESTS, {}).files ?? {};
  return Object.entries(proofs()).filter(([f, h]) => had[f]?.is !== h).map(([f]) => f);
};
export const slot = (t) => `t${String(t).padStart(7, '0')}.gz`,
  slotsOf = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^t\d+\.gz$/.test(f)).map((f) => +f.slice(1, -3)).sort((a, b) => a - b) : []),
  unzip = (dir, t) => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(dir, slot(t)))).toString()),
  landOf = async (land) => (land.endsWith('.json') ? JSON.parse(fs.readFileSync(land, 'utf8')) : (await import('../engine/0-land/load.js')).load(land));
// 땅의 이름들
// 헛돎의 잣대. 마을의 탈과 오래 산 뒤를 보는 긴 시험(engine/test/spin.test.js)이 이것 하나를 쓴다
/* 새로 고른 일의 이름(하던 일을 잇는 것은 null) */ export const chose = (r, doing) => (r.keep ? null : `${doing?.what ?? r.why} ${JSON.stringify(doing?.key ?? {})}`),
  /* 안 된 몸짓의 이름(된 것은 null) */ failed = (d) => (d.no ? (d.act.how ?? d.act.do) : null),
  /* 한 시간에 이만큼 거듭했으면 헛돎이다 */ spins = (n) => n >= SPIN;
export const lands = async () => (await import('../engine/0-land/load.js')).LAND_NAMES;
// 다른 도구가 볼 세계를 고른다. 'sky' 는 처음부터, 'sky-1-30' 은 그 마을의 마지막 저장, 'sky-1-30@1440' 은 그때(분)나 그 앞의 저장. { land, saved?, seed }
export const pick = async (name) => {
  const [id, t] = name.split('@'),
    dir = path.join(base, id),
    S = read(path.join(dir, 'state.json'), null);
  if (!S?.land) return { land: await landOf(id), seed: 1 };
  const at = slotsOf(dir).filter((x) => x <= (t === undefined ? Infinity : +t)).at(-1);
  if (at === undefined) throw new Error(`저장이 없다: ${name}`);
  return { land: await landOf(S.land), saved: unzip(dir, at).w, seed: S.seed };
};
// 처음으로 다른 데
const differ = (a, b, p = '') => {
  if (a === b) return null;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return `${p} ${JSON.stringify(a)?.slice(0, 60)} | ${JSON.stringify(b)?.slice(0, 60)}`;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const d = differ(a[k], b[k], `${p}.${k}`);
    if (d) return d;
  }
  return Object.keys(a).join() === Object.keys(b).join() ? null : p + ' 칸의 차례';
};
if (main(import.meta.url)) await go(process.argv.slice(2));
async function go(A) {
  gate();
  const no = (why) => {
      console.error('막힘: ' + why);
      process.exit(4);
    },
    take = (k) => {
      const i = A.indexOf(k);
      return i < 0 ? null : +A.splice(i, 2)[1];
    },
    at = take('--at'),
    sec = take('--sec') ?? Infinity,
    born = Date.now(),
    [cmd, name, seed, days, reason, proof] = A;
  if (!['run', 'final', 'ok', 'kind', 'see'].includes(cmd) || !(days > 0) || !Number.isInteger(+seed) || Number.isNaN(at) || Number.isNaN(sec)) no('run · kind · ok · final · see <땅> <씨> <날>');
  const land = name.endsWith('.json') ? path.resolve(name) : name,
    mine = path.basename(land, '.json') + '-' + seed + '-',
    dir = path.join(base, mine + days),
    SF = path.join(dir, 'state.json'),
    S = read(SF, { reached: 0, trouble: null, ok: [], sorted: [] }),
    keep = () => put(SF, JSON.stringify(S, null, 1) + '\n'),
    slots = () => slotsOf(dir),
    when = (t) => `${Math.floor(t / DAY)}일 ${Math.floor((t % DAY) / HOUR)}시${t % HOUR ? ` ${t % HOUR}분` : ''}`,
    E = engine(land),
    END = +days * DAY;
  if (cmd === 'ok') {
    if (!S.trouble) no('탈이 없다');
    if (!(reason?.length >= 10)) no('세계에 무엇이 없어서 그런지 적는다');
    if (/^(엔진이 멈춤|저장에서 이은)/.test(S.trouble.why)) no('이것은 없어서 그런 것일 수 없다. 고친다: ' + S.trouble.why);
    S.ok.push({ ...S.trouble, reason });
    S.trouble = null;
    keep();
    return console.log('지나간다: ' + reason);
  }
  if (cmd === 'kind') {
    if (!S.trouble) no('탈이 없다');
    if (!['엔진', '땅'].includes(reason)) no('엔진 아니면 땅');
    if (!(proof?.length >= 10)) no('근거를 적는다');
    Object.assign(S.trouble, { kind: reason, proof });
    S.sorted.push({ ...S.trouble });
    keep();
    return console.log(`${reason} 잘못이다: ${proof}`);
  }
  /* 이미 고쳐 이어 돌던 길이면(명령이 끊겼을 뿐이면) 그 끝에서 마저 간다. 더 앞으로 가자고 할 때만 되돌아간다 */ const T = S.trouble,
    on = T?.on === E && !(at !== null && at * DAY < S.back);
  if (cmd === 'run' || cmd === 'final') {
    if (T && cmd === 'final') no(`${when(T.t)}에 탈이 났다(${T.why}). 저장에서 이어 고친 것을 먼저 확인한다(run)`);
    if (T && !T.kind) no(`${when(T.t)}에 탈이 났다: ${T.why}. 저장을 열어 까닭을 보고(see) 엔진 잘못인지 땅 잘못인지 먼저 가른다(kind)`);
    /* 엔진이 그대로면, 앞서 이은 저장보다 더 앞으로 갈 때만 */ if (T?.engine === E && !on && !(at !== null && at * DAY < (T.from ?? 0))) no(`${T.why}. 엔진이 그대로다. 고치고 다시 온다`);
    /* 날수만 바꿔 처음부터 돌리는 것도 처음부터다 */ if (!slots().length)
      for (const d of fs.existsSync(base) ? fs.readdirSync(base) : []) {
        const o = d.startsWith(mine) && d !== mine + days && read(path.join(base, d, 'state.json'), null);
        if (o?.trouble) no(`같은 땅 같은 씨의 ${d}에 탈이 났다(${o.trouble.why}). 그것을 먼저 푼다`);
      }
    if (at !== null && cmd === 'final') no('final 은 처음부터다. --at 을 쓰지 않는다');
    if (at !== null && !T && S.engine === E) no('탈도 없고 엔진도 그대로인데 되돌아가지 않는다. --at 없이 이어 간다');
  }
  if (cmd === 'final') {
    if (S.reached < END) no(`아직 ${when(S.reached)}까지밖에 무사히 못 갔다. run 이 먼저다`);
    if (S.final === E) no('이 엔진으로 이미 마쳤다. 처음부터는 한 번이다');
    const L = unproved();
    if (L.length) no(`짧은 시험이 지금 엔진으로 모두 통과하지 않았다(${L.length}: ${L.slice(0, 5).join(' ')} …). tools/check.mjs 가 먼저다`);
  }
  const { build } = await import('../engine/3-run/build.js'),
    L = await landOf(land),
    make = (saved) => build(L, { seed: +seed, slots: 1, ...(saved ? { saved } : {}) }),
    who = (b) => L.known.faces?.[b.face]?.name ?? String(b.face),
    bodies = (w) => w.bench.own.bodies.read.all(),
    line = (w) => bodies(w).map((b) => `   ${who(b)} ${b.alive ? (b.asleep ? '잠' : (w.bench.minds.get(b.k)?.save().doing?.what ?? '?')) : '숨짐'} 배${Math.round(b.g.hunger)} 물${Math.round(b.g.thirst)} 졸${Math.round(b.g.sleepy)} 추${Math.round(b.g.cold)} 앓${Math.round(b.sick)}`).join('\n');
  if (cmd === 'see') {
    const t = slots().filter((x) => x <= (reason ? +reason : Infinity)).at(-1);
    if (S.trouble) console.log(`탈 ${when(S.trouble.t)} ${S.trouble.why}${S.trouble.kind ? ` (${S.trouble.kind}: ${S.trouble.proof})` : ''}`);
    if (t === undefined) no('저장이 없다');
    console.log(`저장 ${slots().length}개. ${t}분, ${when(t)}\n` + line(make(unzip(dir, t).w)));
    return;
  }
  /* 같은 마을을 두 창에서 돌리면 나중에 온 쪽이 맡는다 */ const WHO = path.join(dir, 'who'),
    me = `${born}-${process.pid}-${process.hrtime.bigint()}`;
  put(WHO, me);
  const lead = () => {
    if (fs.readFileSync(WHO, 'utf8') === me) return;
    console.log('딴 데서 이 마을을 이어받았다. 여기서는 그만둔다');
    process.exit(10);
  };
  /* 이어받은 쪽이 파일을 치워서 난 고장이면 고장이 아니다 */ process.on('uncaughtException', (e) => {
    lead();
    console.error(e);
    process.exit(1);
  });
  /* 쓰다 죽은 것이 남긴 조각 */ for (const f of fs.readdirSync(dir)) if (f.endsWith('.part')) fs.unlinkSync(path.join(dir, f));
  // ---- 어디서 잇나
  const kept = cmd === 'final' && S.going !== E ? [] : slots(),
    lim = cmd === 'final' || on ? Infinity : Math.min(T ? T.since - 2 * DAY : Infinity, at === null ? Infinity : at * DAY),
    /* 앞서 하던 final 이 끊겼고 엔진이 그대로면 거기서, 아니면 처음부터 */ from = kept.filter((t) => t <= lim).at(-1) ?? 0;
  /* 0분은 저장을 열지 않고 새로 세운다: 땅을 고쳤으면 고친 땅에서 시작한다 */ let had, w;
  try {
    had = from ? unzip(dir, from) : null;
    w = make(had?.w);
  } catch (e) {
    if (!from) throw e;
    no(`${when(from)}의 저장을 지금 엔진으로 못 연다(${e.message}). 없던 값을 지어 넣지 않는다. 그 값이 생기기 앞 저장이나 처음(--at 0)에서 잇는다`);
  }
  /* 끊긴 데서 그대로 이은 것이 아니면 여기가 새로 이은 데다 */ if (S.engine !== E || S.back === undefined || from !== (slots().at(-1) ?? 0)) S.back = from;
  if (cmd === 'final') S.going = E;
  else {
    delete S.going;
    if (T) T.on = E;
    if (T || at !== null) S.reached = Math.min(S.reached, from);
  }
  if (S.same > from) delete S.same;
  for (const t of slots()) if (t > from) fs.unlinkSync(path.join(dir, slot(t)));
  Object.assign(S, { land, seed: +seed, engine: E });
  keep();
  const say = (s) => (console.log(s), fs.appendFileSync(path.join(dir, 'log.txt'), s + '\n')),
    pass = S.trouble ? Math.ceil((S.trouble.t + DAY) / HOUR) * HOUR : 0,
    /* 끝에 가까이 난 탈도 하루를 넘겨 본다 */ till = Math.max(END, pass);
  // ---- 탈: 멈춤 · 숨짐 · 열여덟 시간 넘는 굶주림과 목마름 · 헛돎 · 되풀이. 세던 것(W)도 저장에 함께 둔다: 이어 돌려도 이어서 센다
  const W = had?.watch ?? { since: {}, spin: {}, swap: {} };
  let t = from;
  const fine = (why) => S.ok.some((o) => o.why === why && (/숨졌다$/.test(why) || (t >= o.since - DAY && t <= o.t + 5 * DAY)));
  const halt = (why, s = t) => {
    lead();
    S.trouble = { t, since: s, why, engine: E, from: S.back };
    delete S.going;
    S.reached = Math.min(S.reached, t);
    keep();
    say(`${when(t)} 탈: ${why}`);
    say(line(w));
    process.exit(3);
  };
  const more = (o, k, v = 1) => (o[k] = (o[k] ?? 0) + v),
    near = (p) => (p ? `${Math.round(p[0])},${Math.round(p[2])}` : '?');
  for (const [k, h] of w.bench.minds) {
    const { receive, judge } = h,
      me = () => who(w.bench.own.bodies.read.of(k)),
      swap = (what, on) => more((W.swap[what] ??= {}), on ? 'on' : 'off');
    h.receive = (v) => {
      for (const d of v.did ?? []) {
        const how = d.act.how ?? d.act.do;
        if (failed(d)) more(W.spin, `${me()} 안 되는 것을 거듭한다: ${how}`);
        else if (how === 'wind' || how === 'stick') swap(`묶었다 풀었다 되풀이: ${near(d.act.to?.p)}`, 1);
        else if (how === 'peel') swap(`묶었다 풀었다 되풀이: ${near(d.act.what?.p)}`, 0);
        else if (how === 'grip') for (const o of d.got ?? []) swap(`${me()} 들었다 놓았다 되풀이: ${o.like} ${near(d.at)}`, 1);
        else if (how === 'lay' || how === 'drop') for (const o of d.left ?? []) swap(`${me()} 들었다 놓았다 되풀이: ${o.like} ${near(d.at)}`, 0);
      }
      return receive(v);
    };
    h.judge = () => {
      const r = judge(),
        q = h.save().doing;
      if (!r.keep) more(W.spin, `${me()} 같은 일을 거듭 고른다: ${chose(r, q)}`);
      return r;
    };
  }
  const write = (s) => (lead(), put(path.join(dir, slot(t)), zlib.gzipSync(`{"w":${s},"watch":${JSON.stringify(W)},"engine":"${E}"}`, { level: 1 })));
  // 저장에서 이은 세계가 줄곧 산 세계와 같은가. 날마다 낮 열두 시의 저장을 열어 한 시까지 살려 본다. 다르면 저장을 믿을 수 없으니 바로 선다
  const twin = () => {
    if (S.same === t || Math.floor(w.bench.own.time.read.now() / 3600) % 24 !== 13 || !slots().includes(t - HOUR)) return;
    const b = make(unzip(dir, t - HOUR).w);
    b.run(HOUR * 60);
    const d = differ(unzip(dir, t).w, JSON.parse(JSON.stringify(b.save())));
    if (d) halt('저장에서 이은 세계가 줄곧 산 세계와 갈라졌다: ' + d, t - HOUR);
    S.same = t;
    lead();
    keep();
  };
  if (!from) write(JSON.stringify(w.save()));
  say(`${cmd} ${mine + days} ${when(from)}부터 엔진 ${E}`);
  /* 이 확인을 하다가 끊겼으면 마저 한다 */ if (had?.engine === E && !(t % HOUR)) twin();
  let slow = 0;
  while (t < till) {
    const c = Date.now();
    /* 다음 토막을 다 못 살 것 같으면 여기까지를 저장하고 선다. 세우는 데 때를 다 썼어도 한 토막은 산다: 안 그러면 다시 불러도 늘 제자리다 */ if (t > from && (c - born + slow * 1.5) / 1000 > sec) {
      if (t % HOUR) write(JSON.stringify(w.save()));
      say(`${when(t)} 때가 다 됐다. 저장하고 선다. 같은 줄을 다시 부르면 잇는다`);
      process.exit(8);
    }
    try {
      w.run(BIT * 60);
    } catch (e) {
      halt('엔진이 멈춤: ' + String(e.stack).split('\n').slice(0, 2).join(' ').replace(/file:\S*\/engine\//, '').slice(0, 200), t - (t % HOUR));
    }
    t += BIT;
    slow = Math.max(slow * 0.8, Date.now() - c);
    if (t % HOUR) continue;
    // ---- 한 시간이 찼다
    const bad = [];
    for (const b of bodies(w)) {
      const why = !b.alive ? '숨졌다' : b.g.hunger > BAD ? '굶주린다' : b.g.thirst > BAD ? '목마르다' : null,
        o = W.since[b.k];
      if (!why) delete W.since[b.k];
      else {
        /* 배고픔에서 목마름으로 바뀌어도 이어 센다 */ W.since[b.k] = { why, t: o?.t ?? t };
        if (!b.alive || t - W.since[b.k].t >= 18 * HOUR) bad.push([`${who(b)} ${why}`, b.alive ? W.since[b.k].t : t]);
      }
    }
    for (const [what, n] of Object.entries(W.spin)) if (spins(n)) bad.push([what, t - HOUR]);
    for (const [what, { on = 0, off = 0 }] of Object.entries(W.swap)) if (Math.min(on, off) >= (what.startsWith('묶었다') ? TIES : LIFTS)) bad.push([what, t - ((t - 1) % DAY) - 1]);
    W.spin = {};
    if (t % DAY === 0) W.swap = {};
    write(JSON.stringify(w.save()));
    /* 토막 저장은 그 시간이 차면 쓸 데가 없다. 최근 열이틀은 시간마다, 그 앞은 하루에 하나씩 남긴다 */ lead();
    for (const x of slots()) if ((x % HOUR && x < t) || (x <= t - 12 * DAY && x % DAY)) fs.unlinkSync(path.join(dir, slot(x)));
    const no = bad.find(([why]) => !fine(why));
    if (no) halt(...no);
    if (S.trouble && t >= pass) {
      say(`${when(t)} 넘어섰다: ${when(S.trouble.t)} ${S.trouble.why}`);
      S.trouble = null;
    }
    if (!S.trouble && cmd === 'run') S.reached = Math.max(S.reached, t);
    lead();
    keep();
    twin();
    if (t % DAY === 0) say(`${when(t)}. 이번에 돈 지 ${((Date.now() - born) / 1000).toFixed(0)}초\n${line(w)}`);
    /* 도는 동안에도 검토가 밀리면 선다. 저장했으니 이어진다 */ if (late()) {
      say(late());
      process.exit(9);
    }
  }
  S.reached = Math.max(S.reached, END);
  if (cmd === 'final') {
    S.final = E;
    delete S.going;
  }
  keep();
  say(cmd === 'final' ? '처음부터 끝까지 한 번에 마쳤다' : '끝까지 무사히 갔다. 남은 것은 final 이다');
}
