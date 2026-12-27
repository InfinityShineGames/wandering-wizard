// 말의 내용. 말하기는 하나이고 가진 것은 방향(to) · 크기(loud) · 내용(c)뿐이다. 내용은 사실이다
// 일어난 일과 상태는 그대로 적고, 마음은 { w, want | will | know | feel } 로 감싼다. 모르는 칸은 '?'
export const bid = (w, f) => ({ w, want: f }),
  nay = (w, f) => ({ w, want: f, not: 1 }),
  aye = (w, f) => ({ w, will: f }),
  ask = (w, f) => ({ w, want: { know: f } }),
  knows = (w, f, o) => ({ w, know: f, ...o }),
  feels = (w, v, f) => ({ w, feel: v, of: f });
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
const wish = (f, w) => {
  const { w: q, ...o } = f;
  return f.a === '묵음'
    ? { s: '재움', w, at: f.to }
    : f.a === '들어냄'
      ? { s: f.dead ? '꺼내기' : '들어줘', w: f.of, x: f.x }
      : f.a === '붙듦'
        ? { s: '붙들' }
        : f.a === '엶'
          ? { s: '문날', day: f.day }
          : f.a === '빔'
            ? { s: '문청', day: f.day }
            : f.a === '말'
              ? { a: '말', w: q, to: f.to, ...(({ tone, c }) => ({ tone, c }))(naming(f.c, f.src ?? w, f.to)) }
              : { ...o, w: q };
};
const told = (f, w) =>
  f?.s === undefined && f?.nm !== undefined
    ? f.x
      ? { x: f.x, name: 1, ...(f.nm === '?' ? { not: true } : {}) }
      : { s: '이름', w: f.w }
    : f?.cause !== undefined
      ? { ...f.of, because: 1, ...(f.cause === '?' ? { not: true } : { ...f.cause }) }
      : f?.w && f.at !== undefined && !f.a && !f.x && !f.s
        ? f.at === '?'
          ? { s: '못 봄', w: f.w, find: 1, not: true }
          : { s: '있는 데', w: f.w, at: f.at, t: f.t, find: 1 }
        : f?.taken
          ? { ...f, taken: undefined, miss2: 1, ...(f.w === '?' ? { w: undefined, not: true } : {}) }
          : f;
export function naming(c, w, to) {
  if (!c) return { tone: '알림', c };
  if (c.want?.know) {
    const f = c.want.know,
      h = hole(f);
    return {
      tone: '물음',
      c:
        h === 'at'
          ? f.w
            ? { w: f.w, at: '?', find: 1 }
            : f
          : h === 'w'
            ? { x: f.x, n: f.n, miss2: 1 }
            : h === 'how'
              ? f.a
                ? { ...f, how: undefined, ask: '까닭' }
                : { s: f.s, ask: 'why' }
              : h === 'nm'
                ? f.x
                  ? { x: f.x, what: 1 }
                  : { s: '누구', w: f.w }
                : h === 's'
                  ? { s: '어때', w: f.w }
                  : h === 'to'
                    ? { a: f.a, w: f.w, x: f.x }
                    : f.yn
                      ? { ...f, yn: undefined }
                      : f,
    };
  }
  if (c.want) {
    const f = c.want;
    if (!f.a)
      return {
        tone: f.of !== undefined ? '알림' : '달램',
        c: f.of !== undefined ? { s: '편히', who: f.of } : { s: f.s === '쉼' ? '피곤' : f.s === '나음' ? '앓음' : f.s, w: f.w },
      };
    if (c.not)
      return f.a === '엶'
        ? { tone: '부탁', c: { s: '문미룸' } }
        : f.a === '빔'
          ? { tone: '거절', c: { s: '문청싫', day: f.day } }
          : f.a === '묵음'
            ? { tone: '거절', c: { s: '묵음', at: f.to } }
            : { tone: '거절', c: { ...wish(f, to), ...(c.none ? { none: true } : {}) } };
    if (f.a === '옮김' && f.w === to && f.x && f.to === 'p' + to) return { tone: '승낙', c: f };
    return { tone: '부탁', c: f.a === '옮김' && f.w === w ? { ...f, w: to } : wish(f, w) };
  }
  if (c.will) {
    const f = c.will;
    if (f.a === '지음') return { tone: '알림', c: { s: f.s, w } };
    return {
      tone: '승낙',
      c:
        f.a === '묵음'
          ? { s: '묵음', at: f.to }
          : f.a === '엶'
            ? { s: '문날응', day: f.day }
            : f.a === '빔'
              ? { s: '문청응', day: f.day }
              : f.a === '붙듦'
                ? { s: '붙들마' }
                : wish(f, to),
    };
  }
  if (c.know) {
    const k = core(c);
    return {
      tone: '알림',
      c: { s: c.not ? (c.soft ? '설마' : '못믿음') : c.wont ? '그럴줄' : c.seen ? '봤어' : c.self ? '나야' : '알아', w: k?.w ?? to },
    };
  }
  if (c.feel !== undefined) {
    const f = c.of ?? {},
      v = c.feel;
    if (f.s === '용서') return { tone: v >= 0 ? '승낙' : '알림', c: { s: v >= 0 ? '괜찮음' : '아직', w } };
    if (Math.abs(v) < 1)
      return {
        tone: '알림',
        c: { s: v > 0 ? (f.a === '몸' ? '다행' : '다정') : c.again ? '또' : f.a === '몸' ? '딱함' : f.low ? '걱정' : '저런', w: f.w ?? to },
      };
    if (v > 0) return { tone: '고마움', c: f.a === '말' ? { s: f.c?.want ? '달램' : '알려줌', w: f.w } : f };
    const mine = f.w === w;
    if (f.a === '말') return { tone: mine ? '사과' : '나무람', c: { s: '너무함', w: mine ? w : f.w } };
    return { tone: mine && !f.not ? '사과' : '나무람', c: f };
  }
  return { tone: '알림', c: told(c, w) };
}
// 이름을 붙인 사건. 말이 아니면 그대로
export const named = (e) => (e?.a === '말' && e.tone === undefined ? { ...e, ...(e.to === '신' ? godly(e.c, e.w) : naming(e.c, e.w, e.to)) } : e);
const godly = (c, w) =>
  c.want
    ? { tone: '부탁', c: c.want.a === '내림' ? { x: c.want.x, ...(c.want.hold !== undefined ? { hold: c.want.hold } : {}) } : c.want }
    : { tone: c.feel > 0 ? '고마움' : '사과', c: c.of ?? c, w };
