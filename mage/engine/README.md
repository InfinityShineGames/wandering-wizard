# engine: 모듈 사이의 약속

구조와 까닭은 `../docs/DESIGN.md`(판 5)에 있다. 여기에는 여러 사람이 나눠 지을 때 서로 맞아야 하는 **값의 모양과 함수**만 적는다. 둘이 어긋나면 DESIGN이 맞고 여기를 고친다.

## 1. 지키는 것

- 폴더 `숫자-이름`은 아래 숫자만 부른다. 같은 숫자끼리는 부르지 않는다. 옛 엔진 `../sky`는 아무것도 부르지 않는다. 식과 수치는 옮겨 적는다. 단 **구조를 옮기지 않는다**: 옛 함수가 세계를 통째로 읽던 것, 법칙이 마음을 읽던 것, 마음이 참을 읽던 것은 새 틀에 맞춰 나눈다.
- `class` · `this` · 파일 맨 위의 `let` · 맨 위에 담아 두는 `Map`과 배열 · `Date` · `Math.random`이 없다. 기기마다 답이 다를 수 있는 계산(`sin` `cos` `atan2` `exp` `log` `pow` `hypot` `cbrt` `**`)을 쓰지 않는다. `sqrt` `abs` `floor` `min` `max` `round`는 된다. `test/guard.test.js`가 잰다.
- 엔진 파일에 물건 · 땅 · 재질 · 사람의 이름을 적지 않는다. 이름은 `0-land`의 자료에만 있다. 재질의 수치(`truth.mats`)와 모양과 쓰임(`known.kinds[].use`)으로 가른다. 모자라면 자료에 일반 낱말을 더한다.
- 법칙은 남의 할 일을 정하지 않고 기억 · 성미를 읽지 않는다. 마음은 제 기억과 받은 값만 읽는다. **마음에 우연이 없다.** 우연은 법칙에만 있고 `chance(씨앗, 때, 누구의 key나 칸, 무엇 때문에, 몇째)`이다.
- 안 되는 장면을 만나면 빠진 법칙이 무엇인지부터 찾는다. 그 장면에서 할 행동을 대신 정해 주지 않는다. 고칠 때마다 「빠져 있던 법칙」을 적는다. 못 찾으면 「없다」고 적는다.
- 숫자는 근거를 옆에 적는다(옛 엔진의 어느 파일, 자료, 연구). 없으면 「잠정」.
- 파일 하나에 한 가지 일. 맨 위에 무엇을 하는지 한두 줄. 주석은 까닭만. 쉬운 한국어로.
- 시험은 `test/`. 시험마다 까닭을 뒤집은 짝이 있고, 지키는 것을 망가뜨리면 떨어지는지 한 번 확인한다. 작은 세계로 짧게(파일 하나 10초 안).

## 2. 값의 모양

- **점** `[x, y, z]` m, y가 위. **방향** `[x, y, z, w]` 사원수. **때** `t` 초, 정수(세계가 서는 첫날 0시가 0). **번호** `k` 정수. 사람 자료의 `key`는 우연의 열쇠다.

### 물건 (`own.things`) — 몸도 물건이다

```js
{ k, kind, n, at, s, shape, marks }
// kind  생김새의 이름. 겉은 known.kinds[kind], 숨은 수치는 truth.kinds[kind]와 truth.mats[재질]
// n     온전한 것은 수(베어 먹던 것은 0.5), 흐르는 것(known.kinds[].flows)은 kg
// s     상태 { wet 0~1, rot, old, burnt, heat 도, work { 갈래: J }, born }. 0인 칸은 없다
// shape 제 모양이 있을 때만(자른 것, 부러진 것, 몸의 자세 [{ pose, rod, r, fill }]). marks 자국 { chip, frayed, soil, … }
// at    자리. 이 가운데 하나
{ p, q, on? }                 // 놓였다. on이 있으면 그것에서 잰 점, 없으면 땅에서 잰 점
{ hand: [k, …], i }           // 손(여럿이 함께 쥘 수 있다)   { back: k } 등   { worn: k } 걸침
{ in: k } 속   { gut: k } 몸속   { hung: k, p, q } 걸림   { twig: k포기, p } 가지
{ way: [점, …], from, v, end, falls? } // 가는 중. 어느 초에 어디인지는 things.at(k, t)
```

- 기준(`on`)을 따라 세계의 자리는 `things.at(k, t) → { p, q }`가 센다. 세계의 점을 자리로 바꿀 때는 `things.seat(밑의 것이나 0, p, q, t)`.
- 돌려준 것은 얼려 있다. 바꾸는 길은 제출뿐이다.

### 이어짐 (`own.joins`)

`{ i, a: k, pa, b: k 또는 0, pb, by: { k 끈, turns } | { glue } | { fit: 1 }, firm 0~1 }`. `pa` `pb`는 그 물건 안의 점(땅이면 세계의 점).

### 몸짓 · 차례 · 가리킴

```js
{ do: 'go', path: [[x, y, z], …] | after: 가리킴, pace 0~1, gap }
{ do: 'pose', pose: 'stand|sit|lie|kneel|crawl', at, dir }
{ do: 'join', how: 'grip|lay|wind|stick', what: 가리킴, n, to, turns }
{ do: 'part', how: 'drop|peel', what: 가리킴, n }
{ do: 'force', with: 가리킴 | null(맨손), on: 가리킴, dir: [x, y, z], size 0~1 }
{ do: 'gulp', what: 가리킴, n }      { do: 'rest' }
// 가리킴: { p, like, marks } 저 점에 있는 저렇게 생긴 것(그릇에 든 것은 그릇의 점) · { hand: i } 내 손의 몇째 · { self: 1 }
// lay의 to: { p, q } | { in: 가리킴 } | { hand: 가리킴(사람) } | { worn: 1 } …
// 차례의 한 칸: { act, for: 초, till: { give, heat }, let: 1(끝에 손을 편다), feet: { path | after, pace } }
// 말: { to: { p, face } | 'all' | 'sky', loud 0~1, c: 내용 }
```

결과 `did[]`: `{ i 몇째 칸, do, how, sec, moved, at, got: [{ like, n }], left: [{ like, n }], cut, no }`. 느낌 `felt[]`: `{ what, … }`.

## 3. 새 법칙을 더하는 법

- 파일 `2-law/<이름>.js`: `export const needs = { read: ['things.of', 'from.find', …], submit: ['things.move', …], on: ['things.place' | 'things.state' | 'joins' | 'ground' | '모듈.함수'] }`와 `export const make = (read, submit, truth, known) => ({ … })`. `read`에는 적은 함수만 온다.
- **몸짓의 법칙**은 `begin(g, who)` `due(g, who) → 초나 null` `wants(g, who, sec) → 바람들` `done(g, who, got)`(뜻대로 안 됐으면 `false`를 돌려준다) `sofar(g, who, got) → 남은 몸짓`(이어지는 것만). 바람은 `{ on: 번호나 이름, kind: 'whole|flow|room|force', n, rate, d, f, have }`이고 `3-run/clock.js`의 `settle`이 같은 것끼리 모아 나눈다(`0-kernel/share.js`). `g`에는 차례의 칸(`till` `let`)과 눈으로 좇는 것(`eyes`)이 들어 있다.
- **느린 법칙**은 `run(T초)`, **바뀌면 불리는 법칙**은 `run(moves, names)`. 등록은 `3-run/laws.js`에 한 줄.
- 제출 `submit([['things.move', k, n, from, to], …], 만든 쪽)`: 다 되거나 하나도 안 된다. `things.gain(생김새, to, 까닭)` `things.lose(k, n, from, 까닭)`의 까닭이 없으면 앞뒤 무게가 같아야 한다. 앞줄이 옮기거나 만든 것은 `{ of: 줄 번호 }`로 가리킨다. 물이 드나드는 것은 `things.turn(k, { wet: d }, 까닭)`. 쥐기와 놓기는 `things.grip(k, n, [몸])` `things.let(k, 몸, 놓을 자리, n)`.
- 상태의 소유자를 더하려면 `1-world/1-own/<이름>.js`에 `make → { read, can, do, rev, save, load }`를 짓고 `3-run/wire.js`의 `own`에 한 줄.
- 여러 소유자에서 나오는 값은 `1-world/2-from`. 지금 있는 것: `walls() blocks() floors(x, z) rests(k) on(k) covers(p) find(몸, 가리킴, eyes, 눈으로만) can(몸, 점) pool(몸, 가리킴) clear(a, b) up(몸, 자세) tied(k) first see`.

## 4. 지각을 더하는 법

`2-law/sense/<이름>.js`: `make(read, truth, known, X) → { near(ctx), round(ctx) }`. 저마다 7절의 칸 몇을 채워 돌려주고 `2-law/sense.js`의 `PARTS`에 한 줄. `ctx = { k, t, b, w 자리, e 눈, sl 자나 }`. 세계의 번호를 담지 않는다. 겉에서 안 보이는 것을 담지 않는다. 가까운 것부터.

## 5. 판단을 더하는 법

`2-mind/parts/<이름>.js`에 갈래 하나를 짓고 `2-mind/parts.js`에 한 줄. 갈래의 모양은 그 파일 머리에 있다.

- 마음 `m`은 글로 적을 수 있는 값뿐이다. 새 칸은 `born`에서 놓는다. 참에서 오는 처음 값(성미, 사이, 솜씨, 아는 법)은 `3-run/first.js`가 `more: { … }`로 건넨다.
- `m.self`(지금 제 몸) `m.t` `m.on`(처음 표의 몇째를 거기 있다고 믿나) `m.look`(그 지금 모습) `m.more`(다르게 본 것) `m.folk`(얼굴 → 마지막으로 본 모습) `m.fails`(안 됐던 데) `m.eats` `m.places` `m.nature` `m.doing`.
- 있다고 믿는 것은 `x.stock()` → `[{ like, p, n, i | id, in }]`. 길은 `W.reach(m, p, s)`(손이 닿는 데까지) `W.near(m, p, d)` `W.to(m, p)`. 걸음의 차례는 `X.go(m, 길)`.
- 여러 번에 걸친 일은 `aim`(뜻)을 두고 `next`로 잇는다. 한 번에 멀리까지 다 적지 말고 한 자리에서 할 만큼만 낸다.
- 값의 크기는 옛 엔진의 식을 옮긴다. 갈래마다 같은 저울이어야 한다: 못 견디게 된 허기가 100까지, 소일은 0 ~ 8.

## 6. 돌려 보기

- `build(load('brook'), { seed, strict: true, people, minds, saved }) → { run(초), save(), bench: { own, sub, from, minds } }`. `strict`면 제출마다 무게를 재고, 오가는 값을 글로 적었다 읽는다.
- 한 사람의 하루 보기: `node tools/day.mjs <땅> <시간>`.
- `node --test engine/test/*.test.js`.
