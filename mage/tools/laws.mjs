// 법칙 카드. 고침은 「큰 법칙 몇 번의 무엇을 채웠다」로 적고, 처음 보는 감사가 그것이 나왔는지 판정한다(사용자 지시 2026-12-28 15:41, 큰 법칙으로 간 것은 20:45)
// 큰 법칙은 docs/BIG.md, 판정하는 법은 docs/LAWS.md, 카드는 docs/laws.json, 감사의 글은 docs/laws/<번호>.md
// 보는 것
//   node tools/laws.mjs                         큰 법칙에서 덜 끝난 것
//   node tools/laws.mjs big [큰 법칙]           법칙마다 남은 「지울 것」의 수. 번호를 주면 줄마다 지금 어디에 있는지, 어느 카드가 지웠는지
//   node tools/laws.mjs ask                     이번에 새로 넣은 숫자 · 물성 · 거르는 줄 가운데 답을 안 적은 것
// 쓰는 것
//   node tools/laws.mjs add <큰 법칙> 지움 "<파일:줄 이름, …>" "<장면>" ["<이름만 바꾼 것이 아닌 까닭>"]   문서의 「지울 것」을 없앴다. 먼저 지우고 적는다
//   node tools/laws.mjs add <큰 법칙> 물성|경우 "<파일:이름, …>" "<장면>"   없던 물성을 적고 읽게 했다 · 안 나오던 경우가 나온다
//   node tools/laws.mjs add <큰 법칙> 남김 "<파일:줄 이름, …>" "<까닭>"    살펴보니 지울 것이 아니었다. 「나왔다」는 판정을 받아야 수가 준다
//   node tools/laws.mjs gone <카드> "<파일:줄 이름, …>" ["<까닭>"]          다른 카드로 고치다가 함께 없앤 줄
//   node tools/laws.mjs src <카드> "<ask 가 말한 열쇠>" "<온 데나 까닭>"     숫자가 온 데(모르면 「잠정」으로 시작), 거르는 까닭
//   node tools/laws.mjs need <카드> "<사람에게 닿는 장면: 넣은 엔진과 뺀 엔진에서 무엇이 달라졌나>" <지운 수> <더한 수>
//     새 숫자나 새 물성이 드는 카드는 「더하기 앞에 묻는 둘」(docs/LAWS.md)에 답해야 한다
//   node tools/laws.mjs broke <카드> "<장면 → 값>" "<그대로: 장면 → 값>" …   고친 것을 스스로 깨려고 돌린 장면 둘 이상. 그 가운데 하나는 「그대로:」(아무것도 안 달라져야 하는 장면)나 「거꾸로:」
//     경우 · 물성 카드에는 꼭 있어야 한다. 「달라진 만큼만 배운다」를 돌려 보지 않고 말했다가 지붕(0 → 0)에서 거둔 일이 있다(2026-12-28)
//     지움 · 물성 · 경우에는 끝에 --pair "<시험 파일>#<시험 이름의 앞머리>" 를 붙인다. 까닭이 되는 물성을 열 배와 십분의 일로 바꿔 결과가 달라지는지 보는 시험이다(사용자 지시 2026-12-30 15:57)
//   node tools/laws.mjs pair <카드> "<시험 파일>#<시험 이름의 앞머리>"   카드에 그 시험을 적거나 바꾼다
//   node tools/laws.mjs none "<까닭>" ["<무엇을 읽나>"]   법칙이 달라지지 않는 고침(빠르기 · 정리 · 멈춤). 이것도 감사가 골라 본다. 엔진을 바꿨으면 그 결과가 무엇을 읽어 나오는지(물성인지 표시인지) 둘째에 적어야 한다
//   node tools/laws.mjs put <카드> <큰 법칙> [지움|물성|경우]   옛 꼴로 쓴 카드에 번호를 붙인다
//   node tools/laws.mjs new <번호> "<있는 법칙 어디에도 안 드는 까닭>"   문서에 새 절을 쓴 뒤. 감사 둘과 사용자의 확인을 받아야 그 번호로 카드를 쓴다
//   node tools/laws.mjs yes <카드> "<사용자의 말 그대로>"
//   node tools/laws.mjs case <큰 법칙> "<경우의 이름>" ["<어디서 도나>"]   경우 하나가 돈다. 처음 보는 에이전트에게 그 경우만 맡길 카드를 만든다
//   node tools/laws.mjs cases <감사 글.md>         경우를 한꺼번에 본 글(docs/laws/경우-1.md 의 모양)에서 판정을 다 들인다. 도로 들여도 같은 것은 안 겹친다
//   node tools/laws.mjs stand <큰 법칙>           지울 것이 0이고 경우가 다 나왔다. 법칙 전체를 감사 둘에 부친다
// 감사
//   node tools/laws.mjs card <카드>              감사에게 줄 카드와 그 큰 법칙의 절. 고치려던 장면은 가린다
//   node tools/laws.mjs blind <폴더의 mage> <카드,카드 …>   감사가 일할 폴더에 이 도구와 문서와 장면을 지운 카드를 놓는다
//   node tools/laws.mjs take <폴더의 mage>        그 폴더의 판정과 글을 가져온다
//   node tools/laws.mjs rule <카드> "나왔다"|"안 나왔다" "<까닭>" ["<남은 거르는 줄: 파일:줄 이름, …>"|없음]   경우 하나의 감사와 남김. docs/laws/<카드>.md 가 있어야 받는다
//   node tools/laws.mjs rule <카드> 일반|맞춤|조각 "<까닭>"        큰 법칙(섬 · 새로)과 옛 꼴 카드
//   node tools/laws.mjs again <카드> 버팀|맞춤|조각 "<까닭>"        감사의 감사. 일반이라던 것을 딴 에이전트가 다시 깬다
//   node tools/laws.mjs undo <카드> "<어떻게>"    안 나왔거나 맞춤인 것을 되돌렸다
// 합치기
//   node tools/laws.mjs join                     합치다가 laws.json 이 부딪히면. 두 쪽의 카드를 다 살리고 겹친 번호를 고친다
//   node tools/laws.mjs check                    커밋의 문. 무엇을 막는지는 docs/LAWS.md 의 「막는 것」
//   node tools/laws.mjs push                     올리는 문. main 으로 엔진을 올릴 때
import fs from 'node:fs';
import { seen } from './pulse.mjs';
import { parse as read, kids } from './reach.mjs';
import { git, text, tree, doc, print, stays, copies, twins, renamed, lingers, grown, newProps, lacks, key, say, struck, left, passed, shut, shown, short, unseen, tally, lawful, parse, stood, owed, answered, weighed, SMALL, WHOLE } from './big.mjs';
const F = new URL('../docs/laws.json', import.meta.url),
  RULES = ['일반', '맞춤', '조각'],
  CAME = ['나왔다', '안 나왔다'],
  SEEN = ['나왔다', '반만', '안 나왔다'],
  verdicts = (o) => (o.fill === '장면' ? SEEN : SMALL.includes(o.fill) ? CAME : RULES),
  [cmd, ...A] = process.argv.slice(2),
  PAIRED = ['지움', '물성', '경우'],
  pairAt = A.indexOf('--pair'),
  pair = pairAt < 0 ? undefined : A.splice(pairAt, 2)[1],
  /* 그 시험이 정말 있고 열 배와 십분의 일을 다 돌리나. 아니면 까닭. at 이 '' 이면 커밋에 올린 것 */ unpaired = (q, at = null) => {
    const [f, name] = (q ?? '').split(/#(.*)/s);
    if (!f || !(name?.length >= 4)) return '까닭을 열 배와 십분의 일로 바꾼 시험의 이름이 없다. --pair "<시험 파일>#<시험 이름의 앞머리>"';
    const s = text(at, `engine/test/${f.replace(/\.test(\.js)?$/, '')}.test.js`);
    if (s === null) return `engine/test/${f}.test.js 가 없다`;
    const L = [],
      go = (n) => {
        const a = n.type === 'CallExpression' && n.arguments.length > 1 && n.arguments[0],
          t = a && (a.type === 'Literal' ? a.value : a.type === 'TemplateLiteral' ? a.quasis[0].value.cooked : null);
        if (typeof t === 'string' && t.length > 3 && /^(test|it)$/.test(n.callee.name ?? '') && (t.startsWith(name) || (a.type === 'TemplateLiteral' && name.startsWith(t)))) L.push(s.slice(n.start, n.end));
        kids(n).forEach(go);
      };
    go(read(s));
    if (!L.length) return `engine/test/${f}.test.js 에 「${name}」으로 시작하는 시험이 없다`;
    /* 뽑아 둔 함수에서 바꾸기도 하므로 열 배와 십분의 일이라는 두 수만 본다 */ return L.some((b) => /(^|[^\d.])10([^\d.]|$)/.test(b) && /(^|[^\d.])0?\.1([^\d]|$)|\/ ?10([^\d.]|$)|1e-1/.test(b)) ? null : `「${name}」은 열 배(10)와 십분의 일(0.1)을 다 돌리지 않는다`;
  },
  stop = (s) => (console.error(s), process.exit(1)),
  load = () => {
    const s = fs.existsSync(F) ? fs.readFileSync(F, 'utf8') : '[]';
    return /^<{7} /m.test(s) ? (cmd === 'join' || cmd === 'check' ? [] : stop('docs/laws.json 이 부딪힌 채다. 먼저 laws.mjs join')) : JSON.parse(s);
  },
  L = load(),
  pack = (L) => '[\n' + L.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n',
  keep = () => fs.writeFileSync(F, pack(L)),
  now = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(5, 16).replace('T', ' '),
  find = (n) => L.find((o) => o.id === +n) ?? stop('그런 카드가 없다: ' + n),
  /* 이 커밋이 그 가지에 드나. 합치는 문은 딴 폴더에서 합쳐 보므로 어디에 들 것인지를 MERGE_TO 로 말해 준다 */ to = (b) => process.env.MERGE_TO === b || git('rev-parse', '--abbrev-ref', 'HEAD') === b,
  next = (L) => Math.max(0, ...L.map((o) => o.id)) + 1,
  note = (n, two = '') => new URL(`../docs/laws/${n}${two && '-둘째'}.md`, import.meta.url),
  book = () => doc(text(null, 'docs/BIG.md')),
  lawOf = (D, n) => D.laws.get(n) ?? stop(`큰 법칙 ${n} 은 docs/BIG.md 에 없다(있는 것: ${[...D.laws.keys()].join(' ')}). 어디에도 안 들면 카드가 아니라 그 문서에 절을 먼저 쓰고 new 로 올린다`),
  /* 새로 세운 큰 법칙은 문을 다 지나기 앞에는 못 쓴다 */ ready = (L, n) => L.every((o) => o.big !== n || o.fill !== '새로' || passed(o)),
  /* 「파일:줄 이름」이나 「파일:이름」을 문서의 지울 줄로 */ lines = (D, n, s) =>
    s.split(/,\s*/).map((w) => {
      const q = w.trim().replace(/^engine\//, ''),
        M = lawOf(D, n).refs.filter((e) => e.ref === q || `${e.file}:${e.name}` === q);
      return M.length === 1 ? M[0] : stop(M.length ? `「${q}」는 여럿이다. 줄까지 적는다: ${M.map((e) => e.ref).join(' · ')}` : `「${q}」는 큰 법칙 ${n} 의 「지울 것」에 없다. node tools/laws.mjs big ${n}`);
    }),
  /* 지웠다는 줄이 아직 있거나 이름만 바뀌었으면 그 까닭 */ still = (T, old, D, e, why) => {
    const s = stays(T, D.base, e);
    if (s && s.like >= 0.9) return `「${e.ref}」가 아직 ${s.file}:${s.line} 에 있다`;
    const G = old ? lingers(T, D.base, e) : [],
      at = G.slice(0, 4).map((x) => `${x.file.slice(7)}:${x.line}`).join(' · ');
    /* 이름 붙은 숫자는 이름이 남았으면 남은 것이다 */ if (G.length && /^[A-Z][A-Z0-9_]*$/.test(e.name)) return `「${e.ref}」의 ${e.name} 가 아직 있다: ${at}. 옮긴 것은 지운 것이 아니다`;
    if (why) return null;
    if (s) return `「${e.ref}」와 닮은 줄이 ${s.file}:${s.line} 에 있다(둘레의 ${Math.round(s.like * 100)}%가 같다). 지운 것이면 그 까닭을 적는다`;
    const r = old && renamed(T, old, print(e, D.base));
    return r ? `「${e.ref}」가 ${r.file}:${r.line} 에서 ${r.now} 으로 바뀌기만 한 것 같다. 아니면 그 까닭을 적는다` : G.length ? `「${e.ref}」의 이름 ${e.name} 가 아직 있다: ${at}. 같은 일을 하는 줄이 아니면 그 까닭을 적는다` : null;
  },
  /* 지운 줄을 카드에 적는다 */ strike = (D, o, E, why) => {
    const T = tree(null),
      had = struck(L).gone;
    for (const e of E) {
      if (had.has(e.ref)) stop(`「${e.ref}」는 카드 ${had.get(e.ref).id} 가 벌써 지웠다`);
      const bad = still(T, tree('HEAD'), D, e, why);
      if (bad) stop(bad);
      if (why) (o.src ??= {})[e.ref] = why;
    }
    o.gone = [...(o.gone ?? []), ...E.map((e) => e.ref)];
  };
if (!cmd) {
  const D = book(),
    n = (f) => L.filter(f).length;
  console.log(`카드 ${L.length} · 새 꼴 ${n((o) => o.fill)} · 옛 꼴 ${n((o) => !o.fill && !o.none)} · 법칙 없는 고침 ${n((o) => o.none)} · 남은 지울 것 ${left(D, L).length}/${D.all.size}`);
  for (const s of owed(D, L)) console.log('  ' + s);
} else if (cmd === 'big') {
  const D = book(),
    T = tree(null),
    { gone, kept } = struck(L);
  if (!A[0]) {
    console.log(`지울 줄의 기준 ${D.base}. 두 법칙에 함께 적힌 줄은 모두에서 한 번만 센다`);
    for (const l of D.laws.values()) {
      const E = left(D, L, l.n),
        C = L.filter((o) => o.big === l.n && o.fill),
        S = [...shown(D, L, l.n).values()],
        lost = E.filter((e) => !stays(T, D.base, e)).length,
        soft = L.filter((o) => o.big === l.n).flatMap((o) => Object.values(o.src ?? {})).filter((s) => s.startsWith('잠정')).length;
      console.log(`  ${l.n} ${l.name}: 남음 ${E.length} / ${l.refs.length}${lost ? ` · 안 보이는데 카드가 없음 ${lost}` : ''} · 나온 경우 ${S.filter((o) => o?.rule === '나왔다').length}/${S.length}${S.some((o) => o?.rule === '반만') ? `(반만 ${S.filter((o) => o?.rule === '반만').length})` : ''}${S.some((o) => !o) ? `, 안 본 것 ${S.filter((o) => !o).length}` : ''}${C.length ? ` · 새 카드 ${C.length}(덜 끝남 ${C.filter((o) => !shut(o)).length})` : ''}${soft ? ` · 잠정 수 ${soft}` : ''}${stood(D, L, l.n) ? ' · 섰다' : ''}`);
    }
    const t = tally(D, L),
      U = unseen(D, L);
    console.log(`나온 경우 ${t.came}/${t.all} · 반만 ${t.half} · 안 나옴 ${t.no} · 안 본 것 ${t.none}`);
    if (U.length) console.log(`지운 뒤 두 시간 넘게 경우를 다시 안 본 큰 법칙: ${U.map((u) => `${u.n} ${u.name}(${u.h.toFixed(0)}시간)`).join(' · ')}`);
    console.log(`모두 남음 ${left(D, L).length} / ${D.all.size} · 카드가 지움 ${gone.size} · 지울 것이 아니었음 ${kept.size}`);
  } else {
    const l = lawOf(D, A[0]);
    console.log(`${l.n} ${l.name}: 남음 ${left(D, L, l.n).length} / ${l.refs.length}`);
    for (const [c, o] of shown(D, L, l.n)) console.log(`  경우 「${c}」 — ${o ? `${o.rule}(카드 ${o.id})${o.rest?.length ? `, 남은 거르는 줄 ${o.rest.join(' · ')}` : ''}` : '아직 안 봤다'}`);
    for (const e of l.refs) {
      const o = gone.get(e.ref) ?? kept.get(e.ref),
        s = o ? null : stays(T, D.base, e);
      console.log(`  ${e.ref} — ${o ? `카드 ${o.id} ${o.keep ? '남김' : '지움'}(${o.rule ?? '판정 앞'})` : s ? (s.like === 1 && s.file === 'engine/' + e.file && s.line === e.line ? '그대로' : `지금 ${s.file.slice(7)}:${s.line}${s.like < 1 ? ', 둘레가 달라짐' : ''}`) : '안 보인다. 지웠으면 gone 으로 카드에 적는다'}`);
    }
  }
} else if (cmd === 'ask') {
  const A = [...grown(tree(null), tree('HEAD')), ...newProps(null, 'HEAD')],
    Q = A.filter((q) => !answered(L, q.key)),
    W = A.filter((q) => answered(L, q.key) && !weighed(L, q));
  for (const q of Q) console.log(`${q.kind}  ${q.key}  ${q.file}:${q.line}  ${q.say}`);
  for (const q of W) console.log(`둘  ${q.key}  답을 적은 카드에 need 가 없다`);
  if (!Q.length && !W.length) console.log('물을 것이 없다');
} else if (cmd === 'add') {
  const [n, fill, where, scene, why] = A,
    D = book();
  if (!SMALL.includes(fill) || fill === '장면' || !where || !scene) stop('add <큰 법칙> 지움|물성|경우|남김 "<파일:이름, …>" "<장면>". 법칙의 문장은 적지 않는다. 문서의 문장을 그대로 쓴다');
  lawOf(D, n);
  if (!ready(L, n)) stop(`큰 법칙 ${n} 은 새로 세운 것이다. 감사 둘과 사용자의 확인을 받은 뒤에 쓴다`);
  const o = { id: next(L), big: n, fill, where: where.split(/,\s*/), scene, at: now() };
  if (PAIRED.includes(fill)) {
    const no = unpaired(pair);
    if (no) stop(no);
    o.pair = pair;
  }
  if (fill === '지움') strike(D, o, lines(D, n, where), why);
  else if (fill === '남김') o.keep = lines(D, n, where).map((e) => e.ref);
  else for (const w of o.where) if (!fs.existsSync(new URL('../engine/' + w.replace(/^engine\//, '').split(':')[0], import.meta.url)) || !w.includes(':')) stop(`「${w}」: engine 밑의 파일과 이름을 「파일:이름」으로 적는다`);
  if (o.gone) o.where = o.gone;
  L.push(o);
  keep();
  console.log(o.id);
} else if (cmd === 'gone') {
  const o = find(A[0]),
    D = book();
  if (!A[1] || !D.laws.has(o.big)) stop('gone <카드> "<파일:줄 이름, …>" ["<까닭>"]. 카드에 큰 법칙 번호가 있어야 한다');
  strike(D, o, A[1].split(/,\s*/).map((w) => D.all.get(w.trim().replace(/^engine\//, '')) ?? lines(D, o.big, w)[0]), A[2]);
  keep();
} else if (cmd === 'src') {
  const o = find(A[0]);
  if (!A[1] || !(A[2]?.length > 5)) stop('src <카드> "<열쇠>" "<온 데나 까닭>". 열쇠는 ask 가 말해 준다');
  (o.src ??= {})[A[1]] = A[2];
  keep();
} else if (cmd === 'need') {
  const o = find(A[0]),
    [cut, add] = [+A[2], +A[3]];
  if (!(A[1]?.length > 15) || !Number.isInteger(cut) || !Number.isInteger(add) || cut < 0 || add < 0) stop('need <카드> "<사람에게 닿는 장면: 넣은 엔진과 뺀 엔진에서 무엇이 달라졌나>" <지운 수> <더한 수>');
  o.need = { near: A[1], cut, add };
  keep();
  if (add >= cut) console.log(`더하는 것(${add})이 지우는 것(${cut})보다 적지 않다. 꼭 넣어야 하나 다시 본다`);
} else if (cmd === 'broke') {
  const o = find(A[0]),
    B = A.slice(1).map((s) => s.trim());
  if (B.length < 2 || B.some((s) => s.length < 12 || !/\d/.test(s)) || !B.some((s) => /^(그대로|거꾸로):/.test(s))) stop('broke <카드> "<장면 → 값>" "<그대로: 장면 → 값>" …  둘 이상, 저마다 돌린 값(숫자)이 있고, 하나는 「그대로:」나 「거꾸로:」로 시작한다');
  o.broke = B;
  keep();
} else if (cmd === 'pair') {
  const o = find(A[0]),
    no = unpaired(A[1]);
  if (no) stop(no);
  o.pair = A[1];
  keep();
} else if (cmd === 'none') {
  if (!(A[0]?.length > 5)) stop('무엇을 왜 고쳤는지 적는다');
  if (git('diff', '--name-only', 'HEAD', '--').split('\n').some(lawful) && !(A[1]?.length > 9)) stop('엔진을 바꿨다. 그 결과가 무엇을 읽어 나오는지 둘째에 적는다: none "<까닭>" "<무엇을 읽나: 물성의 이름이나 표시의 이름>". 표시를 읽으면 고친 것이 아니라 예외로 막아 둔 것이라고 적는다');
  L.push({ id: next(L), none: 1, law: A[0], ...(A[1] ? { reads: A[1] } : {}), at: now() });
  keep();
  console.log(L.at(-1).id);
} else if (cmd === 'put') {
  const o = find(A[0]),
    D = book();
  lawOf(D, A[1]);
  if (o.none) stop('법칙 없는 고침이다');
  if (A[2] && (!['지움', '물성', '경우'].includes(A[2]) || o.rule)) stop(o.rule ? '판정이 난 옛 카드는 번호만 적는다' : '지움|물성|경우');
  if (!ready(L, A[1])) stop(`큰 법칙 ${A[1]} 은 아직 문을 다 안 지났다`);
  Object.assign(o, { big: A[1], ...(A[2] ? { fill: A[2] } : {}) });
  keep();
  if (A[2] === '지움' && !o.gone) console.log(`어느 줄을 지웠는지 적는다: laws.mjs gone ${o.id} "<파일:줄 이름>"`);
} else if (cmd === 'new') {
  const D = book(),
    l = lawOf(D, A[0]),
    gap = lacks(l);
  if (gap.length) stop(`큰 법칙 ${l.n} 의 절에 빠진 것: ${gap.join(' · ')}`);
  if (!(A[1]?.length > 10)) stop('있는 법칙 어디에도 안 드는 까닭을 적는다');
  if (L.some((o) => o.big === l.n)) stop(`큰 법칙 ${l.n} 은 벌써 있다`);
  L.push({ id: next(L), big: l.n, fill: '새로', where: ['docs/BIG.md:' + l.n], scene: A[1], at: now() });
  keep();
  console.log(L.at(-1).id);
} else if (cmd === 'yes') {
  const o = find(A[0]);
  if (o.fill !== '새로' || o.again !== '버팀' || !(A[1]?.length > 3)) stop('감사 둘을 버틴 새 큰 법칙에 사용자의 말을 그대로 적는다');
  o.yes = A[1];
  keep();
} else if (cmd === 'case') {
  const D = book(),
    l = lawOf(D, A[0]);
  if (!l.cases.includes(A[1])) stop(`큰 법칙 ${l.n} 의 경우는 이것이다: ${l.cases.join(' · ')}`);
  if (!ready(L, l.n)) stop(`큰 법칙 ${l.n} 은 아직 문을 다 안 지났다`);
  const had = L.find((o) => o.big === l.n && o.fill === '장면' && o.case === A[1] && !o.rule);
  if (had) stop(`카드 ${had.id} 가 벌써 그 경우의 감사를 기다린다`);
  L.push({ id: next(L), big: l.n, fill: '장면', case: A[1], where: [`docs/BIG.md:${l.n} ${A[1]}`], ...(A[2] ? { scene: A[2] } : {}), at: now() });
  keep();
  console.log(L.at(-1).id);
} else if (cmd === 'cases') {
  const D = book(),
    T = fs.readFileSync(A[0], 'utf8'),
    ran = T.match(/[`(]([0-9a-f]{7,40})[`)](?:에서|의|\)| )/)?.[1] ?? stop('글에 돌린 커밋(`6e00c47`에서)이 없다'),
    n0 = { ...tally(D, L) },
    odd = [];
  let n = null,
    came = 0;
  const lines = T.split('\n');
  lines.forEach((l, i) => {
    const h = l.match(/^## (\d+|[ㄱ-ㅎ]) /);
    if (l.startsWith('## ')) n = h && D.laws.has(h[1]) ? h[1] : null;
    const m = n && l.match(/^- \*\*(.+?): (나왔다|반만|안 나왔다)(?:\([^)]*\))?\.?\*\*\s*(.*)$/);
    if (!m) return;
    const name = D.laws.get(n).cases.find((c) => m[1].trim() === c) ?? D.laws.get(n).cases.find((c) => m[1].replace(/\(.*/, '').trim() === c.replace(/\(.*/, '').trim());
    if (!name) return void odd.push(`${n} ${m[1]}`);
    if (L.some((o) => o.fill === '장면' && o.big === n && o.case === name && o.ran === ran)) return;
    const stops = [],
      rest = [];
    for (let j = i + 1; j < lines.length && /^ {2,}- /.test(lines[j]); j++) (/^ *- *막는 (것|줄)/.test(lines[j]) || /막는 (것|줄):/.test(lines[j]) ? stops : rest).push(lines[j].trim().slice(2).slice(0, 400));
    L.push({ id: next(L), big: n, fill: '장면', case: name, where: [`docs/BIG.md:${n} ${name}`], at: now(), ran, rule: m[2], why: (m[3] || rest.filter((r) => !r.startsWith('나와야 하는 것')).join(' ')).slice(0, 400), ruled: now(), from: A[0].replace(/^.*docs\//, 'docs/'), ...(stops.length ? { stops } : {}) });
    came++;
  });
  if (odd.length) console.error('BIG.md 에 없는 경우: ' + odd.join(' · '));
  keep();
  const t = tally(D, L);
  console.log(`들임 ${came}. 나온 경우 ${n0.came} → ${t.came}/${t.all} · 반만 ${t.half} · 안 나옴 ${t.no} · 안 본 것 ${t.none}`);
} else if (cmd === 'stand') {
  const D = book(),
    l = lawOf(D, A[0]),
    O = short(D, L, l.n, tree(null));
  if (O.length) stop(`큰 법칙 ${l.n} 은 아직 못 선다. ${O.join(', ')}`);
  L.push({ id: next(L), big: l.n, fill: '섬', where: ['docs/BIG.md:' + l.n], at: now() });
  keep();
  console.log(L.at(-1).id);
} else if (cmd === 'card') {
  const { scene, why, ...o } = find(A[0]),
    D = book(),
    l = D.laws.get(o.big);
  console.log(JSON.stringify(o, null, 1));
  const ask = {
    장면: `큰 법칙의 이 경우 하나만 본다: 「${o.case}」. 절에 적힌 그 경우를 서로 다른 것 둘 이상으로 작은 세계에서 돌린다. 나왔다 · 안 나왔다, 그리고 그 길에서 아직 이름이나 산 것인지나 조각 수나 표시로 거르는 줄(파일:줄 이름)`,
    지움: '그 줄이 하던 일을 큰 법칙의 계산이 하나. 그 줄이 걸리던 데를 다 찾아 작은 세계에서 돌린다. 나왔다: 큰 법칙의 식으로 맞는 답이 난다. 안 나왔다: 딴 데로 옮겼거나, 이름만 바꿨거나, 답을 딴 데에 다시 적었거나, 되던 것이 안 된다',
    물성: '그 물성을 열 배와 십분의 일로 바꾸면 결과가 이어져 달라지나. 그것을 가진 딴것도 같은 계산을 받나. 나왔다 · 안 나왔다',
    경우: '아래 절의 「경우」 가운데 이 카드가 채웠다는 것을 서로 다른 것 둘 이상으로 돌린다. 나왔다 · 안 나왔다',
    남김: '「지울 것」이 아니었다는 말이 맞나. 그 줄이 정의의 여섯을 지나나. 나왔다: 맞다. 안 나왔다: 지울 것이다',
    섬: '큰 법칙 전체를 LAWS.md 의 여섯으로 깬다. 절의 경우를 모두 돌린다. 일반 · 조각 · 맞춤',
    새로: '이 큰 법칙이 있는 법칙들의 한 경우가 아닌가. 문장의 낱말마다 더 넓은 말로 바꿔 본다. 일반 · 조각 · 맞춤',
  }[o.fill];
  if (o.broke) console.log(`\n적은 쪽이 스스로 깨 본 것:\n${o.broke.map((b) => '  ' + b).join('\n')}`);
  if (o.need) console.log(`\n더하기 앞에 묻는 둘에 적은 답: 사람에게 닿는 데 「${o.need.near}」, 지운 수 ${o.need.cut}, 더한 수 ${o.need.add}. 그 장면을 넣은 엔진과 뺀 엔진으로 돌려 정말 달라지는지 본다. 안 달라지면 안 나왔다`);
  if (ask) console.log(`\n물음: ${ask}\n까닭에 돌린 장면과 값을 적는다. 읽기만 한 것은 판정이 아니다. 장면은 적은 쪽이 가린 것이니 묻지 않는다. 새 법칙을 제안하지 않는다. 내는 것은 돌린 결과, 남은 거르는 줄, 바꾸는 양은 맞는데 안 나온 장면(한 줄씩)뿐이다.`);
  if (l) {
    const { gone } = struck(L);
    console.log(`\n${l.body.replace(/`([^`]+)`/g, (m, r) => (gone.has(r) ? `${m}[카드 ${gone.get(r).id}가 지웠다고 함]` : m))}`);
  }
} else if (cmd === 'blind') {
  const [dir, ids] = A,
    W = ids.split(',').map((n) => (({ scene, why, rule, ruled, undo, again, why2, twice, first, yes, rest, ...o }) => o)(find(n)));
  fs.mkdirSync(dir + '/docs/laws', { recursive: true });
  for (const f of ['tools/laws.mjs', 'tools/big.mjs', 'docs/LAWS.md', 'docs/PRINCIPLE.md', 'docs/BIG.md']) fs.copyFileSync(new URL('../' + f, import.meta.url), dir + '/' + f);
  fs.writeFileSync(dir + '/docs/laws.json', pack(W));
} else if (cmd === 'take') {
  const D = JSON.parse(fs.readFileSync(A[0] + '/docs/laws.json', 'utf8'));
  for (const q of D) {
    if (!q.rule) continue;
    /* 맡긴 사이에 합치며 번호가 바뀌었을 수 있다 */ let o = L.find((x) => x.id === q.id && key(x) === key(q)) ?? L.find((x) => key(x) === key(q));
    /* 전수 조사에서 감사가 새로 쓴 카드 */ if (!o) L.push((o = { ...q, id: next(L) }));
    for (const two of ['', '둘째']) {
      const from = `${A[0]}/docs/laws/${q.id}${two && '-둘째'}.md`;
      if (fs.existsSync(from)) fs.copyFileSync(from, note(o.id, two));
    }
    Object.assign(o, { rule: q.rule, why: q.why, ruled: q.ruled, ...(q.rest ? { rest: q.rest } : {}), ...(q.again ? { again: q.again, why2: q.why2, twice: q.twice, ...(q.first ? { first: q.first } : {}) } : {}) });
    console.log(o.id, o.rule, say(o, book()));
  }
  keep();
} else if (cmd === 'rule') {
  const o = find(A[0]),
    f = note(o.id),
    can = verdicts(o);
  if (!can.includes(A[1]) || !A[2]) stop(`rule ${o.id} ${can.join('|')} "<까닭>"${can !== RULES ? '. 작은 카드에는 「일반」을 주지 않는다' : ''}`);
  if (!(fs.existsSync(f) && fs.statSync(f).size > 300)) stop(`docs/laws/${o.id}.md 에 감사의 글(먼저 적은 짐작과 돌린 결과)을 남긴다`);
  let rest;
  if (o.fill === '장면') {
    if (!A[3]) stop(`rule ${o.id} ${A[1]} "<까닭>" "<남은 거르는 줄: 파일:줄 이름, …>"|없음`);
    const at = git('rev-parse', '--short', 'HEAD');
    rest = A[3] === '없음' ? [] : A[3].split(/,\s*/).map((r) => (r.includes('@') ? r : `${r.trim()}@${at}`));
    for (const r of rest) if (!parse(r) || !print(parse(r), at)) stop(`「${r}」: 그 커밋의 그 줄에 그 이름이 없다. 「파일:줄 이름」으로 적는다`);
  }
  Object.assign(o, { rule: A[1], why: A[2], ruled: now(), ...(rest ? { rest } : {}) });
  delete o.undo;
  keep();
} else if (cmd === 'again') {
  // 감사의 감사: 「일반」이라던 것을 딴 에이전트가 다시 깬다. 버티면 확정, 뚫리면 판정을 바꾼다
  const o = find(A[0]),
    f = note(o.id, '둘째');
  if (o.rule !== '일반') stop('일반이라고 판정된 것만 다시 본다');
  if (!['버팀', '맞춤', '조각'].includes(A[1]) || !A[2]) stop('again <번호> 버팀|맞춤|조각 "<까닭>"');
  if (!(fs.existsSync(f) && fs.statSync(f).size > 200)) stop(`docs/laws/${o.id}-둘째.md 에 바꿔 본 낱말과 돌린 결과를 남긴다`);
  Object.assign(o, { again: A[1], ...(A[1] === '버팀' ? {} : { rule: A[1], first: '일반' }), why2: A[2], twice: now() });
  keep();
} else if (cmd === 'undo') {
  const o = find(A[0]);
  if (!A[1]) stop('어떻게 했는지 적는다');
  o.undo = A[1];
  keep();
} else if (cmd === 'join') {
  if (!fs.existsSync(git('rev-parse', '--path-format=absolute', '--git-path', 'MERGE_HEAD'))) stop('합치는 동안에만 쓴다');
  const at = (r) => JSON.parse(text(r, 'docs/laws.json') ?? '[]'),
    [B, ours, theirs] = [git('merge-base', 'HEAD', 'MERGE_HEAD'), 'HEAD', 'MERGE_HEAD'].map(at);
  /* 본줄기의 번호는 그대로 두고 가지의 번호를 옮긴다 */ const trunk = ['wip-mind', 'main'].some(to),
    [K, O] = trunk ? [ours, theirs] : [theirs, ours],
    [kAt, oAt] = trunk ? ['HEAD', 'MERGE_HEAD'] : ['MERGE_HEAD', 'HEAD'],
    eq = (a, b) => JSON.stringify(a) === JSON.stringify(b),
    of = (M, o) => M.find((x) => x.id === o.id && key(x) === key(o)) ?? M.find((x) => key(x) === key(o));
  const out = K.map((k) => {
    const o = of(O, k),
      b = of(B, k) ?? {};
    if (!o) return k;
    const r = {};
    for (const f of new Set([...Object.keys(k), ...Object.keys(o)])) {
      const v = f === 'id' || eq(o[f], b[f]) || eq(o[f], k[f]) ? k[f] : eq(k[f], b[f]) ? o[f] : (console.log(`카드 ${k.id} 의 ${f} 를 두 쪽이 따로 고쳤다. 본줄기의 것을 둔다. 버린 것: ${JSON.stringify(o[f])}`), k[f]);
      if (v !== undefined) r[f] = v;
    }
    return r;
  });
  for (const o of O) {
    if (of(K, o)) continue;
    const n = out.some((x) => x.id === o.id) ? next([...out, ...O]) : o.id;
    if (n !== o.id) {
      console.log(`카드 ${o.id} → ${n}  ${say(o)}`);
      for (const two of ['', '둘째']) {
        const p = (n) => `docs/laws/${n}${two && '-둘째'}.md`,
          mine = text(oAt, p(o.id)),
          its = text(kAt, p(o.id));
        if (mine === null) continue;
        fs.writeFileSync(note(n, two), mine);
        its === null ? fs.rmSync(note(o.id, two), { force: true }) : fs.writeFileSync(note(o.id, two), its);
      }
    }
    out.push({ ...o, id: n });
  }
  fs.writeFileSync(F, pack(out));
  git('add', '-A', '--', 'docs/laws.json', 'docs/laws');
  console.log(`카드 ${out.length}. laws.json 의 부딪힘을 풀었다`);
} else if (cmd === 'check') {
  const D = git('diff', '--cached', '--name-only').split('\n'),
    law = D.filter(lawful),
    engine = D.some((f) => f.startsWith('mage/engine/'));
  if (!engine && !D.includes('mage/docs/BIG.md') && !D.includes('mage/docs/laws.json')) process.exit(0);
  const joining = fs.existsSync(git('rev-parse', '--path-format=absolute', '--git-path', 'MERGE_HEAD'));
  /* 엔진을 바꾸면 카드나 none 이 같은 커밋에 있어야 한다. 일하는 가지의 합침만 뺀다. 판정은 30분 검토가 받는다 */ if (law.length && !D.includes('mage/docs/laws.json') && !joining) stop(`막힘: 엔진을 바꾸는데 법칙 카드가 없다(${law.slice(0, 3).join(', ')} …). tools/laws.mjs add 나 none 으로 적고 docs/laws.json 을 함께 넣는다`);
  const olds = ['HEAD', ...(joining ? ['MERGE_HEAD'] : [])],
    within = (a, b) => {
      try {
        return git('merge-base', '--is-ancestor', a, b) === '';
      } catch {
        return false;
      }
    },
    was = olds.map((at) => ({ at, D: doc(text(at, 'docs/BIG.md')), L: JSON.parse(text(at, 'docs/laws.json') ?? '[]') })),
    N = doc(text('', 'docs/BIG.md')),
    C = JSON.parse(text('', 'docs/laws.json') ?? '[]'),
    began = was.some((w) => w.D.base),
    bad = [],
    tell = [];
  if (!N.base) stop('막힘: docs/BIG.md 에 「지울 줄의 기준」이 없다');
  /* 문서: 지울 줄은 사라지지 않는다. 새로 찾은 줄은 정말 있던 줄이어야 한다 */ for (const w of was) {
    if (w.D.base && w.D.base !== N.base) bad.push(`「지울 줄의 기준」을 바꿨다(${w.D.base} → ${N.base})`);
    if (w.D.base) for (const r of w.D.all.keys()) if (!N.all.has(r)) bad.push(`「지울 것」의 「${r}」가 문서에서 사라졌다. 지웠으면 문서는 두고 카드에 적는다(add … 지움, gone). 지울 것이 아니면 add … 남김`);
  }
  const found = [...N.all.values()].filter((e) => !was.some((w) => w.D.all.has(e.ref)));
  for (const e of found) {
    if ((e.at && !olds.some((o) => within(e.at, o))) || !print(e, N.base)) bad.push(`「${e.ref}」: ${e.at ?? N.base} 의 그 줄에 그 이름이 없다`);
  }
  if (began && found.length) tell.push(`새로 찾은 지울 줄 ${found.length}`);
  for (const l of N.laws.values()) {
    if (!began || was.some((w) => w.D.laws.has(l.n))) continue;
    const gap = lacks(l);
    if (gap.length) bad.push(`새 큰 법칙 ${l.n} 의 절에 빠진 것: ${gap.join(' · ')}`);
    if (!C.some((o) => o.big === l.n && o.fill === '새로')) bad.push(`새 큰 법칙 ${l.n} 이 문을 안 지났다. laws.mjs new ${l.n} "<어디에도 안 드는 까닭>"`);
  }
  /* 카드 */ const ids = C.map((o) => o.id),
    twice = ids.filter((n, i) => ids.indexOf(n) !== i);
  if (twice.length) bad.push(`카드 번호가 겹친다: ${twice.join(', ')}. laws.mjs join`);
  const keys = new Set(C.map(key));
  for (const w of was) for (const o of w.L) if (!keys.has(key(o))) bad.push(`카드 ${o.id} 가 사라졌다(${w.at}). 부딪힌 것은 laws.mjs join 으로 푼다`);
  const before = new Set(was.flatMap((w) => [...struck(w.L).gone.keys()]));
  for (const o of C) {
    /* 합침에 딸려 온 앞의 카드는 묻지 않는다 */ const fresh = !joining && !was.some((w) => w.L.some((x) => x.id === o.id && key(x) === key(o)));
    if (fresh && o.none && law.length && !(o.reads?.length > 9)) bad.push(`카드 ${o.id}: 엔진을 바꾸는데 무엇을 읽어 그 결과가 나오는지가 없다. laws.mjs none "<까닭>" "<무엇을 읽나>"`);
    if (fresh && PAIRED.includes(o.fill)) {
      const no = unpaired(o.pair, '');
      if (no) bad.push(`카드 ${o.id}: ${no}`);
    }
    if (o.none || was.some((w) => w.L.some((x) => key(x) === key(o)))) continue;
    if (!began) continue;
    if (!o.fill || !(SMALL.includes(o.fill) || WHOLE.includes(o.fill)) || !N.laws.has(o.big)) bad.push(`카드 ${o.id} 에 큰 법칙의 번호나 무엇을 채웠는지가 없다. laws.mjs add <큰 법칙> 지움|물성|경우 …`);
    else if (o.fill !== '새로' && !ready(C, o.big)) bad.push(`카드 ${o.id}: 큰 법칙 ${o.big} 은 감사 둘과 사용자의 확인을 아직 안 받았다`);
    else if (o.fill === '장면' && !N.laws.get(o.big).cases.includes(o.case)) bad.push(`카드 ${o.id}: 큰 법칙 ${o.big} 에 그런 경우가 없다`);
    else if (o.fill === '섬' && short(N, C, o.big, tree('')).length) bad.push(`카드 ${o.id}: 큰 법칙 ${o.big} 은 아직 못 선다. ${short(N, C, o.big, tree('')).join(', ')}`);
    else if (['경우', '물성'].includes(o.fill) && !o.broke) bad.push(`카드 ${o.id}: 스스로 깨 본 것이 없다. 이 고침을 깨려고 돌린 장면 둘 이상과 값을 적는다. laws.mjs broke ${o.id} "<장면 → 값>" "<그대로: 장면 → 값>"`);
    else if (o.fill === '물성' && !o.need) bad.push(`카드 ${o.id} 는 새 물성을 넣는데 「더하기 앞에 묻는 둘」에 답이 없다. laws.mjs need`);
    else if (o.fill === '지움' && !(o.gone ?? []).some((r) => N.all.has(r) && !before.has(r))) bad.push(`카드 ${o.id} 는 「지움」인데 남은 수가 안 줄었다`);
  }
  for (const o of C) {
    if (o.big && o.big !== '밖' && !N.laws.has(o.big)) bad.push(`카드 ${o.id} 의 큰 법칙 ${o.big} 이 문서에 없다`);
    if (began && o.big === '밖' && !was.some((w) => w.L.some((x) => x.big === '밖' && key(x) === key(o)))) bad.push(`카드 ${o.id}: 「큰 법칙 밖」은 새로 적을 수 없다. 문서에 절을 먼저 쓴다`);
    if (o.fill && o.rule && !verdicts(o).includes(o.rule)) bad.push(`카드 ${o.id} 의 판정이 틀린 꼴이다: ${o.rule}`);
  }
  /* 코드: 지웠다는 줄이 없어야 하고, 남은 줄을 베낀 것이 늘지 않아야 한다 */ const T = tree(''),
    { gone } = struck(C),
    prints = [...N.all.values()].filter((e) => print(e, N.base)).map((e) => ({ e, p: print(e, N.base), out: gone.has(e.ref) }));
  for (const { e, p, out } of prints) {
    if (out) {
      const why = still(T, before.has(e.ref) ? null : tree('HEAD'), N, e, answered(C, e.ref));
      if (why) bad.push(`카드 ${gone.get(e.ref).id} 가 지웠다는 ${why}`);
    }
    const had = copies(tree(e.at ?? N.base), p) - prints.filter((q) => q.out && twins(q.p, p)).length,
      n = copies(T, p);
    if (!out && n > had) bad.push(`지울 줄이 늘었다: 「${e.ref}」와 같은 줄이 ${had}군데에서 ${n}군데가 됐다`);
  }
  const lost = prints.filter(({ e, out }) => !out && !struck(C).kept.has(e.ref) && !stays(T, N.base, e));
  if (lost.length) tell.push(`안 보이는데 카드가 없어 남은 것으로 세는 줄 ${lost.length}: ${lost.slice(0, 4).map((x) => x.e.ref).join(' · ')}${lost.length > 4 ? ' …' : ''}`);
  /* 새 숫자와 거르는 줄에는 온 데와 까닭이 있어야 한다. 막는 것은 이번에 넣은 것이고, 앞의 것은 수를 보인다 */ if (engine) {
    const dumb = (Q) => Q.filter((q) => !answered(C, q.key) || !weighed(C, q)),
      line = (q) =>
        answered(C, q.key)
          ? `더하기 앞에 묻는 둘에 답이 없다: ${q.say}\n      laws.mjs need <그 카드> "<사람에게 닿는 장면>" <지운 수> <더한 수>`
          : `${{ 숫자: '새 숫자의 온 데가 없다', 물성: '새 물성의 온 데가 없다', 거름: '새로 거르는 줄의 까닭이 없다' }[q.kind]}: ${q.file}:${q.line}  ${q.say}\n      laws.mjs src <카드> "${q.key}" "…"`,
      fresh = [...grown(T, ...olds.map(tree)), ...newProps('', ...olds)],
      mine = dumb(fresh),
      all = dumb([...grown(T, tree(N.base)), ...newProps('', N.base)]);
    /* 적은 수가 본 것보다 적으면 안 된다 */ for (const o of C)
      if (o.need) {
        const n = fresh.filter((q) => q.kind !== '거름' && o.src?.[q.key]).length;
        if (n > o.need.add) bad.push(`카드 ${o.id}: 더한 수를 ${o.need.add} 라 적었는데 새 숫자와 물성이 ${n} 이다`);
      }
    bad.push(...mine.map(line));
    if (all.length > mine.length) tell.push(`기준 뒤에 들어왔는데 온 데나 까닭을 안 적은 것 ${all.length - mine.length}`);
  }
  const bare = C.filter((o) => !o.none && !o.big);
  if (bare.length) tell.push(`큰 법칙 번호가 없는 카드 ${bare.map((o) => o.id).join(', ')}. laws.mjs put 으로 붙인다`);
  const n = left(N, C).length,
    m = began ? left(was[0].D.base ? was[0].D : N, was[0].L).length : null;
  if (tell.length) console.error('알림: ' + tell.join('\n알림: '));
  if (m !== null && m !== n) console.error(`남은 지울 것 ${m} → ${n}`);
  if (bad.length) stop('막힘:\n' + bad.map((s) => '  ' + s).join('\n'));
} else if (cmd === 'push') {
  // pre-push. main 에는 검토해 보고까지 한 엔진만 올린다(합치는 문을 지났는지는 merge.mjs push 가 본다). 덜 선 큰 법칙은 막지 않고 보인다(사용자 지시 2026-12-29 15:21 「응 바꿔.」)
  for (const l of fs.readFileSync(0, 'utf8').split('\n')) {
    const [, mine, to, its] = l.split(' ');
    if (to !== 'refs/heads/main' || !mine || /^0+$/.test(mine)) continue;
    let same = false;
    try {
      same = !git('diff', '--name-only', its, mine, '--', 'engine');
    } catch {}
    if (same) continue;
    const D = doc(text(mine, 'docs/BIG.md')),
      C = JSON.parse(text(mine, 'docs/laws.json') ?? '[]'),
      O = D.base ? [...owed(D, C), ...[...grown(tree(mine), tree(D.base)), ...newProps(mine, D.base)].filter((q) => !answered(C, q.key) || !weighed(C, q)).map((q) => `온 데나 까닭이 없다: ${q.key}`)] : ['docs/BIG.md 가 없다'];
    if (seen(mine) === null) stop(`막힘: main 에 올릴 엔진(${mine.slice(0, 7)})이 검토해 보고까지 한 것이 아니다. pulse.mjs start 로 검토를 띄운다`);
    if (O.length) console.error(`알림: 이 엔진에 덜 끝난 것 ${O.length}. 보고에 적는다(node tools/laws.mjs)\n` + O.slice(0, 5).map((s) => '  ' + s).join('\n') + (O.length > 5 ? '\n  …' : ''));
  }
} else stop('모르는 말: ' + cmd);
