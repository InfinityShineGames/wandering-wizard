// 말로 옮기기. 문장 목록은 없다. 내용(행위나 상태) + 어조 + 누가 누구에게 → 줄기와 어미를 이어 붙인다
import { ownOf, isStood, siteAt, kindNameOf } from './stood.js';
import { spanPlace, spanState, damTalk, TELL, BY, jobOf, idea } from './span_words.js';
import { gist } from './span.js';
import { past as did, linking, LORE, must } from './verbs.js';
import { PEOPLE, SPOTS, HOMES, FAMILY, STUFF as X, SAY, GROUND } from './land.js';
const CLOTH = GROUND.CLOTH ?? {};
import { ways } from './matter.js';
import { SHEETS } from './stuff.js';
import { words as wordsOf } from './lands/works.js';
import { LOOKS, describe, placeNm } from './coin.js';
import { named } from './known.js';
import { named as naming } from './said.js';
export const bat = (w) => {
  const d = w[w.length - 1];
  if (d >= '0' && d <= '9') return '013678'.includes(d);
  const c = w.charCodeAt(w.length - 1) - 0xac00;
  return c >= 0 && c < 11172 && c % 28 > 0;
};
export const J = (w, a, b) => w + (bat(w) ? a : b);
const ro = (w) => w + (bat(w) && (w.charCodeAt(w.length - 1) - 0xac00) % 28 !== 8 ? '으로' : '로');
const isP = (r) => /^[pm]\d/.test(r ?? ''),
  num = (r) => +String(r).slice(1),
  kid = (q) => PEOPLE[q].age < 14;
const parents = (q) =>
  Object.keys(FAMILY.parent)
    .filter((k) => FAMILY.parent[k].includes(q))
    .map(Number);
const pair = (a, b) => FAMILY.pair.some((p) => p.includes(a) && p.includes(b));
// 누구를 무엇이라 부르나: 부르는 사람과의 사이에서 나온다
let NO = {},
  NX = {},
  PL = {}; // 이 말을 하는 사람이 이름을 모르는 사람 · 물건 · 자리
const noun = (me, q) => {
  const a = PEOPLE[q].age,
    f = PEOPLE[q].sex === 'f',
    young = !PEOPLE[me] || PEOPLE[me].age < 20;
  return a < 13
    ? f
      ? '여자아이'
      : '꼬마'
    : a < 18
      ? f
        ? '여자애'
        : '남자애'
      : a >= 60
        ? f
          ? '할머니'
          : '할아버지'
        : young
          ? f
            ? '아주머니'
            : '아저씨'
          : f
            ? '여자'
            : '사내';
};
// 이름을 모르는 사람은 차림으로, 이름만 들은 사람은 들은 이름으로
export const looksOf = (me, q) => `${PEOPLE[q].look ? PEOPLE[q].look + ' ' : ''}${noun(me, q)}`;
const strange = (me, q, k) => (k === 2 ? `${J(PEOPLE[q].name, '이라는', '라는')} ${PEOPLE[me].age < 20 ? '분' : '사람'}` : looksOf(me, q));
export function call(me, q) {
  if (NO[q]) return strange(me, q, NO[q]);
  if (parents(me).includes(q))
    return PEOPLE[q].age > 60 && PEOPLE[me].age < 20
      ? PEOPLE[q].sex === 'f'
        ? '할머니'
        : '할아버지'
      : PEOPLE[q].sex === 'f'
        ? PEOPLE[me].age < 20
          ? '엄마'
          : '어머니'
        : PEOPLE[me].age < 20
          ? '아빠'
          : '아버지';
  for (const p of parents(me)) if (parents(p).includes(q)) return PEOPLE[q].sex === 'f' ? '할머니' : '할아버지';
  const n = PEOPLE[q].name,
    d = PEOPLE[q].age - PEOPLE[me].age;
  if (kid(q) || PEOPLE[q].age < 18 || pair(me, q)) return n;
  if (PEOPLE[me].age < 18 && PEOPLE[q].age >= 25 && PEOPLE[q].age < 60) return n + (PEOPLE[q].sex === 'f' ? ' 아주머니' : ' 아저씨');
  if (d > 24 && PEOPLE[me].age < 40)
    return n + (PEOPLE[me].age < 20 && PEOPLE[q].age < 60 ? (PEOPLE[q].sex === 'f' ? ' 아주머니' : ' 아저씨') : ' 어르신');
  return n + ' 씨';
}
export const plain = (q) => PEOPLE[q]?.name ?? '누군가';
// 말끝: 0 해요 · 1 해 · 2 하네. 나이와 사이에서 나온다
export function level(me, q) {
  if (!PEOPLE[q]) return 0;
  const a = PEOPLE[me].age,
    b = PEOPLE[q].age,
    near = PEOPLE[me].home === PEOPLE[q].home && !PEOPLE[me].lodge && !PEOPLE[q].lodge;
  if (a < 18) return kid(q) || b < 18 ? 1 : near && b < 60 ? 1 : 0;
  if (b < 18) return 1;
  if (pair(me, q)) return 1;
  if (a >= 60 && b < a - 12) return 2;
  if (near && b < a) return 1;
  return 0;
}
const END = { 과거: ['어요', '어', '네'], 전언: ['대요', '대', '다더군'], 물음과거: ['어요?', '어?', '나?'] };
// 행위의 줄기. p 지난 일(받침 ㅆ) · r 청할 때(~아/어) · n 지금(~는/ㄴ) · g ~ㄹ
const V = {
  먹: { p: '먹었', r: '먹어', n: '먹는', g: '먹을' },
  마시: { p: '마셨', r: '마셔', n: '마시는', g: '마실' },
  먹이: { p: '먹여 줬', r: '먹여', n: '먹이는', g: '먹일' },
  주: { p: '줬', r: '나눠', n: '주는', g: '줄' },
  갚: { p: '갚았', r: '갚아', n: '갚는', g: '갚을' },
  훔치: { p: '몰래 가져갔', r: '가져가', n: '가져가는', g: '가져갈' },
  바치: { p: '바쳤', r: '바쳐', n: '바치는', g: '바칠' },
  놓: { p: '놓고 갔', r: '놓아', n: '놓는', g: '놓을' },
  나르: { p: '날랐', r: '날라', n: '나르는', g: '나를' },
  업: { p: '업어 날랐', r: '업어', n: '업는', g: '업을' },
  가: { p: '갔', r: '가', n: '가는', g: '갈' },
  때리: { p: '밀쳤', r: '밀쳐', n: '밀치는', g: '밀칠' },
  안: { p: '안아 줬', r: '안아', n: '안는', g: '안을' },
  치: { p: '울렸', r: '울려', n: '울리는', g: '울릴' },
  나무라: { p: '나무랐', r: '나무라', n: '나무라는', g: '나무랄' },
  마다: { p: '안 된다고 했', r: '', n: '안 된다는', g: '안 된다고 할' },
  말하: { p: '말했', r: '말해', n: '말하는', g: '말할' },
};
const WORDS = {
  반죽하기: ['반죽을', '했', '해', '하는', '할'],
  '채소 굽기': ['채소를', '구웠', '구워', '굽는', '구울'],
  '밀 볶기': ['밀을', '볶았', '볶아', '볶는', '볶을'],
  '화관 엮기': ['화관을', '엮었', '엮어', '엮는', '엮을'],
  굽기: ['빵을', '구웠', '구워', '굽는', '구울'],
  빻기: ['밀을', '빻았', '빻아', '빻는', '빻을'],
  끓이기: ['죽을', '끓였', '끓여', '끓이는', '끓일'],
  씨뿌리기: ['밀씨를', '뿌렸', '뿌려', '뿌리는', '뿌릴'],
  거두기: ['밀을', '거뒀', '거둬', '거두는', '거둘'],
  물주기: ['밭에 물을', '줬', '줘', '주는', '줄'],
  가꾸기: ['채마밭을', '가꿨', '가꿔', '가꾸는', '가꿀'],
  '장작 패기': ['장작을', '팼', '패', '패는', '팰'],
  내림: ['기도하고 원자재를', '받았', '받아', '받는', '받을'],
  거름주기: ['밭에 거름을', '줬', '줘', '주는', '줄'],
  '이랑에 거름주기': ['채마밭에 거름을', '줬', '줘', '주는', '줄'],
  '지붕 이기': ['지붕을', '이었', '이어', '이는', '일'],
  '도끼 벼리기': ['도끼를', '벼렸', '벼려', '벼리는', '벼릴'],
  '괭이 벼리기': ['괭이를', '벼렸', '벼려', '벼리는', '벼릴'],
  '낫 벼리기': ['낫을', '벼렸', '벼려', '벼리는', '벼릴'],
  '옷 짓기': ['옷을', '지었', '지어', '짓는', '지을'],
  빨래하기: ['빨래를', '했', '해', '하는', '할'],
  '빨래 말리기': ['빨래를', '말렸', '말려', '말리는', '말릴'],
  '꿀 뜨기': ['꿀을', '떴', '떠', '뜨는', '뜰'],
  '초 빚기': ['초를', '빚었', '빚어', '빚는', '빚을'],
  '달걀 굽기': ['달걀을', '구웠', '구워', '굽는', '구울'],
  '그물 손질': ['그물을', '손봤', '손봐', '손보는', '손볼'],
  '등 켜기': ['등을', '켰', '켜', '켜는', '켤'],
  '목검 휘두르기': ['목검을', '휘둘렀', '휘둘러', '휘두르는', '휘두를'],
  '허수아비 고치기': ['허수아비를', '고쳤', '고쳐', '고치는', '고칠'],
};
// 따로 부르는 말이 없는 것은 나온 것의 이름으로 말한다
const wayOf = (p) => ways().find((w) => w.name === p),
  W = new Proxy(WORDS, {
    get: (o, p) =>
      o[p] ||
      (typeof p === 'string' && p.length > 2 && p.endsWith('하기') ? [J(p.slice(0, -2), '을', '를'), '했', '해', '하는', '할'] : 0) || [
        J(wayOf(p)?.out ?? String(p), '을', '를'),
        '만들었',
        '만들어',
        '만드는',
        '만들',
      ],
  });
for (const x in SHEETS()) Object.assign(WORDS, wordsOf(x));
Object.assign(WORDS, SAY.words);
// 이름을 모르는 것은 보이는 대로 부른다
export const word = (x) =>
  NX[x]
    ? NX[x]
    : X[x]?.bit
      ? word(X[x].bit) + ' 도막'
      : X[x]?.odd
        ? X[x].see
            .filter((q) => LOOKS[q])
            .slice(-2)
            .map((q, i, L) => LOOKS[q][i === L.length - 1 ? 1 : 0])
            .join(' ') + ' 것'
        : x;
const sip = (x) => X[x]?.d && !X[x].h;
let NM = null; // 이 말에서 이름 없는 자리를 부르는 말
const BAD = {
  반죽하기: '너무 질게 했',
  '채소 굽기': '새까맣게 태웠',
  '밀 볶기': '새까맣게 태웠',
  '화관 엮기': '다 뭉개 놨',
  굽기: '태웠',
  끓이기: '눌어붙게 했',
  빻기: '흘렸',
  씨뿌리기: '새들한테 다 뺏겼',
  거두기: '이삭을 다 떨어뜨렸',
  '장작 패기': '젖은 나무만 팼',
  '그물 손질': '더 찢어 놨',
  가꾸기: '뿌리를 상하게 했',
  '지붕 이기': '짚을 흘려 버렸',
  '도끼 벼리기': '날을 깨뜨렸',
  '괭이 벼리기': '날을 깨뜨렸',
  '낫 벼리기': '날을 깨뜨렸',
  '옷 짓기': '옷감을 잘못 잘랐',
  '꿀 뜨기': '벌한테 쏘였',
  '초 빚기': '밀랍을 쏟았',
  '달걀 굽기': '새까맣게 태웠',
};
Object.assign(BAD, SAY.bad);
const spotLook = (r) =>
  HOMES[r] ? '저 집' : SPOTS[r]?.see?.altar ? '돌문 있는 데' : SPOTS[r]?.see?.water ? '물가' : SPOTS[r]?.see?.stone ? '바위 있는 데' : '저쪽';
export const place = (r, nm) =>
  r === '?'
    ? '어디'
    : r?.[1] === ':' && isStood(r)
      ? stoodName(r)
      : (spanPlace(r) ??
        (r in PL
          ? (PL[r] ?? spotLook(r))
          : (SPOTS[r]?.name ??
            (SPOTS[r] ? (nm ?? NM ?? (SPOTS[r].see?.stone ? '바위' : '그 자리')) : null) ??
            (r?.[0] === 'n' && r[1] === ':'
              ? '새 집'
              : r?.[0] === 'h'
                ? homeName(r)
                : r?.[0] === 'l'
                  ? '길가 등'
                  : r?.[0] === 'r'
                    ? '지붕'
                    : '거기'))));
const PIECE = { wall: ' 벽', lid: ' 지붕', post: ' 기둥' };
export const stoodName = (k, part, me) =>
  k[0] === 'u'
    ? (me && 'h' + PEOPLE[me]?.home === ownOf(k) ? '우리 집' : homeName(ownOf(k)) + ' 집') + (PIECE[part] ?? '')
    : k[0] === 'b'
      ? place(siteAt(k)) + (PIECE[part] ?? '')
      : kindNameOf(k);
const homeName = (r) => {
  const L = PEOPLE.filter((p) => p && 'h' + p.home === r && p.age > 25 && !p.lodge).sort((a, b) => b.age - a.age);
  return (
    (L.find((p) => p.age < 60) ?? L[0] ?? PEOPLE.find((p) => p && 'h' + p.home === r && !p.lodge) ?? PEOPLE.find((p) => p && 'h' + p.home === r))
      .name + '네'
  );
};
const UNIT = {
    반죽: '덩이',
    '볶은 밀': '되',
    '구운 채소': '접시',
    통나무: '토막',
    빵: '덩이',
    장작: '단',
    밀: '되',
    가루: '되',
    채소: '포기',
    열매: '알',
    죽: '그릇',
    물: '동이',
    꽃: '송이',
    초: '자루',
    옷: '벌',
    달걀: '알',
    '구운 달걀': '알',
    꿀: '종지',
    밀짚: '단',
    재: '삼태기',
    거름: '삼태기',
  },
  NUM = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두', '열세', '열네', '열다섯'];
Object.assign(UNIT, SAY.unit);
const few = (n, x) => {
  const k = Math.round(n ?? 1);
  return k <= 1 && !(X[x]?.common || X[x]?.in) ? '' : ` ${NUM[k] ?? (k >= 100 ? '수백' : '수십')} ${UNIT[x] ?? '개'}`;
};
const ago = (t, now) => {
  const d = Math.floor(now / 1440) - Math.floor(t / 1440),
    h = (t / 60) % 24;
  return d <= 0
    ? h >= 21 || h < 5
      ? '간밤에 '
      : now - t < 90
        ? '방금 '
        : h < 11
          ? '아침에 '
          : '아까 '
    : d === 1
      ? h >= 21 || h < 5
        ? '간밤에 '
        : '어제 '
      : d < 5
        ? '며칠 전에 '
        : d < 12
          ? '지난번에 '
          : d < 30
            ? '언젠가 '
            : '한참 전에 ';
};
// 행위 하나를 [앞말, 줄기]로
// 하는 일을 말하는데 그 물건의 이름을 모르면 보이는 대로 바꿔 말한다
const Wd = (p) => {
  const w = W[p];
  for (const k of Object.keys(NX).sort((a, b) => b.length - a.length)) if (w[0] === J(k, '을', '를')) return [J(NX[k], '을', '를'), ...w.slice(1)];
  return w;
};
// 무엇 때문에: 일에 남은 까닭을 말로. 떨어진 것에 맞아 · 떨어져 · 바람에 · 물에
export const cause = (c) =>
  c.how === '먹음'
    ? c.x
      ? `${J(word(c.x), '을', '를')} 먹고 `
      : '무얼 잘못 먹고 '
    : c.how === '추락'
      ? '떨어져 '
      : c.how === '맞음'
        ? c.x
          ? `${J(word(c.x), '으로', '로')} 맞아 `.replace(/ㄹ으로/, 'ㄹ로')
          : '맞아 '
        : c.how === '뎀'
          ? '불에 데어 '
          : c.x && X[c.x]
            ? `떨어진 ${word(c.x)}에 맞아 `
            : c.push
              ? BY(c.push)
              : typeof c.how === 'string' && /[ㄱ-힣]/.test(c.how)
                ? did(c.how).endsWith('했')
                  ? c.how + '에 '
                  : linking(c.how) + ' '
                : '';
// 처음 보는 일도 말이 된다: 누가 + 무엇을 + 까닭 + 일의 이름을 줄기로
const deed = (c, me, to, s) => {
  const st = did(c.s ?? c.a),
    of = c.of && c.of !== c.w ? J(c.of === me ? (level(me, to) ? '나' : '저') : call(me, c.of), '을 ', '를 ') : '',
    what = c.x && X[c.x] && !of && c.a !== '몸' ? J(word(c.x), '이 ', '가 ') : '';
  return [(c.a === '몸' || !what ? s : '') + of + (c.a === '몸' && !of ? cause(c) : '') + what, { p: st, r: linking(c.s ?? c.a) }];
};
function clause(c, me, to) {
  c = naming(c);
  const who = (q, k = 1) =>
      !q
        ? k
          ? '누가 '
          : '누구 '
        : q === me
          ? k
            ? level(me, to)
              ? '내가 '
              : '제가 '
            : level(me, to)
              ? '나'
              : '저'
          : q === to
            ? k
              ? ''
              : call(me, q)
            : k
              ? J(call(me, q), '이 ', '가 ').replace(/씨이 $/, '씨가 ')
              : call(me, q),
    s = who(c.w);
  if (!c.a && !c.s && c.x)
    return c.low
      ? [`${place(c.at)}에 ${c.gone ? '쓸 ' : ''}${J(word(c.x), '이', '가')} `, { p: c.gone ? '없' : '얼마 안 남았' }]
      : c.n === 0 || c.none
        ? [`${J(word(c.x), '이', '가')} `, { p: '없' }]
        : c.at
          ? [`${J(word(c.x), '이', '가')} ${place(c.at)}에 `, { p: '있' }]
          : [`${J(word(c.x), '이', '가')} `, { p: '있' }];
  if (c.a === '바꿈') {
    const w = Wd(c.p ?? jobOf(c));
    return [s + w[0] + ' ', c.ok === false ? null : { p: w[1], r: w[2], n: w[3], g: w[4] }, c];
  }
  if (c.a === '지음' && c.fix) return [J(c.fix, '이 ', '가 ') + BY(c.push), { p: c.how === '탐' ? '타 버렸' : '부서졌' }];
  if (c.a === '지음' && c.tree) return ['나무가 ' + BY(c.push), { p: '뿌리째 넘어갔' }];
  if (c.a === '지음' && isStood(c.k ?? c.to)) {
    const w = stoodName(c.k ?? c.to, c.part, me);
    return c.s === '고침'
      ? [s + J(w, '을 ', '를 '), { p: '고쳤', r: '고쳐', n: '고치는', g: '고칠' }]
      : [J(w, '이 ', '가 ') + BY(c.push), { p: c.how === '풀림' ? '뜯겼' : c.how === '탐' ? '타 버렸' : '부서졌' }];
  }
  if (
    (c.a === '지음' && !['섬', '고침', '무너짐', '샘', '막음', '틔움'].includes(c.s)) ||
    (c.a === '물길' && !['듦', '젖음', '넘침', '비켜감', '돌림', '더 팜', '막음', '보냄', '비켜 줌', '터 돋움', '쏟음'].includes(c.s))
  )
    return [
      (c.a === '물길'
        ? c.x
          ? J(word(c.x), '이 ', '가 ')
          : '물이 '
        : `${c.k?.[0] === 'c' ? '개울에 놓은 것이' : place(c.to) + (c.x ? ' ' + J(word(c.x), '이', '가') : ' 비가림이')} `) +
        cause({ ...c, x: undefined }),
      { p: did(c.s ?? c.a) },
    ];
  if (c.a === '지음' && c.way === '안')
    return c.s === '섬'
      ? [s + '새 집을 다 ', { p: '지었', r: '지어', n: '짓는', g: '지을' }]
      : c.s === '샘'
        ? ['새 집에서 비가 ', { p: '샜' }]
        : ['짓던 집이 ' + (c.wind ? '바람에 ' : ''), { p: '무너졌' }];
  if (c.a === '지음' && spanPlace(c.k ?? c.to)) {
    const w = (c.k ?? c.to)[0] === 'c';
    return c.s === '섬'
      ? c.way === '메움'
        ? [s + '개울을 서서 건널 만큼 ', { p: '메웠', r: '메워', n: '메우는', g: '메울' }]
        : w
          ? [s + '개울에 건널 것을 ', { p: '놓았', r: '놓아', n: '놓는', g: '놓을' }]
          : [s + '누울 자리에 비 막을 것을 ', { p: '세웠', r: '세워', n: '세우는', g: '세울' }]
      : c.s === '틔움'
        ? [s + '메운 데 가운데를 ', { p: '텄', r: '터', n: '트는', g: '틀' }]
        : c.push === 'water'
          ? [(w ? '개울에 놓은 것이 ' : '누울 자리에 세운 것이 ') + '물에 ', { p: '떠내려갔' }]
          : [
              (w ? '개울에 놓은 것이 ' : '누울 자리에 세운 것이 ') + (c.push === 'air' ? '바람에 ' : c.push === 'hit' ? '날아온 것에 맞아 ' : ''),
              { p: '무너졌' },
            ];
  }
  if (c.a === '지음') {
    const o = c.way === '위' ? '비가림' : '턱',
      at = place(c.to) + ' ';
    if (o === '턱') {
      const h = ('h' + PEOPLE[me].home === c.to ? '우리 집' : place(c.to)) + ' 선반에 ';
      return c.s === '섬' ? [s + h + '턱을 ', { p: '댔', r: '대', n: '대는', g: '댈' }] : [J(word(c.x), '이 ', '가 ') + '턱에 ', { p: '걸렸' }];
    }
    return c.s === '섬'
      ? [s + place(c.to) + '에 ' + J(o, '을 ', '를 '), { p: '세웠', r: '세워', n: '세우는', g: '세울' }]
      : c.s === '고침'
        ? [s + at + J(o, '을 ', '를 '), { p: '더 기울여 맸', r: '더 기울여 매', n: '더 기울여 매는', g: '더 기울여 맬' }]
        : c.s === '샘'
          ? [at + '비가림에서 비가 ', { p: '샜' }]
          : c.s === '막음'
            ? [J(word(c.x), '이 ', '가 ') + '턱에 ', { p: '걸렸' }]
            : [at + J(o, '이 ', '가 ') + (c.wind ? '바람에 ' : ''), { p: '무너졌' }];
  }
  if (c.a === '물길' && c.s === '터 돋움') return [s + '새 집터를 다 ', { p: '돋웠', r: '돋워', n: '돋우는', g: '돋울' }];
  if (c.a === '물길') {
    const mine = 'h' + PEOPLE[me].home === c.to,
      H = mine ? '우리 집' : 'h' + PEOPLE[to]?.home === c.to ? (level(me, to) ? '너희 집' : '댁') : place(c.to),
      w = c.x ? J(word(c.x), '을 ', '를 ') : '';
    return c.s === '듦'
      ? [H + '에 물이 ', { p: '들었' }]
      : c.s === '젖음'
        ? [`${H} ${J(word(c.x), '이 ', '가 ')}물에 `, { p: '젖었' }]
        : c.s === '넘침'
          ? [`${H} 둘레에 판 데가 `, { p: '넘쳤' }]
          : c.s === '비켜감'
            ? [`비가 그렇게 왔는데 ${H}에 물이 `, { p: '안 들었' }]
            : c.s === '돌림'
              ? [`${s}${H} 둘레를 파서 물을 `, { p: '돌렸', r: '돌려', n: '돌리는', g: '돌릴' }]
              : c.s === '더 팜'
                ? [`${s}${H} 둘레를 더 깊이 `, { p: '팠', r: '파', n: '파는', g: '팔' }]
                : c.s === '막음'
                  ? [`${s}개울을 메워서 물이 ${H}까지 `, { p: '찼' }]
                  : c.s === '보냄'
                    ? [`${s}판 데로 온 물이 ${H}에 `, { p: '들었' }]
                    : c.s === '비켜 줌'
                      ? [`${s}물길을 ${H} 쪽으로 안 가게 `, { p: '다시 돌렸', r: '다시 돌려', n: '다시 돌리는', g: '다시 돌릴' }]
                      : [s + w, { p: '쏟았', r: '쏟아', n: '쏟는', g: '쏟을' }];
  }
  if (c.a === '떨어짐')
    return [
      J(word(c.x), '이 ', '가 ') + (c.how === '바람' ? '바람에 ' : CLOTH[c.to] ? (SAY.bed ?? '거기') + '에서 ' : ''),
      { p: c.how === '바람' ? '날아갔' : c.how === '깨짐' ? '떨어져 깨졌' : '떨어졌' },
    ];
  if (c.a === '힘')
    return isP(c.on) ? [s + J(who(num(c.on), 0), '을 ', '를 '), V.때리] : [s + J(String(c.on).replace(/ 줄$/, ''), '을 ', '를 '), V.치];
  if (c.a === '자세' || c.a === '쉬기') return [s, { p: c.pose === '눕기' ? '누웠' : c.pose === '앉기' ? '앉았' : '쉬었' }];
  if (c.a === '이동') return [s + place(c.to) + '에 ', V.가];
  if (c.a === '말') {
    const o = c.to === '신' ? '신께 ' : who(c.to, 0) + '한테 ';
    if (c.tone === '거절' && c.c?.x) return [s + o + J(word(c.c.x), '을 ', '를 '), { p: '안 줬' }];
    if (c.tone === '거절' && c.c?.a === '이동') return [s + o, { p: '싫다고 했' }];
    if (c.tone === '나무람' && c.c?.a === '잇기')
      return [
        s +
          who(c.to, 0) +
          '더러 ' +
          (c.c.much ? '물을 많이 떠 간다고 ' : c.c.not ? '생사람 잡는다고 ' : J(word(c.c.x), '을 ', '를 ') + '가져갔다고 '),
        V.나무라,
      ];
    return [s + (c.tone === '나무람' ? J(who(c.to, 0), '을 ', '를 ') : o), c.tone === '나무람' ? V.나무라 : c.tone === '거절' ? V.마다 : V.말하];
  }
  if (c.a === '잇기' || c.a === '끊기' || c.a === '삼키기') {
    const x = c.x,
      q = isP(c.to) ? num(c.to) : 0,
      give = c.a === '끊기';
    if (isP(x))
      return [
        s + J(who(num(x), 0), '을 ', '를 '),
        give ? { p: c.to?.[0] === 'h' ? '데려다 눕혔' : '놓아주었' } : c.how === '두름' ? V.안 : c.how === '얹음' ? V.업 : { p: '붙들었' },
      ];
    if (isP(c.from) && c.let)
      return [
        s + (num(c.from) === me ? '' : call(me, num(c.from)) + ' ') + J(word(x), '을 ', '를 '),
        { p: '들어 줬', r: '들어', n: '들어 주는', g: '들어 줄' },
      ];
    const o = J(word(x) + few(c.n, x), '을 ', '를 '),
      home = c.own ?? (c.from?.[0] === 'h' ? c.from : null);
    if (c.sly)
      return [
        s +
          (home
            ? PEOPLE[me].home === num(home)
              ? '우리 집 '
              : PEOPLE[to]?.home === num(home)
                ? level(me, to)
                  ? '너희 집 '
                  : '댁의 '
                : place(home) + ' '
            : '') +
          o,
        V.훔치,
      ];
    if (c.a === '삼키기') return [s + o, sip(x) ? V.마시 : V.먹];
    if (c.a === '잇기')
      return [s + o, c.how === '두름' ? { p: '걸쳤' } : c.miss2 ? { p: '썼' } : { p: '가져갔', r: '가져가', n: '가져가는', g: '가져갈' }];
    if (c.to?.[0] === 'm') return [s + who(num(c.to), 0) + '한테 ' + o, V.먹이];
    if (q && q !== c.w) return [s + (q === me ? '' : who(q, 0) + '한테 ') + o, c.debt ? V.갚 : V.주];
    if (SPOTS[c.to]?.alms) return [s + '제단에 ' + o, V.바치];
    if (SPOTS[c.to]?.use?.그리움) return [s + place(c.to) + '에 ' + o, V.놓];
    return [s + o, V.나르];
  }
  if (c.a === '번짐') {
    const o = c.x && X[c.x] ? word(c.x) : '',
      H = c.to?.[0] === 'h' ? ('h' + PEOPLE[me].home === c.to ? '우리 집 ' : place(c.to) + ' ') : '';
    return [
      (c.by ? (c.by === me ? (level(me, to) ? '내가' : '제가') : J(call(me, c.by), '이', '가')) + ' 피운 불이 ' : '불이 ') + H + (o ? o + '에 ' : ''),
      { p: did(c.s ?? '옮음') },
    ];
  }
  if (c.a === '말하') return [s, V.말하];
  return deed(c, me, to, s);
}
const past = (st, L, k = '과거') => st + (k === '과거' && L === 0 ? '어요' : END[k][L]).replace(/^/, '');
const E = (L, a, b, c) => [a, b, c][L];
const SKY = {
  맑음: [['하늘이 맑네요', '하늘이 맑다', '하늘이 맑구먼'], 1],
  비: [['비가 오네요', '비 온다', '비가 오는구먼'], 1],
  안개: [['구름이 올라왔네요', '구름이 올라왔어', '구름이 올라왔구먼'], 1],
  바람: [['바람이 세네요', '바람이 세다', '바람이 세구먼'], 1],
};
const ST = {
  배고픔: ['배가 고프', '배고파'],
  목마름: ['목이 마르', '목말라'],
  피곤: ['고단하', '고단해'],
  앓음: ['몸이 안 좋', '몸이 안 좋아'],
  괜찮음: ['괜찮', '괜찮아'],
};
const BE = (s, L) => ST[s][1] + E(L, '요', '', '') + (L === 2 ? '' : '');
function state(c, me, to, tone, L) {
  const sp = spanState(c.s, L);
  if (sp) return sp;
  const s = c.s,
    mine = c.w === me,
    yours = c.w === to,
    own = (!PEOPLE[me]?.from || s === '가장자리') && SAY.state?.[s + (c.because ? '|왜' : c.ask ? '|뭐' : '')];
  if (own) return own[L];
  if (SKY[s]) return SKY[s][0][L];
  if (s === '아침') return E(L, '잘 주무셨어요?', '잘 잤어?', '잘 잤는가?');
  if (s === '밤') return E(L, '밤이 늦었네요', '늦었어, 이제 자야지', '밤이 깊었네');
  if (s === '어때') return E(L, '별일 없으세요?', '별일 없어?', '별일 없는가?');
  if (s === '가호') return E(L, '구름이 우리를 떠받치고 있어요', '구름이 우리를 받쳐 주고 있어', '구름이 우리를 떠받치고 있다네');
  if (s === '그리움') return `${c.of}${bat(c.of) ? '이' : '가'} ${E(L, '자꾸 생각나요', '자꾸 생각나', '자꾸 생각이 나네')}`;
  const him = c.w && !mine ? call(me, c.w) : '',
    T3 = (a, b, d) => E(L, a, b, d);
  if (s === '알려줌') return T3('알려 줘서 고마워요', '알려 줘서 고마워', '알려 줘서 고맙네');
  if (s === '봤어') return T3('저도 봤어요', '나도 봤어', '나도 봤네');
  if (s === '알아') return T3('저도 들었어요', '나도 들었어', '나도 들었네');
  if (s === '설마') return T3(`${J(him, '이', '가')} 그럴 리가요`, `${J(him, '이', '가')} 그럴 리 없어`, `${J(him, '이', '가')} 그럴 리가 있나`);
  if (s === '그럴줄') return T3('그럴 줄 알았어요', '내 그럴 줄 알았어', '내 그럴 줄 알았네');
  if (s === '부서진 채') {
    const w = J(stoodName(c.at, null, me), '이', '가');
    return T3(`${w} 부서진 채예요. 도로 세워야겠어요`, `${w} 부서진 채야. 도로 세워야겠어`, `${w} 부서진 채일세. 도로 세워야겠네`);
  }
  if (s === '비에 막힘')
    return T3(
      `비만 오면 ${place(c.at)}에서 일을 못 해요`,
      `비만 오면 ${place(c.at)}에서 아무것도 못 해`,
      `비만 오면 ${place(c.at)} 일을 접어야 하네`,
    );
  if (s === '물이 듦') return T3('비가 많이 오면 방에 물이 들어요', '비가 많이 오면 방에 물이 들어와', '비만 크게 오면 방에 물이 드네그려');
  if (s === '새 자리')
    return T3(
      '비가 와도 마른 자리를 봐 뒀어요. 거기다 새로 지어요',
      '비가 와도 마른 자리를 봐 뒀어. 거기다 새로 짓자',
      '비가 와도 마른 자리를 봐 뒀네. 거기다 새로 짓세',
    );
  if (s === '함께짓자') return T3('그래요, 거기다 지어요', '그래, 거기다 짓자', '그러세, 거기다 짓세');
  if (s === '파야겠어') return T3('물 오는 데를 좀 파야겠어요', '물 오는 데를 좀 파자', '물 오는 데를 좀 파야겠어');
  if (s === '물은아래로') return T3('물이 낮은 데로 가는 걸 어쩌겠어요', '물이 낮은 데로 가는 걸 어떡해', '물이 낮은 데로 가는 걸 어쩌겠나');
  if (s === '굴러떨어짐') return T3('올려 둔 게 자꾸 굴러떨어져요', '올려 둔 게 자꾸 굴러떨어져', '올려 둔 게 자꾸 굴러떨어지네그려');
  if (s === '어떻게지음') return T3('어떻게 지을 생각이에요?', '어떻게 지을 거야?', '어찌 지을 생각인가?');
  if (s === '이렇게지음') return idea({ pic: gist(c.pic), at2: c.at }, T3('될 것 같아요', '될 것 같아', '될 것 같네')) ?? T3('그냥 되는대로 해 보려고요', '그냥 되는대로 해 보려고', '그냥 되는대로 해 보려네');
  if (s === '나도막힘') return T3('저도 그래요. 뭘 좀 대야겠어요', '나도 그래. 뭐라도 대자', '나도 그러네. 뭐라도 대야겠어');
  if (s === '저런') return T3('저런, 어쩌다가요', '저런, 어쩌다가', '저런, 어쩌다가');
  if (s === '딱함') return T3('저런, 많이 안 좋대요?', '어떡해, 많이 아파?', '저런, 많이 안 좋은가?');
  if (s === '다행') return T3('다행이에요', '다행이다', '다행이구먼');
  if (s === '또') return T3('또요?', '또 그랬어?', '또 그랬단 말인가?');
  if (s === '다정')
    return mine ? '' : T3(`${J(him, '은', '는')} 정이 많네요`, `${J(him, '은', '는')} 정이 많아`, `${J(him, '은', '는')} 정이 많구먼`);
  if (s === '못믿음') return T3('정말이에요?', '진짜야? 못 믿겠어', '그 말을 믿으라고?');
  if (s === '걱정') return T3('저런, 뭐라도 드셔야죠', '어떡해, 뭐라도 먹어야지', '저런, 뭐라도 먹어야지');
  if (s === '미움') return T3(`${him}하고는 마주치기 싫어요`, `${him}하고는 말하기 싫어`, `${him}하고는 말도 섞기 싫네`);
  if (s === '고움') return T3(`${him} 같은 이웃이 있어 든든해요`, `난 ${J(him, '이', '가')} 좋아`, `${him} 같은 사람이 또 있겠나`);
  if (s === '쥐') return T3('간밤에 쥐가 곡식을 축냈어요', '간밤에 쥐가 곡식을 갉아 먹었어', '간밤에 쥐가 곡식을 축냈네');
  if (s === '가장자리') return T3('난간 너머로 몸 내밀지 마세요', '난간 너머로 몸 내밀지 마', '난간 너머로 몸 내밀지 말게');
  if (s === '밀익음') return T3('밀이 누렇게 익었어요', '밀이 다 익었어', '밀이 누렇게 익었네');
  if (s === '밀자람') return T3('밀은 아직 파래요', '밀은 아직 파래', '밀은 아직 파랗네');
  if (s === '밭마름') return T3('밭이 바싹 말랐어요', '밭이 다 말랐어', '밭이 바싹 말랐네');
  if (s === '너무함')
    return mine
      ? E(L, '제가 말이 지나쳤어요', '내가 말이 지나쳤어', '내가 말이 지나쳤네')
      : E(L, '말씀이 지나치시네요', '말이 너무하잖아', '말이 지나치구먼');
  if (s === '아직') return E(L, '아직은 마음이 안 풀려요', '아직 화 안 풀렸어', '아직 마음이 안 풀리네');
  if (s === '달램') return E(L, '마음 써 줘서 고마워요', '고마워', '마음 써 줘서 고맙네');
  if (s === '쓰러짐')
    return `${c.t && 0 ? '' : ''}${J(mine ? '내' : call(me, c.w), '이', '가')} ${L === 2 ? '쓰러졌네' : L ? '쓰러졌어' : '쓰러졌어요'}`;
  if (s === '나음') return `${J(call(me, c.w), '이', '가')} ${E(L, '일어났어요', '일어났어', '자리를 털고 일어났네')}`;
  if (c.because)
    return {
      구름: E(L, '구름은 섬이 숨을 쉬는 거예요', '구름은 섬이 숨 쉬는 거야', '구름은 섬이 숨을 쉬는 게지'),
      별: E(L, '별은 먼저 간 사람들이 켜 둔 등이래요', '별은 먼저 간 사람들이 켜 둔 등이래', '별은 먼저 간 이들이 켜 둔 등이라네'),
      '섬 아래': E(L, '섬 아래에는 아무도 가 본 적이 없어요', '섬 아래에는 아무도 가 본 적이 없어', '섬 아래에는 아무도 가 본 적이 없지'),
    }[s];
  if (c.ask)
    return s === '별'
      ? E(L, '별은 누가 켜는 거예요?', '별은 누가 켜는 거야?', '')
      : s === '구름'
        ? E(L, '구름은 어디서 와요?', '구름은 어디서 와?', '')
        : E(L, '섬 아래에는 뭐가 있어요?', '섬 아래에는 뭐가 있어?', '');
  if (tone === '달램')
    return s === '앓음'
      ? E(L, '몸은 좀 어떠세요? 푹 쉬세요', '좀 어때? 푹 쉬어', '좀 어떤가? 푹 쉬게')
      : E(L, '고단해 보여요. 좀 쉬세요', '피곤해 보여. 좀 쉬어', '고단해 보이는구먼. 좀 쉬게');
  if (tone === '물음') return E(L, '배고프세요?', '배고파?', '배고픈가?');
  if (s === '괜찮음') return c.none ? E(L, '뭘요', '뭘', '별말을 다 하는군') : E(L, '괜찮아요', '괜찮아', '괜찮네');
  if (s === '피곤') return mine ? E(L, '오늘은 좀 고단하네요', '오늘 좀 힘들다', '몸이 고단하구먼') : '';
  if (ST[s])
    return mine || yours
      ? ST[s][1] + E(L, '요', '', ''.padEnd(0)) + (L === 2 ? '. 늙으니 더하구먼' : '')
      : `${J(call(me, c.w), '이', '가')} ${ST[s][1]}${E(L, '요', '', '')}`;
  return '';
}
// 문 앞과 문 너머에서 하는 말. 무엇을 봤는지가 정하고, 말끝은 사이가 정한다
const DOOR = {
  끝냄: ['재의 대공이 멈췄어요. 이제 문을 노리지 못해요', '재의 대공이 멈췄어. 이제 문을 노리지 못해', '재의 대공이 멈췄네. 이제 문을 노리지 못하네'],
  못이김: ['재의 대공을 이기지 못하고 나왔어요', '재의 대공을 이기지 못하고 나왔어', '재의 대공을 이기지 못하고 나왔네'],
  붙들: ['저희가 돌아올 때까지 문을 붙들어 주세요', '돌아올 때까지 문 좀 붙들어 줘', '돌아올 때까지 문을 붙들어 주게'],
  붙들마: ['다녀오세요. 여기서 빌고 있을게요', '다녀와. 여기서 빌고 있을게', '다녀오게. 내 여기서 빌고 있겠네'],
  붙든덕: ['문을 붙들어 주셔서 돌아왔어요', '네가 붙들어 줘서 돌아왔어', '자네가 붙들어 줘서 돌아왔네'],
  뭐해: ['저 사람들 뭐 하는 거예요?', '저 사람들 뭐 하는 거야?', '저이들이 뭘 하는 겐가?'],
  문열림: ['제단 뒤가 열렸어요', '저기 봐, 제단 뒤가 열렸어', '제단 뒤가 열렸구먼'],
  무섭: ['저는 못 보겠어요. 들어갈래요', '무서워. 나 집에 갈래', '나는 못 보겠네. 들어가겠네'],
  지침: ['더는 못 버티겠어요', '더는 못 하겠어', '이제 더는 못 버티겠네'],
  문날: ['모레 아침 종이 울리면 제단에서 문을 엽시다', '모레 아침 종이 울리면 제단에서 문을 열자', '모레 아침 종이 울리면 제단에서 문을 여세'],
  문날응: ['그럽시다. 채비해 둘게요', '그래, 채비해 둘게', '그러세. 채비해 두겠네'],
  문청: ['모레 아침에 제단에서 저희랑 같이 빌어 주시겠어요?', '모레 아침에 제단에서 같이 빌어 줄래?', '모레 아침에 제단에서 함께 빌어 주겠나?'],
  문청응: ['네, 갈게요', '응, 갈게', '그러지, 가겠네'],
  문청싫: ['저는 무서워서 못 가겠어요', '난 무서워서 못 가', '나는 못 가겠네'],
  문미룸: ['오늘은 안 되겠어요. 다른 날로 해요', '오늘은 안 되겠어. 다른 날로 하자', '오늘은 안 되겠네. 다른 날로 하세'],
  뜻: ['저희는 재의 대공을 쫓고 있어요', '우리는 재의 대공을 쫓고 있어', '우리는 재의 대공을 쫓고 있네'],
  눈떴어: ['재의 대공이 눈을 떴어요', '재의 대공이 눈을 떴어', '재의 대공이 눈을 떴네'],
  문들어감: ['그 사람들이 문으로 들어갔어요', '그 사람들이 문으로 들어갔어', '그 사람들이 문으로 들어갔네'],
  문나옴: ['문으로 들어간 사람들이 돌아왔어요', '문으로 들어간 사람들이 돌아왔어', '문으로 들어간 이들이 돌아왔네'],
  재사람: ['이 재가 다 사람이에요', '이 재가 다 사람이야', '이 재가 다 사람이네'],
  누구: ['저기 누가 서 있어요', '저기 누가 서 있어', '저기 누가 서 있네'],
  같은제단: ['제단이 우리 제단하고 똑같아요', '제단이 우리 제단이랑 똑같아', '제단이 우리 제단과 똑같네'],
  깼어: ['우리를 봤어요', '우리를 봤어', '우리를 봤네'],
  뒤로: ['제 뒤로 서세요', '내 뒤로 와', '내 뒤로 서게'],
};
// 싸움터에서 외치는 말. 본 것과 바라는 것을 잇는다. 급하니 짧다
const SEEN = { 휘두름: '휩쓴다', 내리침: '내리친다', 뿜음: '빛을 쏜다' },
  DODGE = { 휘두름: ['숙여요', '숙여', '숙이게'], 내리침: ['비켜요', '비켜', '비키게'], 뿜음: ['옆으로요', '옆으로', '옆으로 가게'] };
const CRY = {
  편히: (c, L) => E(L, '편히 쉬시기를 빌게요', '편히 쉬기를 빌게', '편히 쉬기를 빌겠네'),
  자세: (c, L) => `${SEEN[c.how]}! ${DODGE[c.how][L]}!`,
  쓰러졌어: (c, L, me) => `${J(call(me, c.who), '이', '가')} ${E(L, '쓰러졌어요', '쓰러졌어', '쓰러졌네')}!`,
  노림: (c, L, me) => `${J(call(me, c.who), '을', '를')} 노려${E(L, '요', '', ' 보네')}!`,
  열림: (c, L) => E(L, '가슴이 열렸어요! 지금이에요!', '가슴이 열렸어! 지금이야!', '가슴이 열렸네! 지금일세!'),
  잔불: (c, L) => E(L, '잔불에서 몸을 데워요! 덮어요!', '잔불에서 몸을 데운다! 덮어!', '잔불에서 몸을 데우네! 덮게!'),
  가만: (c, L) => E(L, '가만히 있으면 못 알아봐요', '가만히 있으면 못 알아봐', '가만히 있으면 못 알아보네'),
  돌아가: (c, L) => E(L, '못 이겨요. 돌아가요!', '못 이겨. 돌아가자!', '못 이기겠네. 돌아가세!'),
  버텨: (c, L) => E(L, '괜찮아요, 버텨요!', '괜찮아, 버텨!', '괜찮네, 버티게!'),
  고마워: (c, L) => E(L, '고마워요, 움직일 수 있어요', '고마워, 움직일 수 있어', '고맙네, 움직일 만하네'),
  끝: (c, L) => E(L, '멈췄어요', '멈췄어', '멈췄네'),
  숨졌어: (c, L, me) => `${J(call(me, c.who), '이', '가')} ${E(L, '숨을 거뒀어요', '숨을 거뒀어', '숨을 거뒀네')}`,
  꺼내기: (c, L, me) =>
    `${J(call(me, c.w), '을', '를')} ${E(L, '꺼내 드려야 해요. 같이 들어 주세요', '꺼내 줘야 해. 같이 들어 줘', '꺼내 줘야 하네. 같이 들어 주게')}`,
  들어줘: (c, L, me) =>
    `${J(call(me, c.w), '이', '가')} ${word(c.x)} 밑에 ${E(L, '깔렸어요! 같이 들어 주세요', '깔렸어! 같이 들어 줘', '깔렸네! 같이 들어 주게')}`,
  못돌아옴: (c, L, me) => `${J(call(me, c.who), '은', '는')} ${E(L, '돌아오지 못했어요', '돌아오지 못했어', '돌아오지 못했네')}`,
};
export function sentence(e, now = e.t) {
  NM = e.nm ?? null;
  NO = e.no ?? {};
  NX = e.nx ?? {};
  PL = e.pl ?? {};
  try {
    return told(e, now);
  } finally {
    NM = null;
    NO = {};
    NX = {};
    PL = {};
  }
} // 그 말을 하는 사람이 아는 이름은 그 말에서만 쓴다
// 처음 만난 사이의 말
const WHO = {
  낯선이: (L, me, T, c) =>
    `${NO[c.w] ? `${PEOPLE[c.w].look ?? ''} 못 보던 ${noun(me, c.w)}` : J(plain(c.w), '이라는', '라는') + ' ' + noun(me, c.w)}${bat(noun(me, c.w)) ? '이' : '가'} ${NO[c.w] ? '' : '새로 '}${E(L, '왔어요', '왔어', '왔더구먼')}`,
  이름: (L, me) =>
    E(
      L,
      `저는 ${J(PEOPLE[me].name, '이에요', '예요')}`,
      `난 ${J(PEOPLE[me].name, '이야', '야')}`,
      `나는 ${J(PEOPLE[me].name, '이라고', '라고')} 하네`,
    ),
  누구: (L) => E(L, '처음 뵙네요. 누구세요?', '처음 보는 얼굴이네. 넌 누구야?', '못 보던 얼굴이구먼. 누구신가?'),
  재움: (L) => E(L, '잘 데가 없으면 저희 집에서 주무세요', '잘 데 없으면 우리 집에서 자고 가', '잘 데가 없으면 우리 집에서 묵게'),
  묵음: (L, me, T) =>
    T === '거절'
      ? E(L, '괜찮아요. 제가 알아서 잘게요', '괜찮아. 알아서 잘게', '괜찮네. 알아서 하겠네')
      : E(L, '고맙습니다. 그럴게요', '고마워. 그럴게', '고맙네. 그러겠네'),
  나야: (L) => E(L, '그거 저예요', '그거 나야', '그거 날세'),
};
function told(e, now) {
  e = naming(e);
  const me = e.w,
    to = e.to,
    c = e.c,
    god = to === '신';
  if (god) return pray(c, e.tone, me, now);
  const L = level(me, to),
    T = e.tone,
    you = call(me, to),
    hey = NO[to]
      ? PEOPLE[to].age < 18
        ? PEOPLE[me].age < 18
          ? '저기'
          : '얘'
        : '저기요'
      : pair(me, to)
        ? you
        : kid(to) || (L === 1 && PEOPLE[to].age < 60 && !parents(me).includes(to))
          ? J(you.split(' ')[0], '아', '야')
          : you;
  const say = () => {
    if (c?.a === '떨어짐' && c.wrong)
      return E(
        L,
        `${word(c.x)} 일로 엉뚱하게 의심해서 미안해요`,
        `${word(c.x)} 일로 엉뚱하게 의심해서 미안해`,
        `${word(c.x)} 일로 생사람 잡아서 미안하네`,
      );
    if (c?.a === '떨어짐' && c.how === '깨짐' && !c.not && !(T === '사과' && e.src)) {
      const it = J(word(c.x), '을', '를');
      if (T === '나무람') return E(L, `${it} 깨뜨리셨죠?`, `${it} 네가 깼지?`, `${it} 자네가 깼지?`);
      if (T === '사과') return E(L, `제가 ${it} 깨뜨렸어요. 미안해요`, `내가 ${it} 깨뜨렸어. 미안해`, `내가 ${it} 깨뜨렸네. 미안하네`);
      if (T === '알림' && c.w)
        return `${c.w === me ? E(L, '제가', '내가', '내가') : c.w === to ? E(L, '그때', '너', '자네가') : J(call(me, c.w), '이', '가')} ${it} ${E(L, '깨뜨렸어요', '깨뜨렸어', '깨뜨렸네')}`;
    }
    if (c?.a === '물길' && c.s === '막음' && !c.not && !e.src && damTalk(T, L)) return damTalk(T, L);
    if (c?.a === '물길' && c.s === '보냄' && !c.not && !e.src) {
      if (T === '나무람')
        return E(
          L,
          '댁에서 판 데로 물이 다 저희 집에 와요!',
          '너희 집에서 판 데로 물이 다 우리 집에 와!',
          '자네 집에서 판 데로 물이 다 우리 집에 오네!',
        );
      if (T === '사과')
        return E(
          L,
          '그리로 가는 줄 몰랐어요. 다시 돌릴게요. 미안해요',
          '그리로 가는 줄 몰랐어. 다시 돌릴게. 미안해',
          '그리로 가는 줄 몰랐네. 다시 돌리겠네. 미안하네',
        );
    }
    if (c?.a === '문') return DOOR['문' + c.s]?.[L] ?? DOOR.문열림[L];
    if (WHO[c?.s]) return WHO[c.s](L, me, T, c);
    if (c?.what) return E(L, `그 ${word(c.x)}, 뭐예요?`, `그 ${word(c.x)}, 뭐야?`, `그 ${word(c.x)}, 뭔가?`);
    if (c?.name)
      return c.not
        ? E(L, '저도 이름은 몰라요', '나도 이름은 몰라', '나도 이름은 모르겠네')
        : E(L, J(c.x, '이에요', '예요'), J(c.x, '이야', '야'), J(c.x, '이라네', '라네'));
    if (CRY[c?.s] && T !== '승낙' && T !== '거절') return CRY[c.s](c, L, me);
    if (DOOR[c?.s]) return DOOR[c.s][L].replace('모레', ['오늘', '내일'][(c.day ?? 1e9) - Math.floor(e.t / 1440)] ?? '모레');
    if (T === '승낙')
      return c?.s === '들어줘' || c?.s === '꺼내기' || c?.a === '잇기'
        ? E(L, '바로 갈게요!', '바로 갈게!', '바로 가겠네!')
        : c?.s
          ? E(L, '이제 괜찮아요', '이제 됐어', '다 지난 일이네')
          : c?.give
            ? E(L, '좋아요, 바꿔요', '좋아, 바꾸자', '그러세, 바꾸세')
            : c?.a === '바꿈'
              ? E(L, '그럴게요. 쉬고 있어요', '응, 내가 할게. 쉬어', '그러지. 쉬고 있게')
              : c?.day > Math.floor(e.t / 1440)
                ? E(L, '그래요, 내일 갈게요', '응, 내일 갈게', '그러지, 내일 가겠네')
                : c?.a === '이동'
                  ? E(L, '그래요, 같이 가요', '응, 가자', '그러세, 같이 가세')
                  : c?.a === '말'
                    ? E(L, '네, 전할게요', '응, 전할게', '그러지, 전함세')
                    : E(
                        L,
                        `그래요, ${word(c.x)}${few(c.n, c.x)} 가져가세요`,
                        `그래, ${word(c.x)}${few(c.n, c.x)} 가져가`,
                        `그러게, ${word(c.x)}${few(c.n, c.x)} 가져가게`,
                      );
    if (T === '거절')
      return c?.none
        ? E(L, `${J(word(c.x), '은', '는')} 우리도 없어요`, `${J(word(c.x), '은', '는')} 우리도 없어`, `${J(word(c.x), '은', '는')} 우리도 없네`)
        : c?.a === '이동' || c?.a === '바꿈'
          ? E(L, '저도 안 되겠어요', '나도 안 돼', '나도 안 되겠네')
          : c?.a === '말'
            ? E(L, '직접 말씀하세요', '직접 말해', '직접 말하게')
            : E(
                L,
                `미안하지만 ${J(word(c.x), '은', '는')} 못 드려요`,
                `${J(word(c.x), '은', '는')} 안 돼`,
                `${J(word(c.x), '은', '는')} 내줄 수 없네`,
              );
    if (T === '부탁') {
      if (c.a === '말' && c.tone === '물음' && c.c) {
        const o = call(me, c.to),
          q = c.c.miss2
            ? `${word(c.c.x)}${few(c.c.n, c.c.x)} 썼는지`
            : c.c.x
              ? `${word(c.c.x)} 어디 있는지`
              : c.c.find
                ? `${call(me, c.c.w)} 봤는지`
                : '별일 없는지';
        return E(L, `${o}한테 ${q} 물어봐 주시겠어요?`, `${o}한테 ${q} 물어봐 줄래?`, `${o}한테 ${q} 물어봐 주겠나?`);
      }
      const D = c.day > Math.floor(e.t / 1440) ? '내일 ' : '';
      if (c.a === '바꿈') {
        const w = Wd(c.p ?? jobOf(c));
        return E(L, `저 대신 ${w[0]} 좀 ${w[2]} 주시겠어요?`, `나 대신 ${w[0]} 좀 ${w[2]} 줄래?`, `나 대신 ${w[0]} 좀 ${w[2]} 주겠나?`);
      }
      if (c.a === '잇기' && c.x) {
        const w = c.x[0] === 'p' ? J(call(me, +c.x.slice(1)), '을', '를') : J(word(c.x), '을', '를');
        return E(L, `${w} 같이 들어 주시겠어요?`, `${w} 같이 들어 줄래?`, `${w} 같이 들어 주겠나?`);
      }
      if (c.a === '끊기') {
        const w = `${word(c.x)}${few(c.n, c.x)}`;
        return c.mk
          ? E(
              L,
              `${w} 주시면 ${J(word(c.mk), '으로', '로')} 만들어 드릴게요`,
              `${w} 주면 ${J(word(c.mk), '으로', '로')} 만들어 줄게`,
              `${w} 주면 ${J(word(c.mk), '으로', '로')} 만들어 주겠네`,
            )
          : c.give
            ? E(
                L,
                `${word(c.give.x)}${few(c.give.n, c.give.x)} 드릴 테니 ${w} 주실래요?`,
                `${word(c.give.x)}${few(c.give.n, c.give.x)} 줄 테니 ${w} 줄래?`,
                `${word(c.give.x)}${few(c.give.n, c.give.x)} 줄 테니 ${w} 주겠나?`,
              )
            : E(L, `${w} 좀 나눠 주시겠어요?`, `${w} 좀 나눠 줄래?`, `${w} 좀 나눠 주겠나?`);
      }
      if (c.a === '이동' && c.x)
        return E(
          L,
          `${J(word(c.x), '을', '를')} 같이 들어 줘요. 혼자는 못 들어요`,
          `${J(word(c.x), '을', '를')} 같이 들자. 혼자는 못 들어`,
          `${J(word(c.x), '을', '를')} 같이 드세. 혼자는 못 들겠네`,
        );
      if (c.a === '이동' && D && isStood(c.to)) {
        const w = J(stoodName(c.to, null, me), '을', '를');
        return E(
          L,
          `${D}${w} 도로 세우는 일 좀 거들어 줄래요?`,
          `${D}${w} 도로 세우는 일 좀 거들어 줄래?`,
          `${D}${w} 도로 세우는 일 좀 거들어 주겠나?`,
        );
      }
      if (c.a === '이동' && D)
        return E(
          L,
          `${D}${place(c.to)}에서 일 좀 거들어 줄래요?`,
          `${D}${place(c.to)}에서 일 좀 거들어 줄래?`,
          `${D}${place(c.to)}에서 일 좀 거들어 주겠나?`,
        );
      if (c.a === '이동')
        return SPOTS[c.to]?.see?.view
          ? (SPOTS[c.to].name ? '' : `${place(c.to)}에 `) + E(L, '해 지는 것 보러 같이 가요', '해 지는 거 보러 가자', '해 지는 것 보러 가세')
          : E(L, `${place(c.to)}에 같이 가요`, `${place(c.to)}에 같이 가자`, `${place(c.to)}에 같이 가세`);
      if (c.a === '말') {
        const q = call(me, c.to),
          k = c.tone,
          m = c.c,
          b = k === '사과' ? '미안하다고' : k === '고마움' ? '고맙다고' : k === '나무람' ? '그러지 말라고' : (TELL[m?.s] ?? quote(m, me, to));
        return E(L, `${q}한테 ${b} 전해 주시겠어요?`, `${q}한테 ${b} 전해 줄래?`, `${q}한테 ${b} 전해 주겠나?`);
      }
    }
    if (T === '고마움') {
      const h =
        c?.a === '바꿈' && c.good
          ? E(
              L,
              `주신 ${J(word(c.x), '이', '가')} 맛있었어요`,
              `네가 만든 ${word(c.x)} 맛있더라`,
              `자네가 만든 ${J(word(c.x), '이', '가')} 맛있더구먼`,
            )
          : c?.a && !['잇기', '끊기'].includes(c.a)
            ? ((g) => E(L, `${g} 줘서 고마워요`, `${g} 줘서 고마워`, `${g} 줘서 고맙네`))(
                c.a === '바꿈'
                  ? c.with === me || !c.out
                    ? '거들어'
                    : (([a, v]) => a.replace(/^(내가|제가|네가|\S+[이가]) /, '') + v.r)([Wd(c.p ?? jobOf(c))[0] + ' ', { r: Wd(c.p ?? jobOf(c))[2] }])
                  : c.a === '몸' && (c.s === '들어냄' || c.s === '깔림')
                    ? '꺼내'
                    : (([a, v]) => a.replace(/^(네가|자네가|\S+[이가]) /, '') + (v?.r ?? linking(c.s ?? c.a)))(clause({ ...c, w: to }, me, to)),
              )
            : c?.s
              ? state(c, me, to, T, L)
              : c?.x?.[0] === 'p'
                ? E(L, '그때 업어다 줘서 고마워요', '그때 업어다 줘서 고마워', '그때 업어다 줘서 고맙네')
                : c?.debt !== undefined
                  ? E(L, '잊지 않고 갚아 줬네요', '안 잊었네, 고마워', '잊지 않고 갚았구먼')
                  : now - (c?.t ?? now) > 200
                    ? E(
                        L,
                        `${ago(c.t, now)}준 ${word(c.x)}, 고마웠어요`,
                        `${ago(c.t, now)}준 ${word(c.x)}, 고마웠어`,
                        `${ago(c.t, now)}준 ${word(c.x)}, 고마웠네`,
                      )
                    : E(L, `${word(c?.x) ?? ''} 고마워요`, `${word(c?.x) ?? ''} 고마워`, `${word(c?.x) ?? ''} 고맙네`);
      return e.src && e.src !== to ? `${call(me, e.src)}${bat(call(me, e.src)) ? '이' : '가'} ${E(L, '고맙대요', '고맙대', '고맙다더군')}` : h;
    }
    if (T === '사과') {
      if (e.src && e.src !== to) return `${J(call(me, e.src), '이', '가')} ${E(L, '미안하대요', '미안하대', '미안하다더군')}`;
      if (!c || c.s) return c ? state(c, me, to, T, L) + E(L, '. 미안해요', '. 미안해', '. 미안하네') : E(L, '미안해요', '미안해', '미안하네');
      if (c.not) return E(L, '기분 상했으면 미안해요', '미안해', '미안하네');
      if (c.much) return E(L, '미안해요, 생각이 짧았어요', '미안, 몰랐어', '미안하네, 생각이 짧았네');
      if (c.w && c.w !== me) return E(L, '미안해요', '미안해', '미안하네');
      const [a, v] = clause({ ...c, n: c.n }, me, to);
      return `${a}${(v ?? V.가져).p.replace(/(.)$/, '$1')}${E(L, '어요. 미안해요', '어. 미안해', '네. 미안하네')}`;
    }
    if (T === '나무람') {
      if (c.s && c.a !== '물길') return state(c, me, to, T, L);
      if (c.not) return E(L, `제가 안 그랬어요! 왜 저를 의심해요?`, `내가 안 그랬어! 왜 나한테 그래?`, `내가 한 게 아니네! 생사람 잡지 말게`);
      if (c.much) return E(L, '물이 모자란데 그렇게 많이 떠 가요?', '물도 모자란데 그렇게 많이 떠 가?', '물이 모자란데 그리 많이 떠 가나?');
      const [a, v] = clause(c, me, to);
      return `${a}${v.p}${E(L, '죠?', '지?', '지?')}`;
    }
    if (T === '달램') return state(c, me, to, T, L);
    if (T === '물음') {
      if (c.miss2)
        return E(
          L,
          `${word(c.x)}${few(c.n, c.x)}, 누가 썼어요?`,
          `${word(c.x)}${few(c.n, c.x)}, 네가 썼어?`,
          `${word(c.x)}${few(c.n, c.x)}, 자네가 썼나?`,
        );
      if (c.find) return E(L, `${call(me, c.w)} 못 봤어요?`, `${call(me, c.w)} 못 봤어?`, `${call(me, c.w)} 못 봤는가?`);
      if (c.ask === '까닭') {
        const [a, v] = clause({ ...c, push: undefined, how: undefined }, me, to),
          b = a.replace(/(제 무게에|바람에|물에|떨어져) /g, '');
        return v ? `${b}왜 ${v.p}${E(L, '어요?', '어?', '나?')}` : E(L, '왜 그랬어요?', '왜 그랬어?', '왜 그랬나?');
      }
      if (c.at === '?') return E(L, `${word(c.x)} 있는 데 아세요?`, `${word(c.x)} 어디 있어?`, `${word(c.x)} 어디 있는지 아는가?`);
      if (c.s) return state(c, me, to, T, L);
      if (c.a === '바꿈') {
        const w = Wd(c.p ?? jobOf(c));
        return `${w[0]} ${w[3]}${E(L, ' 거예요?', ' 거야?', ' 겐가?')}`;
      }
      if (c.a === '끊기') return E(L, `그 ${word(c.x)} 어디로 가져가요?`, `그 ${word(c.x)} 어디 가져가?`, `그 ${word(c.x)} 어디로 가져가나?`);
    }
    if (T === '알림') {
      if (c.miss2) {
        if (c.not) return E(L, '저는 안 썼어요', '난 안 썼어', '나는 안 썼네');
        if (c.w === me) return E(L, '제가 썼어요', '내가 썼어', '내가 썼네');
      }
      if (c.know) {
        const [a, st] = LORE[c.know[0]] ?? ['', '하'],
          m = a + must(st);
        return `${m} ${E(L, '해요', '돼', '하네')}`;
      }
      if (c.s === '있는 데') return `${J(call(me, c.w), '은', '는')} ${ago(c.t, now)}${place(c.at)}에 ${E(L, '있었어요', '있었어', '있었네')}`;
      if (c.s === '못 봄') return E(L, '저도 못 봤어요', '나도 못 봤어', '나도 못 봤네');
      if (c.s === '못믿음') return E(L, '글쎄요, 정말이에요?', '정말이야? 못 믿겠는데', '글쎄, 그게 참말인가?');
      if (c.s === '저런') return E(L, '저런, 큰일이네요', '저런, 큰일이네', '저런, 큰일이구먼');
      if (c.s === '짐승') return E(L, `저기 ${J(c.x, '이', '가')} 있어요`, `저기 ${c.x} 있다!`, `저기 ${J(c.x, '이', '가')} 있구먼`);
      if (c.because && c.a) {
        if (c.not) return E(L, '왜 그랬는지는 저도 몰라요', '왜 그랬는지는 나도 몰라', '왜 그랬는지는 나도 모르겠네');
        const [a, v] = clause(c, me, to);
        return `${a.includes('무게에') || a.includes('바람에') || a.includes('물에') ? a : a + cause(c)}${v?.p ?? '그랬'}${E(L, '어요', '어', '네')}`;
      }
      if (c.not && c.at === '?') return E(L, '글쎄요, 저도 몰라요', '몰라', '나도 모르겠네');
      if (c.not) return E(L, '저는 안 그랬어요', '난 안 그랬어', '나는 아니네');
      if (c.need) {
        const w = Wd(c.p ?? jobOf(c)),
          I = Object.keys(wayOf(c.p)?.need ?? {});
        return I.length
          ? `${w[0]} ${w[4].replace(/.$/, (k) => k)} ${E(L, `때는 ${list(I)} 있어야 해요`, `때는 ${list(I)} 있어야 해`, `때는 ${list(I)} 있어야 하네`)}`
          : `${w[0]} ${w[4]} 때는 ${E(L, '서두르면 안 돼요', '서두르면 안 돼', '서두르면 안 되네')}`;
      }
      if (c.ill) return `${J(word(c.x), '은', '는')} ${E(L, '먹지 마세요. 먹으면 앓아요', '먹지 마. 먹으면 앓아', '먹지 말게. 먹으면 앓네')}`;
      if (c.gone)
        return E(
          L,
          `${place(c.at)}에 쓸 ${J(word(c.x), '이', '가')} 없어요`,
          `${place(c.at)}에 쓸 ${J(word(c.x), '이', '가')} 없어`,
          `${place(c.at)}에 쓸 ${J(word(c.x), '이', '가')} 없네`,
        );
      if (c.at && c.x && !c.a)
        return c.low && c.at[0] === 'h'
          ? E(
              L,
              `집에 ${J(word(c.x), '이', '가')} 떨어졌어요`,
              `우리 집에 ${J(word(c.x), '이', '가')} 없어`,
              `집에 ${J(word(c.x), '이', '가')} 다 떨어졌네`,
            )
          : c.at === 'h' + PEOPLE[me].home && !e.re
            ? E(L, `우리 집은 ${J(word(c.x), '이', '가')} 넉넉해요`, `우리 집에 ${word(c.x)} 많아`, `우리 집은 ${J(word(c.x), '이', '가')} 넉넉하네`)
            : c.low
              ? E(
                  L,
                  `${place(c.at)} ${J(word(c.x), '이', '가')} 얼마 안 남았어요`,
                  `${place(c.at)} ${J(word(c.x), '이', '가')} 얼마 안 남았어`,
                  `${place(c.at)} ${J(word(c.x), '이', '가')} 얼마 안 남았네`,
                )
              : c.but && !c.x.includes(c.but)
                ? `${J(c.but, '은', '는')} ${E(L, '몰라요', '몰라', '모르겠네')}. ${J(word(c.x), '이라면', '라면')} ${place(c.at)}에 ${E(L, '있어요', '있어', '있네')}`
                : `${J(word(c.x), '은', '는')} ${place(c.at)}에 ${E(L, '있어요', '있어', '있네')}`;
      if (c.good) return `${J(call(me, c.w), '이', '가')} 만든 ${J(word(c.x), '이', '가')} ${E(L, '참 맛있네요', '참 맛있다', '참 맛있구먼')}`;
      if (c.for) {
        const w = Wd(c.p ?? jobOf(c));
        return `네`.replace('네', E(L, '네', '응', '그렇네')) + `, ${w[0]} ${w[3]} ${E(L, '중이에요', '중이야', '중이네')}`;
      }
      if (c.will && c.p) {
        const w = Wd(c.p ?? jobOf(c));
        return `${E(L, '저는', '난', '나는')} ${w[0]} ${w[4]} ${E(L, '거예요', '거야', '걸세')}`;
      }
      if (c.will) return E(L, '집에 가져가요', '집에 가져가', '집에 가져가네');
      const st = c.s && !c.a;
      if (st) return (c.w && c.w !== me && c.w !== to ? '' : '') + state(c, me, to, T, L);
      const src = e.src,
        told = src && src !== me;
      const when = c.t !== undefined ? ago(c.t, now) : '';
      if (c.a === '몸' && c.of && c.of !== c.w && c.s !== '들어냄' && c.s !== '묻음') {
        const o = J(c.of === me ? (L ? '나' : '저') : call(me, c.of), '을', '를');
        return `${J(c.w === me ? (L ? '내' : '제') : call(me, c.w), '이', '가')} ${when}${o} ${did(c.s)}${told ? END.전언[L] : END.과거[L]}`;
      }
      if (c.a === '몸') {
        if (c.s === '들어냄' && c.of === c.w)
          return `${J(c.w === me ? (L ? '내' : '제') : call(me, c.w), '이', '가')} ${when}무너진 것 밑에서 빠져나왔${told ? END.전언[L] : END.과거[L]}`;
        if (c.s === '들어냄' || c.s === '묻음') {
          const o = J(c.of === me ? (L ? '나' : '저') : call(me, c.of), '을', '를');
          return `${J(c.w === me ? (L ? '내' : '제') : call(me, c.w), '이', '가')} ${when}${o} ${c.s === '묻음' ? '묻었' : '무너진 데서 꺼냈'}${told ? END.전언[L] : END.과거[L]}`;
        }
        const v =
          c.s === '숨짐'
            ? L === 1
              ? '숨졌'
              : L
                ? '숨을 거두었'
                : '돌아가셨'
            : c.s === '부름'
              ? '도와 달라고 소리쳤'
              : c.s === '깔림'
                ? `${c.x ? word(c.x) : '무너진 것'} 밑에 깔렸`
                : cause(c) + did(c.s);
        return `${J(c.w === me ? (L ? '내' : '제') : call(me, c.w), '이', '가')} ${when}${v}${told ? END.전언[L] : END.과거[L]}`;
      }
      if (c.a === '날')
        return `${when}${{ 비: '비가 왔', 안개: '구름이 올라왔', 바람: '바람이 셌', 맑음: '하늘이 갰' }[c.s] ?? J(String(c.s), '이', '가') + ' 왔'}${E(L, '죠', '지', '지')}`;
      const [a, v] = clause(c, me, to);
      if (!v)
        return `${when}${a.replace(/(\S+를|\S+을) $/, c.p === '씨뿌리기' ? '밀씨를 ' : c.p === '거두기' ? '밀을 거두다가 ' : c.p === '장작 패기' ? '' : '$1 ')}${BAD[c.p] ?? '망쳐 놨'}${told ? END.전언[L] : END.과거[L]}`;
      return `${when}${a}${v.p}${told ? END.전언[L] : END.과거[L]}`;
    }
    return '';
  };
  let s = say();
  if (hails(T, c) && s) s = `${hey}, ${s}`;
  return s.replace(/\s+/g, ' ').replace(/([^?!.])$/, '$1.');
}
// 이름을 부르며 꺼내는 말
const hails = (T, c) =>
  c?.s !== '재움' && (['부탁', '나무람', '사과'].includes(T) || (T === '물음' && (c?.at === '?' || !!c?.what)) || c?.s === '아침');
const list = (I) => {
  const L = I.slice();
  const z = L.pop();
  return L.map((x) => J(x, '과 ', '와 ')).join('') + J(z, '이', '가');
};
const quote = (m, me, to) => {
  if (!m) return '할 말이 있다고';
  const [a, v] = clause(m, me, to);
  return `${a}${v?.p ?? '했'}다고`;
};
function pray(c, T, me, now) {
  if (T === '사과') {
    const [a, v] = clause(c, me, 0);
    return `${a.replace('내가 ', '제가 ')}${v.p}습니다. 용서해 주소서.`;
  }
  if (T === '고마움')
    return c.s === '비'
      ? '비를 내려 주셔서 감사합니다.'
      : c.x
        ? `오늘 먹을 ${J(c.x, '을', '를')} 주셔서 감사합니다.`
        : c.s === '아침'
          ? '새 아침을 주셔서 감사합니다.'
          : '오늘 하루를 주셔서 감사합니다.';
  if (c.s === '비') return '비를 내려 주소서.';
  if (c.x === '문') return c.hold ? '문이 닫히지 않게 해 주소서.' : '문을 열어 주소서.';
  if (c.x) return `${J(c.x, '을', '를')} 내려 주소서.`;
  if (c.s === '풍년') return SAY.harvest ?? '밀이 잘 여물게 해 주소서.';
  if (c.s === '평안') return `먼저 간 ${J(c.of, '을', '를')} 편히 쉬게 해 주소서.`;
  const who = c.w === me ? '저희 집' : call(me, c.w);
  return c.s === '나음' ? `${J(who, '을', '를')} 낫게 해 주소서.` : `${J(who, '이', '가')} 굶지 않게 해 주소서.`;
}

export const didIt = (p) => {
  const w = W[p] ?? [String(p), '만들었'];
  return `${w[0]} ${w[1]}다`;
};
// ---- 보는 사람에게 보여 줄 때: 고른 사람이 아는 대로 적는다
export const seenAs = (p, q) =>
  !p || q === p.id || named(p, q) ? plain(q) : p.mem.who?.[q]?.f ? looksOf(p.id, q) : J(plain(q), '이라는', '라는') + ' 사람';
export const itemAs = (p, x) => (!p || !X[x] || X[x].odd ? word(x) : describe(p, x));
export const placeAs = (p, r) => {
  if (!p || (!HOMES[r] && !SPOTS[r])) return place(r);
  if (!PEOPLE[p.id].from) return place(r, p.mem.place[r]?.nm);
  const n = placeNm(p, r);
  return n || (HOMES[r] ? (r === p.home ? '묵는 집' : '모르는 집') : spotLook(r));
};
