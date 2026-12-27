// 작은 개울에서 저절로 나와야 하는 장면. 엔진은 이 파일을 모른다. 판별은 일어난 일의 기록만 본다
import { picks } from '../names.js';
import { SCENES as ALL, LAID } from '../book.js';
import { WORKS } from './works_book.js';
import { SAY } from '../land.js';
import { jobOf } from '../span_words.js';
const S = (group, key, title, text, test) => ({ group, key, title, text, test }),
  back = (L, i, m, f) => {
    for (let j = i - 1; j >= 0 && L[i].t - L[j].t <= m; j--) if (f(L[j])) return L[j];
    return null;
  },
  first = (L, i, f) => f(L[i]) && !back(L, i, 1e9, f);
const over = (e, s) => e.a === '지음' && (e.k ?? '')[0] === 'c' && (!s || e.s === s),
  lie = (e, s) => e.a === '지음' && (e.k ?? '')[0] === 'l' && e.s === s,
  body = (e, s) => e.a === '몸' && e.s === s,
  knew = (e, h) => e.a === '앎' && e.how === h,
  crossK = (e) => e.at2?.[0] === 'c',
  laid = (e, p) => e.a === '바꿈' && !!e.raise && e.raise[0] === 'c' && (!p || jobOf(e) === p);
const BROOK = [
  S('막힘', 'wade', '개울에 들어섰다가 돌아 나온다', '건너편 나무에 열매가 보인다. 발을 담가 보고, 버틸 수 없는 물인 것을 안다.', (L, i) =>
    body(L[i], '물에 막힘'),
  ),
  S(
    '막힘',
    'tellwater',
    '못 건너가겠다고 말한다',
    '들은 사람도 그 물이 깊다는 것을 알게 된다.',
    (L, i) => L[i].a === '말' && L[i].c?.s === '물에 막힘',
  ),
  S(
    '막힘',
    'lashidea',
    '둘을 이어 묶으면 닿겠다고 생각한다',
    '가진 나무가 물보다 짧다. 아직 무너지는 것을 본 적이 없다.',
    (L, i) => knew(L[i], '떠올림') && crossK(L[i]) && L[i].use === '묶음',
  ),
  S('건너기', 'carrytwo', '들보를 둘이 멘다', '혼자 들 수 없는 무게다.', (L, i) => L[i].a === '잇기' && L[i].how === '쥠' && !!L[i].by?.length && !L[i].raise && L[i].x[0] !== 'p'),
  S('건너기', 'lashed', '이어 묶은 나무가 개울에 걸린다', '겹친 데를 끈으로 감았다.', (L, i) => over(L[i], '섬') && L[i].how === '묶음'),
  S(
    '건너기',
    'givesway',
    '한가운데서 묶은 데가 풀린다',
    '나무는 멀쩡한데 끈이 사람 무게를 못 버텼다.',
    (L, i) => over(L[i], '무너짐') && L[i].how === '묶은 데',
  ),
  S('건너기', 'fallin', '물에 빠진다', '들고 있던 것은 떠내려가고, 물에 밀려 기슭으로 기어 나온다.', (L, i) => body(L[i], '빠짐')),
  S(
    '건너기',
    'propidea',
    '가운데를 받치면 되겠다고 생각한다',
    '무너지는 것을 보았거나, 본 사람에게 들었다.',
    (L, i) => knew(L[i], '떠올림') && crossK(L[i]) && L[i].use === '받침',
  ),
  S(
    '건너기',
    'tellprop',
    '묶기만 해서는 안 된다고 말해 준다',
    '빠져 본 사람이 아직 모르는 사람에게 말한다.',
    (L, i) => L[i].a === '말' && (L[i].c?.s === '받쳐야 함' || L[i].c?.know?.[0] === 'nolash'),
  ),
  S(
    '건너기',
    'propped',
    '받친 다리가 선다',
    '물 가운데에 기둥을 박고, 가로지른 나무 위에 얹었다.',
    (L, i) => over(L[i], '섬') && L[i].how === '받침',
  ),
  S(
    '건너기',
    'fruit',
    '건너편 열매를 따 온다',
    '이쪽 밭에서 나는 것만으로는 모자랐다.',
    (L, i) => picks(L[i]) && L[i].x === '산열매' && L[i].from === 's:열매숲',
  ),
  S('건너기', 'others', '놓지 않은 사람도 그 길로 다닌다', '눈으로 보고 건널 수 있는 것을 안다.', (L, i) => knew(L[i], '건널 데를 봄')),
  S('큰물', 'washed', '불어난 물에 떠내려간다', '산에 내린 큰비가 한꺼번에 내려온다.', (L, i) => over(L[i], '무너짐') && L[i].push === 'water'),
  S('큰물', 'seegone', '건너던 데가 없어진 것을 본다', '저쪽에 있던 사람은 집에 갈 길이 없다.', (L, i) => knew(L[i], '길이 끊긴 것을 봄')),
  S('큰물', 'spot', '집에 못 가고 누울 데를 찾는다', '날이 저물기 전이다.', (L, i) => knew(L[i], '누울 데')),
  S(
    '큰물',
    'leanto',
    '누울 자리 위에 비를 막을 것을 세운다',
    '비스듬히 기대 덮는다. 방에서 쓰던 방법이 아니라, 가진 것과 자리에서 다시 따진 모양이다.',
    (L, i) => lie(L[i], '섬'),
  ),
  S('큰물', 'across', '물을 사이에 두고 이야기한다', '물가까지 가서 소리친다.', (L, i) => L[i].a === '말' && !!L[i].far),
  S(
    '큰물',
    'again',
    '다시 잇는다',
    '떠내려간 뒤에 처음부터 다시 놓았다.',
    (L, i) => over(L[i], '섬') && !!back(L, i, 1e9, (e) => over(e, '무너짐') && e.how === '떠내려감'),
  ),
  S(
    '메우기',
    'fillidea',
    '돌로 돋우면 되겠다고 생각한다',
    '곧은 나무는 이제 없다. 돌은 얼마든지 있다.',
    (L, i) => knew(L[i], '떠올림') && L[i].use === '메움',
  ),
  S('메우기', 'pour', '돌을 져다 붓는다', '한 번에 한두 짐이다. 수백 번을 오간다.', (L, i) => laid(L[i], '짐 붓기')),
  S('메우기', 'wadeable', '서서 건널 만해진다', '바닥이 물속에서 턱을 이룬다.', (L, i) => over(L[i], '섬') && L[i].way === '메움'),
  S(
    '메우기',
    'flood',
    '집에 물이 든다',
    '메운 데가 물을 막아 위쪽이 차오른다.',
    (L, i) => L[i].a === '물길' && L[i].s === '듦' && !!back(L, i, 1e9, (e) => laid(e, '짐 붓기')),
  ),
  S(
    '메우기',
    'cause',
    '물을 따라 내려가 까닭을 안다',
    '비가 아니라 메운 데 때문이다.',
    (L, i) => knew(L[i], '물길을 봄') && L[i].use === '메운 자리',
  ),
  S(
    '메우기',
    'blame',
    '개울을 메운 사람에게 따진다',
    '메운 사람은 물이 그리로 갈 줄 몰랐다.',
    (L, i) => L[i].a === '말' && L[i].c?.a === '물길' && L[i].c.s === '막음' && L[i].tone === '나무람',
  ),
  S('메우기', 'open', '가운데를 터서 물을 뺀다', '부은 것을 도로 걷어 낸다.', (L, i) => over(L[i], '틔움')),
];
const KEEP = ['noonrest', 'thanks', 'quarrel', 'sorry', 'shelter', 'together', 'watchlearn'],
  RAIN = ['complain', 'metoo', 'stands', 'lip', 'lipheld', 'leak', 'steeper', 'uproot', 'learnt', 'dryrest', 'cookrain'],
  ALONE = ['setbeam', 'thanksbeam', 'carrybeam']; /* 셋이 자는 폭은 장대로 닿아서 들보가 들지 않는다 */
const NEAR = [...ALL.filter((s) => KEEP.includes(s.key) && !LAID.includes(s)).map((s) => ({ ...s, group: '이웃' }))];
export const SCENES =
  SAY.ui.book === 'home'
    ? [...WORKS.filter((s) => !ALONE.includes(s.key)), ...NEAR]
    : [
        ...BROOK,
        ...WORKS.filter((s) => RAIN.includes(s.key)).map((s) =>
          s.key === 'stands'
            ? {
                ...s,
                title: '비를 막을 것이 다 섰다',
                text: '화덕 위를 덮었다. 건널 것을 찾던 그 따짐이 여기서는 위쪽을 받칠 것을 찾는다.',
                test: (L, i) => L[i].a === '지음' && L[i].s === '섬' && (L[i].k ?? '')[0] === 's',
              }
            : s,
        ),
        ...NEAR,
      ];
