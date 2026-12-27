// 살아 있는 마을이라면 백 일 동안 보여야 할 장면. 엔진보다 먼저 적었고, 엔진은 이 파일을 모른다.
// 판별식은 일어난 일의 기록만 본다. 기록 한 줄:
//   t 분 · w 누가 · a 행위(이동 옮김 바꿈 쉼 깸 닿음 말 몸 날) · g [허기,목마름,피로] · at 자리 · seen 본 사람
//   옮김: x n from to own(임자) ok(허락) re(답한 부탁) debt(빚을 갚음)  · 곳: p3 손, m3 입, h2 집 곳간, s:이름 자리, 사람을 옮기면 x='p3'
//   바꿈: p 하는 일, out n ok(됐나) sk(솜씨) by[거든 사람]   · 쉼: pose(눕기 앉기) bed(제 잠자리) n(분)   · 깸: slept(분)
//   닿음: to how(0~5)  · 말: to tone c(내용) src(누구에게 들었나) hop(몇 사람을 거쳤나) true(사실인가) re(답한 말)
//   이동: to with(함께) away(피하는 것) after(쫓는 사람)   · 몸: s(쓰러짐 나음)   · 날: s(맑음 안개 비 바람) water(저수조 비율)
export const H = (t) => (t / 60) % 24,
  DAY = (t) => Math.floor(t / 1440);
const night = (t) => H(t) >= 21 || H(t) < 5,
  id = (r) => +String(r).slice(1),
  isP = (r) => /^p\d/.test(r),
  isM = (r) => /^m\d/.test(r),
  FOOD = ['빵', '죽', '채소', '열매'],
  food = (x) => FOOD.includes(x),
  eat = (e) => e.a === '옮김' && e.to === 'm' + e.w && food(e.x),
  drink = (e) => e.a === '옮김' && e.to === 'm' + e.w && e.x === '물';
const same = (a, b) => a && b && a.a === b.a && a.w === b.w && a.x === b.x && a.to === b.to;
// 되돌아보기: L 기록, i 지금 줄, m 몇 분 전까지, f 조건
const back = (L, i, m, f) => {
  for (let j = i - 1; j >= 0 && L[i].t - L[j].t <= m; j--) if (f(L[j])) return L[j];
  return null;
};
const count = (L, i, m, f) => {
  let n = 0;
  for (let j = i; j >= 0 && L[i].t - L[j].t <= m; j--) if (f(L[j])) n++;
  return n;
};
const who = (L, i, m, f) => {
  const s = new Set();
  for (let j = i; j >= 0 && L[i].t - L[j].t <= m; j--) if (f(L[j])) s.add(L[j].w);
  return s;
};
const S = (group, key, title, text, test) => ({ group, key, title, text, test });
// test(L, i, V): L[i]에서 장면이 끝나는가. V: 사람(home 집, age 나이, kin 식구)
// 놓인 것이 받쳐지지 않아 생기는 일. 어느 땅에서나 같다
const broke = (c) => c?.a === '떨어짐' && !c.not && (c.how === '깨짐' || c.wrong);
export const LAID = [
  S('놓인 것', 'slip', '지친 손에서 빗나간다', '하루 끝에 놓으려던 것이 가장자리에 걸렸다가 떨어진다.', (L, i) => {
    const e = L[i];
    return e.a === '떨어짐' && !!e.w && ['손', '구름', '깨짐'].includes(e.how) && (e.g?.[2] ?? 0) > 60;
  }),
  S(
    '놓인 것',
    'knock',
    '곁의 것까지 밀려 떨어진다',
    '하나를 놓다가 옆에 있던 것을 건드렸다.',
    (L, i) => L[i].a === '떨어짐' && !!L[i].w && L[i].how === '밀림',
  ),
  S('놓인 것', 'tidy', '남이 떨어뜨린 것을 주워 놓는다', '떨어뜨린 사람은 가고 없다. 지나던 사람이 주워 제자리에 올린다.', (L, i) => {
    const e = L[i],
      q = e.a === '옮김' && back(L, i, 30, (k) => k.a === '옮김' && k.fell && k.w === e.w && k.x === e.x && k.from === e.to);
    return !!q && !!back(L, i, 1500, (k) => k.a === '떨어짐' && k.x === e.x && k.to === e.to && k.w && k.w !== e.w);
  }),
  S(
    '놓인 것',
    'shards',
    '깨진 것만 남아 있다',
    '들어와 보니 바닥에 조각뿐이다. 누가 그랬는지는 짐작할 수밖에 없다.',
    (L, i) => L[i].a === '앎' && L[i].how === '깨진 것을 봄',
  ),
  S(
    '놓인 것',
    'accuse',
    '깨뜨리지 않은 사람을 나무란다',
    '요즈음 거기 있던 사람, 전에도 떨어뜨리던 사람을 먼저 떠올린다.',
    (L, i) => L[i].a === '말' && L[i].tone === '나무람' && broke(L[i].c) && L[i].c.w === L[i].to && L[i].true === false,
  ),
  S('놓인 것', 'ownup', '깨뜨린 사람이 먼저 말한다', '본 사람이 없는데도 임자를 찾아가 말한다.', (L, i) => {
    const e = L[i];
    return (
      e.a === '말' &&
      e.tone === '사과' &&
      broke(e.c) &&
      !e.c.wrong &&
      e.c.w === e.w &&
      e.re === undefined &&
      !back(L, i, 3000, (q) => q.a === '말' && q.tone === '나무람' && q.to === e.w && q.c?.a === '떨어짐')
    );
  }),
  S(
    '놓인 것',
    'amends',
    '엉뚱하게 의심한 것을 사과한다',
    '깬 사람이 스스로 말하자, 나무랐던 사람에게 가서 미안하다고 한다.',
    (L, i) => L[i].a === '말' && L[i].tone === '사과' && !!L[i].c?.wrong,
  ),
];
export const SCENES = [
  S(
    '몸',
    'dawnwater',
    '일어나 물부터 마신다',
    '밤새 자고 일어난 사람이 무엇보다 먼저 물을 마신다.',
    (L, i) =>
      drink(L[i]) && !!back(L, i, 45, (e) => e.w === L[i].w && e.a === '깸' && e.slept >= 240) && !back(L, i, 45, (e) => eat(e) && e.w === L[i].w),
  ),
  S(
    '몸',
    'fieldmeal',
    '일하던 자리에서 먹는다',
    '들에서 일하다 배가 고파, 지니고 온 것을 그 자리에서 꺼내 먹는다.',
    (L, i) =>
      eat(L[i]) && L[i].from === 'p' + L[i].w && L[i].g[0] >= 50 && !!back(L, i, 90, (e) => e.w === L[i].w && e.a === '바꿈' && e.at === L[i].at),
  ),
  S(
    '몸',
    'midnightmeal',
    '배가 고파 밤중에 일어난다',
    '자다가 배가 고파 깨어 무언가를 먹는다.',
    (L, i) => eat(L[i]) && night(L[i].t) && L[i].g[0] >= 55 && !!back(L, i, 40, (e) => e.w === L[i].w && e.a === '깸'),
  ),
  S(
    '몸',
    'midnightwater',
    '목이 말라 깼다가 다시 잔다',
    '밤에 물을 마시고 도로 눕는다.',
    (L, i) =>
      L[i].a === '쉼' &&
      L[i].pose === '눕기' &&
      night(L[i].t) &&
      !!back(L, i, 60, (e) => e.w === L[i].w && drink(e)) &&
      !!back(L, i, 90, (e) => e.w === L[i].w && e.a === '깸'),
  ),
  S(
    '몸',
    'roadsleep',
    '집까지 가지 못하고 잠든다',
    '너무 지친 사람이 제 잠자리가 아닌 곳에 눕는다.',
    (L, i) => L[i].a === '쉼' && L[i].pose === '눕기' && !L[i].bed && L[i].g[2] >= 80,
  ),
  S(
    '몸',
    'noonrest',
    '한낮에 앉아 쉰다',
    '일하던 사람이 낮에 앉아 숨을 돌린다.',
    (L, i) =>
      L[i].a === '쉼' && L[i].pose === '앉기' && H(L[i].t) >= 11 && H(L[i].t) < 16 && !!back(L, i, 150, (e) => e.w === L[i].w && e.a === '바꿈'),
  ),
  S(
    '몸',
    'carried',
    '쓰러진 사람을 업어 옮긴다',
    '누군가 쓰러지고, 본 사람이 업어 나른다.',
    (L, i) => L[i].a === '옮김' && isP(L[i].x) && !!back(L, i, 720, (e) => e.a === '몸' && e.s === '쓰러짐' && 'p' + e.w === L[i].x),
  ),
  S(
    '몸',
    'spoonfeed',
    '앓는 사람에게 먹여 준다',
    '제 손으로 먹지 못하는 사람의 입에 물이나 음식을 넣어 준다.',
    (L, i) => L[i].a === '옮김' && isM(L[i].to) && id(L[i].to) !== L[i].w,
  ),

  S('이웃', 'childfirst', '저도 배고프면서 아이부터 먹인다', '배고픈 어른이 먹기 전에 식구인 아이에게 먼저 준다.', (L, i, V) => {
    const e = L[i];
    if (e.a !== '옮김' || !food(e.x) || !(isP(e.to) || isM(e.to)) || id(e.to) === e.w) return false;
    const c = V[id(e.to)];
    return c.age < 14 && V[e.w].age >= 16 && c.home === V[e.w].home && e.g[0] >= 45 && !back(L, i, 120, (q) => q.w === e.w && eat(q));
  }),
  S(
    '이웃',
    'table',
    '식구가 함께 먹는다',
    '한집 사람 셋이 집에서 거의 같은 때에 먹는다.',
    (L, i, V) =>
      eat(L[i]) && L[i].at === 'h' + V[L[i].w].home && who(L, i, 25, (e) => eat(e) && e.at === L[i].at && V[e.w].home === V[L[i].w].home).size >= 3,
  ),
  S(
    '이웃',
    'borrow',
    '이웃에게 꾼다',
    '없는 것을 이웃에게 부탁하고, 이웃이 내준다.',
    (L, i, V) => L[i].a === '옮김' && isP(L[i].to) && L[i].re !== undefined && V[id(L[i].to)].home !== V[L[i].w].home,
  ),
  S('이웃', 'repay', '며칠 뒤 갚는다', '꾼 사람이 하루가 넘게 지난 뒤 되갚는다.', (L, i) => L[i].a === '옮김' && !!L[i].debt && L[i].debt >= 1440),
  S('이웃', 'nextdoor', '거절당하고 다음 집으로 간다', '한 사람에게 거절당한 부탁을 다른 사람에게 한다.', (L, i) => {
    const e = L[i];
    if (e.a !== '말' || e.tone !== '부탁') return false;
    const r = back(L, i, 240, (q) => q.a === '말' && q.tone === '거절' && q.to === e.w && q.w !== e.to);
    return !!r && r.c?.x === e.c?.x && !!e.c?.x;
  }),
  S('이웃', 'grudge', '전에 거절한 사람을 거절한다', '나를 거절했던 사람이 부탁하러 오자 거절한다.', (L, i) => {
    const e = L[i];
    return e.a === '말' && e.tone === '거절' && !!back(L, i, 43200, (q) => q.a === '말' && q.tone === '거절' && q.w === e.to && q.to === e.w);
  }),
  S('이웃', 'unasked', '시키지 않았는데 가져다준다', '배고파 보이거나 앓는 이웃에게 부탁 없이 먹을 것을 건넨다.', (L, i, V) => {
    const e = L[i];
    return (
      e.a === '옮김' &&
      (food(e.x) || e.x === '물') &&
      (isP(e.to) || isM(e.to)) &&
      id(e.to) !== e.w &&
      e.re === undefined &&
      !e.debt &&
      V[id(e.to)].home !== V[e.w].home
    );
  }),
  S('이웃', 'barter', '맞바꾼다', '두 사람이 서로 다른 물건을 주고받는다.', (L, i) => {
    const e = L[i];
    return (
      e.a === '옮김' && isP(e.to) && isP(e.from) && !!back(L, i, 30, (q) => q.a === '옮김' && q.w === id(e.to) && q.to === 'p' + e.w && q.x !== e.x)
    );
  }),
  S(
    '이웃',
    'lend',
    '남의 일을 거든다',
    '다른 집 사람의 일을 함께 한다.',
    (L, i, V) => L[i].a === '바꿈' && (L[i].by ?? []).some((q) => V[q].home !== V[L[i].w].home),
  ),
  S(
    '이웃',
    'thanks',
    '고맙다고 한다',
    '받은 것을 떠올리며 고맙다고 말한다.',
    (L, i) => L[i].a === '말' && L[i].tone === '고마움' && L[i].to !== '신',
  ),
  S('이웃', 'quarrel', '말다툼이 된다', '나무라는 말에 나무라는 말로 받는다.', (L, i) => {
    const e = L[i];
    return e.a === '말' && e.tone === '나무람' && !!back(L, i, 12, (q) => q.a === '말' && q.tone === '나무람' && q.w === e.to && q.to === e.w);
  }),
  S(
    '이웃',
    'blow',
    '참지 못하고 밀친다',
    '다툼 끝에 손이 나간다.',
    (L, i) =>
      L[i].a === '닿음' &&
      L[i].how >= 3 &&
      isP(L[i].to) &&
      !!back(
        L,
        i,
        1440,
        (q) => q.a === '말' && q.tone === '나무람' && ((q.w === L[i].w && q.to === id(L[i].to)) || (q.to === L[i].w && q.w === id(L[i].to))),
      ),
  ),
  S(
    '이웃',
    'sorry',
    '사과하러 간다',
    '다투거나 잘못한 뒤에 찾아가 미안하다고 한다.',
    (L, i) => L[i].a === '말' && L[i].tone === '사과' && L[i].to !== '신',
  ),
  S(
    '이웃',
    'embrace',
    '말없이 안아 준다',
    '힘든 일을 겪은 사람을 안아 준다.',
    (L, i) =>
      L[i].a === '닿음' &&
      L[i].how === 1 &&
      isP(L[i].to) &&
      !!back(
        L,
        i,
        1440,
        (q) =>
          (q.a === '몸' && q.s === '쓰러짐' && q.w === id(L[i].to)) ||
          (q.a === '말' && q.tone === '나무람' && q.to === id(L[i].to)) ||
          (q.a === '닿음' && q.how >= 3 && q.to === L[i].to),
      ),
  ),
  S(
    '이웃',
    'avoid',
    '마주치지 않으려고 피한다',
    '사이가 틀어진 사람이 보이자 자리를 옮긴다.',
    (L, i) =>
      L[i].a === '이동' &&
      isP(L[i].away) &&
      !!back(
        L,
        i,
        14400,
        (q) =>
          ((q.a === '말' && ['나무람', '거절'].includes(q.tone)) || (q.a === '닿음' && q.how >= 3)) &&
          'p' + q.w === L[i].away &&
          (q.to === L[i].w || q.to === 'p' + L[i].w),
      ),
  ),

  S(
    '말',
    'rumor',
    '소문이 세 사람을 거친다',
    '한 사람이 본 일이 입에서 입으로 세 번 옮겨진다.',
    (L, i) => L[i].a === '말' && L[i].hop >= 2 && L[i].tone === '알림',
  ),
  S(
    '말',
    'twisted',
    '틀린 소문이 돈다',
    '사실과 다른 이야기를 들은 대로 옮긴다.',
    (L, i) => L[i].a === '말' && L[i].src !== undefined && L[i].true === false,
  ),
  S(
    '말',
    'liar',
    '거짓말로 둘러댄다',
    '제가 한 일을 추궁받고 아니라고 한다.',
    (L, i) =>
      L[i].a === '말' &&
      L[i].true === false &&
      L[i].src === undefined &&
      !!back(L, i, 12, (q) => q.a === '말' && q.to === L[i].w && ['나무람', '물음'].includes(q.tone)),
  ),
  S('말', 'caught', '훔친 사람이 추궁받는다', '정말로 가져간 사람이 나무람을 듣는다.', (L, i) => {
    const e = L[i];
    return e.a === '말' && e.tone === '나무람' && !!back(L, i, 14400, (q) => q.a === '옮김' && q.w === e.to && !q.ok && q.own);
  }),
  S(
    '말',
    'wronged',
    '엉뚱한 사람이 의심받는다',
    '하지 않은 일로 나무람을 듣는다.',
    (L, i) => L[i].a === '말' && L[i].tone === '나무람' && L[i].c?.w === L[i].to && L[i].true === false,
  ),
  S('말', 'askway', '어디 있는지 묻고 그리로 간다', '필요한 것이 어디 있는지 몰라 묻고, 들은 곳으로 간다.', (L, i) => {
    const e = L[i];
    if (e.a !== '이동') return false;
    const r = back(L, i, 30, (q) => q.a === '말' && q.tone === '알림' && q.to === e.w && q.re !== undefined && q.c?.at === e.to);
    return !!r && !!back(L, i, 40, (q) => q.a === '말' && q.tone === '물음' && q.w === e.w && q.to === r.w);
  }),
  S('말', 'visit', '앓는다는 말을 듣고 찾아간다', '직접 보지 못한 일을 전해 듣고 그 사람에게 간다.', (L, i) => {
    const e = L[i];
    if (e.a !== '옮김' && e.a !== '말' && e.a !== '닿음') return false;
    const q = e.a === '말' ? e.to : id(e.to);
    if (!(q > 0) || q === e.w) return false;
    const r = back(L, i, 720, (k) => k.a === '말' && k.to === e.w && k.w !== q && k.c?.w === q && ['쓰러짐', '앓음'].includes(k.c?.s));
    return !!r && !back(L, i, 2880, (k) => k.a === '몸' && k.w === q && k.seen?.includes(e.w));
  }),
  S('말', 'relay', '말을 전해 달라고 한다', '누구에게 이 말을 전해 달라고 부탁하고, 그 말이 실제로 전해진다.', (L, i) => {
    const e = L[i];
    return (
      e.a === '말' &&
      !!back(L, i, 2880, (q) => q.a === '말' && q.to === e.w && q.tone === '부탁' && q.c?.a === '말' && q.c.to === e.to && same(q.c.c, e.c))
    );
  }),
  S(
    '말',
    'oldtale',
    '오래된 일을 이야기한다',
    '열흘도 더 지난 일을 다시 꺼낸다.',
    (L, i) => L[i].a === '말' && L[i].c?.t !== undefined && L[i].t - L[i].c.t > 14400,
  ),
  S('말', 'smalltalk', '별일 없는 이야기를 나눈다', '부탁도 소식도 아닌 말을 세 번 넘게 주고받는다.', (L, i) => {
    const e = L[i],
      f = (q) =>
        q.a === '말' && ((q.w === e.w && q.to === e.to) || (q.w === e.to && q.to === e.w)) && !['부탁', '거절', '승낙', '나무람'].includes(q.tone);
    return e.a === '말' && f(e) && count(L, i, 25, f) >= 4;
  }),

  S(
    '신앙',
    'dawnbell',
    '종소리에 모여 기도한다',
    '누군가 종을 치고, 한 시간 안에 다섯이 기도한다.',
    (L, i) =>
      L[i].a === '말' &&
      L[i].to === '신' &&
      !!back(L, i, 60, (q) => q.a === '닿음' && q.to === 's:종') &&
      who(L, i, 60, (q) => q.a === '말' && q.to === '신').size >= 5,
  ),
  S('신앙', 'rainprayer', '비를 빌고, 비가 오자 감사한다', '비를 청했던 사람이 비가 온 뒤 감사 기도를 한다.', (L, i) => {
    const e = L[i];
    if (e.a !== '말' || e.to !== '신' || e.tone !== '고마움' || e.c?.s !== '비') return false;
    const r = back(L, i, 2880, (q) => q.a === '날' && q.s === '비');
    return !!r && !!back(L, i, 14400, (q) => q.a === '말' && q.w === e.w && q.to === '신' && q.tone === '부탁' && q.c?.s === '비');
  }),
  S(
    '신앙',
    'hungryoffering',
    '배고프면서도 바친다',
    '제 배가 고픈데도 먹을 것을 제단에 올린다.',
    (L, i) => L[i].a === '옮김' && L[i].to === 's:제단' && food(L[i].x) && L[i].g[0] >= 45,
  ),
  S('신앙', 'alms', '제단의 것을 굶는 사람에게 나눈다', '바친 음식이 배고픈 사람에게 간다.', (L, i) => {
    const e = L[i];
    return (
      e.a === '옮김' &&
      food(e.x) &&
      (isP(e.to) || isM(e.to)) &&
      id(e.to) !== e.w &&
      !!back(L, i, 240, (q) => q.a === '옮김' && q.w === e.w && q.from === 's:제단' && q.x === e.x)
    );
  }),
  S(
    '신앙',
    'prayfor',
    '남을 위해 기도한다',
    '제 일이 아니라 앓거나 굶는 사람의 일을 빈다.',
    (L, i) => L[i].a === '말' && L[i].to === '신' && L[i].tone === '부탁' && L[i].c?.w !== undefined && L[i].c.w !== L[i].w,
  ),
  S(
    '신앙',
    'grave',
    '무덤에 꽃을 놓는다',
    '죽은 가족을 떠올리고 꽃을 가져간다.',
    (L, i) => L[i].a === '옮김' && L[i].x === '꽃' && L[i].to === 's:무덤',
  ),
  S(
    '신앙',
    'confess',
    '훔친 일을 뉘우친다',
    '남몰래 가져간 사람이 제단 앞에서 제가 한 일을 말한다.',
    (L, i) => L[i].a === '말' && L[i].to === '신' && L[i].tone === '사과' && L[i].c?.w === L[i].w,
  ),

  S('살림', 'drought', '가물어 물이 모자란다', '저수조가 바닥나 가고, 물 때문에 부탁하거나 다투거나 빈다.', (L, i) => {
    const e = L[i];
    if (e.a !== '말' || !(e.c?.x === '물' || e.c?.s === '비')) return false;
    const d = back(L, i, 2880, (q) => q.a === '날');
    return !!d && d.water < 0.25;
  }),
  S('살림', 'threehands', '빵 하나가 세 사람의 손을 거친다', '거둔 사람, 빻은 사람, 구운 사람이 모두 다르다.', (L, i) => {
    const e = L[i];
    if (e.a !== '바꿈' || e.out !== '빵' || !e.ok) return false;
    const m = e.made ?? [];
    return new Set([e.w, ...m]).size >= 3;
  }),
  S(
    '살림',
    'earlybread',
    '남들이 자는 새벽에 굽는다',
    '해 뜨기 전에 화덕에 불을 넣는다.',
    (L, i) => L[i].a === '바꿈' && L[i].out === '빵' && H(L[i].t) >= 3 && H(L[i].t) < 6.5,
  ),
  S(
    '살림',
    'nightthief',
    '밤에 몰래 가져간다',
    '아무도 보지 않는 밤에 남의 것을 가져간다.',
    (L, i) => L[i].a === '옮김' && L[i].own && !L[i].ok && night(L[i].t) && !(L[i].seen ?? []).length,
  ),
  S('살림', 'trade', '늘 그 일을 하는 사람이 생긴다', '한 달에 스무 날 넘게 같은 일을 하는 사람이 있다. 직업은 정해 준 적이 없다.', (L, i) => {
    const e = L[i];
    if (e.a !== '바꿈' || DAY(e.t) < 25 || i % 7) return false;
    const s = new Set();
    for (let j = i; j >= 0 && e.t - L[j].t <= 43200; j--) if (L[j].a === '바꿈' && L[j].w === e.w && L[j].p === e.p) s.add(DAY(L[j].t));
    return s.size >= 20;
  }),
  S(
    '살림',
    'foresight',
    '배부를 때 내일을 챙긴다',
    '지금 배고프지 않은데도 먹을거리를 곳간에 넣는다.',
    (L, i, V) => L[i].a === '옮김' && L[i].to === 'h' + V[L[i].w].home && ['밀', '가루', '빵', '채소', '열매'].includes(L[i].x) && L[i].g[0] < 35,
  ),

  S(
    '밤과 날씨',
    'lamps',
    '해 질 녘 등을 켠다',
    '어두워지자 누군가 길의 등에 불을 넣는다.',
    (L, i) => L[i].a === '바꿈' && L[i].out === '등불' && H(L[i].t) >= 17 && H(L[i].t) < 23,
  ),
  S(
    '밤과 날씨',
    'shelter',
    '비를 피해 뛰어든다',
    '비가 오자 밖에 있던 사람 셋이 지붕 아래로 간다.',
    (L, i) => L[i].a === '이동' && L[i].away === '비' && who(L, i, 20, (q) => q.a === '이동' && q.away === '비').size >= 3,
  ),
  S('밤과 날씨', 'sunset', '해넘이를 함께 본다', '두 사람이 난간에 나란히 앉아 해가 지는 것을 본다.', (L, i) => {
    const f = (q) => q.a === '쉼' && q.at === 's:난간' && H(q.t) >= 16.5 && H(q.t) < 20;
    return f(L[i]) && who(L, i, 40, f).size >= 2;
  }),
  S('밤과 날씨', 'tag', '아이들이 쫓고 쫓긴다', '손이 닿으면 달아나고, 달아난 아이를 다시 쫓는다.', (L, i, V) => {
    const e = L[i],
      f = (q) => q.a === '닿음' && q.how === 0 && isP(q.to) && V[q.w].age < 14 && V[id(q.to)].age < 14;
    if (!f(e)) return false;
    return (
      count(L, i, 25, (q) => f(q) && [q.w, id(q.to)].includes(e.w)) >= 4 && !!back(L, i, 25, (q) => f(q) && q.w === id(e.to) && id(q.to) === e.w)
    );
  }),
  S('밤과 날씨', 'together', '나란히 걸어 돌아온다', '두 사람이 함께 길을 간다.', (L, i) => L[i].a === '이동' && L[i].with !== undefined),

  S('배움', 'spoiled', '망치고, 다시 해서 해낸다', '처음에는 태우거나 엎지르고, 며칠 뒤 같은 일을 해낸다.', (L, i) => {
    const e = L[i];
    return (
      e.a === '바꿈' && e.ok && !!back(L, i, 43200, (q) => q.a === '바꿈' && q.w === e.w && q.p === e.p && !q.ok && e.t - q.t > 720 && q.sk < e.sk)
    );
  }),
  S(
    '뜻',
    'pact',
    '문을 언제 열지 서로 묻는다',
    '재의 대공을 쫓는 사람들이 언제 문을 열지 서로에게 묻는다.',
    (L, i) => L[i].a === '말' && L[i].tone === '승낙' && L[i].c?.s === '문날응',
  ),
  S(
    '뜻',
    'doorday',
    '제단에서 문을 연다',
    '여럿이 함께 빌어 재의 대공에게 가는 문이 열린다.',
    (L, i) => L[i].a === '문' && L[i].s === '들어감' && !back(L, i, 200, (q) => q.a === '문' && q.s === '들어감'),
  ),
  S('배움', 'watchlearn', '보고 배운 일을 처음 해 본다', '남이 하는 것을 본 사람이 그 일을 처음으로 한다.', (L, i) => {
    const e = L[i];
    return (
      e.a === '바꿈' &&
      DAY(e.t) >= 3 &&
      !back(L, i, 1e9, (q) => q.a === '바꿈' && q.w === e.w && q.p === e.p) &&
      !!back(L, i, 14400, (q) => q.a === '바꿈' && q.p === e.p && (q.seen ?? []).includes(e.w))
    );
  }),
  S(
    '배움',
    'childhelps',
    '아이가 어른 곁에서 거든다',
    '아이가 식구의 일을 함께 한다.',
    (L, i, V) => L[i].a === '바꿈' && (L[i].by ?? []).some((q) => V[q].age < 14),
  ),
  ...LAID,
];
export const GROUPS = [...new Set(SCENES.map((s) => s.group))];
