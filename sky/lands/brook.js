// 작은 개울 마을의 자료. 엔진은 다른 세 마을과 똑같은 것이고, 여기 적힌 것만 다르다
// 산에서 내려온 개울이 땅을 둘로 가른다. 이쪽은 오래 캐고 뜯어 땅이 여위었고, 건너편은 아무도 간 적이 없어 산열매가 그대로 달려 있다
import { STUFF as HILL, BODY as HB, FORCE as HF, SPOIL as BAD, TURNS as HT, COMMON as HC, CARE as HR, SAY as HS } from './hill.js';
import { STUFF as RIVER, BODY as RB } from './river.js';
import { THINGS, BODIES, join, words, units, acts } from './works.js';
export const R = 24;
export const HOMES = { h1: { x: -6.4, z: -10.4, f: [0, 1], floor: 0.09 }, h2: { x: -13.4, z: 3.4, f: [1, 0], floor: 0.12 } };
export const SPOTS = {
  's:물가': { x: -1.2, z: 6.6, r: 1.6, open: true, see: { water: 1 }, has: { 개울물: 300 }, name: '물가' },
  's:화덕': { x: -7.0, z: 0.6, r: 2.3, open: true, see: { stone: 1 }, name: '화덕' },
  's:널터': { x: -11.4, z: -5.0, r: 1.9, open: true, has: { '젖은 나무': 4 }, name: '나무 너는 데' },
  's:숲': { x: -14.6, z: -14.2, r: 3.2, open: true, has: { '젖은 나무': 16, 장대: 9, 들보: 4 }, name: '숲' },
  's:덤불': { x: -14.2, z: 13.2, r: 2.8, open: true, has: { 나물: 14, 들꽃: 6 }, name: '덤불' },
  's:억새밭': { x: -5.2, z: 17.4, r: 2.8, open: true, has: { 억새: 60 }, name: '억새밭' },
  's:마밭': { x: -6.6, z: 9.8, r: 2.8, open: true, has: { 마: 26 }, name: '마밭' },
  's:흙벼랑': { x: -3.4, z: 13.6, r: 1.6, open: true, has: { 흙: 1600 }, name: '무너진 흙비탈' },
  's:자갈밭': { x: -2.0, z: -4.6, r: 1.9, open: true, see: { stone: 1 }, has: { 돌: 1400 }, name: '자갈밭' },
  's:너럭바위': { x: -2.6, z: 1.4, r: 1.7, open: true, see: { seat: 1, view: 1, stone: 1 }, use: { 모임: 3 }, name: '너럭바위' },
  's:버림터': { x: -18.0, z: 8.4, r: 1.5, open: true, see: { foul: 1 }, use: { 버림: 1 }, has: { 거름: 3 }, name: '두엄자리' },
  's:뒷간': { x: -18.6, z: -4.4, r: 1.2, open: true, see: { seat: 1, foul: 1 }, use: { 볼일: 1 }, name: '뒷간' },
  's:열매숲': { x: 11.2, z: 1.6, r: 3.2, open: true, fresh: 1, has: { 산열매: 320, 장대: 8, '젖은 나무': 8 }, name: '열매 숲' },
  's:건너물가': { x: 7.2, z: 5.2, r: 1.5, open: true, fresh: 1, see: { water: 1 }, has: { 개울물: 300 }, name: '건너편 물가' },
  's:건너자갈': { x: 8.4, z: -3.2, r: 1.7, open: true, fresh: 1, see: { stone: 1 }, has: { 돌: 1400 }, name: '건너편 자갈밭' },
  's:건너풀밭': { x: 12.4, z: -9.0, r: 2.8, open: true, fresh: 1, has: { 억새: 40, 나물: 10 }, name: '건너편 풀밭' },
};
export const THING = { h: '화로', r: '지붕', 's:화덕': '화로' },
  KIND = { 지붕: 'roof' },
  THATCH = ['r1', 'r2'];
export const HEARTH = {
  's:화덕': { burn: 140, hot: 2, guard: 0.6 },
  h: { burn: 105, hot: 1, guard: 0.35 },
}; /* guard 돌과 흙이 둘러 밖으로 새는 열의 몫. 잠정 */
const pick = (O, L) => Object.fromEntries(L.map((x) => [x, O[x]]));
export const STUFF = {
  ...pick(HILL, [
    '그릇',
    '양동이',
    '옷',
    '빨랫감',
    '젖은 옷',
    '재',
    '뒷거름',
    '거름',
    BAD,
    '마',
    '구운 마',
    '나물',
    '마른 나물',
    '젖은 나무',
    '마른 나무',
    '들꽃',
    '화관',
    '억새',
    '뒤지개',
    '나물국',
  ]),
  ...THINGS,
  개울물: { ...RIVER.강물 },
  산열매: { see: ['둥긂', '붉음', '단내'], unit: 1, cap: 30, trade: 1, keep: { n: 2, per: 3 }, w: 0.3, h: 13, d: 4, val: 1.1, rot: 8, burn: 60 },
  // 쏟으면 쌓이는 것. vol 한 짐의 부피(m3), wash 물살이 이만큼 빠르면(m/s) 쓸려 간다: 참흙 0.76, 자갈과 섞인 돌 1.52 는 Fortier & Scobey(1926)의 값. 주먹에서 머리만 한 돌은 더 버티므로 2.2 로 두었다(잠정)
  흙: { see: ['부스러기', '붉음'], w: 11, val: 0.1, vol: 0.007, wash: 0.76 },
  돌: { see: ['둥긂', '단단함'], w: 11, val: 0.1, vol: 0.007, wash: 2.2, firm: 1 },
};
STUFF['마른 나무'] = { ...STUFF['마른 나무'], soak: '젖은 나무' };
export const BODY = {
  ...pick(HB, [
    '조각',
    '나물',
    '마른 나물',
    '젖은 나무',
    '마른 나무',
    '젖은 옷',
    '옷',
    '마',
    '구운 마',
    '그릇',
    '들꽃',
    '양동이',
    '빨랫감',
    '화관',
    '못 쓸 것',
    '억새',
    '뒤지개',
  ]),
  ...BODIES,
  산열매: { form: 'ball', size: [0.035], per: 3, mu: 0.5 },
  흙: { form: 'slab', size: [0.2, 0.08, 0.2], per: 1, mu: 0.9 },
  돌: { form: 'stone', size: [0.13, 0.1, 0.12], per: 1, mu: 0.7 },
  ...Object.fromEntries(['개울물', '나물국', '재', '뒷거름', '거름'].map((x) => [x, { pour: 1, size: [0.1, 0.05, 0.1] }])),
};
export const SPOIL = BAD,
  FORCE = { ...HF },
  CARE = HR;
export const TOOLS = { 's:널터': { 절로: 1 }, 's:물가': { 치댐: 1 } };
const swap = (r) => {
  const o = structuredClone(r);
  if (o.of?.샘물) {
    o.of.개울물 = o.of.샘물;
    delete o.of.샘물;
  }
  return o;
};
export const TURNS = HT.filter((r) => !r.of.메밀 && !r.of.반죽).map(swap);
export const JOIN = join({ x: '억새' }, '뒤지개');
export const WANT = {};
const P = (name, age, home, sex, t, sk = {}, hab = [], more = {}) => ({
  name,
  age,
  home,
  sex,
  t: { 부지런: 0.6, 정직: 0.8, 인정: 0.5, 믿음: 0.3, 말수: 0.5, 성미: 0.3, 겁: 0.4, ...t },
  sk,
  hab,
  ...more,
});
export const PEOPLE = [
  null,
  P(
    '라멕',
    41,
    1,
    'm',
    { 부지런: 0.75, 성미: 0.45, 말수: 0.45, 겁: 0.45 },
    { 짓기: 0.35, '나무 말리기': 0.7, '지붕 이기': 0.6, '마 굽기': 0.5, '끈 꼬기': 0.6 },
    [['나무 말리기', 8, 18]],
  ),
  P('실라', 38, 1, 'f', { 부지런: 0.8, 인정: 0.7, 말수: 0.7, 겁: 0.5 }, { '마 굽기': 0.8, 끓이기: 0.8, 빨래: 0.7, '끈 꼬기': 0.7 }, [
    ['마 굽기', 9, 16],
  ]),
  P(
    '유발',
    22,
    2,
    'm',
    { 부지런: 0.7, 인정: 0.55, 말수: 0.65, 성미: 0.3, 겁: 0.1 },
    { 짓기: 0.1, '나무 말리기': 0.4, '마 굽기': 0.4, '끈 꼬기': 0.4 },
  ),
];
export const COMMON = { ...HC, '끈 꼬기': 0.5 },
  FAMILY = { parent: {}, pair: [[1, 2]] };
export const LARDER = {};
for (const h in HOMES) {
  const n = PEOPLE.filter((p) => p && 'h' + p.home === h).length;
  LARDER[h] = {
    개울물: 6,
    '구운 마': 2 + n * 2,
    마: 4 + n * 2,
    '마른 나무': 6,
    옷: n + 1,
    그릇: n + 1,
    양동이: 1,
    재: 2,
    억새: 6,
    끈: 5,
    뒤지개: 1,
    디딤나무: 1,
  };
}
export const TIES = [
  [3, 1, 48],
  [1, 3, 46],
  [2, 3, 52],
  [3, 2, 52],
];
// 이쪽 밭과 덤불은 해마다 덜 난다. 셋이 하루에 먹는 것보다 조금 모자란다
export const GIVES = [
  { at: 's:건너물가', x: '개울물', day: 300, wet: 300, max: 300, rain: 1 },
  { at: 's:물가', x: '개울물', day: 300, wet: 300, max: 300, rain: 1, first: 1 },
  { at: 's:숲', x: '젖은 나무', day: 6, wet: 6, max: 40 },
  { at: 's:숲', x: '장대', day: 0, wet: 1, max: 9 },
  { at: 's:마밭', x: '마', day: 4, wet: 4, max: 30 },
  { at: 's:덤불', x: '나물', day: 2, wet: 3, max: 24 },
  { at: 's:덤불', x: '들꽃', day: 3, wet: 4, max: 12 },
  { at: 's:억새밭', x: '억새', day: 5, wet: 6, max: 80 },
  { at: 's:열매숲', x: '산열매', day: 40, wet: 40, max: 420 },
  { at: 's:열매숲', x: '젖은 나무', day: 2, wet: 2, max: 12 },
  { at: 's:건너풀밭', x: '억새', day: 4, wet: 5, max: 60 },
  { at: 's:건너풀밭', x: '나물', day: 3, wet: 4, max: 20 },
];
export const BURNS = [],
  ROTS = { at: 's:버림터', of: ['못 쓸 것', '뒷거름', '재', '억새'], to: '거름', part: 0.2, keep: 0.6, wash: 0.05 };
export const STATE = {};
export const WATER = {
  half: 24,
  cell: 0.5,
  pour: [
    [52, 2, 6],
    [30, 7, 14],
    [18, 18, 34],
  ],
  draws: [],
  key: '물길',
  by: '품',
  as: ['흙 파기', '물 퍼내기'],
};
// 두 주쯤 지나면 장마가 온다
export const WEATHER = { start: 1.7, stop: 0.15, wind: 0.965, wet: [[17, 21, 7]] };
export const NEWS = {};
const say = structuredClone(HS);
export const SAY = {
  ...say,
  ui: {
    ...say.ui,
    isle: '개울',
    name: '작은 개울',
    days: 31,
    dir: 'brookdays',
    far: '개울 전체 보기',
    first: '처음 개울',
    dry: '',
    fog: '물안개',
    lead: '작은 개울은 다른 마을과 같은 엔진으로 사는 아주 작은 곳입니다. 먹을 것이 줄고, 개울 건너에는 열매가 달려 있습니다. 어떻게 건널지는 적혀 있지 않습니다.',
    open: ['작은 개울, 첫째 날 새벽', '집 둘에 세 사람이 산다. 이쪽 밭은 여위어 가고, 개울 건너에는 산열매가 붉다.'],
    sel: 3,
  },
  words: { ...say.words, ...words('억새') },
  unit: { ...say.unit, ...units, 개울물: '동이', 산열매: '알', 흙: '짐', 돌: '짐' },
  act: { ...say.act, ...acts },
  jobs: {},
  nick: { '마 굽기': '마 굽는', 끓이기: '국 끓이는', '나무 말리기': '나무 말리는' },
  harvest: '이쪽 땅에도 다시 나게 해 주소서.',
  state: {
    ...say.state,
    가호: ['개울이 우리를 먹여 살려요', '개울이 우리를 먹여 살려', '개울이 우리를 먹여 살린다네'],
    안개: ['개울에서 물안개가 올라왔네요', '개울에서 물안개가 올라왔어', '개울에서 물안개가 올라왔구먼'],
    가장자리: ['물이 깊으니 조심하세요', '물 깊어, 조심해', '물이 깊으니 조심하게'],
    '섬 아래|뭐': ['산 너머에는 뭐가 있어요?', '산 너머에는 뭐가 있어?', ''],
  },
};
