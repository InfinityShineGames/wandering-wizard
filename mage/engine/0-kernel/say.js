// 말의 모양. 말하기는 하나이고 가진 것은 방향(to) · 크기(loud) · 내용(c)뿐이다. 내용은 사실이다. 이름(부탁 · 거절 · 사과)은 보는 쪽이 나중에 붙인다
//
// 사실
//   일      { do, how, w 누가, x 무엇(생김새), n, p 어디서, to 누구에게, from 누구에게서, t 언제 }
//   있는 데 { w 누가 또는 x 무엇, p 어디, n, t }      몸의 형편 { w, s: 'hunger' … }      이름 { w, nm }
//   먹으면  { x, eat: 'ill' }
// 껍질
//   { want: 사실 } 바란다 · { want: 사실, not: 1 } 바라지 않는다 · { want: { know: 사실 } } 알고 싶다. 모르는 칸은 '?'
//   { will: 사실 } 하겠다 · { feel: -1 ~ 1, of: 사실 } 그 일이 좋다 싫다
//   { …사실, src 누구에게 들었나, hop 몇 다리 } 들은 것을 옮긴다 · { …, hey 이름 } 부르며 하는 말
// 사람을 가리키는 칸은 w to from src 와, 누구네 것인지 own 이다. 입에서 나갈 때는 'i' 'you' { nm 이름 } { at 점 } '?' 이고, 마음 안에서는 얼굴이다
export const PERSON = ['w', 'to', 'from', 'src', 'own'];
// 껍질을 벗긴 사실
export const core = (c) => (c?.want ? core(c.want) : c?.will ? core(c.will) : c?.know ? core(c.know) : c?.feel !== undefined ? core(c.of) : c);
export const isAsk = (c) => !!c?.want?.know;
// 모르는 칸
export const hole = (f) => Object.keys(f ?? {}).find((k) => f[k] === '?');
export const bid = (f) => ({ want: f }),
  nay = (f) => ({ want: f, not: 1 }),
  aye = (f) => ({ will: f }),
  ask = (f) => ({ want: { know: f } }),
  feels = (v, f) => ({ feel: v, of: f });
// 사람을 가리키는 칸마다 바꿔 쓴다. 내용 속의 내용까지
export const swap = (c, f) => {
  if (!c || typeof c !== 'object') return c;
  if (Array.isArray(c)) return c;
  const o = {};
  for (const k in c) {
    const v = c[k];
    o[k] = PERSON.includes(k) && (typeof v !== 'object' || v === null || v.nm !== undefined || v.at !== undefined) ? f(v, k) : k === 'p' ? v : swap(v, f);
  }
  return o;
};
// 내용에 든 값의 수. 칸의 이름은 말이 아니다
const leaves = (c) => (c === undefined || c === null ? 1 : typeof c === 'object' ? Object.values(c).reduce((n, v) => n + leaves(v), 0) : 1);
// 말하는 데 드는 초. 한 초에 세 마디. 잠정. 입의 진행(3-run/clock)과 언제 대꾸를 기다릴지 세는 마음이 함께 쓴다
export const secs = (c) => Math.max(1, Math.ceil(leaves(c) / 3));
// 이만한 거리(m)의 사람에게 알아듣게 닿으려면 얼마나 크게 말해야 하나. 두 배 멀어지면 네 배로 여려진다
// 소리의 식은 듣는 법칙(sense/ears)과 말하는 마음이 함께 쓴다. 8m쯤에서 반이다. 1은 바로 곁의 외침
export const FADE = 60,
  /* 들리기는 하나 무슨 말인지는 모르는 세기의 끝 */ CLEAR = 0.05;
export const fade = (loud, d) => loud / (1 + (d * d) / FADE);
export const loudFor = (d) => Math.min(1, Math.max(0.08, 1.6 * CLEAR * (1 + (d * d) / FADE)));
