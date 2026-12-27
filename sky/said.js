// 말의 내용. 말하기는 하나이고 가진 것은 방향(to) · 크기(loud) · 내용(c)뿐이다. 내용은 사실이다
// 일어난 일과 상태는 그대로 적고, 마음은 { w, want | will | know | feel } 로 감싼다. 모르는 칸은 '?'
export const bid = (w, f) => ({ w, want: f }),
  nay = (w, f) => ({ w, want: f, not: 1 }),
  aye = (w, f) => ({ w, will: f }),
  ask = (w, f) => ({ w, want: { know: f } }),
  knows = (w, f, o) => ({ w, know: f, ...o }),
  feels = (w, v, f) => ({ w, feel: v, of: f });
// 물건이 손에 드는 일과 손을 떠나는 일. 집기는 손으로 잇는 것이고, 건네기는 네 손에 대고 놓는 것이다
export const TAKE = '잇기',
  HAND = '끊기';
// 껍질을 벗긴 사실
export const core = (c) => (c?.want ? core(c.want) : c?.will ? core(c.will) : c?.know ? core(c.know) : c?.feel !== undefined ? core(c.of) : c);
export const isAsk = (c) => !!c?.want?.know,
  hole = (f) => Object.keys(f ?? {}).find((k) => f[k] === '?');
// 무엇에 대한 마음인가: 처음 보는 결의 말인지 셀 때만 쓴다
export const head = (c) =>
  c?.want ? (c.not ? 'nay' : c.want.know ? 'ask' : 'want') : c?.will ? 'will' : c?.know ? 'know' : c?.feel !== undefined ? 'feel' : '';
// 이 말이 듣는 사람의 마음에 얹는 무게: 나를 위한 바람은 가볍게 하고, 내 일이 싫다는 말은 무겁게 한다
export const weighs = (c, w, to) => {
  if (c?.want) return c.not ? -6 : !c.want.know && !c.want.a && c.want.w === to ? 8 : 0;
  if (c?.feel === undefined) return 0;
  const who = c.of?.w;
  return c.feel > 0 ? 6 * c.feel : who === w ? 10 : who === to || c.of?.to === to || c.of?.a ? 14 * c.feel : 0;
};

// ---- 이름은 나중에 붙인다. 글로 옮기는 쪽(voice · labels · scenes · 시험)만 부른다. 엔진 파일이 부르면 시험이 떨어진다
// 바라는 일(f)을 누가(me) 누구에게(to) 말했나
const wish = (f, me, to) => {
  const { w: q, ...o } = f;
  if (f.a === '묵음') return { s: '재움', w: me, at: f.to };
  if (f.a === '들어냄') return { s: f.dead ? '꺼내기' : '들어줘', w: f.of, x: f.x };
  if (f.a === '붙듦') return { s: '붙들' };
  if (f.a === '엶') return { s: '문날', day: f.day };
  if (f.a === '빔') return { s: '문청', day: f.day };
  if (f.a === '이동' && f.to === '문') return { s: '돌아가' };
  if (f.a === '이동' && f.to === 'p' + me) return { s: '뒤로' };
  if (f.a === '말') {
    const n = naming(f.c, f.src ?? me, f.to);
    return { a: '말', w: q, to: f.to, tone: n.tone, c: n.c };
  }
  return { ...o, w: q };
};
const told = (f) => {
  if (!f) return f;
  if (f.lore) return { know: f.lore };
  if (f.nm !== undefined) return f.x ? { x: f.x, name: 1, ...(f.nm === '?' ? { not: true } : {}) } : { s: '이름', w: f.w };
  if (f.cause !== undefined) return { ...f.of, because: 1, ...(f.cause === '?' ? { not: true } : { ...f.cause }) };
  if (f.w && f.at !== undefined && !f.a && !f.x && !f.s)
    return f.at === '?' ? { s: '못 봄', w: f.w, find: 1, not: true } : { s: '있는 데', w: f.w, at: f.at, t: f.t, find: 1 };
  if (f.ans) return { ...f, miss2: 1 };
  return f;
};
const asked = (f, me) => {
  const h = hole(f);
  if (h === 'pic') return { s: '어떻게지음', w: f.w, at: f.at };
  if (h === 'at') return f.w ? { w: f.w, at: '?', find: 1 } : f;
  if (h === 'w') return { x: f.x, n: f.n, miss2: 1 };
  if (h === 'how') return f.a ? { ...f, how: undefined, ask: '까닭' } : { s: f.s, ask: 'why' };
  if (h === 'nm') return f.x ? { x: f.x, what: 1 } : { s: '누구', w: f.w };
  if (h === 's') return { s: '어때', w: f.w };
  if (h === 'to') return { a: f.a, w: f.w, x: f.x };
  return f.yn ? { ...f, yn: undefined } : f;
};
// 말 하나의 이름: 어조와 그 밑에 놓일 내용. 두 낱말 모두 내용에서 끌어낸다
export function naming(c, w, to, re) {
  if (!c) return { tone: '알림', c };
  const me = (c.want || c.will || c.know || c.feel !== undefined) && c.w ? c.w : w;
  if (c.want?.know) return { tone: '물음', c: asked(c.want.know, me) };
  if (c.want) {
    const f = c.want;
    if (!f.a) {
      if (f.of !== undefined) return { tone: '알림', c: { s: '편히', who: f.of } };
      return { tone: '달램', c: { s: { 쉬기: '피곤', 나음: '앓음', 버팀: '버텨' }[f.s] ?? f.s, w: f.w } };
    }
    if (c.not) {
      if (f.a === '엶') return { tone: '부탁', c: { s: '문미룸' } };
      if (f.a === '빔') return { tone: '거절', c: { s: '문청싫', day: f.day } };
      if (f.a === '묵음') return { tone: '거절', c: { s: '묵음', at: f.to } };
      return { tone: '거절', c: { ...wish(f, to, me), ...(c.none ? { none: true } : {}) } };
    }
    if (f.a === TAKE && f.w === to && re !== undefined) return { tone: '승낙', c: f }; // 그대가 가져가기를 바란다. 묻지 않았는데 하면 함께 들어 달라는 말이다
    return { tone: '부탁', c: wish(f, me, to) };
  }
  if (c.will) {
    const f = c.will;
    if (f.pic) return { tone: '알림', c: { s: '이렇게지음', w: me, at: f.at, pic: f.pic } };
    if (f.a === '지음') return { tone: '알림', c: { s: { '물이 듦': '파야겠어', '새 자리': '함께짓자' }[f.also] ?? '나도막힘', w: me } };
    if (f.a === '묵음') return { tone: '승낙', c: { s: '묵음', at: f.to } };
    if (f.a === '엶') return { tone: '승낙', c: { s: '문날응', day: f.day } };
    if (f.a === '빔') return { tone: '승낙', c: { s: '문청응', day: f.day } };
    if (f.a === '붙듦') return { tone: '승낙', c: { s: '붙들마' } };
    /* 부탁받지 않았는데 하겠다고 하면 제 할 일을 말하는 것이다. 가져갈 데를 물은 답도 그렇다 */ if (re === undefined || (f.a === HAND && f.to !== 'p' + to))
      return { tone: '알림', c: { ...f, will: true } };
    return { tone: '승낙', c: wish(f, to, me) };
  }
  if (c.know) {
    const k = core(c);
    return { tone: '알림', c: { s: c.not ? (c.soft ? '설마' : '못믿음') : c.wont ? '그럴줄' : c.seen ? '봤어' : c.self ? '나야' : '알아', w: k?.w ?? to } };
  }
  if (c.feel !== undefined) {
    const f = c.of ?? {},
      v = c.feel,
      mine = f.w === me;
    if (f.s === '용서') return { tone: v >= 0 ? '승낙' : '알림', c: { s: v >= 0 ? '괜찮음' : '아직', w: me } };
    if (f.whole) return { tone: '알림', c: { s: v > 0 ? '고움' : '미움', w: f.w } };
    if (Math.abs(v) < 1)
      return { tone: '알림', c: { s: v > 0 ? (f.a === '몸' ? '다행' : '다정') : c.again ? '또' : f.a === '몸' ? '딱함' : f.low ? '걱정' : '저런', w: f.w ?? to } };
    if (v > 0) return { tone: '고마움', c: f.a === '말' ? { s: f.c?.want ? '달램' : '알려줌', w: f.w } : f.s === '풀림' ? { s: '고마워' } : f.a === '붙듦' ? { s: '붙든덕' } : f };
    if (f.a === '말') return { tone: mine ? '사과' : '나무람', c: { s: '너무함', w: mine ? me : f.w } };
    if (f.w && f.w !== to && !mine) return { tone: '알림', c: f }; // 남이 한 일을 이야기한다
    if (f.a === '물길' && f.not) return { tone: '알림', c: { s: '물은아래로', w: me } };
    return { tone: mine && !f.not ? '사과' : '나무람', c: f };
  }
  if (c.a === '물길' && c.not) return { tone: '알림', c: { s: '물은아래로', w: me } };
  return { tone: '알림', c: told(c) };
}
// 이름을 붙인 사건. 말이 아니면 그대로
export const named = (e) => (e?.a === '말' && e.tone === undefined ? { ...e, ...(e.to === '신' ? godly(e.c) : naming(e.c, e.w, e.to, e.re)) } : e);
const godly = (c) => {
  const f = c?.want;
  if (!f) return { tone: c?.feel > 0 ? '고마움' : '사과', c: c?.of ?? c };
  return { tone: '부탁', c: f.a === '내림' ? { x: f.x, ...(f.hold !== undefined ? { hold: f.hold } : {}) } : f };
};
