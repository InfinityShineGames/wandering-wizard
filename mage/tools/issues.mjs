// 지적 장부. 검토마다 흩어진 지적을 하나로 센다. 장부는 docs/issues.json(지적 하나에 한 줄). 손으로 고치지 않고 아래 명령으로만 고친다
//   node tools/issues.mjs                          몇 개 남았나, 열린 것을 종류마다 한 줄씩. 이름을 대면(issues.mjs L) 그 이가 맡은 것만
//   node tools/issues.mjs line                     보고에 쓸 한 줄: 막는 것 몇, 그 가운데 새것 몇, 오늘 풀린 것 몇
//   node tools/issues.mjs due                      다시 돌려 볼 때가 된 것: 여섯 시간 넘게 안 돌린 「막는 것」, 여섯 시간 넘게 「고침」인 것, 맡은 이 없는 「막는 것」
//   node tools/issues.mjs add <앞말> <종류> "<무엇이>" "<어디 파일:줄>" "<어디서 나왔나>" ["<다시 돌릴 명령>"] [맡은 이]
//                                                  앞말은 검토 번호나 이름. 번호는 도구가 붙인다(66 → 66-1, 66-2). 종류는 막는 것 · 고칠 것 · 대원칙 · 바르게만 배우도록 막는 것
//   node tools/issues.mjs found <reads|flipall|size|reach> <앞말> "<무엇이>" "<파일:줄, …>" "<돌린 값>" ["<다시 돌릴 명령>"] [맡은 이]
//                                                  도구로 찾은 「대원칙」. 줄의 글을 함께 적는다. 앞 줄기에도 그 줄들이 있었으면 less.mjs 가 새로 어긴 것이 아니라 새로 찾은 것으로 센다
//   node tools/issues.mjs give <번호 …> <이름>       맡긴다. 이름은 docs/crew.json 에 있는 이나 메인
//   node tools/issues.mjs fix <번호> <커밋> [고친 이]   그 커밋에서 고쳤다. 아직 확인된 것이 아니다
//   node tools/issues.mjs ran <번호> 그대로|풀림 "<값>" [돌린 이]   지금 커밋에서 다시 돌려 봤다. 풀림이면 「확인됨」, 그대로면 「열림」이 된다. 딴 두 판에서 그대로면 종류가 무엇이든 막는 것으로 센다. 고친 이와 맡은 이는 풀림을 못 적는다
//   node tools/issues.mjs ran <번호> 못돌림 "<오류>"   장면이 낡아 서지 못했다. 그대로도 풀림도 아니므로 다시 돌린 것으로 치지 않는다. 장면을 고치거나 새로 짓고 아래로 적는다
//   node tools/issues.mjs scene <번호> "<명령>"|없음   다시 돌릴 명령을 바꾼다. 아무것도 안 재게 된 명령은 없앤다
//   node tools/issues.mjs set <번호> 열림|버림 "<까닭>"   도로 열거나 버린다
//   node tools/issues.mjs check [번호]             적어 둔 명령을 다시 돌려 본다. 하나에 60초까지. 번호가 없으면 다시 돌려 볼 때가 된 것을 차례로
//   node tools/issues.mjs where                    합치며 밀린 줄 번호를 그 줄의 글(line)로 다시 찾아 적는다. 못 찾은 것은 이름을 댄다
//                                                  명령이 부르는 장면은 scenes/<검토 번호>/에 있다. 여기 없는 장면을 적으면 새로 받은 곳에서 안 돈다
//   node tools/issues.mjs join                     합치다가 장부가 부딪히면. 두 쪽의 것을 다 살린다. 지적 · 물음(asks.json) · 하루(life.json)를 함께 푼다
// 칸: owner 맡은 이 · at 적은 때 · fix { at 커밋, when, by } · ran { at 커밋, when, by, say, val } · line 그 줄의 글
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { git, text } from './big.mjs';
import { head, TOOLS } from './less.mjs';
import { bare } from './count.mjs';
const HOME = new URL('../', import.meta.url),
  F = new URL('docs/issues.json', HOME),
  STATES = ['열림', '고침', '확인됨', '버림'],
  /* 셋째까지는 검토의 갈래. 넷째는 사용자의 말(12-28 「이럴수도 있지. 물론 아닌데?」)에서: 사람이 잘못 알거나 고쳐 알 길을 막는 데 */ KINDS = ['막는 것', '고칠 것', '대원칙', '바르게만 배우도록 막는 것'],
  /* 이 시간이 지나면 다시 돌려 본다 */ AGE = 6,
  /* 「고침」인 채로 묵은 것이 이만큼까지는 봐준다 */ MANY = 10,
  DATE = /^\d{4}-\d\d-\d\d \d\d:\d\d$/;
const hours = (when, now) => (now - Date.parse(when.replace(' ', 'T') + ':00+09:00')) / 3600000,
  stamp = (now = Date.now()) => new Date(now + 9 * 3600000).toISOString().slice(0, 16).replace('T', ' ');
const BORN = stamp();
/* 옛 도구로 적은 줄을 새 칸으로 옮긴다. 아직 옛 도구를 쓰는 가지에서 들어온다 */ const shape = (o) => {
  if (DATE.test(o.at ?? '')) return o;
  const { at, how, ...q } = o,
    who = o.owner ?? how?.match(/맡김: ([A-Z](?: · [A-Z])*)/)?.[1],
    /* 맡은 이는 이제 제 칸에 있다 */ say = how?.replace(/^맡김: [A-Z](?: · [A-Z])*\.? ?/, ''),
    hash = o.how?.match(/\b[0-9a-f]{7}\b/)?.[0] ?? '',
    /* 한 번 부르는 동안에는 한 때로. 부딪힌 세 판을 비교할 때 때만 다른 것으로 보이지 않게 */ when = BORN;
  return { ...q, ...(say ? { how: say } : {}), ...(at ? { line: at } : {}), ...(who ? { owner: who } : {}), at: when, ...(o.state === '고침' && !o.fix ? { fix: { at: hash, when, by: '모름' } } : {}), ...(o.state === '확인됨' && !o.ran ? { ran: { at: hash, when, by: how?.match(/검토 (\d+)[이가]/) ? 'R' + how.match(/검토 (\d+)[이가]/)[1] : '옛 글', say: '풀림', val: o.how ?? '' } } : {}) };
};
const parse = (s) => JSON.parse(s ?? '[]').map(shape),
  pack = (L) => '[\n' + L.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n';
export const ledger = () => {
  const s = fs.readFileSync(F, 'utf8');
  if (/^<{7} /m.test(s)) throw new Error('docs/issues.json 이 부딪힌 채다. 먼저 node tools/issues.mjs join');
  const L = parse(s);
  /* 옛 도구로 적힌 줄은 여기 든 때부터 나이를 센다. 옮긴 것을 바로 적어 두지 않으면 늘 새것이 된다 */ if (JSON.parse(s).some((o) => !DATE.test(o.at ?? ''))) fs.writeFileSync(F, pack(L));
  return L;
};
/* 막는 것. 두 판에서 「그대로」라고 적힌 지적은 무슨 종류든 막는 것이다(사용자 지시 2026-12-30). 등급의 글자는 안 바꾼다 */ export const blocks = (o) => o.kind === '막는 것' || new Set((o.stays ?? []).map((s) => s.at)).size >= 2;
/* 늙은 것. nobody 맡은 이 없는 막는 것, cold 여섯 시간 넘게 다시 안 돌린 막는 것, unseen 고쳤다고 적고 여섯 시간 넘게 딴 이가 안 본 것 */ export const old = (L, now = Date.now()) => {
  const block = L.filter((o) => o.state === '열림' && blocks(o)),
    age = (o, ...T) => Math.min(...T.filter(Boolean).map((t) => hours(t, now)));
  return {
    nobody: block.filter((o) => !o.owner),
    cold: block.filter((o) => age(o, o.at, o.ran?.say !== '못 돌림' && o.ran?.when) > AGE),
    unseen: L.filter((o) => o.state === '고침' && age(o, o.fix?.when ?? o.at) > AGE),
  };
};
/* 명령으로 고쳤으면 나올 수 없는 줄 */ export const faults = (L) => [
  ...L.filter((o, i) => L.findIndex((x) => x.id === o.id) !== i).map((o) => `${o.id} 번호가 겹친다`),
  ...L.filter((o) => !STATES.includes(o.state) || !(KINDS.includes(o.kind) || o.kind === '작은 것')).map((o) => `${o.id} 상태나 종류가 없는 말이다`),
  ...L.filter((o) => o.state === '고침' && !o.fix).map((o) => `${o.id} 고침인데 고친 커밋이 없다(fix)`),
  ...L.filter((o) => o.state === '확인됨' && o.ran?.say !== '풀림').map((o) => `${o.id} 확인됨인데 다시 돌린 것이 없다(ran)`),
  ...L.filter((o) => o.state === '확인됨' && same(o.ran?.by, o.fix?.by)).map((o) => `${o.id} 고친 이(${o.fix.by})가 스스로 확인했다`),
];
const same = (a, b) => !!a && !!b && a.split(' · ').some((x) => b.split(' · ').includes(x));
/* 검토를 띄우기 앞에 본다. base 는 이 문을 처음 켤 때 이미 늙어 있던 것이라 봐준다. 거기서 줄어들기만 한다. { why 막는 까닭들, base } */ export const gate = (L, base, now = Date.now()) => {
  const O = old(L, now),
    ids = (A) => A.map((o) => o.id),
    B = base ?? { cold: ids(O.cold), unseen: ids(O.unseen) },
    cold = O.cold.filter((o) => !B.cold.includes(o.id)),
    unseen = O.unseen.filter((o) => !B.unseen.includes(o.id)),
    few = (A) => A.slice(0, 12).map((o) => o.id).join(' ') + (A.length > 12 ? ' …' : '');
  return {
    why: [
      ...faults(L).slice(0, 8),
      O.nobody.length ? `맡은 이 없는 「막는 것」 ${O.nobody.length}: ${few(O.nobody)}. issues.mjs give <번호 …> <이름>` : '',
      cold.length ? `${AGE}시간 넘게 다시 안 돌린 「막는 것」 ${cold.length}: ${few(cold)}. issues.mjs check 로 돌려 보고 ran 으로 적는다` : '',
      unseen.length > MANY ? `「고침」인 채로 ${AGE}시간 넘은 것 ${unseen.length}(${MANY}까지 봐줌): ${few(unseen)}. 고치지 않은 이가 돌려 보고 ran 으로 적는다` : '',
    ].filter(Boolean),
    base: { cold: B.cold.filter((x) => ids(O.cold).includes(x)), unseen: B.unseen.filter((x) => ids(O.unseen).includes(x)) },
  };
};
/* 보고에 쓸 한 줄. since 부터 적힌 것이 새것이다 */ export const brief = (L, since, now = Date.now(), was = null) => {
  const B = L.filter((o) => blocks(o) && o.state === '열림'),
    day = stamp(now).slice(0, 10),
    O = old(L, now),
    done = L.filter((o) => o.kind === '막는 것' && o.state === '확인됨' && o.ran?.when?.startsWith(day)),
    /* 설계 글만 고쳐 글에서 확인한 것은 세계가 나아진 것이 아니다 */ paper = done.filter((o) => o.how?.startsWith('글에만')).length;
  return `${was ? head(was, L, 'HEAD') + '. ' : ''}막는 것 ${B.length}, 그 가운데 새것 ${B.filter((o) => o.at >= since).length}, 오늘 풀린 것 ${done.length}${paper ? `(설계 글만 ${paper})` : ''}. 모든 열린 것 ${L.filter((o) => o.state === '열림').length}, 딴 이의 확인을 기다리는 고침 ${L.filter((o) => o.state === '고침').length}. ${AGE}시간 넘게 안 돌려 본 막는 것 ${O.cold.length}`;
};
/* 두 쪽이 따로 고친 장부를 하나로. 한쪽만 고친 칸은 고친 쪽, 둘 다 고친 줄은 나중에 손댄 쪽을 둔다. 번호가 같은 딴 지적은 가지의 것에 새 번호를 준다 */ const touched = (o) => [o.at, o.fix?.when, o.ran?.when, o.gave, o.when].filter(Boolean).sort().at(-1) ?? '';
export const merge = (B, K, O, { key = 'id', name = (o) => o.what, next } = {}) => {
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b),
    of = (M, o) => M.find((x) => x[key] === o[key] && name(x) === name(o)),
    out = K.map((k) => {
      const o = of(O, k),
        b = of(B, k);
      if (!o || eq(o, k) || (b && eq(o, b))) return k;
      /* 글을 고치다 맡은 이가 빠지거나 적은 때가 새것이 되는 일이 없게 */ const whole = (r) => {
        const own = r.owner ?? k.owner ?? o.owner,
          at = [k.at, o.at].filter((t) => DATE.test(t ?? '')).sort()[0];
        return { ...r, ...(own ? { owner: own } : {}), ...(at ? { at } : {}) };
      };
      if (b && eq(k, b)) return whole(o);
      const [a, z] = touched(o) > touched(k) ? [k, o] : [o, k],
        r = {};
      for (const f of new Set([...Object.keys(z), ...Object.keys(a)])) {
        const v = b && eq(z[f], b[f]) && !eq(a[f], b[f]) ? a[f] : z[f] ?? (b && b[f] !== undefined ? undefined : a[f]);
        if (v !== undefined) r[f] = v;
      }
      /* 상태와 그 근거(다시 돌린 것 · 고친 커밋)는 한 덩이다. 이쪽의 상태에 저쪽의 근거가 붙으면 거짓이 된다. 둘 다 고쳤으면 정말 돌려 본 쪽, 그다음은 나중 쪽 */ const JUDGED = ['state', 'ran', 'fix'],
        /* 못 돌렸다는 것은 판정이 아니다. 저쪽이 무엇이든 정했으면 그것을 둔다 */ told = [k, o].filter((x) => !b || JUDGED.some((f) => !eq(x[f], b[f]))),
        firm = told.filter((x) => x.ran?.say !== '못 돌림' || x.state !== b?.state),
        moved = firm.length ? firm : told,
        real = moved.filter((x) => x.ran && x.ran.say !== '못 돌림' && !eq(x.ran, b?.ran)),
        J = (real.length ? real : moved).sort((x, y) => (touched(x) < touched(y) ? 1 : -1))[0];
      if (J) for (const f of JUDGED) J[f] === undefined ? delete r[f] : (r[f] = J[f]);
      /* 그대로라고 본 판들은 두 쪽의 것을 다 둔다 */ const S = [...(k.stays ?? []), ...(o.stays ?? [])];
      if (S.length) r.stays = S.filter((s, i) => S.findIndex((x) => x.at === s.at) === i);
      return whole(r);
    }),
    moved = [];
  for (const o of O) {
    if (of(K, o)) continue;
    /* 한쪽이 지운 것은 지운 대로 */ if (of(B, o)) continue;
    const clash = out.some((x) => x[key] === o[key]);
    if (clash && !next) continue;
    const id = clash ? next([...out, ...O], o) : o[key];
    if (clash) moved.push([o[key], id]);
    out.push({ ...o, [key]: id });
  }
  return { out, moved };
};
/* 앞 묶음의 판. 검토의 기록이 있으면 앞서 받은 검토, 없으면 원격의 줄기 */ export const before = (P, n = Infinity) => {
  const r = P.filter((o) => o.told && !o.refused && o.n < Math.min(n, P.at(-1)?.n ?? 0)).at(-1)?.at ?? 'origin/wip-mind';
  return text(r, 'docs/issues.json') === null ? null : r;
};
const nextId = (L, head) => `${head}-${Math.max(0, ...L.map((o) => +(String(o.id).startsWith(head + '-') && String(o.id).slice(head.length + 1).match(/^\d+$/)?.[0]) || 0)) + 1}`;
/* 부르는 이. 가지의 이름에서 읽는다. 검토하는 이는 폴더의 이름에서 */ const who = () => {
  /* 합치는 문은 가지 이름이 없는 딴 폴더에서 합쳐 본다. 어디에 들 것인지를 MERGE_TO 로 말해 준다 */ if (['wip-mind', 'main'].includes(process.env.MERGE_TO)) return '메인';
  const b = git('rev-parse', '--abbrev-ref', 'HEAD');
  return ['wip-mind', 'main'].includes(b) ? '메인' : b.startsWith('wip-') ? b.slice(4) : path.basename(git('rev-parse', '--show-toplevel')).replace(/^wt/, '');
};
if (fs.existsSync(process.argv[1] ?? '') && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const [cmd, ...A] = process.argv.slice(2),
    stop = (s) => (console.error(s), process.exit(1)),
    L = cmd === 'join' ? [] : ledger(),
    /* 앞 검토의 번호로 불러도 묶인 그 지적을 찾는다 */ find = (n) => L.find((o) => o.id === n) ?? L.find((o) => o.same?.includes(n)) ?? stop('그런 지적이 없다: ' + n),
    save = () => fs.writeFileSync(F, pack(L)),
    line = (o) => `  ${o.id}  [${o.owner ?? '맡은 이 없음'}] ${o.what}${o.same ? ` [거듭 ${o.same.length + 1}번]` : ''}${o.how && !o.how.startsWith('맡김') ? ` (${o.how})` : ''}${o.ran ? ` · 돌려 봄 ${o.ran.when.slice(5)} ${o.ran.at} ${o.ran.say}` : ''}`,
    crew = JSON.parse(fs.readFileSync(new URL('docs/crew.json', HOME), 'utf8')).crew.map((q) => q.name),
    names = (s) => (s.split(' · ').every((n) => n === '메인' || crew.includes(n)) ? s : stop(`그런 이가 없다: ${s}. 있는 이: ${crew.join(' ')} 메인`)),
    commit = (x) => {
      try {
        return git('rev-parse', '--short', x + '^{commit}');
      } catch {
        stop('그런 커밋이 없다: ' + x);
      }
    },
    P = fs.existsSync(new URL('run/pulse.json', HOME)) ? JSON.parse(fs.readFileSync(new URL('run/pulse.json', HOME), 'utf8')).reviews : [];
  if (!cmd || crew.includes(cmd) || cmd === '메인') {
    const M = cmd ? L.filter((o) => o.owner?.split(' · ').includes(cmd)) : L,
      n = (s) => M.filter((o) => o.state === s).length,
      /* 문서의 글만 고치고 코드에는 아직 없는 것 */ paper = M.filter((o) => o.state === '고침' && o.how?.startsWith('글에만')).length;
    console.log(`모두 ${M.length} · ` + STATES.map((s) => `${s} ${n(s)}${s === '고침' && paper ? `(글에만 ${paper})` : ''}`).join(' · '));
    for (const k of KINDS) {
      const Q = M.filter((o) => o.state === '열림' && o.kind === k);
      if (Q.length || !cmd) console.log(`\n열린 ${k} ${Q.length}`);
      for (const o of Q) console.log(line(o));
    }
  } else if (cmd === 'line') console.log(brief(L, P.length ? stamp(P.at(-1).start) : stamp().slice(0, 10), Date.now(), before(P)));
  else if (cmd === 'due') {
    const O = old(L);
    for (const [k, s] of [['nobody', '맡은 이 없는 막는 것'], ['cold', `${AGE}시간 넘게 안 돌려 본 막는 것`], ['unseen', `고쳤다고 적고 ${AGE}시간 넘게 딴 이가 안 본 것`]]) {
      console.log(`\n${s} ${O[k].length}`);
      for (const o of O[k]) console.log(line(o) + (o.check ? `\n      ${o.check}${o.ran?.say === '못 돌림' ? ' ← 장면이 낡아 못 돌린다. 고쳐서 scene 으로' : ''}` : '\n      돌릴 명령이 없다'));
    }
  } else if (cmd === 'add') {
    const [head, kind, what, where, why, ...rest] = A,
      owner = rest.find((s) => s === '메인' || s.split(' · ').every((n) => crew.includes(n))),
      check = rest.find((s) => s !== owner);
    if (!why || !KINDS.includes(kind) || what.length < 5) stop(`add <앞말> <종류> "<무엇이>" "<어디 파일:줄>" "<어디서 나왔나>" ["<명령>"] [맡은 이]. 종류는 ${KINDS.join(' · ')}`);
    L.push({ id: nextId(L, head), what, kind, where, why, ...(check ? { check } : {}), state: '열림', ...(owner ? { owner } : {}), at: stamp() });
    save();
    console.log(line(L.at(-1)));
    if (kind === '막는 것' && !owner) console.log('맡은 이가 없다. 다음 검토가 안 뜬다. issues.mjs give ' + L.at(-1).id + ' <이름>');
  } else if (cmd === 'found') {
    const [tool, head, what, where, val, ...rest] = A,
      owner = rest.find((s) => s === '메인' || s.split(' · ').every((n) => crew.includes(n))),
      check = rest.find((s) => s !== owner);
    if (!TOOLS.includes(tool) || !val || what.length < 5) stop(`found <${TOOLS.join('|')}> <앞말> "<무엇이>" "<파일:줄, …>" "<돌린 값>" ["<명령>"] [맡은 이]`);
    const at = where.split(/,\s*/).map((w) => {
      const [file, n] = w.replace(/^engine\//, '').split(':'),
        l = bare((text(null, 'engine/' + file) ?? '').split('\n')[n - 1] ?? '').trim();
      return l ? { file, line: l } : stop('그런 줄이 없다: ' + w);
    });
    L.push({ id: nextId(L, head), what, kind: '대원칙', where: 'engine/' + where.split(/,\s*/)[0].replace(/^engine\//, ''), why: val, ...(check ? { check } : {}), state: '열림', ...(owner ? { owner } : {}), at: stamp(), old: { tool, at } });
    save();
    console.log(line(L.at(-1)));
  } else if (cmd === 'give') {
    const owner = names(A.at(-1) ?? stop('give <번호 …> <이름>'));
    if (A.length < 2) stop('give <번호 …> <이름>');
    for (const o of A.slice(0, -1).map(find)) (o.owner = owner), (o.gave = stamp()), o.how?.startsWith('맡김') && delete o.how, console.log(line(o));
    save();
  } else if (cmd === 'fix') {
    const o = find(A[0]),
      me = who();
    if (!A[1]) stop('fix <번호> <커밋> [고친 이]');
    if (!['열림', '고침'].includes(o.state)) stop(`${o.id} 는 ${o.state}이다. 도로 났으면 set ${o.id} 열림 "<까닭>" 부터`);
    /* 메인이 합치며 대신 적으면 맡은 이가 고친 것이다 */ Object.assign(o, { state: '고침', fix: { at: commit(A[1]), when: stamp(), by: A[2] ? names(A[2]) : me === '메인' ? o.owner ?? me : me } });
    save();
    console.log(line(o), `→ 고침(${o.fix.by}, ${o.fix.at}). 딴 이가 돌려 보고 ran 을 적어야 확인된 것이다`);
  } else if (cmd === 'ran') {
    const o = find(A[0]),
      by = A[3] ?? who();
    if (!['그대로', '풀림', '못돌림'].includes(A[1]) || !(A[2]?.length > 1)) stop('ran <번호> 그대로|풀림|못돌림 "<돌려서 나온 값>" [돌린 이]');
    if (A[1] === '풀림' && (same(by, o.fix?.by) || same(by, o.owner))) stop(`막힘: ${o.id} 는 ${by}가 맡았거나 고친 것이다. 고치지 않은 이가 돌려 보고 적는다(대신 적으면 끝에 돌린 이를 적는다)`);
    if (o.state === '버림') stop(`${o.id} 는 버린 것이다`);
    /* 판마다 하나씩. 두 판에서 그대로면 막는 것이 된다. 풀리면 처음부터 센다 */ if (A[1] === '풀림') delete o.stays;
    else if (A[1] === '그대로') {
      const S = o.stays ?? (o.ran?.say === '그대로' ? [{ at: o.ran.at, when: o.ran.when, by: o.ran.by }] : []),
        s = { at: commit('HEAD'), when: stamp(), by };
      o.stays = [...S.filter((x) => x.at !== s.at), s];
    }
    /* 못 돌린 것은 고쳤는지도 모른다. 상태를 그대로 둔다 */ Object.assign(o, { state: A[1] === '풀림' ? '확인됨' : A[1] === '그대로' ? '열림' : o.state, ran: { at: commit('HEAD'), when: stamp(), by, say: A[1] === '못돌림' ? '못 돌림' : A[1], val: A[2] } });
    save();
    console.log(line(o), '→', o.state);
    if (o.state === '열림' && o.kind !== '막는 것' && blocks(o)) console.log('두 판에서 그대로다. 이제 막는 것이다');
    if (o.state === '열림' && blocks(o) && !o.owner) console.log(`맡은 이가 없다. 다음 검토가 안 뜬다. issues.mjs give ${o.id} <이름>`);
  } else if (cmd === 'scene') {
    const o = find(A[0]);
    if (!(A[1]?.length > 1)) stop('scene <번호> "<명령>"|없음');
    A[1] === '없음' ? delete o.check : (o.check = A[1]);
    save();
    console.log(line(o) + '\n      ' + (o.check ?? '돌릴 명령이 없다'));
  } else if (cmd === 'set') {
    const o = find(A[0]);
    if (!['열림', '버림'].includes(A[1])) stop(`set 으로는 열림과 버림만 적는다. 고쳤으면 fix ${o.id} <커밋>, 돌려 봤으면 ran ${o.id} 그대로|풀림 "<값>"`);
    if (!(A[2]?.length > 3)) stop('까닭을 적는다');
    Object.assign(o, { state: A[1], how: A.slice(2).join(' '), gave: stamp() });
    save();
    console.log(line(o), '→', A[1]);
  } else if (cmd === 'check') {
    const O = old(L),
      Q = A[0] ? [find(A[0])] : [...O.cold, ...O.unseen],
      /* 한 장면이 여러 지적을 함께 보이면 한 번만 돌린다 */ by = new Map();
    for (const o of Q) if (o.check) (by.get(o.check) ?? by.set(o.check, []).get(o.check)).push(o);
    if (!by.size) stop('다시 돌려 볼 명령이 적혀 있지 않다');
    for (const [c, W] of by) {
      for (const o of W) console.log(`${o.id} [${o.state}] ${o.what}`);
      const t = Date.now(),
        r = spawnSync(c, { shell: true, cwd: fileURLToPath(HOME), encoding: 'utf8', timeout: 60000, killSignal: 'SIGKILL', maxBuffer: 1 << 28 });
      console.log((r.stdout + r.stderr).split('\n').filter(Boolean).slice(0, 40).map((s) => '    ' + s.slice(0, 260)).join('\n'));
      console.log(`  → ${r.error ? '60초 안에 안 끝남' : '끝 값 ' + r.status} · ${Math.round((Date.now() - t) / 1000)}초 · ${c}`);
      if (r.status && /(Type|Syntax|Reference)Error|ERR_MODULE_NOT_FOUND/.test(r.stdout + r.stderr)) console.log('  장면이 낡아 서지 못한 것으로 보인다. 그대로도 풀림도 아니다. ran … 못돌림 "<오류>"');
      console.log(`  본 것을 적는다: ${W.map((o) => `node tools/issues.mjs ran ${o.id} 그대로|풀림 "<값>"`).join(' · ')}\n`);
    }
  } else if (cmd === 'where') {
    let moved = 0;
    for (const o of L.filter((x) => x.line)) {
      const [f, n] = o.where.split(/:(?=\d+$)/),
        at = new URL(f, HOME),
        T = fs.existsSync(at) ? fs.readFileSync(at, 'utf8').split('\n') : [],
        /* 같은 글이 여럿이면 앞의 자리에 가까운 것 */ hit = T.map((l, i) => (l.includes(o.line) ? i + 1 : 0)).filter(Boolean).sort((a, b) => Math.abs(a - n) - Math.abs(b - n))[0];
      if (!hit) o.state !== '확인됨' && o.state !== '버림' && console.log(`  ${o.id} [${o.state}] ${T.length ? '그 글이 없다' : '파일이 없다'}: ${f} · ${o.line}`);
      else if (hit !== +n) (o.where = `${f}:${hit}`), moved++;
    }
    save();
    console.log(`줄 번호를 고친 것 ${moved}`);
  } else if (cmd === 'join') {
    if (!fs.existsSync(git('rev-parse', '--path-format=absolute', '--git-path', 'MERGE_HEAD'))) stop('합치는 동안에만 쓴다');
    const base = git('merge-base', 'HEAD', 'MERGE_HEAD'),
      trunk = who() === '메인',
      /* 본줄기의 번호는 그대로 두고 가지의 번호를 옮긴다 */ [k, o] = trunk ? ['HEAD', 'MERGE_HEAD'] : ['MERGE_HEAD', 'HEAD'],
      take = (f, read, opt) => {
        if (text(o, f) === null || text(k, f) === null) return;
        const { out, moved } = merge(read(text(base, f)), read(text(k, f)), read(text(o, f)), opt);
        fs.writeFileSync(new URL(f, HOME), pack(out));
        for (const [a, b] of moved) console.log(`${f}: 번호가 겹쳐 가지의 ${a} 를 ${b} 로 옮김`);
        console.log(`${f}: ${out.length}줄로 합침`);
        git('add', '--', f);
      },
      plain = (s) => JSON.parse(s ?? '[]');
    take('docs/issues.json', parse, { next: (M, q) => nextId(M, String(q.id).replace(/-\d+$/, '')) });
    take('docs/asks.json', plain, { next: (M) => Math.max(...M.map((q) => q.id)) + 1 });
    take('docs/life.json', plain, { key: 'key', name: () => '' });
  } else stop('모르는 말: ' + cmd + '. 쓰는 법은 tools/issues.mjs 의 맨 위에 있다');
}
