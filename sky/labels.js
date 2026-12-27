// 이름표. 행위의 조합과 조건을 보고 사람이 부르는 이름을 붙인다. 판단에는 쓰지 않는다. 지워도 마을은 똑같이 산다.
import { PEOPLE, SPOTS, HOMES, STUFF as X, FUEL, SAY, WATER } from './land.js';
import { isTool } from './matter.js';
import { isStood } from './stood.js';
import * as N from './names.js';
import { HOW } from './limbs.js';
import { SPAN_LABELS, spanKnew, spanThink, fellBy, BY, jobOf, deedOf } from './span_words.js';
import { past as did } from './verbs.js';
import { cause, plain, place, stoodName, J, bat, looksOf, word, seenAs, itemAs, placeAs } from './voice.js';
const num = (r) => +String(r).slice(1),
  P = (r) => /^p\d/.test(r ?? ''),
  M = (r) => /^m\d/.test(r ?? ''),
  kin = (a, b) => PEOPLE[a]?.home === PEOPLE[b]?.home,
  kid = (q) => PEOPLE[q].age < 14,
  few = (n) => (n > 1 ? ` ${Math.round(n)}` : '');
const sip = (x) => X[x]?.d && !X[x].h,
  use = (r, k) => !!SPOTS[r]?.use?.[k],
  view = (r) => !!SPOTS[r]?.see?.view,
  alms = (r) => !!SPOTS[r]?.alms,
  inA = (x) => X[x]?.wear;
const HILLY = !!WATER?.draws?.length;
const ropeName = (k) => (k?.[0] === '~' ? '줄' : k);
export const LABELS = [
  ...SPAN_LABELS,
  [
    '새 집',
    (e) => e.a === '지음' && e.way === '안',
    (e) =>
      e.s === '섬'
        ? '새 집이 다 섰다. 문짝까지 달았다'
        : e.s === '무너짐'
          ? `새 집이 ${e.push !== undefined ? fellBy(e) : `${e.wind ? '바람에' : '제 무게에'} 무너진다. ${e.how === '뽑힘' ? '얕게 박은 기둥이 뽑혔다' : '묶은 데가 풀렸다'}`}`
          : '새 집 지붕에서 비가 샌다',
  ],
  ['터 돋움', (e) => e.a === '물길' && e.s === '터 돋움', () => '둘레를 판 흙으로 집터를 다 돋웠다'],
  [
    '맞듦',
    (e) => e.a === '잇기' && e.how === '쥠' && e.by?.length && !e.raise && !P(e.x),
    (e) =>
      `${plain(e.by[0])}${/[가-힣]$/.test(plain(e.by[0])) && (plain(e.by[0]).charCodeAt(plain(e.by[0]).length - 1) - 0xac00) % 28 ? '과' : '와'} 둘이 ${J(word(e.x), '을', '를')} 멘다`,
  ],
  ['새 집에서 잠', (e) => N.sleeps(e) && e.at?.[0] === 'n', () => '새 집에 깐 자리에 눕는다'],
  [
    '다 세움',
    (e) => e.a === '지음' && e.s === '섬',
    (e) => (e.way === '위' ? `${place(e.to)}에 비를 막을 것이 다 섰다` : `${place(e.to)} 선반 가장자리에 턱을 댔다`),
  ],
  [
    '서 있던 것이 부서짐',
    (e) => e.a === '지음' && e.fix,
    (e) => `${J(e.fix, '이', '가')} ${e.how === '탐' ? '다 타서 내려앉는다' : BY(e.push) + '부서진다'}`,
  ],
  ['나무가 넘어감', (e) => e.a === '지음' && e.tree, (e) => `나무가 ${BY(e.push)}뿌리째 넘어간다`],
  [
    '집이 부서짐',
    (e) => e.a === '지음' && isStood(e.k) && e.s === '무너짐',
    (e) =>
      `${J(stoodName(e.k, e.part), '이', '가')} ${e.how === '탐' ? '타서 내려앉는다' : BY(e.push) + (e.how === '풀림' ? '뜯겨 나간다' : '부서져 내린다')}`,
  ],
  ['부서진 것을 고침', (e) => e.a === '지음' && isStood(e.k) && e.s === '고침', (e) => `부서졌던 ${J(stoodName(e.k), '을', '를')} 다 고쳤다`],
  [
    '무너짐',
    (e) => e.a === '지음' && e.s === '무너짐',
    (e) =>
      `${place(e.to)}에 세운 것이 ${e.push !== undefined ? fellBy(e) : `${e.wind ? '바람에' : '제 무게에'} 무너진다. ${e.how === '뽑힘' ? '얕게 박은 기둥이 뽑혔다' : '묶은 데가 풀렸다'}`}`,
  ],
  ['비가 샘', (e) => e.a === '지음' && e.s === '샘', (e) => `${place(e.to)}에 덮은 것에서 비가 새어 떨어진다. 덜 기울었다`],
  ['기울기 고침', (e) => e.a === '지음' && e.s === '고침', (e) => `${place(e.to)}에 덮은 것을 더 기울여 다시 맨다`],
  ['턱에 걸림', (e) => e.a === '지음' && e.s === '막음', (e) => `빗놓은 ${J(word(e.x), '이', '가')} 턱에 걸려 떨어지지 않는다`],
  ['불 꺼짐', (e) => e.a === '물길' && e.s === '꺼짐', (e) => `${place(e.to)}의 불이 고인 물에 잠겨 꺼진다`],
  ['물이 듦', (e) => e.a === '물길' && e.s === '듦', (e) => `빗물이 ${place(e.to)} 방으로 스며든다`],
  ['젖음', (e) => e.a === '물길' && e.s === '젖음', (e) => `${place(e.to)} 바닥에 둔 ${J(word(e.x) + few(e.n), '이', '가')} 물에 젖는다`],
  ['넘침', (e) => e.a === '물길' && e.s === '넘침', (e) => `${place(e.to)} 둘레에 판 데가 넘친다`],
  ['비켜 감', (e) => e.a === '물길' && e.s === '비켜감', (e) => `큰비가 왔는데 ${place(e.to)} 방은 말라 있다. 판 데로 물이 돌아갔다`],
  ['물 돌림', (e) => e.a === '물길' && e.s === '돌림', (e) => `${place(e.to)} 둘레를 다 파서 물을 돌린다`],
  ['더 깊이 팜', (e) => e.a === '물길' && e.s === '더 팜', (e) => `${place(e.to)} 둘레를 더 깊이 다 팠다`],
  ['물길 비켜 줌', (e) => e.a === '물길' && e.s === '비켜 줌', (e) => `물이 ${place(e.to)}로 가지 않게 다시 돌렸다`],
  ['쏟음', (e) => e.a === '물길', (e) => `미끄러지면서 들고 가던 ${J(word(e.x), '을', '를')} 쏟는다`],
  ['물건 올리기', (e) => N.puts(e) && e.high, (e) => `${J(word(e.x), '을', '를')} 젖지 않게 시렁에 올린다`],
  ['물길 따라가기', (e) => e.a === '이동' && e.trace, () => '물이 어디서 왔는지 따라 올라가 본다'],
  ['나가 보기', (e) => e.a === '이동' && e.xz, () => '집 밖을 돌아본다'],
  ['미끄러짐', (e) => e.a === '몸' && e.s === '미끄러짐', () => '젖은 땅에서 미끄러진다'],
  ['묵게 됨', (e) => e.a === '묵음', (e) => `${place(e.to)}에서 묵기로 한다`],
  ['알게 됨', (e) => e.a === '앎', (e) => knewOf(e)],
  [
    '떨어짐',
    (e) => e.a === '떨어짐',
    (e) =>
      `${J(word(e.x) + few(e.n), '이', '가')} ${e.how === '바람' ? '바람에 날아간다' : e.how === '깨짐' ? '떨어져 깨진다' : e.how === '무게' ? '무거워서 천에서 떨어진다' : e.how === '놓침' ? '손에서 놓여 떨어진다' : e.how === '손' ? '손에서 빗나가 떨어진다' : e.how === '밀림' ? '밀려서 떨어진다' : '굴러 떨어진다'}`,
  ],
  ['맞잡기', (e) => e.a === '잇기' && e.how === '쥠' && e.raise, (e) => `${plain(e.by?.[0])}의 일을 거든다`],
  ['함께 들기', (e) => e.a === '잇기' && P(e.x) && e.by?.length, (e) => `${J(plain(num(e.x)), '을', '를')} 함께 든다`],
  ['끈 두르기', (e) => e.a === '잇기' && e.how === '두름' && e.raise, (e) => `${J(word(e.x), '을', '를')} 두른다`],
  ['풀기', (e) => e.a === '끊기' && e.raise && e.from, (e) => `${J(word(e.x), '을', '를')} 푼다`],
  ['대기', (e) => e.a === '끊기' && e.raise, (e) => `${J(word(e.x), '을', '를')} 가져다 댄다`],
  ['땅 파기', (e) => e.a === '힘' && e.dug, (e) => `${e.with ? J(word(e.with), '으로', '로') + ' ' : '맨손으로 '}${label2({ p: jobOf(e) })} 시작한다`],
  ['물 쓸어 내기', (e) => e.a === '힘' && e.wet, () => '고인 물을 손으로 쓸어 낸다'],
  ['떠받치기', (e) => e.a === '힘' && e.dir?.[1] > 0, (e) => `${J(word(e.x), '을', '를')} 떠받쳐 올린다`],
  ['박기', (e) => e.a === '힘' && e.x, (e) => `${J(word(e.x), '을', '를')} 땅에 박는다`],
  ['물 뜨기', (e) => e.a === '자세' && e.L > 0, (e) => `${J(word(e.x), '을', '를')} 기울여 고인 물을 뜬다`],
  ['물 버리기', (e) => e.a === '자세' && e.L < 0, () => '떠 온 물을 문 밖에 버린다'],
  ['주검 옮기기', (e) => N.carries(e) && e.bury, (e) => `${J(plain(num(e.x)), '을', '를')} 묻으러 업고 간다`],
  ['업기', (e) => N.carries(e), (e) => `${J(plain(num(e.x)), '을', '를')} 업는다`],
  ['안아 주기', (e) => N.hugs(e), (e) => `${J(plain(num(e.x)), '을', '를')} 안아 준다`],
  ['술래잡기', (e) => N.catches(e) && kid(e.w) && kid(num(e.x)), (e) => `${J(plain(num(e.x)), '을', '를')} 잡았다`],
  ['붙들기', (e) => N.catches(e), (e) => `${J(plain(num(e.x)), '을', '를')} 붙든다`],
  ['눕히기', (e) => e.a === '끊기' && P(e.x) && HOMES[e.to], (e) => `${J(plain(num(e.x)), '을', '를')} 데려다 눕힌다`],
  ['손 놓기', (e) => e.a === '끊기' && P(e.x), (e) => `${J(plain(num(e.x)), '을', '를')} 놓아준다`],
  ['먹여 주기', (e) => N.feeds(e), (e) => `${plain(num(e.to))}에게 ${J(e.x, '을', '를')} 먹여 준다`],
  [
    '받아 먹기',
    (e) => N.eats(e) && e.by,
    (e) => `${plain(e.by)}${bat(plain(e.by)) ? '이' : '가'} 넣어 준 ${J(word(e.x), '을', '를')} ${sip(e.x) ? '마신다' : '먹는다'}`,
  ],
  ['물 마시기', (e) => N.eats(e) && sip(e.x), () => '물을 마신다'],
  ['먹기', (e) => N.eats(e), (e) => `${J(word(e.x), '을', '를')} 먹는다`],
  ['내려놓기', (e) => N.puts(e) && e.b, (e) => `${J(e.x + few(e.n), '을', '를')} 일할 자리에 내려놓는다`],
  ['거들기', (e) => (e.a === '손쓰기' && e.with) || e.aid, (e) => `${plain(e.aid ?? e.with)}의 일을 거든다`],
  ['불씨 내기', (e) => e.a === '힘' && e.hot, (e) => `${J(word(e.with), '을', '를')} 비벼 불씨를 낸다`],
  ['불 얻기', (e) => e.a === '잇기' && e.hot && e.from, (e) => `${place(e.from)}에서 ${word(e.x)}에 불을 붙여 든다`],
  ['불 붙이기', (e) => e.a === '잇기' && e.hot, (e) => (SPOTS[e.at] || HOMES[e.at] ? `${FUEL}에 불을 붙인다` : '불을 옮겨 붙인다')],
  ['손대기', (e) => e.a === '손쓰기' || ((e.a === '힘' || e.a === '잇기') && e.p), (e) => `${label2(e)} 시작한다`],
  ['짐 받아 들기', (e) => N.picks(e) && P(e.from) && e.let, (e) => `${plain(num(e.from))}의 짐을 받아 든다`],
  ['빼앗기', (e) => N.picks(e) && P(e.from), (e) => `${plain(num(e.from))}의 손에서 ${J(word(e.x), '을', '를')} 빼앗는다`],
  [
    '훔치기',
    (e, L) => !!L && N.foreign(e, PEOPLE) && !N.allowed(L, L.indexOf(e), PEOPLE),
    (e) => `${place(e.from)}에서 ${J(e.x, '을', '를')} 몰래 가져간다`,
  ],
  ['남의 집에서 가져가기', (e) => N.foreign(e, PEOPLE), (e) => `${place(e.from)}에서 ${J(e.x, '을', '를')} 가져간다`],
  ['갚기', (e) => N.hands(e) && e.debt, (e) => `${plain(num(e.to))}에게 ${J(e.x, '을', '를')} 갚는다`],
  ['도로 갖다 놓기', (e) => N.puts(e) && e.debt, (e) => `꾸었던 ${J(e.x, '을', '를')} ${place(e.to)}에 도로 갖다 놓는다`],
  ['맞바꾸기', (e) => N.hands(e) && e.give, (e) => `${plain(num(e.to))}에게 ${e.x}${few(e.n)} 건네고 바꾼다`],
  ['꾸어 주기', (e) => N.hands(e) && e.re !== undefined, (e) => `${plain(num(e.to))}에게 ${e.x}${few(e.n)} 내준다`],
  ['챙겨 주기', (e) => N.hands(e), (e) => `${plain(num(e.to))}에게 ${J(e.x, '을', '를')} 가져다준다`],
  ['씻기', (e) => N.washes(e), () => '얼굴과 손을 씻는다'],
  ['차려입기', (e) => N.dresses(e) && inA(e.x), (e) => `${J(e.x, '을', '를')} 걸친다`],
  ['옷 갈아입기', (e) => N.dresses(e), () => '깨끗한 옷으로 갈아입는다'],
  ['지기', (e) => e.a === '잇기' && HOW[e.how]?.back, (e) => `${J(word(e.x), '을', '를')} 등에 진다`],
  ['매기', (e) => e.a === '잇기' && HOW[e.how]?.knot, (e) => `${J(word(e.x), '을', '를')} 맨다`],
  ['벗기', (e) => N.puts(e) && e.worn, (e) => `${J(e.x, '을', '를')} 벗어 둔다`],
  ['줄 쥐기', (e) => N.picks(e) && !X[e.x], (e) => `${J(e.x, '을', '를')} 쥔다`],
  ['줄 놓기', (e) => e.a === '끊기' && !X[e.x], (e) => `${J(ropeName(e.x), '을', '를')} 놓는다`],
  ['떨어뜨리기', (e) => e.a === '끊기' && !e.to, (e) => `${J(word(e.x), '을', '를')} 손에서 놓는다`],
  ['버리기', (e) => N.puts(e) && use(e.to, '버림'), (e) => `${J(e.x, '을', '를')} ${place(e.to)}에 붓는다`],
  ['초 채우기', (e) => N.puts(e) && alms(e.to) && X[e.x]?.tap, () => '신전의 초 상자를 채운다'],
  ['바치기', (e) => N.puts(e) && alms(e.to), (e) => `제단에 ${J(e.x, '을', '를')} 바친다`],
  ['성묘', (e) => N.puts(e) && use(e.to, '그리움'), (e) => `${place(e.to)}에 꽃을 올린다`],
  ['가져다 두기', (e) => N.puts(e) && SPOTS[e.to], (e) => `${place(e.to)}에 ${J(e.x, '을', '를')} 가져다 둔다`],
  ['들여놓기', (e) => N.puts(e), (e) => `${J(word(e.x), '을', '를')} 집에 들여놓는다`],
  ['물 긷기', (e) => N.picks(e) && SPOTS[e.from] && X[e.x]?.common && !X[e.x].fuel, (e) => `${J(e.x, '을', '를')} 뜬다`],
  ['따기', (e) => N.picks(e) && SPOTS[e.from], (e) => `${J(word(e.x), '을', '를')} 거둬 담는다`],
  ['꺼내기', (e) => N.picks(e), (e) => `${J(word(e.x), '을', '를')} 꺼낸다`],
  ['원자재 받기', (e) => e.a === '바꿈' && e.p === '내림', (e) => `기도하자 제단에 ${J(e.out, '이', '가')} 생겼다`],
  ['망치기', (e) => e.a === '바꿈' && e.ok === false, (e) => `${label2(e)} 망쳤다`],
  ['함께 일하기', (e) => e.a === '바꿈' && e.by?.length, (e) => `${e.by.map(plain).join('와 ')} 도움으로 ${label2(e)} 마쳤다`],
  ['일하기', (e) => e.a === '바꿈', (e) => `${label2(e)} 마쳤다`],
  ['볼일 보기', (e) => N.squats(e) || (e.a === '몸' && e.s === '비움'), () => '볼일을 본다'],
  ['노숙', (e) => N.sleeps(e) && !e.bed, () => '그 자리에 쓰러져 잔다'],
  ['잠', (e) => N.sleeps(e), () => '잠이 든다'],
  ['해넘이 보기', (e) => N.sits(e) && view(e.at) && (e.t / 60) % 24 > 16.5, (e) => `${place(e.at)}에 앉아 해넘이를 본다`],
  ['앉아 쉬기', (e) => N.sits(e), () => '앉아 쉰다'],
  ['숨 고르기', (e) => e.a === '쉬기', () => '잠시 머문다'],
  ['붓기', (e) => e.a === '자세' && e.x, (e) => `${J(word(e.x), '을', '를')} 기울여 붓는다`],
  ['눕기', (e) => e.a === '자세' && e.pose === '눕기', () => '잠자리에 눕는다'],
  ['앉기', (e) => e.a === '자세' && e.pose === '앉기', () => '앉는다'],
  ['자세 바꾸기', (e) => e.a === '자세', () => '일어선다'],
  ['깨기', (e) => e.a === '깸', () => '잠에서 깬다'],
  ['종 치기', (e) => N.rings(e) && use(e.at, '부름'), () => '종을 친다'],
  ['줄 당기기', (e) => N.rings(e), (e) => `${J(ropeName(e.on), '을', '를')} 당긴다`],
  ['때리기', (e) => N.hits(e) && e.with, (e) => `${word(e.with)}(으)로 ${J(plain(num(e.on)), '을', '를')} 친다`],
  ['밀치기', (e) => N.hits(e), (e) => `${J(plain(num(e.on)), '을', '를')} 밀친다`],
  ['문 열림', (e) => e.a === '문' && !e.w, (e) => (e.s === '열림' ? '제단 뒤에 문이 열렸다' : '문이 닫혔다')],
  ['문 넘기', (e) => e.a === '문', (e) => (e.s === '들어감' ? '문으로 들어간다' : '문에서 나온다')],
  ['비 피하기', (e) => e.a === '이동' && e.away === '비', (e) => `비를 피해 ${place(e.to)}로 뛴다`],
  ['피해 가기', (e) => e.a === '이동' && P(e.away) && !e.after, (e) => `${J(plain(num(e.away)), '을', '를')} 피해 간다`],
  ['달아나기', (e) => e.a === '이동' && e.after, (e) => `${plain(num(e.after))}에게서 달아난다`],
  ['함께 걷기', (e) => e.a === '이동' && e.with, (e) => `${J(plain(e.with), '과', '와')} 함께 ${place(e.to)}(으)로 간다`],
  ['찾아가기', (e) => e.a === '이동' && P(e.to), (e) => `${plain(num(e.to))}에게 간다`],
  ['가기', (e) => e.a === '이동', (e) => (PEOPLE[e.w] && e.to === 'h' + PEOPLE[e.w].home ? '집으로 간다' : `${place(e.to)}(으)로 간다`)],
  [
    '다치기',
    (e) => e.a === '몸' && e.s === '다침',
    (e) => `${cause(e)}${e.part === '몸' ? '몸을' : J(e.part.replace(/^(왼|오른)/, '$1쪽 '), '을', '를')} ${e.deep ? '크게 다쳤다' : '다쳤다'}`,
  ],
  ['깔리기', (e) => e.a === '몸' && e.s === '깔림', (e) => `${word(e.x)} 밑에 깔렸다`],
  ['부르기', (e) => e.a === '몸' && e.s === '부름', () => '몸을 빼지 못해 도와 달라고 소리친다'],
  [
    '들어내기',
    (e) => e.a === '몸' && e.s === '들어냄',
    (e) => (e.of === e.w ? `제 몸에 얹힌 ${J(word(e.x), '을', '를')} 밀어 낸다` : `${plain(e.of)} 위에 얹힌 ${J(word(e.x), '을', '를')} 들어낸다`),
  ],
  ['숨지기', (e) => e.a === '몸' && e.s === '숨짐', () => '숨을 거두었다'],
  ['묻기', (e) => e.a === '몸' && e.s === '묻음', (e) => `${J(plain(e.of), '을', '를')} 땅에 묻었다`],
  ['쓰러지기', (e) => e.a === '몸' && e.s === '쓰러짐', () => '쓰러졌다'],
  ['앓기', (e) => e.a === '몸' && e.s === '앓음', () => '배를 앓기 시작했다'],
  ['낫기', (e) => e.a === '몸' && e.s === '나음', () => '나아서 일어났다'],
  ['몸의 일', (e) => e.a === '몸', (e) => `${cause(e)}${did(e.s)}다`],
];
const W = {
    '목검 휘두르기': '목검 휘두르기를',
    굽기: '빵 굽기를',
    빻기: '밀 빻기를',
    끓이기: '죽 끓이기를',
    거두기: '밀 거두기를',
    물주기: '물 주기를',
    가꾸기: '채마밭 가꾸기를',
    거름주기: '밭에 거름 주기를',
    ...SAY.jobs,
  },
  label2 = (e) => ((p) => W[p] ?? J(p ?? '일', '을', '를'))(e.p ?? jobOf(e)),
  name = (p) => (W[p] ?? p).replace(/기를$/, '기');
const fix = (s) =>
  s.replace(/(\S)\(으\)로/g, (_, c) => {
    const k = (c.charCodeAt(0) - 0xac00) % 28;
    return c + (k > 0 && k !== 8 ? '으로' : '로');
  });
// L 은 기록. 허락을 받았는지는 기록을 봐야 안다. 없으면 허락을 따지는 이름은 붙이지 않는다
export function labelOf(e, L) {
  for (const [n, f, s] of LABELS) if (f(e, L)) return { name: n, text: fix(s(e)) };
  return { name: e.a, text: e.a };
}
// 지금 하는 일: 앞으로의 계획에서 읽는다
export function doingOf(p) {
  if (p.dead) return p.buried ? '숨을 거두어 묻혔다' : '숨을 거두었다';
  if (p.pin) return p.down ? '깔린 채 쓰러져 있다' : '무너진 것에 깔려 있다';
  if (p.down) return '쓰러져 있다';
  if (p.sleep) return '잔다';
  if (p.key === '놀이') return '술래잡기를 한다';
  if (p.doing)
    return p.doing.with
      ? `${seenAs(p, p.doing.with)}의 일을 거든다`
      : p.doing.hot
        ? p.doing.tool
          ? '나무를 비벼 불씨를 낸다'
          : '불을 붙인다'
        : name(p.doing.p ?? deedOf(p.doing.act) ?? '일') + ' · 하는 중';
  if (p.eating) return '먹는다';
  if (p.hunt && p.plan.length) {
    const S = SPOTS[p.hunt]?.see ?? {};
    return `${p.why === '목마름' ? '마실 물을' : '먹을 것을'} 찾는다 · ${S.stone ? '돌이 보이는 데로' : S.roof ? '지붕이 보이는 데로' : '아직 안 가 본 데로'}`;
  }
  const s = p.plan[0];
  if (!s) return p.chat ? '이야기한다' : '생각한다';
  if (s.a === '이동') {
    if (!s.to) return s.at ? fix(`${placeAs(p, s.at)}(으)로 간다`) : '걸어간다';
    const k = p.plan.find((q) => work1(q)) ?? p.plan.find((q) => q.a !== '이동');
    return (
      fix(
        `${s.to[0] === 'p' ? seenAs(p, num(s.to)) + '에게' : s.to === p.home && HOMES[p.home] ? '집으로' : s.to === 'x:문' ? '문으로' : placeAs(p, s.to) + '(으)로'} 간다`,
      ) + (k ? ` · ${short(k, p)}` : '')
    );
  }
  return short(s, p);
}
// 제 일로 손을 대는 것
const work1 = (s) => ((s.a === '힘' || s.a === '잇기') && !s.aid) || (s.a === '손쓰기' && !s.with);
// 조각 하나를 부르는 말. 힘은 쥔 것과 방향에서 읽는다
const ACT = SAY.act ?? {};
const thrust = (s, p) => {
  const [, y, z] = s.dir ?? [0, -1, 0],
    it = X[s.on] ? itemAs(p, s.on) : s.on;
  return `${s.with ? J(itemAs(p, s.with), '으로', '로') : '손으로'} ${J(it, '을', '를')} ${y < -0.9 ? (s.with ? '내려치기' : '누르기') : z < 0 ? '당기기' : y < -0.3 ? '눌러 밀기' : '밀기'}`;
};
export const short = (s, p, raw) => {
  if (s.from?.q || s.to?.q || s.to?.xz || s.on?.q || s.on?.xz || s.on?.wet || (s.a === '자세' && s.x)) {
    /* 땅과 조각과 물에 하는 것 */ if (s.a === '잇기') return s.how === '두름' ? '끈 두르기' : '맞잡기';
    if (s.a === '끊기') return P(s.x) ? '내려놓기' : s.from?.q ? '조각 풀기' : s.to?.q ? (deedOf({ a: s.a, on: s.to }) ?? '놓기') : `${itemAs(p, s.x)} 붓기`;
    return deedOf(s) ?? (s.a === '힘' ? '힘 주기' : '몸 바꾸기');
  }
  if (s.a === '말' && s.c?.want && typeof s.to === 'number') return `${seenAs(p, s.to)}에게 부탁하기`;
  if (s.aid) return `${seenAs(p, s.aid)} 거들기`;
  if (s.hot) return s.a === '힘' ? '비벼서 불씨 내기' : s.b ? '불 붙이기' : '불 얻기';
  if (s.a === '힘') return raw || !s.p ? thrust(s, p) : name(s.p);
  if (s.a === '잇기') return raw || !s.p ? '두르기' : name(s.p);
  if (s.a === '손쓰기' && raw && !s.with) return ACT[s.by] ?? s.by;
  if (s.a === '손쓰기') return s.with ? `${seenAs(p, s.with)} 거들기` : name(s.p ?? s.by);
  const it = X[s.x] ? itemAs(p, s.x) : P(s.x) ? seenAs(p, num(s.x)) : s.x;
  if (s.a === '삼키기') return `${it} ${sip(s.x) ? '마시기' : '먹기'}`;
  if (s.a === '잇기')
    return P(s.x)
      ? HOW[s.how].back
        ? '업어 나르기'
        : HOW[s.how].wrap
          ? '안아 주기'
          : '잡기'
      : !X[s.x]
        ? `${it} 쥐기`
        : HOW[s.how].wrap
          ? inA(s.x)
            ? `${it} 걸치기`
            : '옷 갈아입기'
          : s.off
            ? `${it} 불에서 내리기`
            : s.sly && s.from[0] === 'h'
              ? `${it} 몰래 가져가기`
              : P(s.from)
                ? '짐 받아 들기'
                : SPOTS[s.from] && X[s.x].common && !X[s.x].fuel
                  ? '물 긷기'
                  : `${it} 챙기기`;
  if (s.a === '끊기')
    return P(s.x)
      ? HOMES[s.to]
        ? '데려다 눕히기'
        : '놓아주기'
      : !X[s.x]
        ? `${it} 놓기`
        : s.b
          ? `${it} 내려놓기`
          : M(s.to)
            ? `${it} 먹여 주기`
            : s.to?.[0] === 'b'
              ? '씻기'
              : s.debt
                ? `${it} 갚기`
                : s.re !== undefined
                  ? `${it} 내주기`
                  : P(s.to)
                    ? `${seenAs(p, num(s.to))}에게 ${it} 주기`
                    : p.clad === s.x
                      ? `${it} 벗기`
                      : use(s.to, '버림')
                        ? `${it} 버리기`
                        : alms(s.to)
                          ? X[s.x].tap
                            ? '초 채우기'
                            : `${it} 바치기`
                          : use(s.to, '그리움')
                            ? '성묘'
                            : s.to === p.home && HOMES[p.home]
                              ? `${it} 들여놓기`
                              : `${it} 내려 두기`;
  const pose = s.a === '자세' ? s.pose : p.pose;
  if (s.a === '자세' || s.a === '쉬기')
    return s.til === '답'
      ? '대답 기다리기'
      : s.til
        ? '불 위를 지켜보기'
        : pose === '쪼그리기'
          ? '볼일 보기'
          : pose === '눕기'
            ? '잠'
            : pose !== '앉기'
              ? '함께 있기'
              : use(s.at, '빔')
                ? '제단 앞에 앉기'
                : view(s.at)
                  ? `${placeAs(p, s.at)}에 앉기`
                  : use(s.at, '청함')
                    ? '제단에서 빌기'
                    : '앉아 쉬기';
  if (s.a === '힘') return P(s.on) ? '밀치기' : use(p.at, '부름') ? '종 치기' : '줄 당기기';
  if (s.a === '말')
    return s.to === '신'
      ? '기도하기'
      : s.to[0] === 'h'
        ? `${placeAs(p, s.to)}에 ${itemAs(p, s.c.want?.x ?? s.c.x)} ${s.c.want?.give ? '바꾸자고 하기' : '부탁하기'}`
        : s.open
          ? `${seenAs(p, s.to)} 만나기`
          : `${seenAs(p, s.to)}에게 말하기`;
  return s.a;
};
void kin;
void kid;
// 계획 하나를 조각의 차례로 읽는다: 이름은 앞에 붙이고, 이어지는 같은 손짓은 묶는다
export function steps(L, p) {
  const O = [],
    job = L.find((s) => work1(s) && !s.hot);
  for (const s of L) {
    if ((s.a === '이동' || s.a === '쉬기' || (s.a === '끊기' && !X[s.x])) && L.length > 1) continue;
    const t =
        s.a === '이동'
          ? !s.to
            ? '걸어가기'
            : s.to === p.home && HOMES[p.home]
            ? '집으로 가기'
            : s.to[0] === 'p'
              ? `${seenAs(p, num(s.to))}에게 가기`
              : `${placeAs(p, s.to)}에 가기`
          : short(s, p, 1),
      m = /^(.+) (챙기기|내려놓기)$/.exec(t),
      w = O.at(-1);
    if (m && w?.v === m[2]) {
      if (!w.x.includes(m[1])) w.x.push(m[1]);
    } else if (w?.t !== t) O.push(m ? { v: m[2], x: [m[1]] } : { t });
  }
  const s = O.map((o) => o.t ?? `${o.x.join(' · ')} ${o.v}`)
    .slice(0, 7)
    .join(', ');
  return { name: job ? name(job.p ?? job.by) : '', text: s };
}

// ---- 그 사람에게 이 자리가 무엇인가. 거기서 한 일과 본 것에서 읽는다
const AS = {
  해넘이: '해 지는 것을 보는 곳',
  앉기: '앉아 쉬는 곳',
  말: '이야기하는 곳',
  먹기: '먹는 곳',
  빔: '비는 곳',
  볼일: '볼일 보는 곳',
  부름: '종 치는 곳',
  청함: '빌어 얻는 곳',
  버림: '버리는 곳',
  그리움: '먼저 간 이를 보러 오는 곳',
  모임: '사람이 모이는 곳',
};
const read = (k, word) =>
  AS[k] ??
  (k.startsWith('얻기:')
    ? X[k.slice(3)]?.common && !X[k.slice(3)].fuel
      ? '물 뜨는 곳'
      : `${word(k.slice(3))} 얻는 곳`
    : k.startsWith('두기:') && X[k.slice(3)]?.trash
      ? AS.버림
      : k.startsWith('두기:')
        ? `${word(k.slice(3))} 두는 곳`
        : `일하는 곳 · ${name(k)}`);
export function meaningOf(p, ref) {
  const word = (x) => itemAs(p, x);
  const P = p.mem.place[ref];
  if (!P) return null;
  const D = Object.entries(P.did ?? {})
    .map(([k, n]) => [k, n * (k === '말' ? 0.4 : k.startsWith('얻기:') ? 0.7 : k === '앉기' || k === '먹기' ? 0.6 : 1.4)])
    .sort((a, b) => b[1] - a[1]);
  const u = Object.keys(P.use)
    .filter((k) => AS[k])
    .sort((a, b) => (P.use[b] ?? 0) - (P.use[a] ?? 0))[0];
  if (D.length && D[0][1] >= 0.6) {
    const [k] = D[0];
    if ((k === '앉기' || k === '해넘이') && (P.folk < 0.9 || (P.did.말 ?? 0) < P.did[k] * 0.5))
      return k === '해넘이' ? '혼자 해 지는 것을 보는 곳' : '혼자 앉는 곳';
    return read(k, word);
  }
  const w = Object.entries(P.wild ?? {})
    .map(([x, n]) => [x, n * (X[x].h || X[x].raw ? 9 : isTool(x) ? 0.1 : 1)])
    .sort((a, b) => b[1] - a[1])[0]?.[0];
  return u ? read(u, word) : w ? `${word(w)} 있는 곳` : P.been ? '지나가 본 곳' : '멀리서 본 곳';
}
export function knewOf(e) {
  const by = e.of ? (e.no?.[e.of] ? looksOf(e.w, e.of) : plain(e.of)) : '',
    sp = spanKnew(e, by);
  if (sp) return sp;
  return (
    {
      '숨진 것을 봄': () => `${J(by, '이', '가')} 숨진 것을 알았다`,
      '마른 자리': () => '비가 와도 늘 말라 있던 자리를 떠올렸다',
      '물길을 봄': () =>
        e.use === '산' || !e.of
          ? HILLY
            ? '물이 산에서 골을 타고 내려온다는 것을 알았다'
            : '빗물이 낮은 데로 모여 온다는 것을 알았다'
          : `${place(e.at2)} 둘레에 판 데로 물이 온다는 것을 알았다`,
      '보고 배움': () =>
        `${by ? J(by, '이', '가') + ' 세운' : '버티고 선'} 것을 보고, ${{ tilt: '더 기울여야 비가 흘러내린다', deep: '더 깊이 박아야 바람에 버틴다', turns: '여러 번 감아야 풀리지 않는다' }[e.use]}는 것을 알았다`,
      '무너진 것을 봄': () => `무너진 자리를 보고, ${e.use === '뽑힘' ? '기둥을 얕게 박았다' : '묶은 데가 약했다'}는 것을 알았다`,
      봄: () =>
        `${J(by, '이', '가')} ${J(word(e.x), '을', '를')} ${sip(e.x) ? '마시는' : '먹는'} 것을 보고, ${sip(e.x) ? '마실' : '먹을'} 수 있는 것임을 알았다`,
      '먹어 봄': () => `${J(word(e.x), '을', '를')} 처음 ${sip(e.x) ? '마셔' : '먹어'} 봤다`,
      앓음: () => `${J(word(e.x), '을', '를')} 먹어서 앓는다고 여긴다`,
      '앓는 것을 봄': () => `${J(by, '이', '가')} ${J(word(e.x), '을', '를')} 먹고 앓는 것을 봤다`,
      '앓는다고 들음': () => `${by}에게 듣고, ${J(word(e.x), '을', '를')} 먹으면 앓는다는 것을 알았다`,
      이름: () => `부르는 말이 없던 자리를 「${e.nm}」라고 불렀다`,
      '이름 들음': () => `${by}에게 듣고 그 자리를 「${e.nm}」라고 부르게 됐다`,
      '있다고 들음': () => `${by}에게 듣고 ${J(place(e.x), '이', '가')} 있다는 것을 알았다`,
      '이름 앎': () => `${J(by, '의', '의')} 이름을 알았다`,
      '아는 이름': () => `이름만 듣던 ${J(plain(e.of), '이', '가')} 이 사람이었다`,
      '이름만 들음': () => `${J(plain(e.of), '이라는', '라는')} 이름을 처음 들었다`,
      '사는 집': () => `${J(by, '이', '가')} 어느 집에 사는지 알았다`,
      '물건 이름': () => `${by}에게 듣고 그것을 「${e.x}」${bat(e.x) ? '이라' : '라'} 부른다는 것을 알았다`,
      '써도 된다고 들음': () => `${by}에게 듣고 ${sip(e.x) ? '마셔도' : '먹어도'} 되는 것임을 알았다`,
      '깨진 것을 봄': () => `${J(word(e.x), '이', '가')} 깨져 있는 것을 봤다${e.of ? `. ${J(by, '이', '가')} 그랬다고 여긴다` : ''}`,
      '못 버팀': () => `${J(word(e.x), '이', '가')} 떨어지는 것을 겪고, 널어 둔 천이 그 무게를 못 버틴다는 것을 알았다`,
      '못 버틴다고 들음': () => `${by}에게 듣고, 널어 둔 천이 ${J(word(e.x), '을', '를')} 못 버틴다는 것을 알았다`,
      쓰임: () => `${J(by, '을', '를')} 보고 ${J(place(e.x, '그 자리'), '이', '가')} ${read(e.use, word).replace(/ · .*/, '')}임을 알았다`,
    }[e.how]?.() ?? '새로 알았다'
  );
}

// 새로 안 것을 속으로 하는 말
export function thought(e) {
  const w = e.x ? word(e.x) : '',
    s = !!e.x && sip(e.x),
    sp = spanThink(e);
  if (sp) return sp;
  return (
    {
      '마른 자리': '거기는 비가 와도 마르던데…',
      '물길을 봄': e.of ? '저기를 파서 물이 이리로 오는구나' : HILLY ? '산에서 내려오는 물이네' : '빗물이 이리로 모이는구나',
      '보고 배움': { tilt: '저만큼은 기울여야 하는구나', deep: '더 깊이 박아야 버티는구나', turns: '몇 번 더 감아야겠어' }[e.use] ?? null,
      '무너진 것을 봄': e.use === '뽑힘' ? '너무 얕게 박았어' : '더 단단히 묶어야겠어',
      봄: s ? '저 물, 마셔도 되는구나' : w ? `${J(w, '은', '는')} 먹는 거구나` : null,
      앓음: `${w} 때문이야`,
      '앓는 것을 봄': w ? `${J(w, '을', '를')} 먹고 저렇게 됐어` : null,
      '먹어 봄': s ? '같은 물이네' : null,
      '써도 된다고 들음': s ? '저게 마시는 물이구나' : null,
      '아는 이름': e.of ? `아, 이 사람이 ${plain(e.of)}${bat(plain(e.of)) ? '이' : ''}구나` : null,
      '깨진 것을 봄': e.of ? `${plain(e.of)} 짓이야` : '누가 깼지?',
      '못 버팀': e.of ? '저건 천이 못 버티는구나' : '천이 못 버티네',
      '못 버틴다고 들음': '거기 얹으면 안 되겠네',
      쓰임: null,
    }[e.how] ?? null
  );
}
