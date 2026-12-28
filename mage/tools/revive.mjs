// 세계가 스스로 섰을 때 되살리는 길. 하루를 재다 세계가 서면 pulse.mjs 가 여기 명령을 찍어 준다
//   node tools/revive.mjs carry <멈춘 커밋> [마당]          서기 바로 앞의 세계를 scenes/stop/ 에 장면으로 옮긴다
//   node tools/revive.mjs again <장면.save>                 그 장면을 지금 이 폴더의 엔진으로 이어 살린다. 섰던 때를 한 시간 넘기면 0, 또 서거나 못 가르면 1. 고치는 동안 되풀이해 부른다
//   node tools/revive.mjs bisect <산 커밋> <멈춘 커밋> [마당]   어느 합침부터 서는지 이등분한다. 끊겨도 다시 부르면 잇는다
// 이등분은 서기 바로 앞의 세계를 앞 판의 엔진에 넣어 본다(한 번에 1분쯤). 산 커밋도 거기서 서면 그 세계는 이미 망가진 것이므로, 판마다 하루를 처음부터 살려 가른다(한 번에 몇 분)
// 12-29에 손으로 이등분하다 20분이 갔다
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { git } from './big.mjs';
import { HOURS, NOW, ROOM, YARDS, book, find, json, keyOf, put, resume, running, spin, stopped, telling, unpack } from './life.mjs';
const HOME = fileURLToPath(new URL('../', import.meta.url)),
  short = (x) => git('rev-parse', '--short', x + '^{commit}'),
  title = (x) => git('log', '-1', '--format=%h %s', x).slice(0, 110),
  within = (a, b) => {
    try {
      git('merge-base', '--is-ancestor', a, b);
      return true;
    } catch {
      return false;
    }
  };
/* 그 판 앞에서 마지막으로 하루를 다 산 커밋 */ export const lastGood = (at, yard) => book().filter((o) => o.yards?.[yard] && o.yards[yard].lived >= HOURS && !o.yards[yard].broke && within(o.at, at) && o.at !== at).at(-1)?.at ?? null;
/* 세계가 선 하루에 대해 할 일 */ export const rescue = (rec) =>
  stopped(rec)
    .map(([y, m]) => {
      const good = lastGood(rec.at, y);
      return [
        `세계가 섰다(${y}): ${m.broke.slice(0, 140)}`,
        '  도구가 죽은 것이 아니라 엔진의 고장이다. 검토보다 되살리기가 먼저다',
        `  1. 선 자리를 장면으로 옮긴다: node tools/revive.mjs carry ${rec.at} "${y}". 고친 뒤 그 장면만 again 으로 돌리면 곧 안다`,
        good ? `  2. 마지막으로 ${HOURS}시간 산 판은 ${good}. 어느 합침부터인지: node tools/revive.mjs bisect ${good} ${rec.at} "${y}"` : `  2. ${HOURS}시간 산 판이 장부에 없다. 앞 판 하나를 node tools/life.mjs run <커밋> 으로 재고 revive.mjs bisect 로 가른다`,
        '  3. 고침을 합치느라 커밋이 막히면, 까닭에 「세계가 멈춤: 무엇 때문이고 누가 고친다」를 적고 검토를 띄운다',
      ].join('\n');
    })
    .join('\n');
/* 장면 하나를 그 폴더의 엔진으로 until 까지. hour 는 섰던 때. { is: '섬' | '삶' | '모름', say } */ const probe = async (src, save, yard, until, hour) => {
  const dir = fs.mkdtempSync(path.join(ROOM, 'probe-')),
    raw = dir + '/day.json';
  try {
    if (save) fs.copyFileSync(save, raw + '.save');
    const { code, cut, hung } = await spin(src, raw, yard, until, dir + '/log'),
      d = json(raw, null);
    if (hung) return { is: '섬', say: '더 나아가지 않는다' };
    if (cut) throw new Error('끊겼다: ' + cut);
    if (code || !d) return { is: '모름', say: '재는 도구가 죽었다: ' + (fs.readFileSync(dir + '/log', 'utf8').match(/^\w*Error.*$/m)?.[0] ?? '까닭 모름').slice(0, 160) };
    const h = ((d.end - d.t0) / 3600).toFixed(2);
    if (d.broke) return { is: '섬', say: `${((d.broke.t - d.t0) / 3600).toFixed(2)}시간 ${d.broke.why.slice(0, 160)}` };
    /* 섰던 때에 닿지 못했으면 안 선다고 말할 수 없다 */ if ((d.end - d.t0) / 3600 < hour) return { is: '모름', say: `섰던 때(${hour.toFixed(2)}시간)에 닿기 앞, ${h}시간에 숨졌다${save ? '. 저장한 세계의 칸을 이 엔진이 달리 읽는 것일 수 있다' : ''}` };
    return { is: '삶', say: `${h}시간까지` };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
};
/* 그 판에서 선 마당 하나: { i, yard, hour, save } */ const where = (at, yard) => {
  const rec = find(at);
  if (!rec) throw new Error(`${at}의 하루를 이 폴더에서 재지 않았다. node tools/life.mjs run ${at}`);
  const y = stopped(rec).find(([q]) => !yard || q === yard)?.[0];
  if (!y) throw new Error(`${at}에서는 세계가 서지 않았다`);
  const i = YARDS.indexOf(y),
    raw = `${ROOM}/${keyOf(at)}/${i}.json`,
    d = json(raw, null);
  return { i, yard: y, why: rec.yards[y].broke, hour: d?.broke ? (d.broke.t - d.t0) / 3600 : rec.yards[y].lived, save: fs.existsSync(raw + '.save') ? raw + '.save' : null };
};
if (fs.existsSync(process.argv[1] ?? '') && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const [cmd, a, b, c] = process.argv.slice(2),
    stop = (s) => (console.error(s), process.exit(1));
  try {
    if (cmd === 'carry' && a) {
      const at = short(a),
        w = where(at, b);
      if (!w.save) stop(`서기 앞의 세계가 이 폴더에 남아 있지 않다. ${at}을 여기서 다시 잰다: node tools/life.mjs run ${at}`);
      const to = `scenes/stop/${at}-${w.i}`;
      fs.mkdirSync(HOME + 'scenes/stop', { recursive: true });
      fs.copyFileSync(w.save, `${HOME}${to}.save`);
      put(`${HOME}${to}.json`, JSON.stringify({ at, yard: w.yard, hour: +w.hour.toFixed(3), why: w.why }, null, 1) + '\n');
      console.log(`${to}.save 에 옮겼다. 고치는 폴더로 가져가서: node tools/revive.mjs again ${to}.save`);
    } else if (cmd === 'again' && a) {
      const m = json(a.replace(/\.save$/, '.json'), null) ?? stop(a.replace(/\.save$/, '.json') + ' 이 없다. carry 로 옮긴 장면이어야 한다');
      fs.mkdirSync(ROOM, { recursive: true });
      const q = await probe(HOME, path.resolve(a), m.yard, m.hour + 1, m.hour);
      console.log(q.is === '섬' ? `또 선다: ${q.say}` : q.is === '삶' ? `넘겼다: ${q.say}(섰던 때는 ${m.hour.toFixed(2)}시간)` : `모른다: ${q.say}. 이 판에서 하루를 처음부터 재 본다(life.mjs run)`);
      process.exit(q.is === '삶' ? 0 : 1);
    } else if (cmd === 'bisect' && b) {
      const good = short(a),
        bad = short(b),
        w = where(bad, c),
        PAD = `${ROOM}/bisect-${good}-${bad}-${w.i}.json`,
        had = json(PAD, { quick: null, seen: {} }),
        keep = () => put(PAD, JSON.stringify(had, null, 1));
      if (!within(good, bad)) stop(`${good}는 ${bad}의 앞이 아니다`);
      while (running()) console.log(telling(running()) + '. 끝나기를 기다린다'), await new Promise((go) => setTimeout(go, 30000));
      put(NOW, JSON.stringify({ key: '되살리기', at: bad, pid: process.pid, start: Date.now(), say: `${good} ~ ${bad} 이등분` }));
      /* 같은 엔진은 한 번만 */ const L = git('rev-list', '--first-parent', '--reverse', `${good}..${bad}`, '--', 'engine').split('\n').filter(Boolean).map(short).filter((x, i, A) => i === 0 || keyOf(x) !== keyOf(A[i - 1]));
      const one = async (at, quick) => {
        const k = (quick ? 'q ' : '') + keyOf(at),
          /* 이미 하루를 다 잰 판이면 그것을 쓴다 */ m = quick ? null : book().find((o) => o.key === keyOf(at))?.yards?.[w.yard];
        if (!had.seen[k]) {
          if (m) had.seen[k] = { is: m.broke ? '섬' : m.lived >= w.hour ? '삶' : '모름', say: m.broke ?? `${m.lived}시간 살았다` };
          else {
            const src = fs.mkdtempSync(path.join(ROOM, 'src-'));
            try {
              unpack(at, src);
              had.seen[k] = await probe(src, quick ? w.save : null, w.yard, quick ? w.hour + 1 : HOURS, w.hour);
            } finally {
              fs.rmSync(src, { recursive: true, force: true });
            }
          }
          keep();
        }
        console.log(`${had.seen[k].is}  ${title(at)}  (${had.seen[k].say.slice(0, 90)})`);
        return had.seen[k].is;
      };
      try {
        console.log(`엔진을 바꾼 걸음 ${L.length}`);
        had.quick ??= !!w.save && (await one(good, true)) === '삶' && (await one(bad, true)) === '섬';
        keep();
        console.log(had.quick ? '서기 바로 앞의 세계로 가른다' : '그 세계로는 못 가른다(산 판에서도 서거나, 닿기 앞에 숨지거나, 남은 세계가 없다). 판마다 하루를 처음부터 살린다');
        let lo = -1,
          hi = L.length - 1;
        while (hi - lo > 1) {
          /* 못 잰 판은 옆의 것으로 */ const mid = (lo + hi) >> 1,
            Q = Array.from({ length: hi - lo - 1 }, (_, i) => lo + 1 + i).sort((x, y) => Math.abs(x - mid) - Math.abs(y - mid));
          let is = '모름',
            at = mid;
          for (at of Q) if ((is = await one(L[at], had.quick)) !== '모름') break;
          if (is === '모름') break;
          is === '섬' ? (hi = at) : (lo = at);
        }
        const from = L[hi];
        console.log(`\n${hi - lo > 1 ? `사이의 판 ${hi - lo - 1}은 못 갈랐다. 늦어도 ` : ''}이 걸음부터 선다: ${title(from)}`);
        /* 합침이면 그 속에 든 것들 */ const inside = git('log', '--no-merges', '--format=%h %s', `${from}^1..${from}`, '--', 'engine').split('\n').filter(Boolean);
        if (inside.length > 1) console.log(`그 속에 든 커밋 ${inside.length}:\n${inside.map((x) => '  ' + x.slice(0, 120)).join('\n')}`);
        console.log(git('diff', '--stat', `${from}^1`, from, '--', 'engine').split('\n').map((s) => '  ' + s).join('\n'));
        if (!had.quick) console.log('하루는 작은 고침에도 딴 길로 가므로, 처음부터 살려 가른 것은 짐작이다. 이 걸음을 뺀 엔진으로 한 번 더 살려 본다');
      } finally {
        const next = resume();
        if (next) console.log(next);
      }
    } else stop('쓰는 법: revive.mjs carry <커밋> [마당] · again <장면.save> · bisect <산 커밋> <멈춘 커밋> [마당]');
  } catch (e) {
    stop(e.message);
  }
}
