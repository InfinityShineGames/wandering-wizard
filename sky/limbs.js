// 몸이 하는 것을 한 걸음으로 적는 말. 모양만 있고 판단은 없다. 먹기 · 건네기 · 훔치기 · 업기 같은 이름은 여기 없고, 화면과 장면을 세는 쪽이 나중에 붙인다
// 잇기의 방식마다 다른 것은 셋뿐이다: 힘의 몇 배까지 실리나(bears), 등에 실리나(back), 몸을 감싸나(wrap), 매듭을 짓나(knot). 배수는 잠정이고, 등은 사람을 업어 나르던 값 그대로다
export const HOW = { 쥠: { bears: 1 }, 얹음: { bears: 5.7, back: 1 }, 두름: { bears: 3, wrap: 1 }, 맴: { bears: 1, knot: 1 } };
// 몸이 얼마나 깊이 쉬나. 자세와 받침이 정한다. DEEP 을 넘으면 잠든다. 수치는 앞서 쓰던 피로의 빠르기에서 거꾸로 뽑았다
export const DEPTH = { 눕기: 0.79, 앉기: 0.58, 쪼그리기: 0.15, 서기: 0 },
  BEDDING = 0.21,
  AILING = 0.7,
  DEEP = 0.75;
// ---- 걸음의 모양
export const grab = (x, n, from, o) => ({ a: '잇기', how: '쥠', x, n, from, ...o }),
  don = (x, o) => ({ a: '잇기', how: '두름', x, n: 1, ...o }),
  shoulder = (x, o) => ({ a: '잇기', how: '얹음', x, n: 1, ...o }),
  loose = (x, n, to, o) => ({ a: '끊기', x, n, to, ...o }),
  swallow = (x, n, o) => ({ a: '삼키기', x, n, ...o }),
  posed = (pose, at, o) => ({ a: '자세', pose, at, ...o }),
  ease = (n, o) => ({ a: '쉬기', n, ...o }),
  shove = (on, size, o) => ({ a: '힘', with: null, on, size, ...o }),
  sit = (at, n, o) => [posed('앉기', at, o), ease(n, { at })],
  squat = (at, n, o) => [posed('쪼그리기', at, o), ease(n, { at })],
  lie = (at, o) => [posed('눕기', at, o), ease(undefined, { at })];
// 무엇과 이으려 하나
export const isBody = (x) => /^p\d+$/.test(x ?? ''),
  isMouth = (r) => /^m\d+$/.test(r ?? ''),
  isSkin = (r) => /^b\d+$/.test(r ?? ''),
  who = (r) => +String(r).slice(1);
// 이어 쥔 것 가운데 등에 진 것을 뺀, 손에 실린 무게는 mind.js 의 kg 이 센다
export const still = (s) => s.a === '자세' || s.a === '쉬기';
