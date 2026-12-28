// 사람이 정말 하루를 사는가. 정해진 마당 둘에서 그 커밋의 엔진으로 스물네 시간을 살려 재고 docs/life.json 에 쌓는다
//   node tools/life.mjs                    쌓인 것. 요새 것부터
//   node tools/life.mjs ahead [커밋]       뒤에서 재어 둔다(안 적으면 HEAD). 합칠 때마다 부른다. 끊겼으면 다시 부른다. 적어 둔 데서 잇는다
//   node tools/life.mjs run [커밋]         앞에서 잰다. 끝날 때까지 기다린다
//   node tools/life.mjs wait [초]          뒤에서 재는 것이 끝나면 끝난다(안 적으면 540초)
//   node tools/life.mjs table [번호]       검토 기록(reports/reviews/<번호>.md)에 옮겨 적을 「## 하루」. 안 적으면 마지막 검토
//   node tools/life.mjs page <나올.html> [커밋] [앞 커밋]   재어 둔 하루로 하루 보기를 굽는다. 앞 커밋을 대면 고치기 앞의 하루도 나란히
//   node tools/life.mjs bad [커밋] [마당]  화면이 이상하다고 짚은 고름과 거꾸로 배운 것을 모두
// 검토 예순두 번이 못 찾은 잘못(물 마신 자리를 「목마른 데」로 배워 도망침)을 사용자가 하루 보기에서 한눈에 찾았다. 코드와 작은 장면만 보고 사람이 사는 하루를 아무도 안 읽어서다(12-28)
// 하루는 tools/why.mjs 가 뽑고, 이상한 고름과 되풀이는 하루 보기와 같은 셈(tools/whyday.js)으로 센다. 여기 따로 짠 셈은 「거꾸로 배운 것」 하나다
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { git } from './big.mjs';
import { keyOf, open } from './whyread.mjs';
import { seat, share } from './run.mjs';
const HOME = new URL('../', import.meta.url),
  here = (f) => fileURLToPath(new URL(f, HOME));
export const ROOM = here('run/life'),
  NOW = ROOM + '/now.json';
const BOOK = here('docs/life.json'),
  NEXT = ROOM + '/next.json',
  /* 이만큼은 느낌마다 다 적고, 그 앞의 것은 한 줄만 남긴다 */ FULL = 12,
  /* 이만큼(분) 한 줄도 안 나아가면 멎은 것이다 */ HANG = 20;
export const YARDS = ['날마만 있는 마당', '불이 없는 마당'],
  HOURS = 24;
/* 느낌이 이만큼을 넘으면 못 견디는 것이다 · 이만큼은 달라져야 겪은 것이다 */ const TOP = 90,
  MOVED = 3;
export const json = (f, no) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : no),
  put = (f, o) => (fs.mkdirSync(path.dirname(f), { recursive: true }), fs.writeFileSync(f + '~', o), fs.renameSync(f + '~', f));
const r = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d,
  stamp = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 16).replace('T', ' ');
export { keyOf };
/* 하루 보기와 같은 셈(tools/whyday.js)으로 묻는 말. 이상한 고름과 되풀이는 whyread 의 open 이 다 세어 둔다 */ const ASK = `DAYS.map((d) => {
  D = d; T = d.end;
  const n = {}, W = [];
  for (const p of d.picks) (n[title(p).replace(/[\\d.]+(m|kg|개)/g, '')] ??= []).push(p);
  /* 줄었는데 는다고, 늘었는데 준다고 배웠다. 또는 그대로인데 한 시간도 안 되어 끝까지 간다고 배웠다. 한 때의 한 느낌을 하나로 센다 */ let of = 0;
  for (const o of d.learned) for (const g of new Set(o.know.map((k) => k[1]))) {
    const G = o.g[d.G[g]]; if (!G) continue;
    of++;
    const real = G[2] - G[0], L = o.know.filter((k) => k[1] === g && (Math.abs(real) >= ${MOVED} ? Math.abs(k[3] - k[2]) >= ${MOVED} && (k[3] - k[2]) * real < 0 && k[3] * real < 0 : Math.abs(real) < 0.5 && Math.abs(k[3] - k[2]) >= FAST && Math.abs(k[3]) >= FAST)).sort((a, b) => Math.abs(b[3] - b[2]) - Math.abs(a[3] - a[2]));
    if (L.length) W.push({ t: o.t, say: \`\${NAME[d.G[g]] ?? d.G[g]} 정말은 \${G[0]} → \${G[2]}인데 「\${say(key(L[0][0]))}」을 \${L[0][2]}에서 \${ro(L[0][3])}\` });
  }
  const tidy = (x) => x.replace(/ +/g, ' ').trim(), all = Object.entries(n).sort((a, b) => b[1].length - a[1].length)[0];
  return {
    picks: d.picks.length,
    /* 셈이 터진 것은 따로 센다: 12-29에 새로 짚기 시작했다 */ burst: d.picks.filter((p) => p.burst).length,
    strange: d.picks.filter((p) => p.strange.length > (p.burst ? 1 : 0)).map((p) => ({ t: p.t, say: tidy(title(p) + ': ' + p.strange[0]) })),
    again: d.picks.filter((p) => p.many > 5).length,
    most: all ? [tidy(all[0]), all[1].length] : null,
    wrong: W, of,
    last: d.picks.length ? tidy(title(d.picks.at(-1))) : '',
  };
});`;
export const read = (files) => JSON.parse(JSON.stringify(open(files.map((f) => [f])).run(ASK)));
const FEEL = ['배고픔', '목마름', '졸림', '지침', '추위', '볼일', '배김', '때'];
/* 뽑은 하루 하나를 수로 */ export const measure = (file) => {
  const d = JSON.parse(fs.readFileSync(file, 'utf8')),
    [q] = read([file]),
    hour = (t) => r((t - d.t0) / 3600, 2),
    dead = d.body.find((b) => b[4] === 2)?.[0],
    end = dead ?? d.end,
    over = {};
  d.feel.forEach((f, i) => {
    if (f[0] >= end) return;
    const h = (Math.min(end, d.feel[i + 1]?.[0] ?? end) - f[0]) / 3600;
    [...FEEL.map((g, k) => [g, f[k + 1]]), ['앓음', f[10]], ['다침', f[11]]].forEach(([g, v]) => v > TOP && (over[g] = (over[g] ?? 0) + h));
  });
  /* 숨지기 앞에 심하던 것. 엔진은 까닭을 말로 적지 않으므로 느낌에서 읽는다 */ const why = () => {
    const p = d.picks.filter((x) => x.t <= dead).at(-1),
      f = d.feel.filter((x) => x[0] <= dead).at(-1),
      G = { ...Object.fromEntries(FEEL.map((g, k) => [g, f?.[k + 1] ?? 0])), 앓음: Math.max(f?.[10] ?? 0, p?.g.sick ?? 0), 다침: Math.max(f?.[11] ?? 0, p?.g.hurt ?? 0), 숨참: p?.g.breath ?? 0 },
      on = Object.values(d.things).find((o) => o.L.some(([t, s]) => t <= dead && dead - t < 1800 && s?.worn && s.lit));
    return [on ? `입은 ${on.kind}에 불` : '', ...Object.entries(G).filter(([, v]) => v >= 70).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g, v]) => `${g} ${r(v, 0)}`)].filter(Boolean).join(' · ') || '모름';
  };
  return {
    lived: hour(end),
    ...(dead ? { dead: `${why()}. 마지막에 고른 것 「${q.last}」` } : {}),
    ...(d.broke ? { broke: `${hour(d.broke.t)}시간 ${d.broke.why}` } : {}),
    picks: q.picks,
    strange: q.strange.length,
    burst: q.burst,
    over: Object.fromEntries(Object.entries(over).filter(([, h]) => h >= 0.05).map(([g, h]) => [g, r(h)])),
    again: q.again,
    ...(q.most ? { most: q.most } : {}),
    wrong: q.wrong.length,
    of: q.of,
    say: [...q.strange.slice(0, 2), ...q.wrong.slice(0, 2)].map((x) => `${clock(x.t)} ${x.say}`),
  };
};
/* 뽑거나 세는 도구가 죽으면 사람이 못 산 것이 아니라 하루를 못 잰 것이다. 0시간 산 것으로 치면 다음 하루가 늘 「나아진 것」이 된다 */ const DEAD = /^(뽑다|셈하다) 죽었다/,
  spoil = (m) => (DEAD.test(m.broke ?? '') ? m.broke : null);
/* 그 하루에서 도구가 죽어 못 잰 마당과, 세계가 스스로 선 마당. 둘은 다른 일이다: 하나는 도구를 고치고, 하나는 세계를 되살린다 */ export const unread = (rec) => Object.entries(rec.yards).filter(([, m]) => spoil(m)),
  stopped = (rec) => Object.entries(rec.yards).filter(([, m]) => m.broke && !spoil(m));
const sure = (file, bad) => {
  const none = { lived: 0, picks: 0, strange: 0, over: {}, again: 0, wrong: 0, of: 0, say: [] };
  if (DEAD.test(bad)) return { ...none, broke: bad };
  try {
    const m = measure(file);
    return bad ? { ...m, broke: bad } : m;
  } catch (e) {
    return { ...none, broke: '셈하다 죽었다: ' + String(e.message).split('\n')[0].slice(0, 200) };
  }
};
/* 뽑는 도구의 지문. 도구 때문에 못 잰 하루는 도구가 바뀌면 다시 잰다 */ const toolsOf = (at) => createHash('sha1').update(git('ls-tree', '-r', at, '--', 'tools').split('\n').filter((l) => /\/why[^/]*$|\/facts\.mjs$/.test(l)).join('\n')).digest('hex').slice(0, 10),
  spoiled = (rec, at) => !!rec?.yards && Object.values(rec.yards).some(spoil) && rec.tools !== toolsOf(at);
/* 검토 기록에 이 하루의 것이 옮겨졌는지 알아보는 글 */ export const mark = (m) => (spoil(m) ? '하루를 못 쟀다' : `${m.lived}시간 살았다`);
const clock = (t) => `${String(Math.floor(t / 3600) % 24).padStart(2, '0')}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}`;
/* 견줄 수. 모두 클수록 나쁘다. 산 동안이 다르면 스물네 시간어치로 고쳐 본다. 뒤의 수는 이만큼까지는 우연으로 본다(잠정: 하루는 작은 고침에도 딴 길로 간다) */ const LINES = (m) => {
  const day = HOURS / Math.max(1, m.lived);
  /* 못 잰 것은 다른 수를 말하지 않는다 */ if (spoil(m)) return { '하루를 못 잼': [1, 0] };
  return {
    '하루를 못 잼': [0, 0],
    '못 산 시간': [Math.max(0, r(HOURS - m.lived)), 0.5],
    '세계가 멈춤': [m.broke ? 1 : 0, 0],
    '이상한 고름 몫': [m.picks ? r((100 * m.strange) / m.picks) : 0, 4],
    /* 이 칸이 없던 때의 기록에는 견줄 것이 없다. 0이라 치면 헛막는다 */ ...(m.burst === undefined ? {} : { '터진 값 몫': [m.picks ? r((100 * m.burst) / m.picks) : 0, 4] }),
    '90 넘은 시간': [r(Object.values(m.over).reduce((s, h) => s + h, 0) * day), 2],
    되풀이: [r(m.again * day, 0), 8],
    '거꾸로 배운 것': [r(m.wrong * day, 0), 1],
  };
};
/* 하루 하나를 마당 · 이름 → 수로 펼친다 */ export const flat = (rec) => Object.fromEntries(Object.entries(rec.yards).flatMap(([y, m]) => Object.entries(LINES(m)).map(([g, [v]]) => [`${y} · ${g}`, v])));
const slack = Object.fromEntries(Object.entries(LINES({ lived: 24, picks: 1, strange: 0, burst: 0, over: {}, again: 0, wrong: 0 })).map(([g, [, s]]) => [g, s]));
/* 잣대 ref 와 견준다. up 은 우연으로 볼 만큼을 넘어 나빠진 것, ref 는 다음 검토의 잣대다. 조금씩 나빠지는 것이 쌓이면 걸리게, 넘을 때만 잣대를 옮긴다 */ export const against = (ref, now) => {
  /* 이번에 못 잰 것의 잣대는 그대로 남는다 */ const next = { ...ref },
    up = [],
    down = [];
  for (const [g, v] of Object.entries(now)) {
    /* 못 재는 것에는 익숙해지지 않는다. 늘 까닭을 묻는다 */ if (g.endsWith('하루를 못 잼')) {
      if (v) up.push({ g, was: 0, now: v });
      continue;
    }
    /* 선 세계는 처음 재는 것이라도 봐주지 않는다 */ const was = ref?.[g] ?? (g.endsWith('세계가 멈춤') ? 0 : undefined),
      s = slack[g.split(' · ')[1]];
    if (was === undefined) next[g] = v;
    else if (v > was + s) up.push({ g, was, now: v }), (next[g] = v);
    else if (v < was - s) down.push({ g, was, now: v }), (next[g] = v);
    else next[g] = was;
  }
  return { up, down, ref: next };
};
const say = (m, w) => {
  const had = (f) => (w ? `(앞 ${f(w)})` : ''),
    part = (x) => `${x.strange}/${x.picks} ${x.picks ? r((100 * x.strange) / x.picks, 0) : 0}%`,
    over = (x) => Object.entries(x.over).sort((a, b) => b[1] - a[1]).map(([g, h]) => `${g} ${h}`).join(', ') || '없음';
  if (spoil(m)) return `${mark(m)}. ${m.broke}`;
  return [
    `${mark(m)}${had((x) => x.lived)}${m.dead ? `. 숨진 까닭: ${m.dead}` : ''}`,
    ...(m.broke ? [`세계가 멈췄다: ${m.broke.length > 100 ? m.broke.slice(0, 100) + ' …' : m.broke}`] : []),
    `이상한 고름 ${part(m)}${had(part)}`,
    `90 넘은 시간 ${over(m)}${had(over)}`,
    `되풀이 ${m.again}${had((x) => x.again)}${m.most ? `, 가장 많은 것 「${m.most[0]}」 ${m.most[1]}번` : ''}`,
    `거꾸로 배운 것 ${m.wrong}/${m.of}${had((x) => `${x.wrong}/${x.of}`)}`,
  ].join(' · ');
};
/* 검토 기록에 옮겨 적을 글 */ export const table = (rec, was, A) =>
  ['## 하루', '', `잰 판 ${rec.at}${was ? `, 앞 검토의 판 ${was.at}` : ', 처음 재는 것이라 앞의 것이 없음'}`, '', ...Object.entries(rec.yards).map(([y, m]) => `- ${y}: ${say(m, was?.yards[y])}`), `- 나빠진 것: ${A?.up.map((x) => `${x.g} ${x.was} → ${x.now}`).join(' / ') || '없음'}`, `- 나아진 것: ${A?.down.map((x) => `${x.g} ${x.was} → ${x.now}`).join(' / ') || '없음'}`].join('\n');

/* 도구가 죽어 못 잰 것은 하루의 결과가 아니다. 장부에 두지 않는다 */ export const book = () => json(BOOK, []).filter((o) => !o.yards || !unread(o).length);
/* 뒤에서 하던 딴 일(되살리기)이 끝났을 때, 기다리던 것이 있으면 잇는다 */ export const resume = () => {
  const [at, ...rest] = json(NEXT, []);
  fs.rmSync(NOW, { force: true });
  if (!at) return null;
  put(NEXT, JSON.stringify(rest));
  return ahead(at);
};
const enter = (rec) => {
  const L = [...book().filter((o) => o.key !== rec.key), rec].sort((a, b) => (a.when < b.when ? -1 : 1)),
    n = L.length - FULL;
  /* 오래된 것은 견줄 수만 */ put(BOOK, '[\n' + L.map((o, i) => JSON.stringify(i < n && o.yards ? { at: o.at, key: o.key, when: o.when, was: flat(o) } : o)).join(',\n') + '\n]\n');
};
/* 그 커밋의 하루. 뒤에서 재어 둔 것이 있으면 장부로 옮긴다 */ export const find = (at) => {
  const key = keyOf(at),
    had = book().find((o) => o.key === key && o.yards);
  if (had && !spoiled(had, at)) return had;
  let done = json(`${ROOM}/${key}/done.json`, null);
  if (spoiled(done, at)) done = null;
  if (done && !unread(done).length) enter(done);
  return done;
};
const alive = (pid) => {
  try {
    return execFileSync('ps', ['-o', 'args=', '-p', String(pid)], { encoding: 'utf8' }).match(/life\.mjs|revive\.mjs/) !== null;
  } catch {
    return false;
  }
};
/* 지금 재고 있는 것 { key, at, pid, start, yard, hour } */ export const running = () => {
  const n = json(NOW, null);
  if (!n || !alive(n.pid)) return null;
  if (n.say) return n;
  const y = YARDS.findIndex((_, i) => !fs.existsSync(`${ROOM}/${n.key}/${i}.ok`)),
    log = y < 0 ? '' : fs.existsSync(`${ROOM}/${n.key}/${y}.log`) ? fs.readFileSync(`${ROOM}/${n.key}/${y}.log`, 'utf8') : '';
  return { ...n, yard: y < 0 ? '셈하는 중' : YARDS[y], ...(log && !log.includes('자리를 얻음') ? { line: 1 } : {}), hour: +(log.match(/[\d.]+(?=시간 · 고른)/g)?.at(-1) ?? 0), step: `${Math.max(0, y) + 1}/${YARDS.length}` };
};
/* 재다가 제풀에 죽었으면 그 끝말 */ export const fell = () => {
  const n = json(NOW, null),
    log = ROOM + '/ahead.log';
  return n && !alive(n.pid) && !fs.existsSync(`${ROOM}/${n.key}/done.json`) ? `${n.at}의 하루를 재던 것이 도중에 죽었다: ${(fs.existsSync(log) ? fs.readFileSync(log, 'utf8').match(/^\w*Error.*$/gm)?.at(-1) : '') ?? '까닭 모름'}. node tools/life.mjs ahead ${n.at} 로 잇는다` : null;
};
/* 재고 있거나 차례를 기다리나 */ export const coming = (key) => {
  const n = running(),
    q = json(NEXT, []);
  return !!n && (n.key === key || q.some((at) => keyOf(at) === key));
};
export const telling = (n) => n.say ? `${n.say}: ${Math.round((Date.now() - n.start) / 60000)}분 지남` : `${n.at}의 하루를 재는 중: ${n.step} ${n.yard} ${n.line ? '자리가 나기를 기다린다' : `${n.hour}시간째`}, ${Math.round((Date.now() - n.start) / 60000)}분 지남`;
/* 그 커밋의 엔진과 도구를 따로 꺼낸다 */ export const unpack = (at, src) => {
  fs.mkdirSync(src, { recursive: true });
  const tar = spawnSync('sh', ['-c', `git archive ${at} engine scenes/tmp tools | tar -x -C "$0"`, src], { cwd: here('.'), encoding: 'utf8' });
  if (tar.status) throw new Error(tar.stderr);
  /* 모듈로 읽히게 */ fs.writeFileSync(src + '/package.json', '{"type":"module"}\n');
};
/* 그 폴더의 엔진으로 마당 하나를 살린다. raw.save 가 있으면 거기서 잇는다. { code, cut 밖에서 끊겼나, hung 멎었나 } */ export const spin = async (src, raw, yard, hours, paper) => {
  const log = fs.openSync(paper, 'w');
  /* 하루도 시험과 한 줄에 선다. 검토가 기다리는 것이라 시험들의 앞에 선다 */ fs.writeSync(log, '줄을 선다\n');
  const free = await seat(`하루 ${yard}`, () => {}, true);
  fs.writeSync(log, '자리를 얻음\n');
  let hung = false,
    rest = false,
    leave = free;
  const [code, cut] = await new Promise((go) => {
    const p = spawn('nice', ['-n', '5', process.execPath, 'tools/why.mjs', String(hours), '6', raw, yard], { cwd: src, env: { ...process.env, MAGE_SEAT: '1' }, stdio: ['ignore', log, log] });
    /* 줄이 길면 몇 분마다 양보하고 멈춰 있는다. 그동안은 멎은 것이 아니다 */ leave = share(p.pid, `하루 ${yard}`, free, {
      on: (stop) => {
        rest = stop;
        fs.writeSync(log, stop ? '줄에 양보함\n' : '다시 자리를 얻음\n');
      },
    });
    /* 세계가 서지도 나아가지도 않는다 */ const eye = setInterval(() => !rest && Date.now() - fs.statSync(paper).mtimeMs > HANG * 60000 && ((hung = true), p.kill('SIGKILL')), 10000);
    p.on('close', (...a) => (clearInterval(eye), go(a)));
  });
  leave();
  fs.closeSync(log);
  return { code, cut, hung };
};
/* 그 커밋의 엔진을 따로 꺼내 살린다. 이 폴더에서 고치는 것과 섞이지 않는다. 한 번에 하나만 돌린다 */ const live = async (at) => {
  const key = keyOf(at),
    dir = `${ROOM}/${key}`,
    src = dir + '/src';
  const done = json(dir + '/done.json', null);
  if (done && !spoiled(done, at)) return done;
  /* 도구가 죽어 못 잰 마당만 다시 */ if (done) for (const [i, y] of YARDS.entries()) if (!done.yards[y] || spoil(done.yards[y])) fs.rmSync(`${dir}/${i}.ok`, { force: true });
  fs.mkdirSync(src, { recursive: true });
  put(NOW, JSON.stringify({ key, at, pid: process.pid, start: Date.now() }));
  unpack(at, src);
  for (const [i, y] of YARDS.entries()) {
    const raw = `${dir}/${i}.json`;
    if (fs.existsSync(`${dir}/${i}.ok`)) continue;
    const paper = `${dir}/${i}.log`,
      { code, cut, hung } = await spin(src, raw, y, HOURS, paper);
    /* 밖에서 끊은 것이면 다음에 적어 둔 데서 잇는다 */ if (cut && !hung) throw new Error('끊겼다: ' + cut);
    /* 도구나 엔진이 죽은 것도 결과다. 안 적으면 검토가 영영 닫히지 않는다 */ fs.writeFileSync(`${dir}/${i}.ok`, hung ? `${HANG}분 넘게 나아가지 않았다` : code ? '뽑다 죽었다: ' + (fs.readFileSync(paper, 'utf8').match(/^\w*Error.*$/m)?.[0] ?? '까닭 모름').slice(0, 200) : '');
    /* 세계가 섰으면 서기 바로 앞의 세계를 남겨 둔다. 되살릴 때 처음부터 다시 살리지 않아도 된다(tools/revive.mjs) */ if (code || !(hung || json(raw, {}).broke)) fs.rmSync(raw + '.save', { force: true });
    /* 뽑는 도구는 이 폴더의 머리를 적는다. 정말 산 판으로 바로잡는다 */ if (fs.existsSync(raw)) put(raw, JSON.stringify({ ...json(raw), at: git('log', '-1', '--format=%h %cd', '--date=format:%m-%d %H:%M', at) }));
  }
  const rec = { at, key, tools: toolsOf(at), when: stamp(), sec: Math.round((Date.now() - json(NOW).start) / 1000), yards: Object.fromEntries(YARDS.map((y, i) => [y, sure(`${dir}/${i}.json`, fs.readFileSync(`${dir}/${i}.ok`, 'utf8'))])) };
  put(dir + '/done.json', JSON.stringify(rec));
  fs.rmSync(src, { recursive: true, force: true });
  /* 뽑은 하루는 요새 것만 둔다. 하나가 몇 MB다 */ const old = fs.readdirSync(ROOM).filter((d) => fs.existsSync(`${ROOM}/${d}/done.json`)).sort((a, b) => fs.statSync(`${ROOM}/${b}/done.json`).mtimeMs - fs.statSync(`${ROOM}/${a}/done.json`).mtimeMs);
  for (const d of old.slice(6)) fs.rmSync(`${ROOM}/${d}`, { recursive: true, force: true });
  return rec;
};
/* 뒤에서 재기 시작한다. 이미 있거나 돌고 있으면 그렇다고만 한다. need: 도는 검토가 기다리는 것이라 끊으면 안 되는 열쇠들 */ export const ahead = (at, need = []) => {
  at = git('rev-parse', '--short', at + '^{commit}');
  if (find(at)) return `${at}의 하루는 이미 쟀다`;
  const key = keyOf(at),
    n = running();
  if (n?.key === key) return telling(n);
  if (n && (n.say || need.includes(n.key))) {
    /* 차례를 기다리는 것도 검토가 기다리는 것만 남기고 새것으로 바꾼다 */ put(NEXT, JSON.stringify([...json(NEXT, []).filter((o) => o !== at && need.includes(keyOf(o))), at]));
    return `${telling(n)}. 끝나면 이어서 ${at}을 잰다`;
  }
  /* 더 새 판이 왔으니 앞의 것은 그만둔다. 적어 둔 데까지는 남는다 */ if (n) process.kill(-n.pid);
  fs.mkdirSync(ROOM, { recursive: true });
  const log = fs.openSync(ROOM + '/ahead.log', 'a'),
    p = spawn(process.execPath, [fileURLToPath(import.meta.url), 'run', at, '뒤'], { cwd: here('.'), detached: true, stdio: ['ignore', log, log] });
  p.unref();
  put(NOW, JSON.stringify({ key, at, pid: p.pid, start: Date.now() }));
  return `${at}의 하루를 뒤에서 재기 시작했다. 마당 둘에 10분쯤 걸린다. 다 되면 검토를 띄우거나 table 할 때 docs/life.json 에 든다`;
};
if (fs.existsSync(process.argv[1] ?? '') && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const [cmd, x, y] = process.argv.slice(2),
    stop = (s) => (console.error(s), process.exit(1)),
    commit = (q) => git('rev-parse', '--short', (q ?? 'HEAD') + '^{commit}'),
    P = json(here('run/pulse.json'), { reviews: [] });
  if (!cmd) {
    const n = running(),
      had = new Set(book().map((o) => o.key)),
      done = fs.existsSync(ROOM) ? fs.readdirSync(ROOM).filter((d) => !had.has(d)).map((d) => json(`${ROOM}/${d}/done.json`, null)).filter(Boolean) : [],
      L = [...book(), ...done].sort((a, b) => (a.when < b.when ? -1 : 1));
    if (n ?? fell()) console.log(n ? telling(n) : fell());
    if (!L.length) console.log('아직 잰 하루가 없다. node tools/life.mjs ahead');
    for (const o of L.slice(-8).reverse()) {
      if (!o.yards) console.log(`${o.at} ${o.when} ${Object.entries(o.was).filter(([, v]) => v).map(([g, v]) => `${g} ${v}`).join(' / ')}`);
      else for (const [q, m] of Object.entries(o.yards)) console.log(`${o.at} ${o.when} ${q}: ${say(m)}`);
    }
  } else if (cmd === 'ahead') console.log(ahead(x ?? 'HEAD', P.reviews.filter((o) => o.life && !o.life.ref).map((o) => o.life.key)));
  else if (cmd === 'run') {
    let at = commit(x);
    for (;;) {
      const n = running();
      if (n && n.pid !== process.pid) stop('이미 재고 있다. ' + telling(n));
      const rec = await live(at);
      /* 뒤에서 도는 동안 합치는 이의 폴더를 건드리지 않는다. 장부에는 그 이가 부르는 명령이 옮긴다 */ if (y === '뒤') console.log(`${rec.at} ${rec.when} ${rec.sec}초`);
      else console.log(table(find(at)));
      const [next, ...rest] = json(NEXT, []);
      put(NEXT, JSON.stringify(rest));
      if (!next) break;
      at = next;
    }
    fs.rmSync(NOW, { force: true });
  } else if (cmd === 'wait') {
    const end = Date.now() + (+(x ?? 540) || 540) * 1000;
    while (running() && Date.now() < end) await new Promise((go) => setTimeout(go, 5000));
    const n = running();
    console.log(n ? telling(n) : fell() ?? '재고 있는 것이 없다');
  } else if (cmd === 'table') {
    const q = P.reviews.find((o) => o.n === +x) ?? P.reviews.at(-1) ?? stop('검토 기록이 없다'),
      rec = find(q.at) ?? stop(`${q.at}의 하루를 아직 안 쟀다. ${running() ? telling(running()) : 'node tools/life.mjs ahead ' + q.at}`),
      was = P.reviews.filter((o) => o.n < q.n && o.life).at(-1);
    console.log(table(rec, was && book().find((o) => o.key === was.life.key && o.yards), against(was?.life.ref, flat(rec))));
  } else if (cmd === 'page') {
    if (!x) stop('page <나올.html> [커밋] [앞 커밋]');
    const [now, was] = [y ?? 'HEAD', process.argv[5]].map((q) => q && commit(q)),
      raw = (at, i) => {
        const f = `${ROOM}/${keyOf(at)}/${i}.json`;
        return fs.existsSync(f) ? f : stop(`${at}의 뽑은 하루가 이 폴더에 없다. node tools/life.mjs ahead ${at}`);
      };
    console.log(execFileSync(process.execPath, [here('tools/whypage.mjs'), path.resolve(x), `${raw(now, 0)}=${YARDS[0]}`, ...(was ? [`${raw(was, 0)}=${YARDS[0]}, 고치기 전(${was})`] : []), `${raw(now, 1)}=${YARDS[1]}`], { encoding: 'utf8' }).trim());
    console.log(`올린 다음에 적는다: node tools/shown.mjs up "하루 보기" <판> ${x}`);
  } else if (cmd === 'bad') {
    const dir = `${ROOM}/${keyOf(commit(x))}`;
    YARDS.forEach((q, i) => {
      if (y && y !== q) return;
      if (!fs.existsSync(`${dir}/${i}.json`)) return console.log(`${q}: 뽑은 하루가 이 폴더에 없다`);
      const [o] = read([`${dir}/${i}.json`]);
      console.log(`${q}: 이상한 고름 ${o.strange.length}/${o.picks}, 거꾸로 배운 것 ${o.wrong.length}/${o.of}`);
      for (const z of [...o.strange, ...o.wrong].sort((a, b) => a.t - b.t)) console.log(`  ${clock(z.t)} ${z.say}`);
    });
  } else stop('쓰는 법: life.mjs · ahead [커밋] · run [커밋] · wait [초] · table [번호] · page <나올.html> · bad [커밋] [마당]');
}
