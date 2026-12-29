// 땅 자료를 꺼낸다. known 은 겉으로 드러난 것, truth 는 숨은 수치다. 둘 다 끝까지 얼려서 준다
// 브라우저에서도 같은 파일이 돈다. 그래서 파일을 읽지 않고 JSON 을 바로 부른다
import knownSky from './sky/known.json' with { type: 'json' };
import truthSky from './sky/truth.json' with { type: 'json' };
import knownRiver from './river/known.json' with { type: 'json' };
import truthRiver from './river/truth.json' with { type: 'json' };
import knownHill from './hill/known.json' with { type: 'json' };
import truthHill from './hill/truth.json' with { type: 'json' };
import knownBrook from './brook/known.json' with { type: 'json' };
import truthBrook from './brook/truth.json' with { type: 'json' };
// 그 땅의 사람이 처음부터 아는 것. 그 땅의 것을 이 세계의 법칙으로 겪게 해서 얻었다(tools/raise.mjs → tools/inherit.mjs)
import livedRiver from './river/lived.json' with { type: 'json' };
import livedHill from './hill/lived.json' with { type: 'json' };
import livedBrook from './brook/lived.json' with { type: 'json' };
// 성분의 수와, 재질과 물건의 속. 어느 땅에서나 같다
import matter from './matter.json' with { type: 'json' };
const freeze = (o) => {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const k in o) freeze(o[k]);
  }
  return o;
};
const DUNG = '뒷거름',
  URINE = '오줌',
  GREASE = '기름';
const LANDS = freeze({ sky: [knownSky, truthSky], river: [{ ...knownRiver, lived: livedRiver }, truthRiver], hill: [{ ...knownHill, lived: livedHill }, truthHill], brook: [{ ...knownBrook, lived: livedBrook }, truthBrook] });
export const LAND_NAMES = freeze(Object.keys(LANDS));
// 파일에는 눈으로 읽을 수 있게 글자로 적힌 칸을, 쓰는 쪽이 받는 수의 목록으로 편다
// 길: . 보통(10) · - 밟혀 난 길(7) · ~ 밭과 비탈(16) · # 땅의 끝(막힘)
const WAY = freeze({ '.': 10, '-': 7, '~': 16, '#': 10 });
const open = (g) => {
  const { N, C, way } = g.path,
    row = way.join(''),
    water = new Array(g.N * g.N).fill(0);
  /* 그 칸의 물이 무슨 물인가 */ const wet = new Array(g.N * g.N).fill(null);
  for (const w of g.waters) for (const [from, n] of w.runs) for (let c = from; c < from + n; c++) {
    water[c] = w.top - g.y[c];
    wet[c] = w.kind;
  }
  return { ...g, soil: [...g.soil.join('')], water, wet, path: { N, C, way: Array.from(row, (k) => WAY[k]), wall: Array.from(row, (k) => (k === '#' ? 1 : 0)) } };
};
// 사람의 몸도 물건이다. 자세와 키마다 모양이 다르므로 여기에는 재질만 있다
const BODY = freeze({ mat: '살', parts: [{ rod: [[0, 0, 0], [0, 1.7, 0]], r: 0.17, fill: 0.4 }] });
const /* 망치면 되는 것 */ SPOIL = '못 쓸 것',
  /* 없어지고 생기는 까닭의 말 */ WHY = freeze({ body: '몸이 씀', off: '땅 끝으로 떨어짐', /* 물과 불 */ rain: '하늘이 내림', come: '물이 실어 옴', gone: '물에 떠나감', deep: '스며듦', air: '마름', burn: '탐', /* 만들기와 자람 */ grow: '자람', steam: '김', crumb: '부스러기', rot: '썩음', soil: '흙이 됨', wear: '닳음', sprout: '싹이 남' }),
  /* 엔진이 묻는 쓰임 → 자료에 적힌 말 */ USES = freeze({ lie: '눕는다', sit: '앉는다', relieve: '똥오줌', wash: '씻는다', drink: '마신다', wear: '입는다', burn: '땐다', fire: '불을 담는다', dung: '똥오줌', feed: '땅을 기름지게 한다', soil: '흙' }),
  /* 엔진이 묻는 솜씨 → 자료에 적힌 말. 묶고 쌓는 솜씨 · 파는 솜씨 · 날을 쓰는 솜씨 · 부수는 솜씨 · 이기는 솜씨 · 꼬는 솜씨 */ SKILLS = freeze({ tie: '짓기', dig: '물길', cut: '장작 패기', crush: '빻기', knead: '굽기', twist: '끈 꼬기' });
export const load = (name) => {
  if (!LANDS[name]) throw Error(`없는 땅: ${name}`);
  const [known, truth] = LANDS[name];
  /* 본디의 빛깔과, 흐르는 것 1kg이 얼마나 자리를 차지하나는 보면 안다(m³) */ const kinds = Object.fromEntries(
    Object.entries(known.kinds).map(([k, K]) => {
      const hue = matter.kinds[k]?.hue ?? matter.mats[K.mat]?.hue;
      return [k, { ...K, ...(hue ? { hue } : {}), ...(K.flows ? { vol: 1 / (truth.mats[K.mat].dens * (K.fill ?? 1)) } : {}) }];
    }),
  );
  /* 이 땅에 있는 재질과 물건에 속을 붙인다 */ const inner = (T, M, has) => Object.fromEntries([...new Set([...Object.keys(T), ...Object.keys(M).filter(has)])].map((n) => [n, { ...T[n], ...M[n] }])),
    grows = new Set((known.plants ?? []).map((o) => o.kind));
  return freeze({ known: { ...known, /* 타고 남는 것과 물이 새는 재질은 누구나 안다 */ cinder: truth.ash, leaky: Object.keys(truth.mats).filter((x) => truth.mats[x].soft), uses: USES, body: '사람', kinds: { ...kinds, 사람: BODY, /* 살갗에 배어 나온 것 */ [GREASE]: { mat: GREASE, flows: 1, fill: 1, hue: matter.mats[GREASE].hue, vol: 1 / matter.mats[GREASE].dens } }, ground: open(known.ground) }, truth: { ...truth, stuff: matter.stuff, mats: inner(truth.mats, matter.mats, (n) => n === GREASE), kinds: inner(truth.kinds, matter.kinds, (n) => known.kinds[n] || grows.has(n) || n === GREASE), why: WHY, /* 먹은 것이 몸속에서 남는 것 */ dung: DUNG, /* 콩팥이 거른 것 */ urine: URINE, /* 땀에 섞여 나오는 것 */ grease: GREASE, skills: SKILLS, ground: { ...truth.ground, mat: '흙' /* 땅을 이루는 재질 */ } } });
};
