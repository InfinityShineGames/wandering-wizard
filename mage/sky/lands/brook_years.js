// 같은 땅에서 자료 한 줄만 바꾼 해. 엔진은 어느 해인지 모른다
const spot = (D, k, has) => (D.SPOTS?.[k] ? { ...D.SPOTS, [k]: { ...D.SPOTS[k], has: has(D.SPOTS[k].has) } } : D.SPOTS),
  wood = (h) => {
    const o = { ...h };
    delete o.장대;
    delete o.들보;
    return o;
  };
export const YEARS = {
  // 곧은 나무를 거의 다 베어 써서 장대 셋만 남은 해. 마는 조금 더 난다
  bare: (D) =>
    D.SPOTS && D.GIVES
      ? {
          ...D,
          SPOTS: { ...spot(D, 's:숲', (h) => ({ ...wood(h), 장대: 3 })), 's:열매숲': { ...D.SPOTS['s:열매숲'], has: wood(D.SPOTS['s:열매숲'].has) } },
          GIVES: D.GIVES.filter((g) => g.x !== '장대').map((g) => (g.at === 's:마밭' ? { ...g, day: 11, wet: 11 } : g)),
        }
      : D,
  // 가뭄으로 물이 발목에 오는 해
  dry: (D) => (D.STREAM ? { ...D, STREAM: { ...D.STREAM, q: 0.16, area: 1e5 } } : D),
  // 물보다 긴 나무가 있는 해
  long: (D) => (D.JOIN ? { ...D, JOIN: { ...D.JOIN, big: { ...D.JOIN.big, half: 3.2 } } } : D),
  // 건너편에 쓸 것이 없는 해
  none: (D) =>
    D.SPOTS && D.GIVES
      ? {
          ...D,
          SPOTS: { ...spot(D, 's:열매숲', () => ({})), 's:건너풀밭': { ...D.SPOTS['s:건너풀밭'], has: {} } },
          GIVES: D.GIVES.filter((g) => !['s:열매숲', 's:건너풀밭'].includes(g.at)),
        }
      : D,
  // 비가 잦고 숲이 우거진 해. 이쪽 밭이 넉넉하고 건너편에는 먹을 것이 들지 않아 물을 건널 까닭이 없다. 유발은 장가들어 아내와 처남까지 셋이 한 방에서 잔다
  wet: (D) =>
    D.SPOTS && D.GIVES
      ? {
          ...D,
          SPOTS: {
            ...D.SPOTS,
            's:숲': { ...D.SPOTS['s:숲'], has: { '젖은 나무': 18, 장대: 30, 들보: 4 } },
            's:억새밭': { ...D.SPOTS['s:억새밭'], has: { 억새: 80 } },
            's:마밭': { ...D.SPOTS['s:마밭'], has: { 마: 90 } },
            's:열매숲': { ...D.SPOTS['s:열매숲'], has: { 장대: 8, '젖은 나무': 8 } },
            's:건너풀밭': { ...D.SPOTS['s:건너풀밭'], has: { 억새: 40 } },
          },
          GIVES: D.GIVES.filter((g) => g.x !== '산열매' && !(g.at === 's:건너풀밭' && g.x === '나물')).map((g) =>
            g.x === '장대'
              ? { ...g, day: 2, wet: 3, max: 34 }
              : g.at === 's:마밭'
                ? { ...g, day: 26, wet: 26, max: 120 }
                : g.at === 's:억새밭'
                  ? { ...g, day: 8, wet: 10, max: 90 }
                  : g.at === 's:덤불' && g.x === '나물'
                    ? { ...g, day: 6, wet: 8, max: 30 }
                    : g,
          ),
          PEOPLE: [
            ...D.PEOPLE,
            {
              name: '아다',
              age: 21,
              home: 2,
              sex: 'f',
              body: 5,
              t: { 부지런: 0.7, 정직: 0.75, 인정: 0.6, 믿음: 0.3, 말수: 0.6, 성미: 0.35, 겁: 0.4 },
              sk: { '마 굽기': 0.6, 끓이기: 0.6, 빨래: 0.5, '끈 꼬기': 0.6 },
              hab: [['마 굽기', 9, 16]],
            },
            {
              name: '야발',
              age: 17,
              home: 2,
              sex: 'm',
              body: 4,
              t: { 부지런: 0.6, 정직: 0.6, 인정: 0.5, 믿음: 0.3, 말수: 0.4, 성미: 0.4, 겁: 0.3 },
              sk: { 짓기: 0.2, '나무 말리기': 0.4, '끈 꼬기': 0.4 },
              hab: [],
            },
          ],
          FAMILY: {
            parent: {},
            pair: [
              [1, 2],
              [3, 4],
            ],
          },
          TIES: [...D.TIES, [4, 3, 62], [3, 4, 62], [4, 5, 60], [5, 4, 60], [5, 3, 46], [3, 5, 46], [4, 2, 50], [2, 4, 50], [4, 1, 40], [5, 1, 40]],
          LARDER: { ...D.LARDER, h2: { ...D.LARDER.h2, '구운 마': 8, 마: 10, 옷: 4, 그릇: 4, 끈: 7 } },
          WEATHER: {
            ...D.WEATHER,
            start: 2.2,
            wet: [
              [9, 12, 5],
              [18, 21, 5],
            ],
          },
          SAY: {
            ...D.SAY,
            ui: {
              ...D.SAY.ui,
              name: '작은 개울, 비가 잦은 해',
              days: 38,
              dir: 'wetdays',
              book: 'home',
              lead: '같은 개울, 같은 엔진입니다. 비가 자주 오고 숲이 우거진 해라 겪는 일이 다릅니다. 무엇을 지을지는 적혀 있지 않습니다.',
              open: ['비가 잦은 해, 첫째 날 새벽', '집 둘에 다섯 사람이 산다. 유발이 장가들어 한 방에 셋이 자고, 그 방은 비만 오면 젖는다.'],
            },
          },
        }
      : D,
};
