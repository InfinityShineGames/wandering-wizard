// 뒤집어 찾는다(사용자 2026-12-30 15:57). reads.mjs 가 찾은 어긴 자리마다 그 표시만, 그 자리에서만 뒤집어 돌려주고 시험의 작은 장면들을 다시 산다. 끝이 달라지면 그 표시가 결과를 정하는 것이다
//   node tools/flipall.mjs [--scenes 5] [--part 1/4]      run/flips.json 에 적고 많이 달라지는 차례로 보인다. 자리마다 그것을 읽는 장면을 이만큼까지
//   node tools/flipall.mjs size [--part 1/4]              재질의 수(튼튼함 · 무게 · 뻣뻣함 · 열)를 열 배와 십분의 일로 바꿔도 끝이 하나도 안 달라지는 장면. 숫자나 순서로 박은 데의 후보다. run/sizes.json
//     --sec 150   이만큼(초)만 돌고 선다. 같은 줄을 다시 부르면 남은 것부터 잇는다. 나눠 돈 것은 run/flips-<조각>.json 에 쌓이고 show 가 모아 보인다
//   node tools/flipall.mjs show [size]                     앞에 적은 것을 다시 보인다
// 뒤집는 법: 달림 · 걸림 · 몸인가는 있던 것을 없다고, 흐름 · 묽음 · 산 것인지는 반대로, 자세는 누움 ↔ 섬, 이름은 비교에서만 다른 이름으로. 없던 달림을 지어 주지는 않는다(무엇에 달렸는지 지어내야 한다)
// 끝: 물건마다 이름 · 양 · 자리(5cm) · 어디에 있나 · 젖음 · 온도(10도) · 타나, 몸마다 산 것인지 · 자세 · 느낌 · 상처. 시험의 단언이 떨어지는 것도 달라진 것으로 친다
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
process.env.MAGE_SEAT ??= '1';
const ROOT = new URL('../', import.meta.url),
  A = process.argv.slice(2),
  opt = (k, d) => ((i) => (i < 0 ? d : A[i + 1]))(A.indexOf(k)),
  J = (f) => JSON.parse(fs.readFileSync(new URL('run/' + f, ROOT), 'utf8')),
  id = (q) => `${q.at} ${q.key}`,
  name = (s) => `${s.file}#${s.name}`,
  /* 한 자리가 이만큼(ms) 말이 없으면 안 끝나는 것으로 본다 */ HUSH = 90000,
  PROPS = { 튼튼함: ['hard', 'hold'], 무게: ['dens'], 뻣뻣함: ['stiff'], 열: ['c', 'lead'] };
const size = A[0] === 'size' || A[1] === 'size',
  FILE = size ? 'sizes.json' : 'flips.json';
const show = (R) => {
  if (size) {
    const O = R.filter((r) => r.same);
    console.log(`장면 ${R.length} 가운데 재질의 수를 열 배와 십분의 일로 바꿔도 끝이 같은 것 ${O.length}`);
    for (const r of O) console.log(`  ${r.scene}`);
    for (const k in PROPS) console.log(`${k}을(를) 바꿔도 같은 장면 ${R.filter((r) => r.by && !r.by[k]).length}`);
    return;
  }
  /* 몸이 없다고 하면 어느 장면이든 서는 데는 몸의 값을 꺼내는 데이지 가르는 데가 아니다 */ const pull = R.filter((r) => r.n && r.id.endsWith('bodies.of') && r.fell === r.n),
    O = R.filter((r) => r.n && !pull.includes(r)).map((r) => ({ ...r, w: r.changed / r.n })).sort((a, b) => b.w - a.w || b.lines - a.lines);
  console.log(`뒤집어 본 자리 ${O.length} · 끝이 달라진 자리 ${O.filter((r) => r.changed).length} · 안 달라진 자리 ${O.filter((r) => !r.changed).length} · 뒤집을 장면이 없던 자리 ${R.filter((r) => !r.n).length} · 몸의 값을 꺼내기만 하는 자리 ${pull.length}`);
  for (const r of O.filter((r) => r.changed)) console.log(`  ${r.id}  장면 ${r.changed}/${r.n}, 달라진 물건과 몸 ${r.lines}${r.fell ? `, 섬 ${r.fell}` : ''}  ${r.line.slice(0, 100)}`);
};
const [p, of] = opt('--part', '1/1').split('/').map(Number),
  mine = FILE.replace('.json', `-${p}.json`);
if (A[0] === 'show') {
  const D = new URL('run/', ROOT),
    R = fs.readdirSync(D).filter((f) => f.startsWith(FILE.replace('.json', '-'))).flatMap((f) => J(f));
  fs.writeFileSync(new URL(FILE, D), JSON.stringify(R));
  show(R);
}
else if (A[0] === 'work') {
  /* 아이: 일감을 받아 하나마다 한 줄씩 낸다 */ const tap = await import('./tap.mjs'),
    todo = JSON.parse(fs.readFileSync(0, 'utf8')),
    T = new Map(),
    BASE = new Map(),
    out = (o) => fs.writeSync(1, JSON.stringify(o) + '\n');
  const get = async (n) => {
    const f = n.split('#')[0];
    if (!T.has(f)) {
      await import(`../engine/test/${f}.test.js`);
      T.set(f, new Map(tap.collect().map((t) => [t.name, t.fn])));
    }
    return T.get(f).get(n.slice(f.length + 1));
  };
  /* 한 번 산 끝 */ const live = async (n) => {
    const fn = await get(n);
    tap.WORLDS.length = 0;
    let bad = '';
    try {
      await fn({ diagnostic() {} });
    } catch (e) {
      bad = e.code === 'ERR_ASSERTION' ? '떨어짐' : '섬 ' + e.message.slice(0, 80);
    }
    const P = tap.WORLDS.map((w) => {
      try {
        return tap.print(w);
      } catch {
        return new Map([['못 읽음', '']]);
      }
    });
    return { bad, P };
  };
  const apart = (a, b) => {
    let n = 0;
    for (let i = 0; i < Math.max(a.P.length, b.P.length); i++) {
      const [x, y] = [a.P[i] ?? new Map(), b.P[i] ?? new Map()];
      for (const k of new Set([...x.keys(), ...y.keys()])) if (x.get(k) !== y.get(k)) n++;
    }
    return { n, bad: a.bad !== b.bad };
  };
  /* 두 번 살아 같은 장면만 쓴다 */ const base = async (n) => {
    if (!BASE.has(n)) {
      const a = await live(n),
        d = apart(a, await live(n));
      BASE.set(n, d.n || d.bad || a.bad ? null : a);
    }
    return BASE.get(n);
  };
  const scaled = (keys, by) => (L) => {
    const go = (m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, keys.includes(k) && typeof v === 'number' ? v * by : k === 'across' ? go(v) : v]));
    return { ...L, truth: { ...L.truth, mats: Object.fromEntries(Object.entries(L.truth.mats).map(([k, m]) => [k, go(m)])) } };
  };
  for (const q of todo) {
    if (q.scene) {
      const b = await base(q.scene),
        by = {};
      if (b)
        for (const k in PROPS)
          for (const x of [10, 0.1]) {
            tap.LAND.change = scaled(PROPS[k], x);
            const d = apart(b, await live(q.scene));
            tap.LAND.change = null;
            by[k] = (by[k] ?? 0) + d.n + (d.bad ? 1 : 0);
          }
      out({ i: q.i, ...(b ? { scene: q.scene, by, same: Object.values(by).every((v) => !v) } : { scene: q.scene, off: 1 }) });
      continue;
    }
    const r = { i: q.i, id: q.id, line: q.line, n: 0, changed: 0, lines: 0, fell: 0, in: [] };
    for (const n of q.scenes) {
      const b = await base(n);
      if (!b) continue;
      const F = new Set(tap.SITES.flatMap((s, i) => (`${s.at} ${s.key === 'of' ? 'bodies.of' : s.key === '이름' ? [...(s.keys ?? [])].join('/') : s.key}` === q.id ? [i] : [])));
      tap.S.hits = 0;
      tap.S.flip = F;
      const l = await live(n);
      tap.S.flip = null;
      if (!tap.S.hits) continue;
      const d = apart(b, l);
      r.n++;
      if (d.n || d.bad) r.changed++, (r.lines += d.n), r.in.push(n);
      if (l.bad.startsWith('섬')) r.fell++;
    }
    out(r);
  }
} else {
  const { guilty } = await import('./reads.mjs'),
    R = J('reads.json'),
    S = R.scenes.filter((s) => !s.bad && s.ms < 4000).sort((a, b) => a.ms - b.ms);
  let todo = size
    ? S.map((s) => ({ scene: name(s) }))
    : guilty(R.sites)
        .filter((q) => !q.ok && !(q.use !== '비교' && ['kind', 'like'].includes(q.key)))
        .map((q) => {
          const seen = {},
            /* 파일마다 하나씩 먼저 */ L = S.filter((s) => s.sites.includes(`${q.at} ${q.key === 'bodies.of' ? 'of' : q.key}`)).map((s) => [(seen[s.file] = (seen[s.file] ?? 0) + 1), s]).sort((a, b) => a[0] - b[0]).slice(0, +opt('--scenes', 5)).map(([, s]) => name(s));
          return { id: id(q), line: q.line, scenes: L };
        });
  const DONE = fs.existsSync(new URL('run/' + mine, ROOT)) ? J(mine) : [],
    had = new Set(DONE.map((r) => r.i)),
    end = Date.now() + 1000 * opt('--sec', 1e9);
  /* 같은 장면을 쓰는 것끼리 잇댄다 */ todo = todo.map((q, i) => ({ ...q, i })).filter((q) => q.i % of === p - 1 && !had.has(q.i)).sort((a, b) => ((a.scenes?.[0] ?? '') < (b.scenes?.[0] ?? '') ? -1 : 1));
  while (todo.length && Date.now() < end) {
    const left = await new Promise((go) => {
      const c = spawn(process.execPath, [fileURLToPath(import.meta.url), 'work', ...(size ? ['size'] : [])], { stdio: ['pipe', 'pipe', 'ignore'] });
      let buf = '',
        n = 0,
        timer;
      let late = 0;
      const beat = () => (clearTimeout(timer), (timer = setTimeout(() => c.kill('SIGKILL'), HUSH))),
        stop = setTimeout(() => ((late = 1), c.kill('SIGKILL')), Math.max(1, end - Date.now()) > 2 ** 31 - 1 ? 2 ** 31 - 1 : Math.max(1, end - Date.now()));
      beat();
      c.stdin.end(JSON.stringify(todo));
      c.stdout.on('data', (d) => {
        beat();
        buf += d;
        for (let k; (k = buf.indexOf('\n')) >= 0; buf = buf.slice(k + 1)) DONE.push(JSON.parse(buf.slice(0, k))), n++;
        fs.writeFileSync(new URL('run/' + mine, ROOT), JSON.stringify(DONE));
      });
      c.on('close', () => {
        clearTimeout(timer);
        clearTimeout(stop);
        if (n < todo.length && late) return go([]);
        if (n < todo.length) DONE.push(size ? { i: todo[n].i, scene: todo[n].scene, off: 1 } : { i: todo[n].i, id: todo[n].id, line: todo[n].line, n: 1, changed: 1, lines: 0, fell: 1, hung: 1, in: [] });
        go(todo.slice(n + 1));
      });
    });
    todo = left;
  }
  fs.writeFileSync(new URL('run/' + mine, ROOT), JSON.stringify(DONE));
  console.log(`${p}/${of} 조각: ${DONE.length}개 돌림${todo.length ? '. 덜 끝났으면 같은 줄을 다시 부른다' : ''}`);
}
